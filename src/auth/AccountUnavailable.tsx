import Brand from '../ui/Brand';
import { useAuth } from './AuthProvider';

/** Aviso para quien tiene sesión abierta pero su cuenta está de baja o no tiene perfil. */
export default function AccountUnavailable({ reason }: { reason: 'inactive' | 'missing' }) {
  const { signOut } = useAuth();
  return (
    <main className="login">
      <section className="card stack" style={{ gap: 12, maxWidth: 420 }}>
        <Brand />
        <h1>{reason === 'inactive' ? 'Tu cuenta está de baja' : 'No encontramos tu cuenta'}</h1>
        <p className="muted">
          {reason === 'inactive'
            ? 'Ahora mismo no puedes usar Meca-Rey. Si crees que es un error, habla con tu profesor o con el administrador.'
            : 'Tu sesión no corresponde a ninguna cuenta del centro. Sal y vuelve a entrar; si sigue pasando, avisa al administrador.'}
        </p>
        <button type="button" className="btn btn-primary" onClick={() => signOut()}>Salir</button>
      </section>
    </main>
  );
}
