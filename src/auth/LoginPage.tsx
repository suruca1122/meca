import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { toSpanishError } from '../lib/errors';
import ThemeSwitcher from '../theme/ThemeSwitcher';
import Brand from '../ui/Brand';
import { useAuth } from './AuthProvider';

export default function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await signIn(username, password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(toSpanishError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login">
      <form className="card login-card" onSubmit={submit}>
        <Brand />
        <h1>Entrar</h1>
        <label className="field">
          <span>Usuario</span>
          <input autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required />
        </label>
        <label className="field">
          <span>Clave</span>
          <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        {error && <p role="alert" className="error">{error}</p>}
        <button type="submit" className="btn btn-primary" disabled={busy}>Entrar</button>
        <p className="muted small">¿No tienes usuario? Pídeselo a tu profesor/a.</p>
      </form>
      <ThemeSwitcher />
    </div>
  );
}
