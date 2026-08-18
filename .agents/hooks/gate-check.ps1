# Stop hook - impide que el agente diga "hecho" con los gates en rojo.
#
# Contrato Antigravity:
#   stdin  : JSON { "executionNum": 1, "terminationReason": "model_stop", "fullyIdle": true, ... }
#   stdout : JSON { "decision": "continue", "reason": "..." }  -> bloquea el stop y reentra al loop
#            JSON { }                                          -> deja terminar
#
# Solo actua si hay codigo modificado sin commitear. En turnos conversacionales no molesta.
#
# IMPORTANTE: ASCII puro. PowerShell 5.1 lee los .ps1 como ANSI y los acentos rompen el parser.

$ErrorActionPreference = 'Stop'
$MAX_REINTENTOS = 2   # tope duro: nunca dejamos el loop atascado

function Write-Json($obj) {
    [Console]::Out.Write(($obj | ConvertTo-Json -Compress -Depth 6))
}
function Allow-Stop { Write-Json @{}; exit 0 }

try {
    $raw = [Console]::In.ReadToEnd()
    $payload = if ([string]::IsNullOrWhiteSpace($raw)) { $null } else { $raw | ConvertFrom-Json }
} catch { Allow-Stop }

# Solo intervenimos cuando el modelo decide parar por su cuenta y no queda trabajo de fondo.
$reason = ''
try { $reason = [string]$payload.terminationReason } catch {}
if ($reason -and $reason -ne 'model_stop') { Allow-Stop }

try { if ($payload.fullyIdle -eq $false) { Allow-Stop } } catch {}

# Tope de reintentos para no bloquear al usuario indefinidamente.
$execNum = 1
try { if ($payload.executionNum) { $execNum = [int]$payload.executionNum } } catch {}
if ($execNum -gt $MAX_REINTENTOS) { Allow-Stop }

# Localizar la carpeta frontend/ (este script vive tanto en frontend/.agents/hooks/
# como en <workspace>/.agents/hooks/, asi que probamos las dos disposiciones).
$frontend = $null
foreach ($rel in @('..\..', '..\..\frontend')) {
    $cand = Join-Path $PSScriptRoot $rel
    if (Test-Path (Join-Path $cand 'package.json')) {
        $frontend = (Resolve-Path $cand).Path
        break
    }
}
if (-not $frontend) { Allow-Stop }

# Hay codigo tocado sin commitear?
$status = @()
Push-Location $frontend
try {
    $status = @(& git status --porcelain 2>$null)
} catch {
    Pop-Location
    Allow-Stop
}
Pop-Location

$tocaCodigo = $status | Where-Object { $_ -match '\.(ts|tsx|css|mjs)\s*$' }
if (-not $tocaCodigo) { Allow-Stop }

# --- Gates -------------------------------------------------------------------
Push-Location $frontend
$fallos = New-Object System.Collections.Generic.List[string]

try {
    $tc = & cmd /c "npm run typecheck 2>&1"
    if ($LASTEXITCODE -ne 0) {
        $cola = ($tc | Select-Object -Last 25) -join "`n"
        $fallos.Add("npm run typecheck FALLO (exit $LASTEXITCODE):`n$cola")
    }
} catch {
    $fallos.Add("No se pudo ejecutar npm run typecheck: $($_.Exception.Message)")
}
Pop-Location

if ($fallos.Count -eq 0) { Allow-Stop }

$detalle = $fallos -join "`n`n"
$mensaje = @"
NO HAS TERMINADO. El Stop hook (.agents/hooks/gate-check.ps1) ha ejecutado los gates
sobre tus cambios sin commitear y estan en ROJO:

$detalle

Arregla estos errores antes de dar la tarea por hecha. Recuerda:
- Prohibido usar --no-verify para saltarte los gates.
- Al cerrar, rellena la Definition of Done de .agents/AGENTS.md seccion 9 con la
  salida REAL de los comandos, nunca inventada.
"@

Write-Json @{
    decision = 'continue'
    reason   = $mensaje
}
exit 0
