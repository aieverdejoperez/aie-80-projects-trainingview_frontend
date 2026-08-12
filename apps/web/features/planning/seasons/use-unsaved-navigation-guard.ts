'use client';

// use-unsaved-navigation-guard.ts — avisar ANTES de salir de la pantalla con cambios sin
// guardar.
//
// EL HUECO QUE TAPA
//
// Había dos defensas y ninguna cubría el caso normal:
//
//  · `beforeunload` sólo salta al CERRAR o RECARGAR la pestaña. No se entera de la
//    navegación de la propia app: pulsar «Calendario», «Personal» o cualquier entrada del
//    menú cambia de pantalla sin recargar nada, así que el navegador nunca pregunta.
//  · El diálogo de cambios sin guardar sólo se abría al cambiar de PLAN.
//
// Resultado: la forma más habitual de irse —pulsar otra pantalla— se llevaba el trabajo
// por delante EN SILENCIO. Y en silencio es lo peor: nadie echa en falta lo que no sabe
// que ha perdido.
//
// CÓMO SE INTERCEPTA, Y POR QUÉ ASÍ
//
// El App Router de Next no expone un «antes de navegar» que se pueda cancelar, así que se
// intercepta el CLIC en fase de captura, antes de que el enlace haga nada. Se atienden
// sólo los enlaces internos: un enlace externo o una descarga se dejan en paz.
//
// Lo que NO cubre, y se dice en vez de fingirlo: el botón ATRÁS del navegador. Un guard de
// `popstate` obliga a reinsertar la entrada en el historial y deja la barra de direcciones
// contradiciendo a la pantalla si el usuario cancela. Para eso sigue estando el aviso
// nativo de `beforeunload`, que es menos bonito pero no miente.

import { useEffect } from 'react';

export interface UnsavedNavigationGuardOptions {
  /** Con `false` el guard no hace nada: sin cambios no hay nada que avisar. */
  enabled: boolean;
  /**
   * El usuario intentó irse a `href`. La pantalla decide: abre su diálogo y, si confirma,
   * navega ella. El guard ya ha cancelado la navegación original.
   */
  onNavigateAttempt: (href: string) => void;
}

export function useUnsavedNavigationGuard({
  enabled,
  onNavigateAttempt,
}: UnsavedNavigationGuardOptions): void {
  useEffect(() => {
    if (!enabled) return;

    function handleClick(event: MouseEvent) {
      // Un clic con modificador (Cmd/Ctrl/Shift/Alt) o con el botón central abre en otra
      // pestaña: esta pantalla no se va a ninguna parte y no hay nada que avisar.
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const enlace = (event.target as HTMLElement | null)?.closest?.('a[href]');
      if (!(enlace instanceof HTMLAnchorElement)) return;
      if (enlace.target === '_blank' || enlace.hasAttribute('download')) return;

      const destino = new URL(enlace.href, window.location.href);
      if (destino.origin !== window.location.origin) return;
      // Ir al mismo sitio no es irse. Se compara con el hash fuera: un ancla dentro de la
      // misma página no cambia de pantalla.
      if (destino.pathname === window.location.pathname) return;

      event.preventDefault();
      event.stopPropagation();
      onNavigateAttempt(destino.pathname + destino.search);
    }

    // Fase de CAPTURA: hay que llegar antes que el manejador del `<Link>` de Next, que
    // navega en la fase de burbuja. En burbuja el aviso saldría con la pantalla ya cambiada.
    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  }, [enabled, onNavigateAttempt]);
}
