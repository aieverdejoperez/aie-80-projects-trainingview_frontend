-- Esquema base: usuarios locales y sesión.
-- La contraseña va hasheada con bcrypt. El refresh_token se guarda en keychain del SO,
-- no en SQLite, para que no quede en el archivo de BD si se copia.

CREATE TABLE IF NOT EXISTS users (
    id           TEXT PRIMARY KEY,          -- UUID v4
    email        TEXT NOT NULL UNIQUE,
    username     TEXT,
    role         TEXT NOT NULL DEFAULT 'athlete',
    avatar_url   TEXT,
    display_name TEXT,
    password_hash TEXT NOT NULL,
    created_at   TEXT NOT NULL,
    updated_at   TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
    id           TEXT PRIMARY KEY,          -- UUID v4
    user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at   TEXT NOT NULL,
    expires_at   TEXT NOT NULL,
    revoked      INTEGER NOT NULL DEFAULT 0
);

-- Licencia activada. Solo una fila; se sobreescribe en cada activación.
CREATE TABLE IF NOT EXISTS license (
    id           INTEGER PRIMARY KEY CHECK (id = 1),  -- singleton
    key_raw      TEXT NOT NULL,
    customer_id  TEXT NOT NULL,
    version_major INTEGER NOT NULL,
    issued_at    TEXT NOT NULL,
    expires_at   TEXT,                      -- NULL = sin expiración de tiempo
    features     TEXT NOT NULL DEFAULT '[]' -- JSON array
);
