const fs = require("node:fs");
const oldContent = fs.readFileSync("old_dashboard.ts", "utf8");
const newContent = fs.readFileSync(
	"apps/web/features/home/api/contracts/dashboard.contract.ts",
	"utf8",
);

// We want to combine the schemas from old_dashboard with the Backend schemas and mapper from newContent.
// The split point in old_dashboard is right before 'export async function getHomeDashboard()'.
const oldSchemas = oldContent.substring(
	0,
	oldContent.indexOf("export async function getHomeDashboard()"),
);

// The split point in newContent is at '// ─── Esquemas para el DTO real del Backend'
const newBackend = newContent.substring(
	newContent.indexOf("// ─── Esquemas para el DTO real del Backend"),
);

// Now we just need to fix mapBackendHomeDashboardDtoToResponse in newBackend
const fixedBackend = newBackend.replace(
	"    achievements: [],\n    devices,\n    // ── Campos legacy",
	"    achievements: [],\n    devices,\n    season: null,\n    performance: null,\n    coachAthletes: null,\n    business: null,\n    nextEvent: null,\n    community: null,\n    devicesSyncLabel: undefined,\n    // ── Campos legacy",
);

fs.writeFileSync(
	"apps/web/features/home/api/contracts/dashboard.contract.ts",
	oldSchemas + fixedBackend,
);
console.log("Merged successfully!");
