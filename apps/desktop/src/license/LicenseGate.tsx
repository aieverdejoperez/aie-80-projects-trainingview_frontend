// LicenseGate: valida la licencia offline antes de renderizar la app.
// La licencia es un JWT firmado con Ed25519. La clave pública está embebida
// en el binario Rust y se expone vía `invoke('license_validate')`.
// Cada versión mayor requiere una licencia nueva (modelo intangible).

import { invoke } from '@tauri-apps/api/core';
import { type ReactNode, useEffect, useState } from 'react';

type LicenseStatus = 'checking' | 'valid' | 'invalid' | 'expired';

export function LicenseGate({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<LicenseStatus>('checking');

  useEffect(() => {
    invoke<{ valid: boolean; expired: boolean }>('license_validate')
      .then(({ valid, expired }) => {
        if (expired) setStatus('expired');
        else if (valid) setStatus('valid');
        else setStatus('invalid');
      })
      .catch(() => setStatus('invalid'));
  }, []);

  if (status === 'checking') {
    return (
      <div
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}
      >
        Verificando licencia…
      </div>
    );
  }

  if (status === 'expired') {
    return (
      <div style={{ padding: 32 }}>
        <h2>Licencia expirada</h2>
        <p>Tu licencia de TrainingView ha caducado. Visita trainingview.es para renovarla.</p>
      </div>
    );
  }

  if (status === 'invalid') {
    return (
      <div style={{ padding: 32 }}>
        <h2>Licencia no válida</h2>
        <p>Introduce tu clave de licencia para activar TrainingView.</p>
        <LicenseActivation onActivated={() => setStatus('valid')} />
      </div>
    );
  }

  return <>{children}</>;
}

function LicenseActivation({ onActivated }: { onActivated: () => void }) {
  const [key, setKey] = useState('');
  const [error, setError] = useState('');

  const activate = async () => {
    try {
      await invoke('license_activate', { key });
      onActivated();
    } catch {
      setError('Clave inválida. Comprueba que has introducido la clave correctamente.');
    }
  };

  return (
    <div>
      <input
        value={key}
        onChange={(e) => setKey(e.target.value)}
        placeholder="XXXX-XXXX-XXXX-XXXX"
        style={{ marginRight: 8, padding: 8, width: 280 }}
      />
      <button type="button" onClick={activate}>
        Activar
      </button>
      {error && <p style={{ color: 'red', marginTop: 8 }}>{error}</p>}
    </div>
  );
}
