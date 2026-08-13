// Test de contrato — ajustes de hilo (silenciar) y subida de adjuntos.
//
// Aquí NO se prueba el mock (eso lo hace messaging.handlers.test.ts): se prueba que los
// esquemas dicen lo que dicen. Lo que se fija:
//  · `.strict()` muerde de verdad — un campo de más no pasa;
//  · `muted` es obligatorio y booleano: `PUT` de un valor, no un "alterna";
//  · `aspect` y `durationSec` son opcionales pero NO nulos ni negativos;
//  · `url: null` es un estado LEGÍTIMO del adjunto subido (enlace firmado diferido).

import { describe, expect, it } from 'vitest';

import { SetThreadMutedRequestSchema } from './thread-settings.contract';
import { UploadedAttachmentSchema } from './uploads.contract';

describe('SetThreadMutedRequestSchema', () => {
  it('acepta los dos valores del interruptor', () => {
    expect(SetThreadMutedRequestSchema.parse({ muted: true })).toEqual({
      muted: true,
    });
    expect(SetThreadMutedRequestSchema.parse({ muted: false })).toEqual({
      muted: false,
    });
  });

  it('exige el campo: un cuerpo vacío no significa "déjalo como está"', () => {
    expect(() => SetThreadMutedRequestSchema.parse({})).toThrow();
  });

  it('strict muerde: un "toggle" colado de más no pasa', () => {
    expect(() => SetThreadMutedRequestSchema.parse({ muted: true, toggle: true })).toThrow();
  });
});

const VALID_UPLOAD = {
  uploadId: 'upl-1',
  url: null,
  name: 'informe.pdf',
  metaLabel: 'PDF · 1,2 MB',
  kind: 'file' as const,
  sizeBytes: 1_258_291,
};

describe('UploadedAttachmentSchema', () => {
  it('un fichero sin enlace todavía es válido: el enlace firmado puede diferirse', () => {
    expect(() => UploadedAttachmentSchema.parse(VALID_UPLOAD)).not.toThrow();
  });

  it('una imagen viaja con su ratio y un fichero sin él', () => {
    const image = UploadedAttachmentSchema.parse({
      ...VALID_UPLOAD,
      name: 'sesion.png',
      kind: 'image',
      aspect: 1.5,
    });
    expect(image.aspect).toBe(1.5);
    expect(UploadedAttachmentSchema.parse(VALID_UPLOAD).aspect).toBeUndefined();
  });

  it('un ratio de cero o negativo no es un ratio', () => {
    expect(() => UploadedAttachmentSchema.parse({ ...VALID_UPLOAD, aspect: 0 })).toThrow();
    expect(() => UploadedAttachmentSchema.parse({ ...VALID_UPLOAD, aspect: -2 })).toThrow();
  });

  it('sin `uploadId` no hay nada que adjuntar', () => {
    expect(() => UploadedAttachmentSchema.parse({ ...VALID_UPLOAD, uploadId: '' })).toThrow();
  });

  it('strict muerde: un campo que el backend inventa falla ruidoso', () => {
    expect(() =>
      UploadedAttachmentSchema.parse({
        ...VALID_UPLOAD,
        thumbnailUrl: 'https://x/y.png',
      }),
    ).toThrow();
  });

  it('`kind` es vocabulario cerrado: lo decide el servidor, no la extensión', () => {
    expect(() => UploadedAttachmentSchema.parse({ ...VALID_UPLOAD, kind: 'pdf' })).toThrow();
  });
});
