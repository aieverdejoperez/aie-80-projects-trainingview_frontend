// SIKU offline — LLM local vía Ollama REST.
// El historial se guarda en SQLite (privado, nunca sale del dispositivo).

use crate::{db::AppDb, error::{AppError, Result}, siku::{DEFAULT_MODEL, OLLAMA_BASE_URL}};
use chrono::Utc;
use reqwest::Client;
use serde::{Deserialize, Serialize};
use tauri::{command, State};
use uuid::Uuid;

// ── DTOs Ollama ───────────────────────────────────────────────────────────────

#[derive(Serialize)]
struct OllamaRequest<'a> {
    model: &'a str,
    messages: Vec<OllamaMessage>,
    stream: bool,
}

#[derive(Serialize, Deserialize, Clone)]
struct OllamaMessage {
    role: String,
    content: String,
}

#[derive(Deserialize)]
struct OllamaResponse {
    message: OllamaMessage,
}

// ── DTOs salida ───────────────────────────────────────────────────────────────

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ConversationRow {
    pub id: String,
    pub title: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MessageRow {
    pub id: String,
    pub conversation_id: String,
    pub role: String,
    pub content: String,
    pub model: Option<String>,
    pub created_at: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SikuChatResponse {
    pub reply: String,
    pub conversation_id: String,
    pub message_id: String,
}

// ── Comandos ──────────────────────────────────────────────────────────────────

/// Envía un mensaje a SIKU y devuelve la respuesta.
/// Si `conversation_id` es None, crea una conversación nueva.
#[command]
pub async fn siku_chat(
    message: String,
    conversation_id: Option<String>,
    db: State<'_, AppDb>,
) -> Result<SikuChatResponse> {
    let now = Utc::now().to_rfc3339();

    // Obtiene o crea conversación
    let conv_id = match conversation_id {
        Some(id) => id,
        None => {
            let id = Uuid::new_v4().to_string();
            // Título automático: primeras 50 chars del mensaje
            let title = message.chars().take(50).collect::<String>();
            sqlx::query!(
                "INSERT INTO siku_conversations (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)",
                id, title, now, now
            )
            .execute(db.pool())
            .await?;
            id
        }
    };

    // Guarda mensaje del usuario
    let user_msg_id = Uuid::new_v4().to_string();
    sqlx::query!(
        "INSERT INTO siku_messages (id, conversation_id, role, content, created_at) VALUES (?, ?, 'user', ?, ?)",
        user_msg_id, conv_id, message, now
    )
    .execute(db.pool())
    .await?;

    // Recupera historial de la conversación para contexto
    let history = sqlx::query!(
        "SELECT role, content FROM siku_messages WHERE conversation_id = ? ORDER BY created_at ASC",
        conv_id
    )
    .fetch_all(db.pool())
    .await?;

    let messages: Vec<OllamaMessage> = history
        .into_iter()
        .map(|r| OllamaMessage { role: r.role, content: r.content })
        .collect();

    // Llama a Ollama
    let client = Client::new();
    let ollama_resp = client
        .post(format!("{}/api/chat", OLLAMA_BASE_URL))
        .json(&OllamaRequest {
            model: DEFAULT_MODEL,
            messages,
            stream: false,
        })
        .send()
        .await
        .map_err(|e| AppError::Siku(format!("Ollama no disponible: {e}")))?
        .json::<OllamaResponse>()
        .await
        .map_err(|e| AppError::Siku(format!("respuesta inesperada de Ollama: {e}")))?;

    let reply = ollama_resp.message.content.clone();

    // Guarda respuesta del asistente
    let assistant_msg_id = Uuid::new_v4().to_string();
    let reply_now = Utc::now().to_rfc3339();
    sqlx::query!(
        "INSERT INTO siku_messages (id, conversation_id, role, content, model, created_at)
         VALUES (?, ?, 'assistant', ?, ?, ?)",
        assistant_msg_id, conv_id, reply, DEFAULT_MODEL, reply_now
    )
    .execute(db.pool())
    .await?;

    // Actualiza updated_at de la conversación
    sqlx::query!(
        "UPDATE siku_conversations SET updated_at = ? WHERE id = ?",
        reply_now, conv_id
    )
    .execute(db.pool())
    .await?;

    Ok(SikuChatResponse {
        reply,
        conversation_id: conv_id,
        message_id: assistant_msg_id,
    })
}

#[command]
pub async fn siku_list_conversations(db: State<'_, AppDb>) -> Result<Vec<ConversationRow>> {
    let rows = sqlx::query_as!(
        ConversationRow,
        "SELECT id, title, created_at, updated_at FROM siku_conversations ORDER BY updated_at DESC"
    )
    .fetch_all(db.pool())
    .await?;
    Ok(rows)
}

#[command]
pub async fn siku_get_conversation(
    conversation_id: String,
    db: State<'_, AppDb>,
) -> Result<Vec<MessageRow>> {
    let rows = sqlx::query_as!(
        MessageRow,
        "SELECT id, conversation_id, role, content, model, created_at
         FROM siku_messages WHERE conversation_id = ? ORDER BY created_at ASC",
        conversation_id
    )
    .fetch_all(db.pool())
    .await?;
    Ok(rows)
}
