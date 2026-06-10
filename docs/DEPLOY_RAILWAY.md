# Deploy a Railway — cómo eliminar el prompt "Deploy this commit from an external contributor?"

## Por qué aparece

Railway, cuando despliega vía su **integración con GitHub**, pide aprobación manual
("Deploy this commit from an external contributor?") si el commit lo empujó una cuenta de
GitHub que **no es miembro del proyecto Railway**. Los pushes de las sesiones de Claude Code
los hace una cuenta-bot → Railway los trata como "external contributor" y **bloquea el deploy
esperando aprobación**. Por eso "a veces" (siempre que empuja el bot) se queda esperando.

> ⚠️ Esto NO se puede arreglar solo desde el repositorio: es una credencial / un ajuste del
> dashboard de Railway. El agente no tiene acceso ni a los secrets de GitHub ni al panel de
> Railway. Hay que hacer **una** de las dos cosas de abajo, **una sola vez**.

## ✅ Opción A — desactivar la aprobación en el dashboard (30 s, sin secrets) — RECOMENDADA

1. Railway → tu proyecto → el **servicio** (frontend) → pestaña **Settings**.
2. Sección **Source** / **Deploys** → busca la protección de *external contributors*
   (aparece como "Require approval for deploys from external contributors" o similar, ligada
   a la GitHub App de Railway) y **desactívala**.
   - Si no la ves ahí: GitHub → Settings de la org/repo → **Installed GitHub Apps → Railway →
     Configure** → revisa permisos/branches; o en Railway, el "PR Deploys / Protected"
     correspondiente al environment `laurent`.
3. (Equivalente alternativo) Añade la cuenta que hace los push como **miembro del proyecto
   Railway** → deja de ser "external" y no vuelve a pedir aprobación.

Con esto, el **auto-deploy nativo** de Railway despliega cada push a `laurent` sin preguntar.

## ✅ Opción B — desplegar por CLI con token (bypassa la integración GitHub)

Ya hay un workflow listo: [`.github/workflows/deploy-laurent.yml`](../.github/workflows/deploy-laurent.yml).
Despliega con `railway up` + un **Project Token**, que NO pasa por la integración GitHub →
**nunca** pide aprobación de external contributor.

1. Railway → proyecto → environment `laurent` → **Tokens → Create Project Token**.
2. GitHub → repo `frontend` → **Settings → Secrets and variables → Actions → New repository
   secret**: `RAILWAY_TOKEN` = el token. (Opcional: variable `RAILWAY_SERVICE` si el servicio
   no se llama `frontend`.)
3. (Recomendado con esta opción) En Railway, **desactiva el auto-deploy nativo** del servicio
   para que el único camino sea el workflow por token (evita doble deploy).

El workflow está diseñado para **no bloquear nunca**: si `RAILWAY_TOKEN` aún no existe, el job
termina en verde con un aviso (no rompe CI ni el auto-deploy nativo).

## Verificación

Tras un push, comprobar que el commit desplegado coincide:

```bash
curl -s https://laurent.trainingview.es/api/health | jq .commit
```

Debe devolver el SHA del último commit de `laurent`.
