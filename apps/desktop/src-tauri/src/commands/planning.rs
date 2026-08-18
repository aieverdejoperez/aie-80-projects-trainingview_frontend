use crate::{db::AppDb, error::{AppError, Result}};
use chrono::Utc;
use serde::{Deserialize, Serialize};
use tauri::{command, State};
use uuid::Uuid;

// ── DTOs ──────────────────────────────────────────────────────────────────────

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SessionRow {
    pub id: String,
    pub athlete_id: String,
    pub coach_id: Option<String>,
    pub title: String,
    pub date: String,
    pub duration_minutes: Option<i64>,
    pub activity_type: String,
    pub description: Option<String>,
    pub completed_at: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Deserialize)]
pub struct CreateSessionInput {
    pub athlete_id: String,
    pub coach_id: Option<String>,
    pub title: String,
    pub date: String,
    pub duration_minutes: Option<i64>,
    pub activity_type: String,
    pub description: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct UpdateSessionInput {
    pub title: Option<String>,
    pub date: Option<String>,
    pub duration_minutes: Option<i64>,
    pub activity_type: Option<String>,
    pub description: Option<String>,
}

// ── Comandos ──────────────────────────────────────────────────────────────────

#[command]
pub async fn planning_get_sessions(
    athlete_id: String,
    db: State<'_, AppDb>,
) -> Result<Vec<SessionRow>> {
    let rows = sqlx::query_as!(
        SessionRow,
        "SELECT id, athlete_id, coach_id, title, date, duration_minutes,
                activity_type, description, completed_at, created_at, updated_at
         FROM sessions_plan
         WHERE athlete_id = ?
         ORDER BY date DESC",
        athlete_id
    )
    .fetch_all(db.pool())
    .await?;
    Ok(rows)
}

#[command]
pub async fn planning_get_session(id: String, db: State<'_, AppDb>) -> Result<SessionRow> {
    sqlx::query_as!(
        SessionRow,
        "SELECT id, athlete_id, coach_id, title, date, duration_minutes,
                activity_type, description, completed_at, created_at, updated_at
         FROM sessions_plan WHERE id = ?",
        id
    )
    .fetch_optional(db.pool())
    .await?
    .ok_or(AppError::NotFound)
}

#[command]
pub async fn planning_create_session(
    data: CreateSessionInput,
    db: State<'_, AppDb>,
) -> Result<SessionRow> {
    let id = Uuid::new_v4().to_string();
    let now = Utc::now().to_rfc3339();

    sqlx::query!(
        "INSERT INTO sessions_plan
         (id, athlete_id, coach_id, title, date, duration_minutes, activity_type, description, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        id, data.athlete_id, data.coach_id, data.title, data.date,
        data.duration_minutes, data.activity_type, data.description, now, now
    )
    .execute(db.pool())
    .await?;

    planning_get_session(id, db).await
}

#[command]
pub async fn planning_update_session(
    id: String,
    data: UpdateSessionInput,
    db: State<'_, AppDb>,
) -> Result<SessionRow> {
    let now = Utc::now().to_rfc3339();

    // Actualización parcial: solo los campos Some(...)
    if let Some(title) = &data.title {
        sqlx::query!("UPDATE sessions_plan SET title = ?, updated_at = ? WHERE id = ?", title, now, id)
            .execute(db.pool()).await?;
    }
    if let Some(date) = &data.date {
        sqlx::query!("UPDATE sessions_plan SET date = ?, updated_at = ? WHERE id = ?", date, now, id)
            .execute(db.pool()).await?;
    }
    if let Some(at) = &data.activity_type {
        sqlx::query!("UPDATE sessions_plan SET activity_type = ?, updated_at = ? WHERE id = ?", at, now, id)
            .execute(db.pool()).await?;
    }
    if let Some(desc) = &data.description {
        sqlx::query!("UPDATE sessions_plan SET description = ?, updated_at = ? WHERE id = ?", desc, now, id)
            .execute(db.pool()).await?;
    }
    if let Some(dur) = &data.duration_minutes {
        sqlx::query!("UPDATE sessions_plan SET duration_minutes = ?, updated_at = ? WHERE id = ?", dur, now, id)
            .execute(db.pool()).await?;
    }

    planning_get_session(id, db).await
}

#[command]
pub async fn planning_delete_session(id: String, db: State<'_, AppDb>) -> Result<()> {
    let affected = sqlx::query!("DELETE FROM sessions_plan WHERE id = ?", id)
        .execute(db.pool())
        .await?
        .rows_affected();
    if affected == 0 {
        return Err(AppError::NotFound);
    }
    Ok(())
}

#[command]
pub async fn planning_complete_session(id: String, db: State<'_, AppDb>) -> Result<SessionRow> {
    let now = Utc::now().to_rfc3339();
    sqlx::query!(
        "UPDATE sessions_plan SET completed_at = ?, updated_at = ? WHERE id = ?",
        now, now, id
    )
    .execute(db.pool())
    .await?;
    planning_get_session(id, db).await
}
