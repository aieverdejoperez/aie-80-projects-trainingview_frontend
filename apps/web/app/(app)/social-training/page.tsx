import { ColumnaDelMuro } from '@/components/social/columna-del-muro';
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
  // LAS DOS COLUMNAS DEL S1. La composicion vive AQUI, en la pagina, y no dentro de
  // `features/feed`: la columna derecha lee de `features/social-training` y el guard B1
  // prohibe que una feature importe de otra — con razon, son dos dominios. El sitio donde
  // dos features se juntan es la capa de composicion.
  //
  // En pantalla estrecha se apila, y el ORDEN importa: primero el muro, despues la barra.
  // Quien entra viene a leer el muro, no a mirar sus retos.
  return (
    // EL MURO SE TOPA EN 1.000 px Y SE CENTRA, que es como esta dibujado.
    //
    // El marco del S1 mide 1.044 con 22 de aire a cada lado: 1.000 utiles, repartidos en
    // LEFT 660 + hueco 12 + RAIL 328. Aqui la izquierda iba en `minmax(0,1fr)` y la barra
    // en 320, con un hueco de 28: la publicacion salia a 756 px contra los 660 del nodo.
    //
    // MEDIDO, y NO es el fallo del inicio: 756 sale IGUAL a 1280, 1440, 1680, 1920 y 2560,
    // porque el contenedor de la aplicacion ya topa el ancho mas arriba y `1fr` resolvia
    // siempre al mismo numero. No crecia; estaba mal fijo. Se anota porque la sospecha
    // razonable era la contraria y comprobarlo cuesta una medida.
    //
    // Con `max-w-[1000px]` y la barra en 328, la izquierda cae en 1000 - 328 - 12 = 660
    // exactos, y por debajo de 1000 encoge sola sin necesitar otra regla.
    // EL MARCO DEL NODO (`19135:7401`), que faltaba entero.
    //
    // El S1 no es contenido suelto sobre el fondo de la aplicacion: es una TARJETA de
    // 1.044 px —fondo `#f9f9fb`, borde 1px, radio 24, sombra `0 12px 32px rgba(26,28,29,.08)`
    // y 22 px de aire (25 abajo)— con los 1.000 utiles dentro. Sin ella el muro flota y es
    // lo primero que hace que «no se parezca», antes que cualquier detalle de una tarjeta.
    <div className="mx-auto w-full max-w-[1044px] rounded-[24px] border border-[color:var(--color-card-border)] bg-[color:var(--color-bg)] px-[22px] pb-[25px] pt-[22px] shadow-[0_12px_32px_rgba(26,28,29,0.08)]">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_328px] lg:gap-[12px]">
        <FeedContainer />
        <ColumnaDelMuro />
      </div>
    </div>
  );
}
