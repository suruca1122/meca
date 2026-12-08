import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { saveAvatar, type AvatarConfig } from '../data/motivation';
import { toSpanishError } from '../lib/errors';
import { todayInMadrid } from '../lib/madrid';
import { PART_LABELS, PHASES, PIECES, phaseOf, pieceLabel, resolveAvatar, sortPieces, type Part, type Piece } from '../motivation/avatar';
import { motivationOf } from '../motivation/summary';
import AppShell from '../ui/AppShell';
import AvatarView from './AvatarView';
import { loadStudentContext, type StudentContext } from './context';
import StudentNav from './StudentNav';

type Props = { load?: () => Promise<StudentContext>; save?: (c: AvatarConfig) => Promise<void>; today?: string };

const FOR_PHASE = { walker: 'Para ir a pie', car: 'Para el utilitario', f1: 'Para el fórmula uno' } as const;

/** «Personalizar avatar»: fases, chica o chico, piel, color, casco, mejoras, pegatina, accesorio, visera y estela. */
export default function AvatarPage({ load = loadStudentContext, save = saveAvatar, today = todayInMadrid() }: Props) {
  const [ctx, setCtx] = useState<StudentContext | null>(null);
  const [cfg, setCfg] = useState<AvatarConfig | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { load().then(setCtx).catch((e) => setError(toSpanishError(e))); }, [load]);
  const m = useMemo(() => (ctx ? motivationOf(ctx, today) : null), [ctx, today]);
  useEffect(() => { if (ctx && m && !cfg) setCfg(resolveAvatar(ctx.avatar, m.pieces)); }, [ctx, m, cfg]);

  async function onSave() {
    if (!cfg) return;
    setBusy(true); setError(null); setMsg(null);
    try {
      await save(cfg);
      setMsg('Avatar guardado.');
    } catch (e) {
      setError(toSpanishError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell>
      <StudentNav />
      <section className="card stack">
        <h1>Personalizar avatar</h1>
        {error && <p role="alert" className="error">{error}</p>}
        {!cfg || !m ? <p className="muted">Cargando…</p> : (
          <div className="avatar-editor">
            <div className="avatar-preview stack">
              <AvatarView config={cfg} size={160} level={m.level.level} />
              <p className="muted small">{`Piloto · nivel ${m.level.level}`}</p>
              <ul className="plain-list phase-list" aria-label="Fases">
                {PHASES.map((ph) => {
                  const current = phaseOf(m.level.level) === ph.id;
                  const reached = m.level.level >= ph.from;
                  return (
                    <li key={ph.id} className={current ? 'phase current' : reached ? 'phase' : 'phase locked'}>
                      <strong>{ph.name}</strong>{current ? ' · Tu fase' : reached ? ' · Conseguida' : ` · Nivel ${ph.from}`}
                    </li>
                  );
                })}
              </ul>
            </div>
            <div className="stack">
              {(Object.keys(PART_LABELS) as Part[]).map((part) => (
                <fieldset key={part} className="avatar-part">
                  <legend>{PART_LABELS[part]}</legend>
                  <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
                    {sortPieces(PIECES.filter((p) => p.part === part), m.pieces).map((p: Piece) => {
                      const otherPhase = p.phase !== undefined && p.phase !== phaseOf(m.level.level);
                      const open = m.pieces.has(p.id) && !otherPhase;
                      const label = [p.name, m.pieces.has(p.id) ? null : pieceLabel(p), otherPhase ? FOR_PHASE[p.phase!] : null].filter(Boolean).join(' · ');
                      return (
                        <button key={p.id} type="button" className="btn piece" aria-pressed={cfg[part] === p.id} disabled={!open}
                          onClick={() => setCfg({ ...cfg, [part]: p.id })}>
                          {p.part === 'helmet' || p.part === 'car' || p.part === 'skin' ? <span className="swatch" style={{ background: p.value }} aria-hidden="true" /> : null}
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              ))}
              {msg && <p role="status" className="ok">{msg}</p>}
              <div className="row" style={{ gap: 8 }}>
                <button type="button" className="btn btn-primary" disabled={busy} onClick={onSave}>Guardar avatar</button>
                <Link className="btn" to="/alumno">Volver al inicio</Link>
              </div>
            </div>
          </div>
        )}
      </section>
    </AppShell>
  );
}
