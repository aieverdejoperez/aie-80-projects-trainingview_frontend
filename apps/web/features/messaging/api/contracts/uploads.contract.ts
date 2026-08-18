// API contract — SUBIDA DE ADJUNTOS de mensajería.
//
// ⚠️ BACKEND ⚠️
//   POST messaging/uploads   (multipart/form-data, campo `file`)  → UploadedAttachment
//   Códigos: 201 subido · 401 sin sesión · 413 el fichero pasa del límite
//            · 415 tipo no admitido · 507 sin espacio
//   Nunca viene vacío: o hay recurso creado (201) o hay error. Un 200 con `url: null`
//   sería un fallo disfrazado de éxito.
//
// EL HUECO QUE CIERRA
//
// El envío ya declaraba el descriptor del adjunto (`SendAttachmentSchema`, con su
// `uploadId`) y el propio contrato avisaba: *"la SUBIDA del binario es un endpoint aparte
// que tampoco existe todavía"*. Consecuencia real, no teórica: `messaging-container.tsx`
// construía el descriptor a partir del `File` elegido y mandaba **`uploadId: null`**
// siempre. El nombre y el tamaño viajaban; el fichero no. Adjuntar una foto enseñaba una
// burbuja con el nombre del fichero y NADA detrás — ni al enviarlo, ni al recargar.
//
// POR QUÉ ES UN ENDPOINT APARTE Y NO UN CAMPO DEL ENVÍO
//
// Porque son dos tiempos distintos y fallan distinto. Un fichero de 8 MB tarda; el mensaje
// se manda en 200 ms. Fundidos en un solo POST, el chat se queda bloqueado mientras sube
// la foto y un fallo de red obliga a resubir el binario entero para reenviar dos líneas de
// texto. Separados, el binario se sube una vez, tiene su propio id, y el reenvío
// idempotente por `clientMessageId` reutiliza ese id sin volver a subir nada.
//
// LO QUE EL SERVIDOR TIENE QUE DECIDIR Y NO EL CLIENTE
//
//  · `kind` — de la firma del fichero, NO de la extensión ni del `Content-Type` que manda
//    el navegador. Un `.pdf` renombrado a `.jpg` no puede acabar pintado como imagen.
//  · `metaLabel` — ya formateado ("PDF · 1,2 MB"). Hoy lo compone el cliente con una
//    función local, y por eso dos clientes distintos escribirían dos etiquetas distintas
//    para el mismo fichero.
//  · `aspect` — sólo en imágenes, y lo mide quien tiene el binario delante. Es lo que
//    permite reservar el hueco de la foto sin salto de layout al cargar.
//
// ⚠️ SIN PRODUCTOR HOY (no se declara a propósito): miniaturas, antivirus, caducidad del
// enlace. Ver `docs/specs/ENDPOINTS_PENDIENTES_BACKEND.md`.
//
// 📘 Guía de integración: `apps/web/docs/specs/MESSAGING_BACKEND_ALIGNMENT.md`.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

/**
 * Qué resultó ser el fichero, decidido por el servidor. Mismo vocabulario que
 * `SendAttachmentSchema.kind`: lo que sube por aquí es exactamente lo que luego se
 * adjunta a un mensaje.
 */
export const UploadKindSchema = z.enum(['image', 'file', 'voice']);
export type UploadKind = z.infer<typeof UploadKindSchema>;

export const UploadedAttachmentSchema = z
  .object({
    /** Identidad del binario ya subido. Es lo que viaja en `SendAttachment.uploadId`. */
    uploadId: z.string().min(1),
    /**
     * URL de descarga o visualización.
     *
     * `.nullable()` porque hay un estado legítimo en el que no la hay: si el almacén sirve
     * los ficheros por enlace firmado y de vida corta, el servidor puede preferir no
     * emitirlo hasta que alguien lo pida. Cuando llega `null`, la burbuja se pinta con el
     * nombre y el peso, que es lo que hoy ya sabe hacer.
     */
    url: z.string().nullable(),
    name: z.string().min(1),
    /** Ya formateado por el servidor ("PDF · 1,2 MB"): ver la nota de arriba. */
    metaLabel: z.string(),
    kind: UploadKindSchema,
    /** Bytes reales del fichero recibido, para poder contrastar con lo que se envió. */
    sizeBytes: z.number().int().nonnegative(),
    /** Ratio ancho/alto. SÓLO en `image`; ausente en el resto. */
    aspect: z.number().positive().optional(),
    /** Duración en segundos. SÓLO en `voice`; ausente en el resto. */
    durationSec: z.number().int().positive().optional(),
  })
  .strict();
export type UploadedAttachment = z.infer<typeof UploadedAttachmentSchema>;

/**
 * POST messaging/uploads → el binario ya subido, con su `uploadId`.
 *
 * Va en `multipart/form-data` y no en base64 dentro de un JSON: base64 infla un 33% y
 * obliga al servidor a tener el fichero entero en memoria antes de escribirlo.
 *
 * ⚠️ NO se pasa por `apiClient.post(..., { json })`: `ky` pondría `Content-Type:
 * application/json` y el multipart no se podría separar. Con `body: FormData` el navegador
 * escribe la cabecera CON su `boundary`, que es la única forma correcta.
 */
export async function uploadMessagingAttachment(file: File): Promise<UploadedAttachment> {
  const form = new FormData();
  form.append('file', file);
  const response = await apiClient.post('messaging/uploads', { body: form }).json();
  return UploadedAttachmentSchema.parse(response);
}
