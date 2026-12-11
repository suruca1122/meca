/** Cuenta atrás gigante: 10 … 1 y «¡YA!» durante el primer segundo. */
export default function Countdown({ msLeft }: { msLeft: number }) {
  const text = msLeft > 0 ? String(Math.ceil(msLeft / 1000)) : '¡YA!';
  return <div className="countdown-big" role="timer" aria-label="Cuenta atrás" aria-live="off">{text}</div>;
}
