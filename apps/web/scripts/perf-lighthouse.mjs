#!/usr/bin/env node
// perf-lighthouse.mjs — corre Lighthouse contra una URL y guarda el reporte.
//
// Uso:
//   node scripts/perf-lighthouse.mjs                       (default: /inicio)
//   node scripts/perf-lighthouse.mjs /planning/calendario
//   node scripts/perf-lighthouse.mjs http://localhost:3100/inicio
//
// Output:
//   tmp/lighthouse-<slug>-<timestamp>.html  (reporte visual)
//   tmp/lighthouse-<slug>-<timestamp>.json  (datos crudos)
//
// Pre-requisito: el dev server debe estar corriendo (`npm run dev`).
//
// Nota: en dev, los scores son bajos por defecto (Turbopack compile +
// hot reload + sin tree-shaking). Comparar siempre run-a-run, no contra
// los thresholds de producción.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cwd, exit } from 'node:process';
import { launch } from 'chrome-launcher';
import lighthouse from 'lighthouse';

const BASE = 'http://localhost:3100';
const arg = process.argv[2] ?? '/inicio';
const url = arg.startsWith('http') ? arg : `${BASE}${arg.startsWith('/') ? '' : '/'}${arg}`;

const slug = url
  .replace(/^https?:\/\//, '')
  .replace(/[^a-z0-9]+/gi, '-')
  .replace(/^-+|-+$/g, '');
const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const outDir = join(cwd(), 'tmp');
mkdirSync(outDir, { recursive: true });
const htmlPath = join(outDir, `lighthouse-${slug}-${stamp}.html`);
const jsonPath = join(outDir, `lighthouse-${slug}-${stamp}.json`);

console.log(`[perf] auditando ${url}...`);

const chrome = await launch({
  chromeFlags: ['--headless=new', '--disable-gpu', '--no-sandbox'],
});

try {
  const runnerResult = await lighthouse(url, {
    port: chrome.port,
    output: ['html', 'json'],
    logLevel: 'error',
    onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
  });

  if (!runnerResult) throw new Error('Lighthouse no devolvió resultado');

  const [htmlReport, jsonReport] = runnerResult.report;
  writeFileSync(htmlPath, htmlReport);
  writeFileSync(jsonPath, jsonReport);

  const cats = runnerResult.lhr.categories;
  console.log('');
  console.log(`URL:           ${url}`);
  console.log(`Performance:   ${(cats.performance.score * 100).toFixed(0)} / 100`);
  console.log(`Accessibility: ${(cats.accessibility.score * 100).toFixed(0)} / 100`);
  console.log(`Best practices:${(cats['best-practices'].score * 100).toFixed(0)} / 100`);
  console.log(`SEO:           ${(cats.seo.score * 100).toFixed(0)} / 100`);
  console.log('');

  const audits = runnerResult.lhr.audits;
  const metrics = [
    ['First Contentful Paint', 'first-contentful-paint'],
    ['Largest Contentful Paint', 'largest-contentful-paint'],
    ['Total Blocking Time', 'total-blocking-time'],
    ['Cumulative Layout Shift', 'cumulative-layout-shift'],
    ['Speed Index', 'speed-index'],
    ['Time to Interactive', 'interactive'],
  ];
  console.log('Core metrics:');
  for (const [label, key] of metrics) {
    const a = audits[key];
    if (a) console.log(`  ${label.padEnd(28)} ${a.displayValue ?? a.numericValue}`);
  }

  console.log('');
  console.log('Top 5 oportunidades (perf):');
  const opps = Object.values(audits)
    .filter((a) => a.details?.type === 'opportunity' && a.numericValue > 0)
    .sort((a, b) => b.numericValue - a.numericValue)
    .slice(0, 5);
  for (const o of opps) {
    console.log(`  ${o.title.padEnd(50)} ${o.displayValue ?? ''}`);
  }

  console.log('');
  console.log(`Reporte HTML:  ${htmlPath}`);
  console.log(`Reporte JSON:  ${jsonPath}`);
} finally {
  await chrome.kill();
}

exit(0);
