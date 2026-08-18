use crate::{error::Result, license};
use tauri::command;

#[command]
pub fn license_validate() -> license::LicenseStatus {
    license::validate_license()
}

#[command]
pub fn license_activate(key: String) -> Result<license::LicenseStatus> {
    license::activate_license(&key)
}
