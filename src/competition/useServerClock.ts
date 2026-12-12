import { useEffect, useState } from 'react';
import type { RoundPhase } from '@shared/competition';

/** Desfase entre el reloj del servidor y el del navegador: serverNow corresponde a la mitad del viaje de ida y vuelta. */
export function skewFrom(serverNow: string, sentAt: number, receivedAt: number): number {
  return Date.parse(serverNow) + (receivedAt - sentAt) / 2 - receivedAt;
}

/** Hora del servidor, según el desfase medido, refrescada cada `everyMs`.
 *  Un desfase nuevo renueva la hora local en el mismo render, para que la cuenta atrás no parpadee con la hora antigua. */
export function useServerNow(skew: number, everyMs = 250): number {
  const [tick, setTick] = useState(() => ({ local: Date.now(), skew }));
  useEffect(() => {
    const t = setInterval(() => setTick((x) => ({ local: Date.now(), skew: x.skew })), everyMs);
    return () => clearInterval(t);
  }, [everyMs]);
  if (tick.skew !== skew) {
    const fresh = { local: Date.now(), skew };
    setTick(fresh);
    return fresh.local + skew;
  }
  return tick.local + skew;
}

/** Cada cuánto se pregunta al servidor: 1 s cerca de la salida, 2 s en carrera y 5 s el resto del tiempo. */
export function pollDelay(phase: RoundPhase | 'none', msToStart: number | null): number {
  if (msToStart !== null && msToStart < 60_000) return 1000;
  if (phase === 'countdown' || phase === 'racing') return 2000;
  return 5000;
}
