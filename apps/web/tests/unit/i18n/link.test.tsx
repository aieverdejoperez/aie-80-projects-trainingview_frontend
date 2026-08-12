import { Link } from "@/lib/i18n/link";
import { LocaleProvider } from "@/lib/i18n/provider";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

// El locale se deriva del pathname (usePathname). Simulamos estar en /es/...
vi.mock("next/navigation", () => ({
	usePathname: () => "/es/auth/login",
	useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

function renderInLocale(node: React.ReactNode) {
	return render(<LocaleProvider>{node}</LocaleProvider>);
}

describe("Link localizado", () => {
	it("antepone el locale activo a un href interno", () => {
		renderInLocale(<Link href="/auth/sign-up">Registro</Link>);
		expect(screen.getByText("Registro").closest("a")).toHaveAttribute(
			"href",
			"/es/auth/sign-up",
		);
	});

	it("localiza la raíz a /<locale>", () => {
		renderInLocale(<Link href="/">Inicio</Link>);
		expect(screen.getByText("Inicio").closest("a")).toHaveAttribute(
			"href",
			"/es",
		);
	});

	it("no toca enlaces externos", () => {
		renderInLocale(<Link href="https://stripe.com">Externo</Link>);
		expect(screen.getByText("Externo").closest("a")).toHaveAttribute(
			"href",
			"https://stripe.com",
		);
	});

	it("no toca anclas ni protocolos especiales", () => {
		renderInLocale(<Link href="#seccion">Ancla</Link>);
		expect(screen.getByText("Ancla").closest("a")).toHaveAttribute(
			"href",
			"#seccion",
		);
	});

	it("localiza el pathname de un href objeto, preservando query", () => {
		renderInLocale(
			<Link href={{ pathname: "/season", query: { tab: "hoy" } }}>Plan</Link>,
		);
		const href = screen.getByText("Plan").closest("a")?.getAttribute("href");
		expect(href).toContain("/es/season");
		expect(href).toContain("tab=hoy");
	});
});
