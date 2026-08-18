use serde::Serialize;

#[derive(Debug, thiserror::Error)]
pub enum AppError {
    #[error("base de datos: {0}")]
    Db(#[from] sqlx::Error),

    #[error("licencia inválida: {0}")]
    License(String),

    #[error("no autorizado")]
    Unauthorized,

    #[error("no encontrado")]
    NotFound,

    #[error("validación: {0}")]
    Validation(String),

    #[error("siku: {0}")]
    Siku(String),

    #[error("{0}")]
    Other(#[from] anyhow::Error),
}

// Tauri necesita que los errores de comandos implementen Serialize
// para poder serializar el error al frontend como string JSON.
impl Serialize for AppError {
    fn serialize<S>(&self, serializer: S) -> Result<S::Ok, S::Error>
    where
        S: serde::Serializer,
    {
        serializer.serialize_str(&self.to_string())
    }
}

pub type Result<T> = std::result::Result<T, AppError>;
