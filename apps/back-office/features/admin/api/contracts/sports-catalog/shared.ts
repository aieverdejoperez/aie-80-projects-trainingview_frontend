import { z } from 'zod';

export const GROUP = 'backoffice/sports-catalog';
export const CatalogCodeSchema = z
  .string({ required_error: 'El código es obligatorio' })
  .trim()
  .min(1, 'El código es obligatorio')
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    'El código solo admite minúsculas, números y guiones simples',
  );
