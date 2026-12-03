import { useEffect, useState } from 'react';
import { suggestUsername } from '@shared/accounts';

/**
 * Usuario sugerido a partir del nombre: inicial(es) + primer apellido, y el servidor añade un número
 * si ya existe en el centro. Deja de sugerir en cuanto la persona escribe el usuario a mano (touched).
 */
export function useSuggestedUsername(fullName: string, touched: boolean, freeUsername: (base: string) => Promise<string>) {
  const [username, setUsername] = useState('');
  useEffect(() => {
    if (touched) return;
    const base = suggestUsername(fullName, new Set());
    setUsername(base);
    if (!base) return;
    let alive = true;
    const t = setTimeout(() => {
      freeUsername(base).then((free) => alive && setUsername(free)).catch(() => {});
    }, 250);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [fullName, touched, freeUsername]);
  return [username, setUsername] as const;
}
