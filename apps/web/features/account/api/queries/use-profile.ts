export function useMarkPwaInstallPromptMutation() {
	return useMutation({
		mutationFn: () =>
			import("../contracts").then((m) => m.markPwaInstallPrompt()),
	});
}
