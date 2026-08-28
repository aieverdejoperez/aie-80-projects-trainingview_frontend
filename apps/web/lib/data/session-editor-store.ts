"use client";

// SIKU Session Editor — Zustand store.
// Estado en cliente: draft + chat + UI flags. La integración real con backend
// se hace via lib/api/contracts/r012-siku.contract.ts (opcional, post-MSW).

import type { TopologicalZone } from "@/features/performance/api/contracts/physiological-profile.contract";
import { parseSession, renderSession, validateSession } from "@tv/notation";
import { create } from "zustand";
import { emptyDraft } from "./session-editor-mocks";
import type {
	BlockKind,
	ChatMessage,
	EditorTab,
	GeneratedSessionBlock,
	SessionBlock,
	SessionDraft,
	V6ExerciseNode,
} from "./session-editor-types";
import {
	bridgeNotationToV6,
	bridgeV6ToNotation,
} from "./session-notation-bridge";
import {
	type VolumeFamily,
	computeTotalAmount,
	computeTotalMeters,
	unitFamilyOf,
} from "./session-volume";

interface SessionEditorState {
	draft: SessionDraft;
	activeTab: EditorTab;
	/** Nodo V6 seleccionado por click en el editor (sincronizado con el chat SIKU). */
	selectedNodeId: { blockId: string; nodeId: string } | null;
	/** UI flags for panels */
	isChatOpen: boolean;
	isLibraryOpen: boolean;
	/** Zonas calculadas del atleta, para auto-asignación de intensidad */
	topologicalBands: TopologicalZone[];
	setTopologicalBands: (bands: TopologicalZone[]) => void;
	toggleChat: () => void;
	toggleLibrary: () => void;
	/** Cambia el tab activo, sin perder el resto del estado. */
	setActiveTab: (t: EditorTab) => void;
	/** Mutaciones del header. */
	setAthlete: (id: string) => void;
	setSeason: (id: string) => void;
	setDate: (iso: string) => void;
	setTime: (hhmm: string) => void;
	/** Sport profile bar. */
	setSport: (id: string) => void;
	setSpecificSport: (id: string) => void;
	setIntensityProfile: (id: string) => void;
	setMaterialProfile: (id: string) => void;
	setRawText: (text: string) => void;
	applyNotationText: () => void;
	syncTextFromBlocks: () => void;
	/** Bloques. */
	toggleBlockExpanded: (id: string) => void;
	toggleBlockSelected: (id: string) => void;
	toggleAllSelected: (force?: boolean) => void;
	/** Añade un bloque vacío del tipo elegido, al final de la sesión. */
	addBlock: (kind: BlockKind) => void;
	/** Renombra un bloque. El título nace del tipo (`BLOCK_KIND_LABEL`) pero no hay por qué
	 *  quedarse ahí — "Serie repetida" no dice nada de qué serie es. */
	renameBlock: (id: string, label: string) => void;
	/** Cambia el TIPO del bloque (Calentamiento/Bloque principal/…) — antes solo se elegía
	 *  al crearlo y no había forma de corregirlo. Si el label seguía siendo el por defecto
	 *  del tipo viejo, se actualiza al del nuevo; un label ya personalizado se respeta. */
	changeBlockKind: (id: string, kind: BlockKind) => void;
	removeBlock: (id: string) => void;
	moveBlock: (id: string, dir: -1 | 1) => void;
	duplicateBlock: (id: string) => void;
	resetBlocks: () => void;
	/** Edición granular de un nodo del árbol V6 (zona, volumen, descanso, etc). */
	updateNodeField: (
		blockId: string,
		nodeId: string,
		patch: Partial<V6ExerciseNode>,
	) => void;
	/**
	 * Inserta un nodo nuevo. `parentNodeId: null` lo añade a la raíz del bloque; si no,
	 * lo cuelga como último hijo del nodo con ese id (a cualquier profundidad).
	 */
	addNode: (
		blockId: string,
		parentNodeId: string | null,
		node: Omit<V6ExerciseNode, "id" | "level">,
	) => void;
	/** Borra un nodo (y su subárbol) a cualquier profundidad. */
	removeNode: (blockId: string, nodeId: string) => void;
	/** Clona un nodo y su subárbol, insertando la copia justo detrás del original. */
	duplicateNode: (blockId: string, nodeId: string) => void;
	/** Intercambia un nodo con su hermano anterior/siguiente, a cualquier profundidad. */
	moveNode: (blockId: string, nodeId: string, dir: -1 | 1) => void;
	/** Marca un nodo como seleccionado (click en editor o tool `session.select_node` de SIKU). */
	setSelectedNode: (blockId: string, nodeId: string) => void;
	clearSelectedNode: () => void;
	/** Sustituye TODOS los bloques por los generados/refinados por SIKU (tras confirmación del usuario). */
	applyGeneratedBlocks: (blocks: GeneratedSessionBlock[]) => void;
	/** Chat. */
	sendUserMessage: (text: string) => void;
	receiveSikuMessage: (text: string) => void;
	/**
	 * Vuelca en el editor el recurso que devuelve el backend (detalle, alta o
	 * respuesta entera del PATCH). Sustituye el draft: el servidor manda.
	 */
	hydrate: (session: SessionDraft) => void;
	reset: () => void;
}

function nowHHmm(): string {
	const d = new Date();
	return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function withDirty<S extends SessionEditorState>(
	s: S,
	patch: Partial<SessionDraft>,
): S {
	return { ...s, draft: { ...s.draft, ...patch, dirty: true } };
}

/** Nombre por defecto de un bloque recién creado, por tipo. */
/**
 * Contador monótono de ids. `addBlock` derivaba el id de `blocks.length + 1`, así que en
 * cuanto borrabas un bloque y creabas otro del mismo tipo salía un id REPETIDO: React
 * empareja por key, y dos tarjetas con la misma key comparten estado — editas una y se
 * mueve la otra. Un contador que sólo sube no puede chocar aunque se borre en medio.
 */
/** Clon profundo de un nodo y de todo lo que cuelga de él, con ids nuevos. */
function cloneNode(node: V6ExerciseNode): V6ExerciseNode {
	return {
		...node,
		id: nextId("n"),
		material: node.material ? [...node.material] : undefined,
		rest: node.rest ? { ...node.rest } : undefined,
		children: node.children?.map(cloneNode),
	};
}

let idSeq = 0;
function nextId(prefix: string): string {
	idSeq += 1;
	return `${prefix}-${idSeq}`;
}

/** `V6Level` es 1..5: un nodo insertado más allá del nivel 5 se queda en 5. */
function clampLevel(n: number): V6ExerciseNode["level"] {
	return Math.min(Math.max(n, 1), 5) as V6ExerciseNode["level"];
}

const BLOCK_KIND_LABEL: Record<BlockKind, string> = {
	warmup: "Calentamiento",
	mainset: "Bloque principal",
	block: "Serie repetida",
	cooldown: "Vuelta a la calma",
	rest: "Descanso",
	notes: "Nota",
};

export const useSessionEditorStore = create<SessionEditorState>((set) => ({
	draft: emptyDraft(),
	// Al abrir una sesión se ve su ESTRUCTURA con el chat de SIKU ya abierto a la derecha
	// (Figma 18869:31823). Al cerrarlo se repliega a la barra de SIKU del pie de la sesión,
	// que es desde donde se vuelve a abrir.
	activeTab: "training",
	selectedNodeId: null,
	isChatOpen: true,
	isLibraryOpen: false,
	topologicalBands: [],

	setTopologicalBands: (bands) => set({ topologicalBands: bands }),

	toggleChat: () =>
		set((s) => ({
			isChatOpen: !s.isChatOpen,
			isLibraryOpen: !s.isChatOpen ? false : s.isLibraryOpen,
		})),
	toggleLibrary: () =>
		set((s) => ({
			isLibraryOpen: !s.isLibraryOpen,
			isChatOpen: !s.isLibraryOpen ? false : s.isChatOpen,
		})),

	setActiveTab: (t) => set({ activeTab: t }),
	applyNotationText: () =>
		set((s) => {
			if (s.draft.rawText && s.draft.rawText.trim() !== "") {
				try {
					const parsed = parseSession(s.draft.rawText);
					const blocks = bridgeNotationToV6(parsed);
					const issues = validateSession(parsed);
					return {
						draft: {
							...s.draft,
							blocks,
							validationIssues: issues,
							dirty: true,
						},
					};
				} catch (e) {
					console.error("Error parsing notation:", e);
				}
			}
			return { draft: { ...s.draft, validationIssues: [] } };
		}),
	syncTextFromBlocks: () =>
		set((s) => {
			try {
				const ast = bridgeV6ToNotation(s.draft.blocks);
				const text = renderSession(ast);
				return { draft: { ...s.draft, rawText: text, dirty: true } };
			} catch (e) {
				console.error("Error generating text:", e);
				return {};
			}
		}),

	setAthlete: (athleteId) => set((s) => withDirty(s, { athleteId })),
	setSeason: (seasonId) => set((s) => withDirty(s, { seasonId })),
	setDate: (date) => set((s) => withDirty(s, { date })),
	setTime: (time) => set((s) => withDirty(s, { time })),

	setSport: (sportId) =>
		set((s) =>
			withDirty(s, {
				sportId: sportId as SessionDraft["sportId"],
				specificSportId: undefined,
			}),
		),
	setSpecificSport: (specificSportId) =>
		set((s) => withDirty(s, { specificSportId })),
	setIntensityProfile: (intensityProfileId) =>
		set((s) => withDirty(s, { intensityProfileId })),
	setMaterialProfile: (materialProfileId) =>
		set((s) => withDirty(s, { materialProfileId })),
	setRawText: (rawText) => set((s) => withDirty(s, { rawText })),

	toggleBlockExpanded: (id) =>
		set((s) => ({
			...s,
			draft: {
				...s.draft,
				blocks: s.draft.blocks.map((b) =>
					b.id === id ? { ...b, expanded: !b.expanded } : b,
				),
			},
		})),

	toggleBlockSelected: (id) =>
		set((s) => ({
			...s,
			draft: {
				...s.draft,
				blocks: s.draft.blocks.map((b) =>
					b.id === id ? { ...b, selected: !b.selected } : b,
				),
			},
		})),

	toggleAllSelected: (force) =>
		set((s) => {
			const next = force ?? !s.draft.blocks.every((b) => b.selected);
			return {
				...s,
				draft: {
					...s.draft,
					blocks: s.draft.blocks.map((b) => ({ ...b, selected: next })),
				},
			};
		}),

	// El selector de "Añadir bloque" existía en pantalla pero NO añadía nada: sus seis
	// botones solo cerraban el desplegable, porque esta acción no existía. Un bloque nuevo
	// nace VACÍO y desplegado: sin inventarle series ni distancias que el entrenador no ha
	// escrito, y abierto porque lo siguiente que va a hacer es rellenarlo.
	addBlock: (kind) =>
		set((s) =>
			withDirty(s, {
				blocks: [
					...s.draft.blocks,
					{
						id: nextId(`b-${kind}`),
						kind,
						label: BLOCK_KIND_LABEL[kind],
						nodes: [],
						expanded: true,
						selected: false,
					},
				],
			}),
		),

	renameBlock: (id, label) =>
		set((s) =>
			withDirty(s, {
				blocks: s.draft.blocks.map((b) => (b.id === id ? { ...b, label } : b)),
			}),
		),

	changeBlockKind: (id, kind) =>
		set((s) =>
			withDirty(s, {
				blocks: s.draft.blocks.map((b) => {
					if (b.id !== id) return b;
					const labelEraElPorDefecto = b.label === BLOCK_KIND_LABEL[b.kind];
					return {
						...b,
						kind,
						label: labelEraElPorDefecto ? BLOCK_KIND_LABEL[kind] : b.label,
					};
				}),
			}),
		),

	removeBlock: (id) =>
		set((s) =>
			withDirty(s, { blocks: s.draft.blocks.filter((b) => b.id !== id) }),
		),

	moveBlock: (id, dir) =>
		set((s) => {
			const idx = s.draft.blocks.findIndex((b) => b.id === id);
			if (idx === -1) return s;
			const target = idx + dir;
			if (target < 0 || target >= s.draft.blocks.length) return s;
			const blocks: SessionBlock[] = [...s.draft.blocks];
			const tmp = blocks[idx];
			const swap = blocks[target];
			if (!tmp || !swap) return s;
			blocks[idx] = swap;
			blocks[target] = tmp;
			return withDirty(s, { blocks });
		}),

	duplicateBlock: (id) =>
		set((s) => {
			const idx = s.draft.blocks.findIndex((b) => b.id === id);
			if (idx === -1) return s;
			const original = s.draft.blocks[idx];
			if (!original) return s;
			// COPIA PROFUNDA del árbol. El spread superficial dejaba al clon apuntando al MISMO
			// array `nodes` que el original: editar una zona en la copia la cambiaba también en
			// el bloque de arriba, y borrar la copia se llevaba los nodos de los dos. Es el
			// fallo más caro de "Duplicar", porque no se nota hasta que ya has escrito encima.
			const clone: SessionBlock = {
				...original,
				id: nextId(`${original.kind}-copy`),
				selected: false,
				nodes: original.nodes?.map(cloneNode),
			};
			const blocks = [...s.draft.blocks];
			blocks.splice(idx + 1, 0, clone);
			return withDirty(s, { blocks });
		}),

	resetBlocks: () => set((s) => withDirty(s, { blocks: [] })),

	updateNodeField: (blockId, nodeId, patch) =>
		set((s) => {
			const patchNodes = (
				nodes: ReadonlyArray<V6ExerciseNode>,
			): V6ExerciseNode[] =>
				nodes.map((n) => {
					if (n.id === nodeId) return { ...n, ...patch };
					if (n.children && n.children.length > 0) {
						return { ...n, children: patchNodes(n.children) };
					}
					return n;
				});
			return withDirty(s, {
				blocks: s.draft.blocks.map((b) =>
					b.id === blockId && b.nodes
						? { ...b, nodes: patchNodes(b.nodes) }
						: b,
				),
			});
		}),

	addNode: (blockId, parentNodeId, node) =>
		set((s) => {
			// Asigna id y `level` a TODO el subárbol que llega (no solo a la raíz que se
			// inserta): el `id`/`level` que traiga `node.children` es un placeholder del
			// formulario (p. ej. el hijo `info/Nota` de un paso nuevo), nunca el real — el real
			// depende de dónde acabe colgado. `cloneNode` no vale aquí porque PRESERVA el
			// `level` de entrada (correcto al duplicar un árbol ya consistente, no al insertar
			// uno nuevo con niveles todavía sin calcular).
			const materialize = (
				n: Omit<V6ExerciseNode, "id" | "level">,
				level: V6ExerciseNode["level"],
			): V6ExerciseNode => ({
				...n,
				id: nextId("n"),
				level,
				material: n.material ? [...n.material] : undefined,
				rest: n.rest ? { ...n.rest } : undefined,
				children: n.children?.map((c) => materialize(c, clampLevel(level + 1))),
			});
			const build = (level: V6ExerciseNode["level"]): V6ExerciseNode =>
				materialize(node, level);

			// Inserta en la raíz del bloque.
			if (parentNodeId === null) {
				return withDirty(s, {
					blocks: s.draft.blocks.map((b) =>
						b.id === blockId
							? { ...b, nodes: [...(b.nodes ?? []), build(1)] }
							: b,
					),
				});
			}

			// Cuelga como último hijo del nodo `parentNodeId`, a cualquier profundidad.
			const insertUnder = (
				nodes: ReadonlyArray<V6ExerciseNode>,
				depth: number,
			): V6ExerciseNode[] =>
				nodes.map((n) => {
					if (n.id === parentNodeId) {
						return {
							...n,
							children: [...(n.children ?? []), build(clampLevel(depth + 1))],
						};
					}
					if (n.children && n.children.length > 0) {
						return { ...n, children: insertUnder(n.children, depth + 1) };
					}
					return n;
				});

			return withDirty(s, {
				blocks: s.draft.blocks.map((b) =>
					b.id === blockId && b.nodes
						? { ...b, nodes: insertUnder(b.nodes, 1) }
						: b,
				),
			});
		}),

	removeNode: (blockId, nodeId) =>
		set((s) => {
			const removeFrom = (
				nodes: ReadonlyArray<V6ExerciseNode>,
			): V6ExerciseNode[] =>
				nodes
					.filter((n) => n.id !== nodeId)
					.map((n) =>
						n.children ? { ...n, children: removeFrom(n.children) } : n,
					);
			return withDirty(s, {
				blocks: s.draft.blocks.map((b) =>
					b.id === blockId && b.nodes
						? { ...b, nodes: removeFrom(b.nodes) }
						: b,
				),
			});
		}),

	duplicateNode: (blockId, nodeId) =>
		set((s) => {
			const duplicateIn = (
				nodes: ReadonlyArray<V6ExerciseNode>,
			): V6ExerciseNode[] => {
				const idx = nodes.findIndex((n) => n.id === nodeId);
				if (idx !== -1) {
					const original = nodes[idx];
					if (!original) return [...nodes];
					const clone = cloneNode(original);
					const next = [...nodes];
					next.splice(idx + 1, 0, clone);
					return next;
				}
				return nodes.map((n) =>
					n.children ? { ...n, children: duplicateIn(n.children) } : n,
				);
			};
			return withDirty(s, {
				blocks: s.draft.blocks.map((b) =>
					b.id === blockId && b.nodes
						? { ...b, nodes: duplicateIn(b.nodes) }
						: b,
				),
			});
		}),

	moveNode: (blockId, nodeId, dir) =>
		set((s) => {
			const moveIn = (
				nodes: ReadonlyArray<V6ExerciseNode>,
			): V6ExerciseNode[] => {
				const idx = nodes.findIndex((n) => n.id === nodeId);
				if (idx !== -1) {
					const target = idx + dir;
					if (target < 0 || target >= nodes.length) return [...nodes];
					const next = [...nodes];
					const tmp = next[idx];
					const swap = next[target];
					if (!tmp || !swap) return next;
					next[idx] = swap;
					next[target] = tmp;
					return next;
				}
				return nodes.map((n) =>
					n.children ? { ...n, children: moveIn(n.children) } : n,
				);
			};
			return withDirty(s, {
				blocks: s.draft.blocks.map((b) =>
					b.id === blockId && b.nodes ? { ...b, nodes: moveIn(b.nodes) } : b,
				),
			});
		}),

	setSelectedNode: (blockId, nodeId) =>
		set({ selectedNodeId: { blockId, nodeId } }),

	clearSelectedNode: () => set({ selectedNodeId: null }),

	applyGeneratedBlocks: (blocks) =>
		set((s) =>
			withDirty(s, {
				blocks: blocks.map(
					(b): SessionBlock => ({
						...b,
						expanded: b.expanded ?? true,
						selected: b.selected ?? false,
					}),
				),
			}),
		),

	sendUserMessage: (text) =>
		set((s) => {
			const msg: ChatMessage = {
				id: `u-${Date.now()}`,
				author: "user",
				text,
				time: nowHHmm(),
			};
			const thinking: ChatMessage = {
				id: `s-${Date.now()}-thinking`,
				author: "siku",
				text: "Procesando tu solicitud…",
				time: nowHHmm(),
				status: "thinking",
			};
			return {
				...s,
				draft: {
					...s.draft,
					chat: [...s.draft.chat, msg, thinking],
					dirty: true,
				},
			};
		}),

	receiveSikuMessage: (text) =>
		set((s) => {
			const filtered = s.draft.chat.filter((m) => m.status !== "thinking");
			const msg: ChatMessage = {
				id: `s-${Date.now()}`,
				author: "siku",
				text,
				time: nowHHmm(),
			};
			return {
				...s,
				draft: { ...s.draft, chat: [...filtered, msg], dirty: true },
			};
		}),

	hydrate: (session) =>
		set((s) => ({
			...s,
			draft: {
				...session,
				// El hilo SIKU no persiste todavía en el backend (R11 · fuera de alcance):
				// el recurso llega SIEMPRE con `chat` vacío y no debe borrar la conversación
				// en curso del panel.
				chat: session.chat.length > 0 ? session.chat : s.draft.chat,
			},
			selectedNodeId: null,
		})),

	reset: () =>
		set({
			draft: emptyDraft(),
			activeTab: "training",
			isChatOpen: true,
			isLibraryOpen: false,
		}),
}));

// Selectores derivados (memoizables fuera del store).
// Pesos canónicos TV (alineados con BLM/Coggan Carga por zona).
const LOAD_PER_MIN_BY_ZONE: Record<string, number> = {
	Z1: 0.5,
	Z2: 0.85,
	Z3: 1.2,
	Z4: 1.6,
	Z5: 2.1,
};

/** Rótulo de "cuánto trabajo hay" según la familia de unidad del deporte de la sesión. */
const VOLUME_LABEL_BY_FAMILY: Record<VolumeFamily, string> = {
	distance: "Distancia",
	time: "Duración total",
	reps: "Volumen",
};

export function selectTotals(draft: SessionDraft): {
	distanceM: number;
	durationMin: number;
	blocksCount: number;
	load: number;
	/**
	 * Total de `volume` en la unidad base del deporte de la sesión (metros para
	 * natación/running/ciclismo, minutos para movilidad, repeticiones para fuerza).
	 * `distanceM` se queda tal cual para quien ya lo consume asumiendo natación; esto es
	 * lo mismo generalizado — ver `unitFamilyOf`/`computeTotalAmount` en `session-volume.ts`.
	 */
	volumeAmount: number;
	volumeFamily: VolumeFamily;
	volumeLabel: string;
} {
	const family = unitFamilyOf(draft.sportId);
	let distanceM = 0;
	let volumeAmount = 0;
	let durationMin = 0;
	let load = 0;
	for (const b of draft.blocks) {
		// La distancia se DERIVA del árbol V6 cuando existe. `distance_m` es un campo
		// guardado que envejece en cuanto se edita la estructura, y era la razón de que
		// la cabecera dijera 3.9 km mientras los bloques sumaban 3.55 km. Solo se usa
		// como respaldo para los bloques legacy que aún no tienen `nodes`.
		distanceM += b.nodes?.length
			? b.nodes.reduce((acc, node) => acc + computeTotalMeters(node), 0)
			: (b.distance_m ?? 0);
		volumeAmount += b.nodes?.length
			? b.nodes.reduce((acc, node) => acc + computeTotalAmount(node, family), 0)
			: family === "distance"
				? (b.distance_m ?? 0)
				: 0;
		const dur = b.duration_min ?? 0;
		durationMin += dur;
		if (b.intensity) load += dur * (LOAD_PER_MIN_BY_ZONE[b.intensity] ?? 1);
	}
	return {
		distanceM,
		durationMin,
		blocksCount: draft.blocks.length,
		load: Math.round(load),
		volumeAmount,
		volumeFamily: family,
		volumeLabel: VOLUME_LABEL_BY_FAMILY[family],
	};
}
