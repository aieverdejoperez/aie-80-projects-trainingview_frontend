export async function register() {
	if (
		process.env.NEXT_RUNTIME === "nodejs" &&
		process.env.NEXT_PUBLIC_MOCK_API === "true"
	) {
		const { server } = await import("./lib/api/mocks/server");
		server.listen({ onUnhandledRequest: "bypass" });
	}
}
