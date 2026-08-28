const fs = require("node:fs");
let code = fs.readFileSync(
	"apps/web/features/planning/programming/components/programming-day-detail.tsx",
	"utf8",
);

const s1 =
	'<span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-primary)] text-sm font-black text-[color:var(--color-surface-inverse)] shadow-2xs">';
const s1full = `${s1}\n            {detail.header.dayNumber}\n          </span>`;
code = code.replace(s1full, "");

const regex = /<span\s*className=\{cn\([\s\S]*?\}\s*<\/span>/;
code = code.replace(regex, "");

fs.writeFileSync(
	"apps/web/features/planning/programming/components/programming-day-detail.tsx",
	code,
);
