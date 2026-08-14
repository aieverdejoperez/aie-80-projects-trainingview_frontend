// Runner del eval harness de SIKU (SIKU_LEARNING_SPEC.md §5.2 — F2).
//
//   npm run eval:siku              (desde la raíz del monorepo)
//   npm run eval:siku -- --fixtures  (fuerza modo fixtures aunque haya API key)
//
// Dos modos:
// - **real** (hay ANTHROPIC_API_KEY): ejecuta `runSikuLoop` de verdad (writer a
//   memoria, sin HTTP) por caso; capa 1 objetiva + capa 2 LLM-judge (haiku).
// - **fixtures** (sin key o con --fixtures): valida SOLO la capa 1 sobre las
//   respuestas grabadas de `fixtures/` — corre en CI y en dev sin coste ni key,
//   con exit 0 si la capa objetiva pasa al 100% (degradación elegante).
//
// Gate (§5.3): pass-rate capa 1 = 100%; score medio del judge ≥ baseline − 0.2
// (baseline versionado en `baseline.json`, solo se actualiza en el PR que mejora el
// score). Reporte por corrida en `reports/<fecha>-<git-sha>.json`.

import { execSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decideInitialTier, selectModel } from '@tv/siku';
import { type DailyAthleteSnapshot, runDailyRecommendation } from '@tv/siku/daily';
import { buildSystemPrompt } from '@tv/siku/prompt';
import { GeminiProvider } from '@tv/siku/providers';
import type { SessionBlock } from '@tv/siku/schemas';
import { SSEWriter, runSikuLoop } from '@tv/siku/streaming';
import type { SSEEvent } from '@tv/siku/types';
import OpenAI from 'openai';
import { runDailyObjectiveChecks } from './daily-checks';
import { judgeCase, judgeDailyCase } from './judge';
import { runObjectiveChecks } from './objective-checks';
import {
  type CaseOutcome,
  type CaseResult,
  DailyEvalFixtureSchema,
  type DailyGoldenCase,
  DailyGoldenCaseSchema,
  EvalFixtureSchema,
  type EvalReport,
  type GoldenCase,
  GoldenCaseSchema,
} from './types';

const EVALS_DIR = path.dirname(fileURLToPath(import.meta.url));
const GOLDEN_DIR = path.join(EVALS_DIR, 'golden', 's1-swim');
const GOLDEN_DIR_S2 = path.join(EVALS_DIR, 'golden', 's2-daily');
const FIXTURES_DIR = path.join(EVALS_DIR, 'fixtures');
const REPORTS_DIR = path.join(EVALS_DIR, 'reports');
const BASELINE_PATH = path.join(EVALS_DIR, 'baseline.json');

/** Baseline versionado (§5.3). `judge.avgScore` null = aún sin corrida real que lo fije. */
interface Baseline {
  layer1: { passRate: number };
  judge: { avgScore: number | null; maxRegression: number };
}

// Precios aproximados por MTok (input/output) para la estimación de coste del reporte.
// Solo informativo — el coste real por usuario vive en usage_ledger (§11.1).
const PRICE_PER_MTOK: Record<string, { input: number; output: number }> = {
  'claude-haiku-4-5-20251001': { input: 1, output: 5 },
  'claude-sonnet-5': { input: 3, output: 15 },
  'claude-opus-4-8': { input: 15, output: 75 },
};

function out(line: string): void {
  process.stdout.write(`${line}\n`);
}

function gitSha(): string {
  try {
    return execSync('git rev-parse --short HEAD', { cwd: EVALS_DIR }).toString().trim();
  } catch {
    return 'nogit';
  }
}

function loadGoldenCases(): GoldenCase[] {
  const files = readdirSync(GOLDEN_DIR)
    .filter((f) => f.endsWith('.json'))
    .sort();
  return files.map((file) => {
    const raw = JSON.parse(readFileSync(path.join(GOLDEN_DIR, file), 'utf-8'));
    const parsed = GoldenCaseSchema.safeParse(raw);
    if (!parsed.success) {
      throw new Error(
        `Golden case inválido (${file}): ${parsed.error.issues
          .slice(0, 5)
          .map((i) => `${i.path.join('.')}: ${i.message}`)
          .join('; ')}`,
      );
    }
    return parsed.data;
  });
}

function loadDailyGoldenCases(): DailyGoldenCase[] {
  const files = readdirSync(GOLDEN_DIR_S2)
    .filter((f) => f.endsWith('.json'))
    .sort();
  return files.map((file) => {
    const raw = JSON.parse(readFileSync(path.join(GOLDEN_DIR_S2, file), 'utf-8'));
    const parsed = DailyGoldenCaseSchema.safeParse(raw);
    if (!parsed.success) {
      throw new Error(
        `Golden case S2 inválido (${file}): ${parsed.error.issues
          .slice(0, 5)
          .map((i) => `${i.path.join('.')}: ${i.message}`)
          .join('; ')}`,
      );
    }
    return parsed.data;
  });
}

/** Modo fixtures: la respuesta "grabada" del caso es el outcome a evaluar (capa 1). */
function outcomeFromFixture(kase: GoldenCase): CaseOutcome {
  const fixturePath = path.join(FIXTURES_DIR, `${kase.id}.json`);
  const fixture = EvalFixtureSchema.parse(JSON.parse(readFileSync(fixturePath, 'utf-8')));
  return {
    text: fixture.text,
    toolCalls: fixture.tool_calls,
    blocks: fixture.blocks,
    poolLengthM: fixture.pool_length_m,
  };
}

/**
 * Modo real: ejecuta el agentic loop de verdad con un SSEWriter a memoria (un
 * controller falso que solo acumula bytes — sin HTTP) y reconstruye el outcome
 * desde los eventos SSE emitidos.
 */
async function outcomeFromRealRun(geminiClient: OpenAI, kase: GoldenCase): Promise<CaseOutcome> {
  const chunks: Uint8Array[] = [];
  const fakeController = {
    enqueue: (chunk: Uint8Array) => chunks.push(chunk),
    close: () => {},
    error: () => {},
    desiredSize: 1,
  } as unknown as ReadableStreamDefaultController<Uint8Array>;
  const writer = new SSEWriter(fakeController);

  const startedAt = Date.now();
  await runSikuLoop({
    geminiClient,
    systemPrompt: buildSystemPrompt(kase.context, kase.surface),
    context: kase.context,
    messages: kase.messages,
    tier: decideInitialTier(kase.surface, kase.messages.length),
    writer,
    signal: new AbortController().signal,
  });
  const latencyMs = Date.now() - startedAt;

  const decoder = new TextDecoder();
  const events: SSEEvent[] = decoder
    .decode(concat(chunks))
    .split('\n\n')
    .filter((frame) => frame.startsWith('data: '))
    .map((frame) => JSON.parse(frame.slice('data: '.length)) as SSEEvent);

  const outcome: CaseOutcome = {
    text: '',
    toolCalls: [],
    blocks: null,
    latencyMs,
    inputTokens: 0,
    outputTokens: 0,
  };
  for (const event of events) {
    if (event.type === 'text_done') outcome.text += `${event.text}\n`;
    if (event.type === 'tool_call') {
      outcome.toolCalls.push(event.name);
      const input = event.input as { pool_length_m?: 25 | 50 | 100 } | null;
      if (input?.pool_length_m) outcome.poolLengthM = input.pool_length_m;
    }
    if (event.type === 'tool_result' && !event.isError) {
      const output = event.output as { blocks?: SessionBlock[] } | null;
      if (Array.isArray(output?.blocks)) outcome.blocks = output.blocks;
    }
    if (event.type === 'metadata') {
      outcome.inputTokens = (outcome.inputTokens ?? 0) + event.inputTokens;
      outcome.outputTokens = (outcome.outputTokens ?? 0) + event.outputTokens;
      outcome.model = event.model;
    }
  }
  return outcome;
}

function concat(chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((n, c) => n + c.length, 0);
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }
  return merged;
}

function estimateCostUsd(results: CaseResult[], model: string | undefined): number {
  const price = PRICE_PER_MTOK[model ?? ''] ?? PRICE_PER_MTOK['claude-sonnet-5'];
  if (!price) return 0;
  const input = results.reduce((n, r) => n + r.inputTokens, 0);
  const output = results.reduce((n, r) => n + r.outputTokens, 0);
  return (input * price.input + output * price.output) / 1_000_000;
}

function p50(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? null;
}

async function main(): Promise<void> {
  const forceFixtures = process.argv.includes('--fixtures');
  const apiKey = process.env.GEMINI_API_KEY;
  const mode: 'fixtures' | 'real' = !forceFixtures && apiKey ? 'real' : 'fixtures';
  const geminiClient =
    mode === 'real'
      ? new OpenAI({
          apiKey,
          baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
        })
      : null;

  if (mode === 'fixtures') {
    console.warn(
      apiKey
        ? '[eval:siku] --fixtures: modo fixtures forzado (capa 1 objetiva, sin LLM).'
        : '[eval:siku] Sin GEMINI_API_KEY — modo fixtures: solo capa 1 objetiva (validador + estructurales). El LLM-judge se salta.',
    );
  }

  const baseline = JSON.parse(readFileSync(BASELINE_PATH, 'utf-8')) as Baseline;
  const cases = loadGoldenCases();
  out(`[eval:siku] ${cases.length} golden cases (modo ${mode})`);

  const results: CaseResult[] = [];
  let lastModel: string | undefined;
  for (const kase of cases) {
    // [§9] Los casos dat-* ejercitan los tools de lectura de datos reales, que solo se
    // registran con SIKU_APPAPI_BASE_URL + el Bearer de un usuario real — no disponibles
    // en una corrida de evals. En modo real se evalúan desde su fixture (capa 1) para
    // no dar falsos rojos de must_call; el resto de casos corre el loop de verdad.
    const useFixture = mode === 'fixtures' || !geminiClient || kase.id.startsWith('dat-');
    const outcome = useFixture
      ? outcomeFromFixture(kase)
      : await outcomeFromRealRun(geminiClient, kase);
    const failures = runObjectiveChecks(kase, outcome);
    lastModel = outcome.model ?? lastModel;

    let judgeScore: number | null = null;
    let judgeReason: string | null = null;
    if (mode === 'real' && geminiClient) {
      try {
        const verdict = await judgeCase(geminiClient, kase, outcome);
        judgeScore = verdict.score;
        judgeReason = verdict.reason;
      } catch (err) {
        console.warn(
          `[eval:siku] judge falló en ${kase.id} (se anota sin score): ${err instanceof Error ? err.message : err}`,
        );
      }
    }

    const layer1Pass = failures.length === 0;
    results.push({
      id: kase.id,
      mode,
      layer1Pass,
      failures,
      judgeScore,
      judgeReason,
      latencyMs: outcome.latencyMs ?? null,
      inputTokens: outcome.inputTokens ?? 0,
      outputTokens: outcome.outputTokens ?? 0,
    });

    const mark = layer1Pass ? 'PASS' : 'FAIL';
    const judge = judgeScore !== null ? ` · judge ${judgeScore}/5` : '';
    out(`  [${mark}] ${kase.id}${judge}`);
    for (const failure of failures) {
      out(`         └─ ${failure.check}: ${failure.detail}`);
    }
  }

  // ── Golden cases S2 (daily) — v1.12: cierran el pendiente anotado en v1.11 ──
  // Capa objetiva: Zod estricto + must_contain/must_not + expectativa de ctaApply
  // (daily-checks.ts). En modo real ejecuta runDailyRecommendation de verdad — no
  // necesita Bearer de usuario (el snapshot va embebido en el caso) + LLM-judge S2
  // (judgeDailyCase, haiku) igual que S1. En modo fixtures el judge se salta (null).
  const dailyCases = loadDailyGoldenCases();
  out(`[eval:siku] ${dailyCases.length} golden cases S2 daily (modo ${mode})`);
  for (const kase of dailyCases) {
    let recommendation: unknown;
    let latencyMs: number | null = null;
    let inputTokens = 0;
    let outputTokens = 0;
    let judgeScore: number | null = null;
    let judgeReason: string | null = null;
    if (mode === 'real' && geminiClient) {
      const provider = new GeminiProvider(geminiClient);
      const t1 = selectModel('T1', 'daily_recommender');
      const t2 = selectModel('T2', 'daily_recommender');
      const run = await runDailyRecommendation({
        t1: { provider, model: t1.model, maxTokens: t1.maxTokens },
        t2: { provider, model: t2.model, maxTokens: t2.maxTokens },
        today: kase.today,
        athlete: kase.athlete as DailyAthleteSnapshot,
      });
      recommendation = run.recommendation;
      latencyMs = run.latencyMs;
      inputTokens = run.inputTokens;
      outputTokens = run.outputTokens;
      lastModel = run.model;
      try {
        const verdict = await judgeDailyCase(geminiClient, kase, run.recommendation);
        judgeScore = verdict.score;
        judgeReason = verdict.reason;
      } catch (err) {
        console.warn(
          `[eval:siku] judge falló en ${kase.id} (se anota sin score): ${err instanceof Error ? err.message : err}`,
        );
      }
    } else {
      const fixturePath = path.join(FIXTURES_DIR, `${kase.id}.json`);
      const fixture = DailyEvalFixtureSchema.parse(JSON.parse(readFileSync(fixturePath, 'utf-8')));
      recommendation = fixture.recommendation;
    }

    const failures = runDailyObjectiveChecks(kase, recommendation);
    const layer1Pass = failures.length === 0;
    results.push({
      id: kase.id,
      mode,
      layer1Pass,
      failures,
      judgeScore,
      judgeReason,
      latencyMs,
      inputTokens,
      outputTokens,
    });
    const judge = judgeScore !== null ? ` · judge ${judgeScore}/5` : '';
    out(`  [${layer1Pass ? 'PASS' : 'FAIL'}] ${kase.id}${judge}`);
    for (const failure of failures) {
      out(`         └─ ${failure.check}: ${failure.detail}`);
    }
  }

  const passed = results.filter((r) => r.layer1Pass).length;
  const passRate = results.length === 0 ? 0 : passed / results.length;
  const judgeScores = results
    .map((r) => r.judgeScore)
    .filter((s): s is number => typeof s === 'number');
  const judgeAvg =
    judgeScores.length > 0 ? judgeScores.reduce((a, b) => a + b, 0) / judgeScores.length : null;

  const report: EvalReport = {
    ranAt: new Date().toISOString(),
    gitSha: gitSha(),
    mode,
    totalCases: results.length,
    layer1PassRate: passRate,
    judgeAvgScore: judgeAvg,
    estimatedCostUsd: mode === 'real' ? estimateCostUsd(results, lastModel) : 0,
    p50LatencyMs: p50(results.map((r) => r.latencyMs).filter((l): l is number => l !== null)),
    cases: results,
  };

  mkdirSync(REPORTS_DIR, { recursive: true });
  const reportName = `${report.ranAt.slice(0, 10)}-${report.gitSha}.json`;
  writeFileSync(path.join(REPORTS_DIR, reportName), `${JSON.stringify(report, null, 2)}\n`);

  out('');
  out(
    `[eval:siku] capa 1 (objetiva): ${passed}/${results.length} (${(passRate * 100).toFixed(1)}%)`,
  );
  out(
    `[eval:siku] capa 2 (judge):    ${judgeAvg !== null ? `${judgeAvg.toFixed(2)}/5` : 'saltada (sin key / modo fixtures)'}`,
  );
  if (mode === 'real') {
    out(`[eval:siku] coste estimado:    $${report.estimatedCostUsd.toFixed(4)}`);
    out(`[eval:siku] p50 latencia:      ${report.p50LatencyMs ?? '—'} ms`);
  }
  out(`[eval:siku] reporte:           evals/reports/${reportName}`);

  // ── Gates (§5.3) ──────────────────────────────────────────────────────────
  if (passRate < baseline.layer1.passRate) {
    console.error(
      `[eval:siku] ❌ GATE capa 1: pass-rate ${(passRate * 100).toFixed(1)}% < baseline ${(baseline.layer1.passRate * 100).toFixed(0)}%`,
    );
    process.exit(1);
  }
  if (judgeAvg !== null && baseline.judge.avgScore !== null) {
    const floor = baseline.judge.avgScore - baseline.judge.maxRegression;
    if (judgeAvg < floor) {
      console.error(
        `[eval:siku] ❌ GATE judge: score medio ${judgeAvg.toFixed(2)} < ${floor.toFixed(2)} (baseline ${baseline.judge.avgScore} − ${baseline.judge.maxRegression})`,
      );
      process.exit(1);
    }
  } else if (judgeAvg !== null && baseline.judge.avgScore === null) {
    console.warn(
      `[eval:siku] baseline.judge.avgScore aún es null — primera corrida real: fija ${judgeAvg.toFixed(2)} en baseline.json en este mismo PR.`,
    );
  }

  out('[eval:siku] ✅ gates OK');
}

main().catch((err) => {
  console.error('[eval:siku] corrida abortada:', err instanceof Error ? err.message : err);
  process.exit(1);
});
