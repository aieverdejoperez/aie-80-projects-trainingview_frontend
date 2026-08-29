// API contract — POST feed · publicar en el muro.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ HACÍA FALTA
//
// El muro se podía LEER, dar like y comentar… y no se podía escribir en él. No había
// ningún camino en toda la interfaz para publicar: ni contrato, ni handler, ni botón.
// La pantalla núcleo de social era de sólo lectura.
//
// ─────────────────────────────────────────────────────────────────────────────
// QUÉ ACEPTA EL BACKEND DE VERDAD, Y POR QUÉ ESTE CONTRATO ES TAN CORTO
//
// El Figma del compositor (S2, `19140:7458`) dibuja una pantalla entera: la actividad con
// sus métricas y su reparto de zonas, hasta 10 fotos con portada, cuatro niveles de
// visibilidad, cuatro conmutadores de qué se enseña de la salida, cuatro destinos, personas
// etiquetadas, hashtags sugeridos, «momento de 12 h» y compartir fuera.
//
// El backend acepta DOS CAMPOS. Medido en
// `backend/src/Apps/AppApi/Endpoints/Social/SocialEndpoints.cs:75-79`:
//
//     public class CreatePostRequest
//     {
//         public Guid AuthorId { get; set; }
//         public string Content { get; set; } = string.Empty;
//     }
//
// Y ni siquiera los dos: `AuthorId` se toma DEL CUERPO en vez del token, que es una
// suplantación de autor abierta y está apuntada como petición al backend. Aquí NO se manda:
// quién publica lo decide el servidor con la sesión, y si el backend lo exige, ese es su
// problema que arreglar, no una puerta que abrimos desde el cliente.
//
// Así que este contrato manda el texto y nada más. Pintar los conmutadores del Figma sobre
// un backend que no los guarda sería la peor clase de mentira: controles que se mueven, se
// ven bonitos y no cambian nada.
//
// ─────────────────────────────────────────────────────────────────────────────
// EL PREFIJO NO CASA, Y SE DICE
//
// El frontend habla con `feed` (frontend-first, servido por MSW) y el backend monta
// `/api/social/posts`. Son dos sitios distintos. Este contrato sigue el del resto del
// módulo —`feed`— porque es el que la aplicación ya usa para leer; el día que el backend
// exponga `POST /api/v1/feed`, esto funciona sin tocar una línea.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

import { FeedItemSchema } from './feed.contract';

/** Lo máximo que cabe en una publicación. El Figma enseña «168 / 500». */
export const LIMITE_TEXTO_PUBLICACION = 500;

export const CrearPublicacionRequestSchema = z
  .object({
    /**
     * El texto. Se recorta antes de mandarlo y no puede quedar vacío: una publicación en
     * blanco no es una publicación, es una fila fantasma en el muro de todo el mundo.
     */
    text: z.string().trim().min(1).max(LIMITE_TEXTO_PUBLICACION),
  })
  .strict();
export type CrearPublicacionRequest = z.infer<typeof CrearPublicacionRequestSchema>;

/**
 * Devuelve el item YA CREADO, no un `204`.
 *
 * Importa: con el item de vuelta, el muro lo puede poner arriba sin recargar la lista
 * entera, y sobre todo sin FABRICARLO en el cliente. Un item inventado en el navegador
 * enseña un `id` y una fecha que el servidor no conoce, y el primer refresco lo desmiente.
 */
export const CrearPublicacionRespuestaSchema = FeedItemSchema;
export type CrearPublicacionRespuesta = z.infer<typeof CrearPublicacionRespuestaSchema>;

/** POST feed — publica en el muro y devuelve el item creado. */
export async function crearPublicacion(
  body: CrearPublicacionRequest,
): Promise<CrearPublicacionRespuesta> {
  const parsed = CrearPublicacionRequestSchema.parse(body);
  const response = await apiClient.post('feed', { json: parsed }).json();
  return CrearPublicacionRespuestaSchema.parse(response);
}
