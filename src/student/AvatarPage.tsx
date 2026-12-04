import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { saveAvatar, type AvatarConfig } from '../data/motivation';
import { toSpanishError } from '../lib/errors';
import { todayInMadrid } from '../lib/madrid';
import { PART_LABELS, PIECES, pieceLabel, resolveAvatar, type Part } from '../motivation/avatar';
import { motivationOf } from '../motivation/summary';
import AppShell from '../ui/AppShell';
import AvatarView from './AvatarView';
import { loadStudentContext, type StudentContext } from './context';
import StudentNav from './StudentNav';

type Props = { load?: () => Promise<StudentContext>; save?: (c: AvatarConfig) => Promise<void>; today?: string };

/** «Personalizar avatar»: casco, coche, visera, pegatina, accesorio y estela. */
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
            </div>
            <div className="stack">
              {(Object.keys(PART_LABELS) as Part[]).map((part) => (
                <fieldset key={part} className="avatar-part">
                  <legend>{PART_LABELS[part]}</legend>
                  <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
                    {PIECES.filter((p) => p.part === part).map((p) => {
                      const open = m.pieces.has(p.id);
                      return (
                        <button key={p.id} type="button" className="btn piece" aria-pressed={cfg[part] === p.id} disabled={!open}
                          onClick={() => setCfg({ ...cfg, [part]: p.id })}>
                          {p.part === 'helmet' || p.part === 'car' ? <span className="swatch" style={{ background: p.value }} aria-hidden="true" /> : null}
                          {open ? p.name : `${p.name} · ${pieceLabel(p)}`}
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
