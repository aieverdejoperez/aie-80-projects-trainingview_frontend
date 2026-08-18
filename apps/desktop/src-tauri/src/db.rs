use sqlx::{sqlite::SqlitePoolOptions, SqlitePool};
use std::path::Path;
use tauri_plugin_sql::Migration;

/// Pool de SQLite compartido como estado global de Tauri.
pub struct AppDb(pub SqlitePool);

impl AppDb {
    pub async fn new(path: &Path) -> anyhow::Result<Self> {
        let url = format!("sqlite://{}?mode=rwc", path.display());
        let pool = SqlitePoolOptions::new()
            .max_connections(5)
            .connect(&url)
            .await?;
        sqlx::migrate!("./migrations").run(&pool).await?;
        Ok(Self(pool))
    }

    pub fn pool(&self) -> &SqlitePool {
        &self.0
    }
}

/// Migraciones declaradas para tauri-plugin-sql (capa JS).
/// El pool Rust usa sqlx::migrate! directamente sobre el archivo,
/// pero tauri-plugin-sql necesita su propio registro para el acceso desde JS.
pub fn migrations() -> Vec<Migration> {
    vec![
        tauri_plugin_sql::Migration {
            version: 1,
            description: "init",
            sql: include_str!("../migrations/001_init.sql"),
            kind: tauri_plugin_sql::MigrationKind::Up,
        },
        tauri_plugin_sql::Migration {
            version: 2,
            description: "planning",
            sql: include_str!("../migrations/002_planning.sql"),
            kind: tauri_plugin_sql::MigrationKind::Up,
        },
        tauri_plugin_sql::Migration {
            version: 3,
            description: "siku",
            sql: include_str!("../migrations/003_siku.sql"),
            kind: tauri_plugin_sql::MigrationKind::Up,
        },
    ]
}
