// Reutiliza el hook compartido — la UI puede ser la misma que en Next.js.
import { useLoginMutation } from '@tv/data/auth';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export function AuthPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const login = useLoginMutation({
    onSuccess: () => navigate('/'),
  });

  return (
    <div style={{ maxWidth: 360, margin: '80px auto', padding: 24 }}>
      <h1>Iniciar sesión</h1>
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email"
        style={{ display: 'block', width: '100%', marginBottom: 8, padding: 8 }}
      />
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Contraseña"
        style={{ display: 'block', width: '100%', marginBottom: 16, padding: 8 }}
      />
      <button
        type="button"
        onClick={() => login.mutate({ email, password })}
        disabled={login.isPending}
        style={{ width: '100%', padding: 10 }}
      >
        {login.isPending ? 'Entrando…' : 'Entrar'}
      </button>
    </div>
  );
}
