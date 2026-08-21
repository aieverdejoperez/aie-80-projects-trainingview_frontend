import { execSync } from 'child_process';
import path from 'path';

// Umbral: Si hay commits en código que son X días más nuevos que el ROADMAP, saltará la alerta.
const DRIFT_THRESHOLD_DAYS = 14; 

function runGitCommand(repoPath, args) {
    try {
        return execSync(`git ${args}`, { cwd: repoPath, encoding: 'utf-8' }).trim();
    } catch (e) {
        // Ignoramos silenciosamente si la ruta no existe o falla (útil si algún repo no está clonado)
        return null;
    }
}

function getLastCommitDate(repoPath, paths) {
    const pathsStr = paths.join(' ');
    const dateStr = runGitCommand(repoPath, `log -1 --format=%cI -- ${pathsStr}`);
    if (!dateStr) return null;
    return new Date(dateStr);
}

console.log("🔍 Auditando deriva (Drift) entre código y ROADMAP...");

const rootDir = path.resolve(process.cwd(), '../');
const handbookRepo = path.join(rootDir, 'handbook');
const frontendRepo = path.join(rootDir, 'frontend');
const backendRepo = path.join(rootDir, 'backend');

const lastRoadmapDate = getLastCommitDate(handbookRepo, ['ROADMAP.md', 'PROJECT_CHARTER.md']);

const feDate = getLastCommitDate(frontendRepo, ['apps/web/features', 'apps/back-office/features', 'apps/siku-service']);
const beDate = getLastCommitDate(backendRepo, ['src/Modules']);

let lastCodeDate = null;
if (feDate && beDate) {
    lastCodeDate = new Date(Math.max(feDate.getTime(), beDate.getTime()));
} else if (feDate) {
    lastCodeDate = feDate;
} else if (beDate) {
    lastCodeDate = beDate;
}

if (!lastRoadmapDate) {
    console.warn("⚠️ No se pudo determinar la fecha del último cambio en ROADMAP.md (puede que el repo handbook no esté disponible).");
    process.exit(0);
}
if (!lastCodeDate) {
    console.warn("⚠️ No se pudo determinar la fecha del último cambio en el código.");
    process.exit(0);
}

console.log(`- Última actualización del ROADMAP: ${lastRoadmapDate.toISOString().split('T')[0]}`);
console.log(`- Última actualización de Módulos (Código): ${lastCodeDate.toISOString().split('T')[0]}`);

const diffTime = lastCodeDate.getTime() - lastRoadmapDate.getTime();
const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

if (diffDays > DRIFT_THRESHOLD_DAYS) {
    console.log(`\n⚠️ DRIFT DETECTADO: El código principal está ${diffDays} días por delante de la documentación.`);
    console.log(`🤖 Auto-sanación activada: Lanzando el agente Product Knowledge Manager para actualizar el ROADMAP...`);
    try {
        execSync('npm run sync:roadmap', { stdio: 'inherit' });
        console.log(`\n✅ ROADMAP actualizado automáticamente. Todo correcto.`);
        process.exit(0);
    } catch (error) {
        console.error(`\n❌ Error durante la actualización automática con IA.`, error.message);
        process.exit(1);
    }
} else {
    console.log(`\n✅ Todo correcto. El ROADMAP está alineado con el código (Diferencia: ${Math.max(0, diffDays)} días).`);
    process.exit(0);
}
