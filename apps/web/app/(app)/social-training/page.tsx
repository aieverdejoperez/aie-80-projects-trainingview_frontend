import { FeedContainer } from '@/features/feed';

// PAGE-R023 — LA RAÍZ DE SOCIAL ES EL MURO. Figma S1 (19135:7401).
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ CAMBIA (28-08-2026)
//
// Esta ruta ha sido tres cosas en dos días, y ninguna era la que toca:
//
//   1. Un `redirect()` a la lista de GRUPOS. Pulsabas «Social» en el menú y aterrizabas
//      en una lista de clubes.
//   2. «Descubrir» (S5), que está bien pero es una acción puntual: se descubre gente y
//      clubes de vez en cuando; el muro se mira a diario.
//   3. Ahora, el MURO — que es lo que el Figma pone como pantalla principal de social y
//      lo que la navegación promete al decir «Social».
//
// El muro seguía existiendo en `/feed`, y esa ruta NO está en la navegación visible
// (`lib/nav/top-nav-config.ts` no la menciona): sólo se alcanzaba por ⌘K o desde una
// tarjeta del panel de inicio. La pantalla núcleo de todo el tablero de social estaba
// escondida detrás de un atajo de teclado.
//
// `/feed` se conserva y sigue funcionando: hay enlaces guardados y la tarjeta del panel
// de inicio apunta ahí. Las dos rutas montan el mismo contenedor.

export const metadata = {
  title: 'Social · TrainingView',
};

export default function Page() {
  return <FeedContainer />;
}
