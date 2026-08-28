const fs = require("node:fs");
let code = fs.readFileSync(
	"apps/web/features/planning/programming/components/programming-day-detail.tsx",
	"utf8",
);

code = code.replace(
	/className=\"shrink-0 gap-1\.5 px-2\"/g,
	'className="shrink-0 gap-1.5 px-2 ml-auto"',
);

fs.writeFileSync(
	"apps/web/features/planning/programming/components/programming-day-detail.tsx",
	code,
);
