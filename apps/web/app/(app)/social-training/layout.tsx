import type { ReactNode } from "react";

// Contenedor de toda la sección Social.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ UN LAYOUT Y NO CINCO PARCHES
//
// Las cinco sub-pantallas —grupos, retos, rutas, quedadas y gamificación— y el índice
// renderizaban su contenedor A PELO: `return <ChallengesContainer />` y nada más. Sin
// ancho máximo y sin margen, así que el título pegaba al borde izquierdo de la ventana y
// las tarjetas se estiraban hasta 1.400 px en una pantalla ancha, cada pantalla con una
// medida distinta de la de al lado.
//
// Un layout de segmento lo arregla en UN sitio y, sobre todo, hace que todas midan igual:
// si esto viviera en cada página, la sexta que alguien añada volvería a nacer sin él —que
// es exactamente lo que pasó con estas cinco.
//
// El ancho: 1.100 px es lo que mide el marco del Figma de social (S1, S5 y S7 son los tres
// de 1108). No es un número elegido a ojo.
//
// El `pb-24` deja sitio al botón flotante y a la barra inferior del móvil, que si no tapan
// la última tarjeta de la lista.

export default function SocialTrainingLayout({
	children,
}: { children: ReactNode }) {
	return <div className="mx-auto w-full max-w-[1100px] pb-24">{children}</div>;
}
