// Auth local — credenciales en SQLite, sesión en keychain del SO.
// No hay red. El usuario se registra la primera vez con email + contraseña,
// y hace login offline a partir de entonces.

use crate::{db::AppDb, error::{AppError, Result}};
use bcrypt::{hash, verify, DEFAULT_COST};
use chrono::Utc;
use keyring::Entry;
use serde::{Deserialize, Serialize};
use tauri::{command, State};
use uuid::Uuid;

const SESSION_SERVICE: &str = "es.trainingview.desktop";
const SESSION_ACCOUNT: &str = "session_user_id";

// ── DTOs ──────────────────────────────────────────────────────────────────────

#[derive(Debug, Deserialize)]
pub struct LoginInput {
    pub email: String,
    pub password: String,
}

#[derive(Debug, Deserialize)]
pub struct RegisterInput {
    pub email: String,
    pub password: String,
    pub username: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct AuthResponse {
    pub user_id: String,
    pub email: String,
    pub username: Option<String>,
    pub role: String,
    pub display_name: Option<String>,
    pub avatar_url: Option<String>,
}

// ── Comandos ──────────────────────────────────────────────────────────────────

#[command]
pub async fn auth_login(input: LoginInput, db: State<'_, AppDb>) -> Result<AuthResponse> {
    let row = sqlx::query!(
        "SELECT id, email, username, role, display_name, avatar_url, password_hash
         FROM users WHERE email = ?",
        input.email
    )
    .fetch_optional(db.pool())
    .await?
    .ok_or(AppError::Unauthorized)?;

    let valid = verify(&input.password, &row.password_hash)
        .map_err(|_| AppError::Unauthorized)?;
    if !valid {
        return Err(AppError::Unauthorized);
    }

    // Guarda el user_id en keychain como "sesión activa"
    Entry::new(SESSION_SERVICE, SESSION_ACCOUNT)
        .map_err(|e| AppError::Other(e.into()))?
        .set_password(&row.id)
        .map_err(|e| AppError::Other(e.into()))?;

    Ok(AuthResponse {
        user_id: row.id,
        email: row.email,
        username: row.username,
        role: row.role,
        display_name: row.display_name,
        avatar_url: row.avatar_url,
    })
}

#[command]
pub async fn auth_register(input: RegisterInput, db: State<'_, AppDb>) -> Result<AuthResponse> {
    let existing = sqlx::query!("SELECT id FROM users WHERE email = ?", input.email)
        .fetch_optional(db.pool())
        .await?;

    if existing.is_some() {
        return Err(AppError::Validation("email_already_registered".into()));
    }

    let password_hash = hash(&input.password, DEFAULT_COST)
        .map_err(|e| AppError::Other(e.into()))?;
    let id = Uuid::new_v4().to_string();
    let now = Utc::now().to_rfc3339();

    sqlx::query!(
        "INSERT INTO users (id, email, username, role, password_hash, created_at, updated_at)
         VALUES (?, ?, ?, 'athlete', ?, ?, ?)",
        id, input.email, input.username, password_hash, now, now
    )
    .execute(db.pool())
    .await?;

    // Auto-login tras el registro
    Entry::new(SESSION_SERVICE, SESSION_ACCOUNT)
        .map_err(|e| AppError::Other(e.into()))?
        .set_password(&id)
        .map_err(|e| AppError::Other(e.into()))?;

    Ok(AuthResponse {
        user_id: id,
        email: input.email,
        username: input.username,
        role: "athlete".into(),
        display_name: None,
        avatar_url: None,
    })
}

#[command]
pub async fn auth_logout() -> Result<()> {
    let _ = Entry::new(SESSION_SERVICE, SESSION_ACCOUNT)
        .map_err(|e| AppError::Other(e.into()))?
        .delete_credential();
    Ok(())
}

#[command]
pub async fn auth_get_current_user(db: State<'_, AppDb>) -> Result<AuthResponse> {
    let user_id = Entry::new(SESSION_SERVICE, SESSION_ACCOUNT)
        .map_err(|e| AppError::Other(e.into()))?
        .get_password()
        .map_err(|_| AppError::Unauthorized)?;

    let row = sqlx::query!(
        "SELECT id, email, username, role, display_name, avatar_url
         FROM users WHERE id = ?",
        user_id
    )
    .fetch_optional(db.pool())
    .await?
    .ok_or(AppError::Unauthorized)?;

    Ok(AuthResponse {
        user_id: row.id,
        email: row.email,
        username: row.username,
        role: row.role,
        display_name: row.display_name,
        avatar_url: row.avatar_url,
    })
}
