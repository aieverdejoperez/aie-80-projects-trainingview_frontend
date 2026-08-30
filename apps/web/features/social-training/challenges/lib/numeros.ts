// Cómo se escribe un número en español, en un solo sitio.
//
// ─────────────────────────────────────────────────────────────────────────────
// `toLocaleString('es-ES')` NO AGRUPA LOS NÚMEROS DE CUATRO CIFRAS
//
// Devuelve «1340», no «1.340». Es correcto según la norma —de cuatro dígitos el punto es
// opcional— y es exactamente lo que rompe una tabla: «1340» al lado de «12.400» se leen
// como si el primero fuera más pequeño de lo que es, porque el ojo cuenta grupos.
//
// Medido el 30-08-2026 en la pantalla de retos: el nodo pide «4º de 1.340» y salía «4º de
// 1340». Se había cazado ya dos veces en pruebas de otras pantallas («1.820», «1.980») y
// se arregló allí; aquí seguía la versión vieja. Por eso vive aquí ahora: un hecho en un
// sitio, y las dos librerías del módulo lo importan.

export function miles(n: number): string {
  const negativo = n < 0;
  const entero = Math.abs(Math.trunc(n));
  const resto = Math.abs(n) - entero;
  const conPuntos = String(entero).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  // Un solo decimal, con coma: es lo que usan «12,5 km» y «1,5 h».
  const cola = resto > 0 ? `,${Math.round(resto * 10)}` : '';
  return `${negativo ? '-' : ''}${conPuntos}${cola}`;
}
