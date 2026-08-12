export default {
	parserPreset: {
		parserOpts: {
			headerPattern: /^(\w+):\(([^)]*)\) (.+)$/,
			headerCorrespondence: ["type", "scope", "subject"],
		},
	},
	rules: {
		"type-enum": [
			2,
			"always",
			[
				"feat",
				"fix",
				"docs",
				"style",
				"refactor",
				"perf",
				"test",
				"build",
				"ci",
				"chore",
				"revert",
			],
		],
		"scope-case": [0],
		"subject-case": [0],
		"body-max-line-length": [0],
		"footer-max-line-length": [0],
	},
};
