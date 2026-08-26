// Callbacks vacios con nombre, para los tests.
/**
 * Callback que no hace nada, para las props obligatorias que el test no ejercita.
 *
 * Existe para no escribir `() => {}` suelto: con `noEmptyBlockStatements` activada, un
 * bloque vacío es un error de lint, y la regla está para que un `catch {}` de verdad no
 * pase desapercibido. Un `onClose` que el test no mira no es lo mismo que un error
 * tragado, así que se le da nombre una vez y se reutiliza.
 */
export const noop = () => {
  /* el test no ejercita este callback */
};

/** Variante asíncrona, para props que devuelven promesa (`onSubmit`, `onSave`…). */
export const asyncNoop = async () => {
  /* el test no ejercita este callback */
};
