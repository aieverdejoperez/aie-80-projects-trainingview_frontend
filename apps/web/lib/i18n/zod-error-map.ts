import { z } from 'zod';

// errorMap global de Zod en español. Sin esto, los mensajes de validación de
// formularios salen en inglés por defecto ("Invalid email", "String must
// contain at least 1 character(s)"). Cubre los casos comunes de los contracts.
//
// MVP español-only: los mensajes son estáticos en español (DEFAULT_LOCALE='es').
// TODO (i18n completo, TV-468): cuando exista routing por locale en la URL,
// hacer este map locale-aware leyendo el locale activo y resolviendo desde los
// diccionarios (lib/i18n/dictionaries) en vez de strings hardcoded.

const esErrorMap: z.ZodErrorMap = (issue, ctx) => {
  switch (issue.code) {
    case z.ZodIssueCode.invalid_type: {
      if (issue.received === 'undefined' || issue.received === 'null') {
        return { message: 'Este campo es obligatorio' };
      }
      return { message: 'Valor no válido' };
    }
    case z.ZodIssueCode.invalid_string: {
      if (issue.validation === 'email') return { message: 'Introduce un email válido' };
      if (issue.validation === 'url') return { message: 'Introduce una URL válida' };
      if (issue.validation === 'uuid') return { message: 'Identificador no válido' };
      if (issue.validation === 'regex') return { message: 'El formato no es válido' };
      return { message: 'El valor no tiene un formato válido' };
    }
    case z.ZodIssueCode.too_small: {
      const min = issue.minimum as number;
      if (issue.type === 'string') {
        if (min === 1) return { message: 'Este campo es obligatorio' };
        return { message: `Debe tener al menos ${min} caracteres` };
      }
      if (issue.type === 'number') return { message: `Debe ser como mínimo ${min}` };
      if (issue.type === 'array') return { message: `Selecciona al menos ${min} elemento(s)` };
      return { message: 'El valor es demasiado pequeño' };
    }
    case z.ZodIssueCode.too_big: {
      const max = issue.maximum as number;
      if (issue.type === 'string') return { message: `No puede superar ${max} caracteres` };
      if (issue.type === 'number') return { message: `Debe ser como máximo ${max}` };
      if (issue.type === 'array') return { message: `Selecciona como máximo ${max} elemento(s)` };
      return { message: 'El valor es demasiado grande' };
    }
    case z.ZodIssueCode.invalid_enum_value:
      return { message: 'Selecciona una opción válida' };
    case z.ZodIssueCode.invalid_date:
      return { message: 'Introduce una fecha válida' };
    default:
      return { message: ctx.defaultError };
  }
};

let installed = false;

// Activa el errorMap español de forma idempotente. Llamado una vez en el
// arranque del cliente (components/providers.tsx). setErrorMap es global a la
// instancia de Zod, así que afecta tanto a la validación de react-hook-form
// (useTypedForm) como a los .parse() de los contracts.
export function installZodSpanishErrors(): void {
  if (installed) return;
  z.setErrorMap(esErrorMap);
  installed = true;
}
