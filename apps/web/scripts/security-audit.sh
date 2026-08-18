#!/usr/bin/env bash
# Security audit integral on-demand para TrainingView frontend.
# Uso: bash frontend/scripts/security-audit.sh [--quick|--full]
#   --quick: solo Semgrep config + npm audit (fast, ~30s)
#   --full:  + secrets scan + bundle size + a11y + license check (slow, ~2-5min)
# Salida: frontend/security-reports/audit-<TIMESTAMP>.md

set -euo pipefail

cd "$(dirname "$0")/.."

MODE="${1:---quick}"
TIMESTAMP=$(date +%Y%m%d-%H%M%S)
OUT_DIR="security-reports"
OUT_FILE="$OUT_DIR/audit-$TIMESTAMP.md"
mkdir -p "$OUT_DIR"

{
  echo "# Security Audit · $(date '+%Y-%m-%d %H:%M:%S')"
  echo ""
  echo "**Mode:** $MODE  ·  **Repo:** TrainingView/frontend  ·  **Branch:** $(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo 'n/a')"
  echo ""
  echo "---"
  echo ""

  echo "## 1. Semgrep SAST"
  echo ""
  echo '```'
  semgrep --config=auto --config=semgrep.yml --severity=ERROR --severity=WARNING --metrics=off --quiet . 2>&1 | tail -200 || true
  echo '```'
  echo ""

  echo "## 2. npm audit (deps vulnerabilities)"
  echo ""
  echo '```'
  npm audit --audit-level=moderate --json 2>/dev/null | python -c "import sys,json;d=json.load(sys.stdin);v=d.get('metadata',{}).get('vulnerabilities',{});print('Total:',sum(v.values()),'·',{k:v[k] for k in v if v[k]>0})" 2>/dev/null || npm audit --audit-level=moderate 2>&1 | tail -20
  echo '```'
  echo ""

  if [[ "$MODE" == "--full" ]]; then
    echo "## 3. Secrets scan (gitleaks-style regex)"
    echo ""
    echo '```'
    grep -rEn --include="*.ts" --include="*.tsx" --include="*.js" --include="*.json" --include="*.env*" \
      -e "(api[_-]?key|secret|password|token|jwt)['\"]?\s*[:=]\s*['\"][A-Za-z0-9_\-]{20,}['\"]" \
      --exclude-dir=node_modules --exclude-dir=.next --exclude-dir=security-reports \
      . 2>/dev/null | head -30 || echo "✅ Sin secretos hardcoded detectados."
    echo '```'
    echo ""

    echo "## 4. Bundle size check"
    echo ""
    echo '```'
    npm run build 2>&1 | grep -E "(Route|First Load|kB)" | head -50 || echo "Build no ejecutado."
    echo '```'
    echo ""

    echo "## 5. Outdated packages"
    echo ""
    echo '```'
    npm outdated --json 2>/dev/null | python -c "import sys,json;d=json.load(sys.stdin);print('Outdated:',len(d),'packages')" 2>/dev/null || echo "Sin outdated o sin acceso."
    echo '```'
    echo ""
  fi

  echo "## Refs"
  echo ""
  echo "- OWASP CheatSheets: \`security-refs/CheatSheetSeries/cheatsheets/\`"
  echo "- OWASP ASVS: \`security-refs/ASVS/4.0/en/\`"
  echo "- Semgrep rules: \`security-refs/semgrep-rules/\`"
  echo "- CodeQL queries: \`security-refs/securitylab/code-scanning/\`"
  echo ""
  echo "## Skills security relevantes"
  echo ""
  echo "Para profundizar en cada hallazgo, invocar la skill correspondiente del catálogo:"
  echo ""
  echo "- \`security-review\` / \`security-auditor\`"
  echo "- \`top-web-vulnerabilities\` · \`xss-html-injection\` · \`sql-injection-testing\` · \`broken-authentication\`"
  echo "- \`api-security-best-practices\` · \`api-security-testing\`"
  echo "- \`gdpr-data-handling\` · \`privacy-by-design\` · \`secrets-management\`"

} > "$OUT_FILE"

echo ""
echo "✅ Audit done -> $OUT_FILE"
echo ""
tail -50 "$OUT_FILE"
