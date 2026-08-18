// Gestión del sidecar Ollama: arranque y comunicación.

use tauri::{AppHandle, Manager};
use tauri_plugin_shell::ShellExt;

pub const OLLAMA_BASE_URL: &str = "http://localhost:11434";
pub const DEFAULT_MODEL: &str = "phi3.5";

/// Lanza el sidecar de Ollama en background al iniciar la app.
/// Si ya está corriendo (puerto ocupado), no hace nada.
pub fn start_ollama_sidecar(app: AppHandle) {
    tauri::async_runtime::spawn(async move {
        // Comprueba si Ollama ya está respondiendo
        if reqwest::get(format!("{}/api/tags", OLLAMA_BASE_URL))
            .await
            .is_ok()
        {
            return;
        }

        // Lanza el sidecar empaquetado
        match app.shell().sidecar("ollama") {
            Ok(cmd) => {
                let _ = cmd.args(["serve"]).spawn();
                // Espera a que Ollama esté listo (máx 30s)
                for _ in 0..30 {
                    tokio::time::sleep(std::time::Duration::from_secs(1)).await;
                    if reqwest::get(format!("{}/api/tags", OLLAMA_BASE_URL))
                        .await
                        .is_ok()
                    {
                        break;
                    }
                }
            }
            Err(e) => {
                eprintln!("No se pudo lanzar el sidecar Ollama: {e}");
            }
        }
    });
}
