"use client";

import { Icon } from "@/components/ui/icon";
import {
	type UserProfile,
	isProfileIncomplete,
} from "@/features/account/api/contracts";
import { useLogoutMutation } from "@/features/auth";
import type { AuthCurrentUser } from "@/features/auth/api/contracts";
import { useSeasonStore } from "@/features/planning/seasons";
import { useAuthStore } from "@/lib/auth/store";
import { useLocalizedRouter } from "@/lib/i18n/navigation";
import { ROUTES } from "@/lib/routes/gen";
import { cn } from "@/lib/utils/cn";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

interface AvatarMenuProps {
	authUser: AuthCurrentUser | null;
	profile: UserProfile | null;
	anchor: HTMLElement | null;
	onClose: () => void;
}

export function AvatarMenu({
	authUser,
	profile,
	anchor,
	onClose,
}: AvatarMenuProps) {
	const router = useLocalizedRouter();
	const queryClient = useQueryClient();
	const logout = useAuthStore((s) => s.logout);
	// TV-142: notifica al backend para revocar el refresh-token. Es idempotente:
	// si la red falla o el token ya estaba revocado, igualmente continuamos con el
	// server-route /logout que borra la cookie y redirige a /?logout=1.
	const logoutMutation = useLogoutMutation();
	const menuRef = useRef<HTMLDivElement>(null);
	const [pos, setPos] = useState({ top: 0, left: 0 });
	const [isPwa, setIsPwa] = useState(false);
	const [pushEnabled, setPushEnabled] = useState(false);

	const displayName =
		authUser?.username?.trim() ||
		authUser?.email?.trim() ||
		authUser?.display_name?.trim() ||
		"Usuario";
	const email = authUser?.email ?? "";
	// Cuenta recién registrada: el perfil existe pero viene vacío. El nav ya cae al
	// email como nombre; el aviso hace VISIBLE que es un fallback y no su identidad.
	const profileIncomplete = isProfileIncomplete(profile);
	const initials =
		displayName
			.split(/\s+/)
			.filter(Boolean)
			.map((part) => part[0])
			.slice(0, 2)
			.join("")
			.toUpperCase() ||
		displayName.slice(0, 2).toUpperCase() ||
		"TV";

	useEffect(() => {
		if (!anchor) return;
		const rect = anchor.getBoundingClientRect();
		const isSidebar = anchor.dataset.origin === "sidebar";
		setPos(
			isSidebar
				? { top: rect.top - 8, left: rect.right + 8 }
				: { top: rect.bottom + 8, left: rect.right - 260 },
		);
	}, [anchor]);

	useEffect(() => {
		if (!anchor) return;
		function onDoc(e: MouseEvent) {
			const target = e.target as Node | null;
			if (
				target &&
				!menuRef.current?.contains(target) &&
				!anchor?.contains(target)
			) {
				onClose();
			}
		}
		function onEsc(e: KeyboardEvent) {
			if (e.key === "Escape") onClose();
		}
		document.addEventListener("mousedown", onDoc);
		document.addEventListener("keydown", onEsc);
		return () => {
			document.removeEventListener("mousedown", onDoc);
			document.removeEventListener("keydown", onEsc);
		};
	}, [anchor, onClose]);

	useEffect(() => {
		if (typeof window !== "undefined") {
			setIsPwa(
				window.matchMedia("(display-mode: standalone)").matches ||
					// biome-ignore lint/suspicious/noExplicitAny: iOS PWA detection
					(window.navigator as any).standalone === true,
			);
			if ("Notification" in window) {
				setPushEnabled(Notification.permission === "granted");
			}
		}
	}, []);

	async function togglePush() {
		if (!("Notification" in window)) {
			alert("Este navegador no soporta notificaciones Push.");
			return;
		}

		if (pushEnabled) {
			setPushEnabled(false);
			alert("Notificaciones desactivadas para pruebas locales.");
		} else {
			const perm = await Notification.requestPermission();
			if (perm === "granted") {
				setPushEnabled(true);
				new Notification("¡Push activado!", {
					body: "Ahora recibirás notificaciones Push en este dispositivo.",
					icon: "/icon-192x192.png",
				});
			} else {
				alert("Permiso denegado por el navegador.");
			}
		}
	}

	function go(route: string) {
		router.push(route);
		onClose();
	}

	async function handleLogout() {
		onClose();
		// Mejor esfuerzo de revoke: ignoramos el error porque el server-route
		// /logout sigue borrando la cookie y redirigiendo a la landing pase lo
		// que pase. La sesión queda muerta cliente-side sí o sí.
		try {
			await logoutMutation.mutateAsync();
		} catch {
			// idempotente — sigue al cleanup local + redirect
		}
		useSeasonStore.getState().clearSeasonSession();
		queryClient.clear();
		logout();
		window.location.href = "/logout";
	}

	if (!anchor) return null;

	return (
		<div
			ref={menuRef}
			role="dialog"
			aria-label="Menú de usuario"
			className={cn(
				"fixed z-[120] w-[260px] overflow-hidden rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-2xl",
			)}
			style={{ top: pos.top, left: pos.left }}
			data-component-id="CMP-R06-FLOAT-AvatarMenu"
		>
			<div className="flex items-center gap-3 border-b border-[color:var(--color-border)] p-4">
				<div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-[image:linear-gradient(135deg,var(--color-primary),var(--color-primary-deep))] text-md font-bold text-white">
					{profile?.avatar_url ? (
						<img
							src={profile.avatar_url}
							alt={displayName}
							className="h-full w-full rounded-full object-cover"
						/>
					) : (
						initials
					)}
				</div>
				<div className="flex min-w-0 flex-col gap-0.5">
					<div className="truncate text-base font-semibold text-[color:var(--color-text-strong)]">
						{displayName}
					</div>
					<div className="truncate text-xs text-[color:var(--color-text-faint)]">
						{email}
					</div>
				</div>
			</div>
			{profileIncomplete && (
				<button
					type="button"
					onClick={() => go(ROUTES.app.settings.profile())}
					className="flex w-full items-center gap-2 border-b border-[color:var(--color-border)] bg-[color:var(--color-primary-soft)] px-4 py-2.5 text-left text-xs font-semibold text-[color:var(--color-text-strong)] transition hover:opacity-90"
				>
					<Icon name="profile" size={14} />
					<span>Completa tu perfil</span>
				</button>
			)}
			<ul className="p-1.5">
				<MenuRow
					icon="profile"
					label="Ver mi perfil"
					onClick={() => go(ROUTES.app.settings.profile())}
				/>
				{authUser ? (
					<MenuRow
						icon="users"
						label="Mis conexiones"
						onClick={() => go(ROUTES.app.relationships())}
					/>
				) : null}
				{/* Bandeja de invitaciones recibidas. Es transversal (no cuelga de ninguna
            temporada) y hasta ahora no existía: se podía invitar desde tres sitios del
            producto y no había dónde aceptar. Aquí, junto a «Mis conexiones», porque las
            dos contestan lo mismo —con quién trabajo— en tiempos distintos. */}
				<MenuRow
					icon="mail"
					label="Invitaciones"
					onClick={() => go(ROUTES.app.invitations())}
				/>
				<MenuRow
					icon="cog"
					label="Configuración"
					onClick={() => go(ROUTES.app.settings.profile())}
				/>
				<MenuRow
					icon="switch"
					label="Cambiar contexto"
					onClick={() => go(ROUTES.app.settings.subscription())}
				/>
				<MenuRow
					icon="help"
					label="Centro de ayuda"
					onClick={() => go(ROUTES.landing.support())}
				/>
				<li
					aria-hidden="true"
					className="mx-1.5 my-1.5 h-px bg-[color:var(--color-border)]"
				/>
				{isPwa && (
					<MenuRow
						icon="bell"
						label={
							pushEnabled ? "Desactivar Push (Test)" : "Activar Push (Test)"
						}
						onClick={togglePush}
					/>
				)}
				<MenuRow
					icon="logout"
					label="Cerrar sesión"
					onClick={handleLogout}
					danger
				/>
			</ul>
		</div>
	);
}

function MenuRow({
	icon,
	label,
	onClick,
	danger,
}: {
	icon: string;
	label: string;
	onClick: () => void;
	danger?: boolean;
}) {
	return (
		<li>
			<button
				type="button"
				onClick={onClick}
				className={cn(
					"flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm transition",
					danger
						? "text-[color:var(--color-danger)] hover:bg-[rgb(255,235,235)]"
						: "text-[color:var(--color-text)] hover:bg-[color:var(--color-surface-muted)]",
				)}
			>
				<Icon name={icon} size={15} />
				<span>{label}</span>
			</button>
		</li>
	);
}
