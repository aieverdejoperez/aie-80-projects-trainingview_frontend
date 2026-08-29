// shared/persist — safe-persist: migraciones seguras para stores zustand
// persistidos en localStorage.
//
// Doctrina (patrón redux-persist/createMigrate; Linear/Slack tratan la caché
// local igual):
//  - El servidor es la fuente de verdad; lo persistido es caché/estado de UI y
//    tiene que poder regenerarse. Un cambio de shape NUNCA puede dejar la app
//    rota ni borrar datos sin red de seguridad.
//  - `version` sube SOLO cuando cambia el shape o la semántica del store, no
//    por deploy. Cada salto vN-1→vN declara su paso en `migrations[N]`; los
//    saltos se encadenan (v1→v3 ejecuta el paso 2 y luego el 3), de modo que un
//    cliente que lleve meses sin entrar migra igual que uno al día.
//  - Fail-open: paso desconocido, downgrade (rollback de build) o excepción →
//    el store arranca con sus valores por defecto. Nunca se lanza: un
//    localStorage corrupto no puede tumbar la hidratación.
//  - Antes de transformar (o descartar) se copia el payload crudo a
//    `<key>:bak:v<from>:<timestamp>`. Se conservan las MAX_BACKUPS_PER_STORE
//    copias más recientes por store para no agotar la cuota (~5MB). Restaurar
//    manualmente = copiar el valor del backup sobre la key original.

/** Paso de migración vN-1→vN. Recibe el estado persistido y devuelve el nuevo. */
export type PersistMigration = (state: unknown) => unknown;

export interface SafeMigrateConfig {
  /** Key de localStorage del store (el mismo `name` del persist). */
  name: string;
  /** Versión ACTUAL del shape (el mismo `version` del persist). */
  version: number;
  /**
   * Pasos indexados por versión DESTINO: `migrations[2]` transforma v1→v2.
   * Una versión intermedia sin paso corta la cadena → valores por defecto
   * (con backup ya hecho), nunca un estado a medio migrar.
   */
  migrations?: Readonly<Record<number, PersistMigration>>;
}

const MAX_BACKUPS_PER_STORE = 2;

function backupTimestamp(key: string): number {
  const ts = Number(key.slice(key.lastIndexOf(':') + 1));
  return Number.isFinite(ts) ? ts : 0;
}

function pruneBackups(name: string): void {
  const prefix = `${name}:bak:`;
  const keys: string[] = [];
  for (let i = 0; i < window.localStorage.length; i += 1) {
    const key = window.localStorage.key(i);
    if (key?.startsWith(prefix)) keys.push(key);
  }
  const byNewest = keys.sort((a, b) => backupTimestamp(b) - backupTimestamp(a));
  for (const key of byNewest.slice(MAX_BACKUPS_PER_STORE)) {
    window.localStorage.removeItem(key);
  }
}

function backupRaw(name: string, fromVersion: number): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(name);
    if (raw === null) return;
    window.localStorage.setItem(`${name}:bak:v${fromVersion}:${Date.now()}`, raw);
    pruneBackups(name);
  } catch {
    // Cuota llena o storage inaccesible: el backup es best-effort; bloquear la
    // hidratación por no poder copiar sería peor que seguir sin copia.
  }
}

/**
 * Construye el `migrate` de un persist de zustand con backup + cadena de
 * migraciones + fail-open. `S` es el shape PERSISTIDO del store (el resultado
 * de su `partialize`).
 *
 *   persist(creator, {
 *     name: KEY,
 *     version: 3,
 *     migrate: safeMigrate<Persisted>({ name: KEY, version: 3, migrations: {
 *       2: (v1) => ...,
 *       3: (v2) => ...,
 *     }}),
 *   })
 */
export function safeMigrate<S>(config: SafeMigrateConfig) {
  return (persistedState: unknown, fromVersion: number): S => {
    if (fromVersion === config.version) return persistedState as S;
    backupRaw(config.name, fromVersion);
    if (fromVersion > config.version) {
      // Downgrade (rollback de build): el shape del futuro es desconocido; el
      // backup conserva el estado nuevo para cuando la build vuelva a subir.
      return {} as S;
    }
    try {
      let state = persistedState;
      for (let v = fromVersion + 1; v <= config.version; v += 1) {
        const step = config.migrations?.[v];
        if (!step) return {} as S;
        state = step(state);
      }
      return state as S;
    } catch (error) {
      console.error(
        `[safe-persist] migración de ${config.name} v${fromVersion}→v${config.version} fallida; el store arranca con valores por defecto`,
        error,
      );
      return {} as S;
    }
  };
}
