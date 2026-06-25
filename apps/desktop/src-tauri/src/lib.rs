mod commands;
mod db;
mod error;
mod license;
mod siku;

use commands::{auth, planning, license as license_cmd, siku as siku_cmd};
use db::AppDb;
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_store::Builder::default().build())
        .plugin(tauri_plugin_process::init())
        .plugin(
            tauri_plugin_sql::Builder::default()
                .add_migrations("sqlite:trainingview.db", db::migrations())
                .build(),
        )
        .setup(|app| {
            // Inicializa el pool SQLite y lo pone en el estado global de Tauri.
            let app_dir = app
                .path()
                .app_data_dir()
                .expect("no se pudo resolver app_data_dir");
            std::fs::create_dir_all(&app_dir)?;

            let db_path = app_dir.join("trainingview.db");
            let db = tauri::async_runtime::block_on(AppDb::new(&db_path))?;
            app.manage(db);

            // Lanza el sidecar de Ollama en background.
            siku::start_ollama_sidecar(app.handle().clone());

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            // Auth
            auth::auth_login,
            auth::auth_logout,
            auth::auth_register,
            auth::auth_get_current_user,
            // Planning
            planning::planning_get_sessions,
            planning::planning_get_session,
            planning::planning_create_session,
            planning::planning_update_session,
            planning::planning_delete_session,
            planning::planning_complete_session,
            // Licencias
            license_cmd::license_validate,
            license_cmd::license_activate,
            // SIKU
            siku_cmd::siku_chat,
            siku_cmd::siku_get_conversation,
            siku_cmd::siku_list_conversations,
        ])
        .run(tauri::generate_context!())
        .expect("error al arrancar TrainingView Desktop");
}
