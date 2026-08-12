import fs from "node:fs/promises";
import path from "node:path";

const dirs = [
	"apps/web/features",
	"apps/web/components",
	"apps/web/lib",
	"apps/web/shared",
	"packages/types",
];

const replaceMap = {
	"'draft'": "'planned'",
	'"draft"': '"planned"',
	"'confirmed'": "'scheduled'",
	'"confirmed"': '"scheduled"',
	"'completed'": "'finished'",
	'"completed"': '"finished"',
};

async function walk(dir) {
	let results = [];
	try {
		const list = await fs.readdir(dir, { withFileTypes: true });
		for (const file of list) {
			const fullPath = path.join(dir, file.name);
			if (file.isDirectory()) {
				results = results.concat(await walk(fullPath));
			} else if (file.name.endsWith(".ts") || file.name.endsWith(".tsx")) {
				results.push(fullPath);
			}
		}
	} catch (e) {
		// ignore
	}
	return results;
}

async function run() {
	for (const dir of dirs) {
		const files = await walk(dir);
		for (const file of files) {
			const content = await fs.readFile(file, "utf8");
			let newContent = content;
			newContent = newContent.replace(/'draft'/g, "'planned'");
			newContent = newContent.replace(/"draft"/g, '"planned"');
			newContent = newContent.replace(/'confirmed'/g, "'scheduled'");
			newContent = newContent.replace(/"confirmed"/g, '"scheduled"');

			newContent = newContent.replace(/'completed'/g, "'finished'");
			newContent = newContent.replace(/"completed"/g, '"finished"');

			if (newContent !== content) {
				await fs.writeFile(file, newContent, "utf8");
				console.log(`Updated ${file}`);
			}
		}
	}
}
run();
