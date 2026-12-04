import { useEffect, useId, useState } from 'react';
import { formatGrade, gradeExercise, type GradeConfig } from '@shared/grade';

/** Simulador de nota (boceto 5): unas PPM y unos errores → nota con la configuración que se está editando. */
export default function GradeSimulator({ config, onStep }: { config: GradeConfig | null; onStep?: (step: number | null) => void }) {
  const id = useId();
  const [ppm, setPpm] = useState('145');
  const [errors, setErrors] = useState('9');
  const p = Number(ppm.replace(',', '.'));
  const e = Number(errors);
  const valid = config !== null && ppm !== '' && errors !== '' && Number.isFinite(p) && p >= 0 && Number.isInteger(e) && e >= 0;
  const r = valid ? gradeExercise(p, e, config) : null;

  useEffect(() => { onStep?.(r ? r.step : null); }, [r?.step]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section className="card stack simulator" aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`}>Simulador de nota</h2>
      <p className="muted small">Prueba la configuración con un resultado de ejemplo.</p>
      <div className="row" style={{ gap: 12 }}>
        <label className="field half"><span>PPM</span>
          <input inputMode="decimal" value={ppm} onChange={(ev) => setPpm(ev.target.value)} />
        </label>
        <label className="field half"><span>Errores</span>
          <input inputMode="numeric" value={errors} onChange={(ev) => setErrors(ev.target.value)} />
        </label>
      </div>
      {r && config ? (
        <>
          <dl className="sim-result">
            <div><dt>Nota por PPM</dt><dd>{formatGrade(r.ppmGrade)}</dd></div>
            <div>
              <dt>{`Errores de más (${e} − ${r.allowed} permitidos = ${r.excess} × ${formatGrade(config.penalty)})`}</dt>
              <dd className={r.excess ? 'error' : ''}>{r.excess ? `−${formatGrade(r.excess * config.penalty)}` : '0'}</dd>
            </div>
            <div className="sim-final"><dt>Nota final</dt><dd data-testid="nota-final" className={r.grade >= 5 ? 'ok' : 'error'}>{formatGrade(r.grade)}</dd></div>
          </dl>
          <p className="muted small">{`Con este resultado, el alumno ${r.grade >= 5 ? 'aprobaría' : 'no aprobaría'} el examen.`}</p>
        </>
      ) : (
        <p className="muted small">Escribe unas PPM y unos errores.</p>
      )}
    </section>
  );
}
