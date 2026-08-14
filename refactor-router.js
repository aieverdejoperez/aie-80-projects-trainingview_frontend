const fs = require('fs');
const path = require('path');

function walk(dir, callback) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
        const fullPath = path.join(dir, file);
        if (fs.statSync(fullPath).isDirectory()) {
            if (!fullPath.includes('node_modules') && !fullPath.includes('.next')) {
                walk(fullPath, callback);
            }
        } else if (fullPath.endsWith('.tsx') || fullPath.endsWith('.ts')) {
            callback(fullPath);
        }
    }
}

let count = 0;
walk('c:/repos/trainingview.es/frontend/apps/web', (filePath) => {
    let content = fs.readFileSync(filePath, 'utf8');
    
    // Check if it imports useRouter from next/navigation
    if (!content.includes('next/navigation')) return;
    
    const importRegex = /import\s+\{([^}]+)\}\s+from\s+['"]next\/navigation['"];?/;
    const match = content.match(importRegex);
    
    if (match) {
        const imports = match[1].split(',').map(s => s.trim()).filter(Boolean);
        if (imports.includes('useRouter')) {
            // Remove useRouter
            const newImports = imports.filter(i => i !== 'useRouter');
            
            let replacement = '';
            // If we already import useLocalizedRouter elsewhere, don't add it again
            const hasLocalized = content.includes('useLocalizedRouter');
            const localizedImportStr = hasLocalized ? '' : `import { useLocalizedRouter } from '@/lib/i18n/navigation';`;

            if (newImports.length > 0) {
                replacement = `import { ${newImports.join(', ')} } from 'next/navigation';\n${localizedImportStr}`;
            } else {
                replacement = localizedImportStr;
            }
            
            content = content.replace(match[0], replacement);
            
            // Replace useRouter() with useLocalizedRouter()
            content = content.replace(/\buseRouter\(/g, 'useLocalizedRouter(');
            
            fs.writeFileSync(filePath, content, 'utf8');
            console.log(`Updated ${filePath}`);
            count++;
        }
    }
});

console.log(`Total files updated: ${count}`);
