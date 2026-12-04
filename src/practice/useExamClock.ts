import { useEffect, useState } from 'react';

/** Diferencia entre el reloj del servidor y el del navegador, medida al recibir serverNow. */
export function clockSkew(serverNow: string): number {
  return Date.parse(serverNow) - Date.now();
}

/** Segundos que quedan hasta deadline según el reloj del servidor, aunque el del navegador vaya adelantado o atrasado. */
export function useExamClock(deadline: string, serverNow: string): number {
  const [skew] = useState(() => clockSkew(serverNow));
  const end = Date.parse(deadline);
  const left = () => Math.max(0, Math.ceil((end - (Date.now() + skew)) / 1000));
  const [remaining, setRemaining] = useState(left);
  useEffect(() => {
    const t = setInterval(() => setRemaining(left()), 250);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [end, skew]);
  return remaining;
}
