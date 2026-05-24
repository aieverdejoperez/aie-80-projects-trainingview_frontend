// CMP-ICON-TrailShoe — icono custom para la actividad "Trail running".
// Estilo lucide-coherent (24×24, stroke linecap/join round, sin fill, currentColor).
// Forma: zapatilla de perfil con cordones, suela tachonada (4 tacos) y línea de empeine.
//
// Compatible con LucideIcon: createLucideIcon devuelve un ForwardRefExoticComponent
// con la misma signature, por lo que se puede usar directamente como icono en el
// catálogo (lib/data/activities-catalog.ts).

import { createLucideIcon } from 'lucide-react';

export const TrailShoe = createLucideIcon('TrailShoe', [
  // Silueta zapatilla — upper + suela
  [
    'path',
    {
      d: 'M2 17h19a1 1 0 0 0 1-1.05c-.16-2.4-1.7-3.7-4.4-4.05l-3.5-.4-2.4-2.6a3 3 0 0 0-2.2-.9H6.2a2 2 0 0 0-1.97 1.66L3.4 14.5 2 15v2Z',
      key: 'shoe',
    },
  ],
  // Línea de cordones
  ['path', { d: 'M9 10.2 11.4 13', key: 'lace1' }],
  ['path', { d: 'M11 9.6 13.4 12.4', key: 'lace2' }],
  ['path', { d: 'M13 9.6 15 12', key: 'lace3' }],
  // Talón (heel cup)
  ['path', { d: 'M3.4 14.5h3.6', key: 'heel' }],
  // Tacos de la suela (lugs)
  ['path', { d: 'M5 17v2', key: 'lug1' }],
  ['path', { d: 'M9 17v2', key: 'lug2' }],
  ['path', { d: 'M13 17v2', key: 'lug3' }],
  ['path', { d: 'M17 17v2', key: 'lug4' }],
  ['path', { d: 'M21 17v1.5', key: 'lug5' }],
]);
