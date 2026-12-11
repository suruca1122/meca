import { useEffect, useState } from 'react';
import type { RoundPhase } from '@shared/competition';

/** Desfase entre el reloj del servidor y el del navegador: serverNow corresponde a la mitad del viaje de ida y vuelta. */
export function skewFrom(serverNow: string, sentAt: number, receivedAt: number): number {
  return Date.parse(serverNow) + (receivedAt - sentAt) / 2 - receivedAt;
}

/** Hora del servidor, según el desfase medido, refrescada cada `everyMs`. */
export function useServerNow(skew: number, everyMs = 250): number {
  const [now, setNow] = useState(() => Date.now() + skew);
  useEffect(() => {
    setNow(Date.now() + skew);
    const t = setInterval(() => setNow(Date.now() + skew), everyMs);
    return () => clearInterval(t);
  }, [skew, everyMs]);
  return now;
}

/** Cada cuánto se pregunta al servidor: 1 s cerca de la salida, 2 s en carrera y 5 s el resto del tiempo. */
export function pollDelay(phase: RoundPhase | 'none', msToStart: number | null): number {
  if (msToStart !== null && msToStart < 60_000) return 1000;
  if (phase === 'countdown' || phase === 'racing') return 2000;
  return 5000;
}
