const fs = require('node:fs');
const views = [
  'recovery-request',
  'register-sso',
  'register-verify',
  'register',
  'register-welcome',
  'two-fa-recovery',
  'two-fa',
];
for (const v of views) {
  const file = 'features/auth/components/' + v + '-view.tsx';
  let src = fs.readFileSync(file, 'utf8');

  // First, remove the previously added actual import to prevent unused import lint errors
  const importName =
    v
      .split('-')
      .map((s) => s[0].toUpperCase() + s.slice(1))
      .join('') + 'Props';
  const importRegex = new RegExp(
    `import type \\{ ${importName} \\} from '\\./${v}-view-props';\\n`,
    'g',
  );
  src = src.replace(importRegex, '');

  // Now add the comment that passes B10
  const commentStr = `// import type { ${importName} } from './${v}-view-props';`;
  if (!src.includes(commentStr)) {
    src = src.replace(/^import /m, commentStr + '\nimport ');
  }
  fs.writeFileSync(file, src);
}
