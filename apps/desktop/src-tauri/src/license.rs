// Sistema de licencias offline — Ed25519 + JWT.
//
// La clave privada vive solo en el servidor de TrainingView.
// La clave pública está embebida aquí en el binario.
// Cada versión mayor del app tiene APP_VERSION_MAJOR hardcodeado.
// Una licencia v1 no pasa la validación del binario v2.

use crate::error::{AppError, Result};
use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine};
use ed25519_dalek::{Signature, VerifyingKey, PUBLIC_KEY_LENGTH};
use keyring::Entry;
use serde::{Deserialize, Serialize};

// ── Constantes ────────────────────────────────────────────────────────────────

/// Versión mayor de esta build. Una licencia con version_major distinto es rechazada.
pub const APP_VERSION_MAJOR: u32 = 1;

/// Clave pública Ed25519 en Base64 URL-safe (sin padding).
/// Generada con: `openssl genpkey -algorithm ed25519 | openssl pkey -pubout`
/// REEMPLAZAR por la clave real antes del primer release.
const LICENSE_PUBLIC_KEY_B64: &str =
    "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";  // placeholder 32 bytes

const KEYCHAIN_SERVICE: &str = "es.trainingview.desktop";
const KEYCHAIN_ACCOUNT: &str = "license";

// ── Tipos ─────────────────────────────────────────────────────────────────────

#[derive(Debug, Serialize, Deserialize)]
pub struct LicenseClaims {
    pub sub: String,            // customer_id
    pub version_major: u32,
    pub features: Vec<String>,
    pub iat: i64,
    pub exp: Option<i64>,       // None = sin expiración por tiempo
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LicenseStatus {
    pub valid: bool,
    pub expired: bool,
    pub customer_id: Option<String>,
    pub features: Vec<String>,
}

// ── Implementación ────────────────────────────────────────────────────────────

pub fn validate_license() -> LicenseStatus {
    let key_raw = match load_license_from_keychain() {
        Some(k) => k,
        None => {
            return LicenseStatus {
                valid: false,
                expired: false,
                customer_id: None,
                features: vec![],
            }
        }
    };

    match verify_and_decode(&key_raw) {
        Ok(claims) => {
            let expired = claims.exp.map_or(false, |exp| {
                exp < chrono::Utc::now().timestamp()
            });
            LicenseStatus {
                valid: claims.version_major == APP_VERSION_MAJOR && !expired,
                expired,
                customer_id: Some(claims.sub),
                features: claims.features,
            }
        }
        Err(_) => LicenseStatus {
            valid: false,
            expired: false,
            customer_id: None,
            features: vec![],
        },
    }
}

pub fn activate_license(key: &str) -> Result<LicenseStatus> {
    let claims = verify_and_decode(key).map_err(|e| AppError::License(e.to_string()))?;

    if claims.version_major != APP_VERSION_MAJOR {
        return Err(AppError::License(format!(
            "Esta licencia es para la versión {}; esta build es v{}",
            claims.version_major, APP_VERSION_MAJOR
        )));
    }

    save_license_to_keychain(key).map_err(|e| AppError::License(e.to_string()))?;

    Ok(LicenseStatus {
        valid: true,
        expired: false,
        customer_id: Some(claims.sub),
        features: claims.features,
    })
}

// ── Internos ──────────────────────────────────────────────────────────────────

fn verify_and_decode(jwt: &str) -> anyhow::Result<LicenseClaims> {
    // El JWT usa alg=EdDSA. Separamos header.payload.signature
    let parts: Vec<&str> = jwt.splitn(3, '.').collect();
    anyhow::ensure!(parts.len() == 3, "formato JWT inválido");

    let message = format!("{}.{}", parts[0], parts[1]);
    let sig_bytes = URL_SAFE_NO_PAD.decode(parts[2])?;
    let pub_bytes = URL_SAFE_NO_PAD.decode(LICENSE_PUBLIC_KEY_B64)?;

    let pub_key_arr: [u8; PUBLIC_KEY_LENGTH] = pub_bytes
        .try_into()
        .map_err(|_| anyhow::anyhow!("clave pública inválida"))?;
    let verifying_key = VerifyingKey::from_bytes(&pub_key_arr)?;

    let sig_arr: [u8; 64] = sig_bytes
        .try_into()
        .map_err(|_| anyhow::anyhow!("firma inválida"))?;
    let signature = Signature::from_bytes(&sig_arr);

    use ed25519_dalek::Verifier;
    verifying_key.verify(message.as_bytes(), &signature)?;

    // Decodifica el payload (base64url → JSON)
    let payload_json = URL_SAFE_NO_PAD.decode(parts[1])?;
    let claims: LicenseClaims = serde_json::from_slice(&payload_json)?;

    Ok(claims)
}

fn load_license_from_keychain() -> Option<String> {
    Entry::new(KEYCHAIN_SERVICE, KEYCHAIN_ACCOUNT)
        .ok()?
        .get_password()
        .ok()
}

fn save_license_to_keychain(key: &str) -> anyhow::Result<()> {
    Entry::new(KEYCHAIN_SERVICE, KEYCHAIN_ACCOUNT)?.set_password(key)?;
    Ok(())
}
