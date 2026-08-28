// GUARD: la sintaxis de clase de Tailwind no puede acabar dentro de un atributo SVG.
//
// En `className`, un valor arbitrario se escribe con corchetes y SIEMPRE colgando de una
// utilidad: `text-[color:var(--color-label)]`, `bg-[color:var(--color-surface)]`. Tailwind
// lee esos corchetes en build y genera la regla CSS.
//
// Un atributo SVG (`fill`, `stroke`, `stopColor`…) no pasa por Tailwind: su valor va tal
// cual al DOM y tiene que ser un valor CSS válido — `fill="var(--color-stream-speed)"`.
// Si le pegas la sintaxis de clase (`fill="[color:var(--color-stream-speed)]"`) el
// navegador no reconoce el valor, descarta el atributo y pinta con el inicial: negro para
// `fill`, nada para `stroke`. La curva sigue ahí, pero con el color equivocado.
//
// Pasó de verdad: el merge directo `9e77fa72` (`feature/laurent-ui-integration`) entró sin
// PR —y por tanto sin CI— con 39 valores así en la pestaña Gráfica del detalle de sesión.
// Los tres streams (velocidad, FC, potencia) y el comparador de vueltas se pintaron negros
// en beta. Ningún guard lo vio: no es un hexadecimal literal (B7 no aplica) ni una clase
// inexistente (Tailwind no se queja de lo que no le llega). Es una cadena cualquiera
// dentro de un atributo, y solo el navegador sabía que no valía nada.
//
// Qué prohíbe, en CUALQUIER archivo de `apps/web`: una cadena literal que EMPIEZA por `[`
// y consume una custom property — `'[color:var(--x)]'`, `'[var(--x)]'`, `'[--x]'`.
//
// Por qué basta con mirar el arranque de la cadena: en `className` los corchetes nunca van
// al principio, siempre detrás de la utilidad (`text-`, `bg-`, `border-`, `fill-`). Una
// cadena que ABRE con `[` y dentro lleva `var(--…)` o `--…` no es una clase que Tailwind
// vaya a compilar: es sintaxis de clase suelta, y esté donde esté no pinta nada.
//
// Único falso positivo posible: la propiedad arbitraria de Tailwind que DECLARA una
// variable como clase suelta (`className="[--mi-var:red]"`). Hoy no se usa en `apps/web`
// —ver el tercer test, que barre el árbol entero— y su alternativa es declararla en
// `app/theme.css`, que es donde viven los tokens. Si algún día hiciera falta de verdad,
// se afina el patrón; mientras tanto, prohibirla sale gratis.
//
// Cómo se tiñe una curva hoy: token declarado en `app/theme.css` y consumido con
// `var(--token)` directo en el atributo. Si el token no existe, `var()` tampoco pinta —
// comprobar SIEMPRE que está declarado, no solo que la sintaxis es correcta.

import { readFileSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

/** Raíz de la app: este archivo vive en `apps/web/shared/design/`. */
const APP_ROOT = join(__dirname, "..", "..");

/** Directorios sin código de producto: dependencias y salidas de build. */
const SKIPPED_DIRS = new Set([
	"node_modules",
	".next",
	".turbo",
	".vercel",
	"coverage",
	"dist",
	"out",
	"storybook-static",
]);

/** Todo lo que puede llevar JSX o CSS dentro, más los docs que enseñan a escribirlo. */
const SCANNED_EXTENSIONS = /\.(?:tsx?|jsx?|mjs|cjs|css|s[ac]ss|html|md)$/;

/**
 * Cadena literal (comilla simple, doble o backtick) que ABRE con `[` y acto seguido
 * consume una custom property, con prefijo de propiedad (`[color:var(--x)]`) o sin él
 * (`[var(--x)]`, `[--x]`). No matchea el uso legítimo en `className`, donde el corchete
 * va detrás de la utilidad y por tanto nunca pegado a la comilla.
 */
const TAILWIND_SYNTAX_IN_RAW_VALUE = /["'`]\[(?:[a-z-]+:)?(?:var\(\s*--|--)/i;

function sourceFiles(dir: string): string[] {
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const full = join(dir, entry.name);
		if (entry.isDirectory())
			return SKIPPED_DIRS.has(entry.name) ? [] : sourceFiles(full);
		return SCANNED_EXTENSIONS.test(entry.name) ? [full] : [];
	});
}

describe("apps/web no cuela sintaxis de clase Tailwind en atributos SVG", () => {
	it("ningún archivo escribe una custom property con corchetes de clase como valor suelto", () => {
		const offenders = sourceFiles(APP_ROOT)
			// Este propio archivo escribe el patrón para poder prohibirlo.
			.filter((file) => file !== __filename)
			.filter((file) =>
				TAILWIND_SYNTAX_IN_RAW_VALUE.test(readFileSync(file, "utf8")),
			)
			.map((file) => relative(APP_ROOT, file).split(sep).join("/"));

		expect(offenders).toEqual([]);
	});

	it("el guard sí detecta el patrón que rompió la gráfica, en sus tres formas", () => {
		// Atributo SVG con la sintaxis de clase pegada: lo que entró en `9e77fa72`.
		expect(
			TAILWIND_SYNTAX_IN_RAW_VALUE.test(
				'fill="[color:var(--color-stream-speed)]"',
			),
		).toBe(true);
		expect(
			TAILWIND_SYNTAX_IN_RAW_VALUE.test('stroke="[color:var(--color-label)]"'),
		).toBe(true);
		// La misma cadena dentro de una expresión JSX (el ternario de los marcadores de vuelta).
		expect(
			TAILWIND_SYNTAX_IN_RAW_VALUE.test("? '[color:var(--color-stream-hr)]'"),
		).toBe(true);
		// Sin prefijo de propiedad, que es la otra forma de escribirlo mal.
		expect(
			TAILWIND_SYNTAX_IN_RAW_VALUE.test('fill="[var(--color-stream-power)]"'),
		).toBe(true);
		expect(
			TAILWIND_SYNTAX_IN_RAW_VALUE.test('fill="[--color-stream-power]"'),
		).toBe(true);
		expect(
			TAILWIND_SYNTAX_IN_RAW_VALUE.test(
				'<stop stopColor="[color:var(--color-primary)]" />',
			),
		).toBe(true);
	});

	it("no molesta al uso legítimo: className con corchetes, y atributos ya correctos", () => {
		// Valor arbitrario colgando de una utilidad: así SÍ se escribe, y Tailwind lo compila.
		expect(
			TAILWIND_SYNTAX_IN_RAW_VALUE.test(
				'className="text-[color:var(--color-label)]"',
			),
		).toBe(false);
		expect(
			TAILWIND_SYNTAX_IN_RAW_VALUE.test(
				'className="border-[color:var(--color-border-soft)]"',
			),
		).toBe(false);
		// Atributo SVG con el valor CSS directo: la forma correcta, la que deja este arreglo.
		expect(
			TAILWIND_SYNTAX_IN_RAW_VALUE.test('fill="var(--color-stream-speed)"'),
		).toBe(false);
		expect(
			TAILWIND_SYNTAX_IN_RAW_VALUE.test("stroke={'var(--color-surface)'}"),
		).toBe(false);
		// Otros corchetes al principio de cadena que no tienen nada que ver (selectores).
		expect(
			TAILWIND_SYNTAX_IN_RAW_VALUE.test(
				"document.querySelector('[data-active=true]')",
			),
		).toBe(false);
		expect(
			TAILWIND_SYNTAX_IN_RAW_VALUE.test("className='[&_svg]:size-4'"),
		).toBe(false);
	});

	it("barre de verdad la app entera, no un rincón", () => {
		const files = sourceFiles(APP_ROOT);
		// Si alguien rompe el walker (una ruta mal montada, un skip de más), esto lo caza
		// antes de que el guard pase en verde por no estar mirando nada.
		expect(files.length).toBeGreaterThan(500);
		expect(files.some((f) => f.endsWith(join("app", "theme.css")))).toBe(true);
		expect(
			files.some((f) =>
				f.endsWith(
					join("session-detail-tabs", "session-detail-grafica-tab.tsx"),
				),
			),
		).toBe(true);
		expect(
			files.some((f) =>
				f.includes(join("features", "planning", "programming")),
			),
		).toBe(true);
	});
});
