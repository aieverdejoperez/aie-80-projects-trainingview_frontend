# PreToolUse hook - bloquea comandos destructivos y el bypass de gates.
#
# Contrato Antigravity:
#   stdin  : JSON { "toolCall": { "name": "...", "args": { "CommandLine": "..." } }, ... }
#   stdout : JSON { "decision": "deny", "reason": "..." }  para bloquear
#            JSON { }                                      para no opinar (comportamiento normal)

$ErrorActionPreference = 'Stop'

function Write-Json($obj) {
    [Console]::Out.Write(($obj | ConvertTo-Json -Compress -Depth 6))
}

try {
    $raw = [Console]::In.ReadToEnd()
    if ([string]::IsNullOrWhiteSpace($raw)) { Write-Json @{}; exit 0 }
    $payload = $raw | ConvertFrom-Json
    if ($null -eq $payload) { Write-Json @{}; exit 0 }

    # Recoger candidatos de args (soportando toolCall.args, tool_call.args o args directo)
    $candidates = New-Object System.Collections.Generic.List[string]
    $argsObj = $null
    if ($payload.PSObject.Properties['toolCall'] -and $payload.toolCall.args) {
        $argsObj = $payload.toolCall.args
    } elseif ($payload.PSObject.Properties['tool_call'] -and $payload.tool_call.args) {
        $argsObj = $payload.tool_call.args
    } elseif ($payload.PSObject.Properties['args']) {
        $argsObj = $payload.args
    }

    if ($null -ne $argsObj) {
        foreach ($p in $argsObj.PSObject.Properties) {
            if ($p.Value -is [string]) { $candidates.Add($p.Value) }
        }
    }

    if ($candidates.Count -eq 0) { Write-Json @{}; exit 0 }
    $cmd = ($candidates -join ' ; ')

    # Reglas de bloqueo destructivo
    $rules = @(
        @{ p = '--no-verify'; r = 'Saltarse los hooks de pre-commit/pre-push esta PROHIBIDO (AGENTS.md seccion 7). Si un gate falla, arregla la causa: npm run typecheck y npm run verify:all.' },
        @{ p = 'git\s+reset\s+(.*\s)?--hard'; r = 'git reset --hard destruye cambios sin commitear de OTROS agentes y de la persona. Usa git reset --soft o git revert.' },
        @{ p = 'git\s+clean\s+(-\S*\s+)*-\S*f'; r = 'git clean -f/-fd borra archivos sin seguimiento. Usa git clean -n.' },
        @{ p = 'git\s+checkout\s+--\s+\.(\s|$)'; r = 'git checkout -- . descarta TODO el working tree compartido. Usa git checkout -- <ruta exacta>.' },
        @{ p = 'git\s+restore\s+(--\S+\s+)*\.(\s|$)'; r = 'git restore . descarta TODO el working tree compartido. Usa git restore <ruta exacta>.' },
        @{ p = 'git\s+stash\s+(drop|clear)'; r = 'git stash drop/clear destruye stashes que pueden no ser tuyos.' },
        @{ p = 'git\s+branch\s+-D'; r = 'git branch -D borra una rama sin merge.' },
        @{ p = 'git\s+push\s+(.*\s)?(--force(?!-with-lease)|-f)(\s|$)'; r = 'git push --force reescribe historia en ramas compartidas. PROHIBIDO.' },
        @{ p = 'git\s+push\s+(\S+\s+)*(origin\s+)?main(\s|$)'; r = 'Nunca se pushea directo a main. La rama de integracion es beta.' }
    )

    foreach ($rule in $rules) {
        if ($cmd -imatch $rule.p) {
            Write-Json @{
                decision = 'deny'
                reason   = "BLOQUEADO por .agents/hooks/guard-git.ps1 - $($rule.r)"
            }
            exit 0
        }
    }

    Write-Json @{}
    exit 0
} catch {
    # Ante cualquier excepcion no prevista, emitir JSON vacio y exit 0 para no romper las tools.
    Write-Json @{}
    exit 0
}
