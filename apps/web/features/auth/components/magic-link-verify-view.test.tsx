// Tests del view puro magic-link-verify (callback del magic-link de LOGIN).
// Sin red: el view es presentación pura (props in / eventos out).

import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders, screen } from "@/tests/shared/render";

import { MagicLinkVerifyView } from "./magic-link-verify-view";
import type { MagicLinkVerifyViewProps } from "./magic-link-verify-view-props";

function makeProps(
	overrides: Partial<MagicLinkVerifyViewProps> = {},
): MagicLinkVerifyViewProps {
	return {
		phase: "verifying",
		onResendClick: vi.fn(),
		...overrides,
	};
}

describe("MagicLinkVerifyView", () => {
	it("fase verifying: muestra spinner + mensaje de identificación", () => {
		renderWithProviders(
			<MagicLinkVerifyView {...makeProps({ phase: "verifying" })} />,
		);
		expect(screen.getByLabelText("Cargando")).toBeInTheDocument();
		expect(screen.getByText(/Te estamos identificando/i)).toBeInTheDocument();
		expect(
			screen.queryByRole("button", { name: /Solicitar un nuevo enlace/i }),
		).not.toBeInTheDocument();
	});

	it("fase error: muestra mensaje de link inválido/caducado + CTA pedir otro", () => {
		renderWithProviders(
			<MagicLinkVerifyView {...makeProps({ phase: "error" })} />,
		);
		expect(screen.getByRole("alert")).toHaveTextContent(
			/Enlace no válido o caducado/i,
		);
		expect(
			screen.getByRole("button", { name: /Solicitar un nuevo enlace/i }),
		).toBeInTheDocument();
	});

	it("fase error: no muestra el spinner de verificación", () => {
		renderWithProviders(
			<MagicLinkVerifyView {...makeProps({ phase: "error" })} />,
		);
		expect(screen.queryByLabelText("Cargando")).not.toBeInTheDocument();
	});

	it("fase error: llama onResendClick al pulsar el CTA", async () => {
		const user = userEvent.setup();
		const onResendClick = vi.fn();
		renderWithProviders(
			<MagicLinkVerifyView {...makeProps({ phase: "error", onResendClick })} />,
		);
		await user.click(
			screen.getByRole("button", { name: /Solicitar un nuevo enlace/i }),
		);
		expect(onResendClick).toHaveBeenCalled();
	});
});
