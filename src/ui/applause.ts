// Aplausos sintetizados con Web Audio: ráfagas cortas de ruido filtrado, sin archivos de sonido.
export function playApplause(): void {
  const Ctx = (globalThis as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext
    ?? (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return;
  try {
    const ctx = new Ctx();
    const rate = ctx.sampleRate;
    const clap = ctx.createBuffer(1, Math.floor(rate * 0.06), rate);
    const data = clap.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (rate * 0.012));
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1500;
    filter.Q.value = 0.8;
    const gain = ctx.createGain();
    gain.gain.value = 0.35;
    filter.connect(gain).connect(ctx.destination);
    for (let t = 0; t < 1.5; t += 0.03 + Math.random() * 0.05) {
      const src = ctx.createBufferSource();
      src.buffer = clap;
      src.playbackRate.value = 0.8 + Math.random() * 0.5;
      src.connect(filter);
      src.start(ctx.currentTime + t);
    }
    setTimeout(() => ctx.close().catch(() => {}), 2500);
  } catch {
    // Sin sonido no pasa nada.
  }
}
