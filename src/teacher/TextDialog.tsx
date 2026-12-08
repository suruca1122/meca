import { useState, type FormEvent } from 'react';
import { saveText, type CustomText } from '../data/texts';
import { toSpanishError } from '../lib/errors';
import { normalizeText, untypableChars } from '../practice/chars';
import Dialog from '../ui/Dialog';

type Draft = { id?: string; title: string; body: string; forPractice: boolean; forExam: boolean; shared: boolean };

type Props = {
  text?: CustomText;
  save?: (t: Draft) => Promise<unknown>;
  onClose: () => void;
  onSaved: () => void;
};

export default function TextDialog({ text, save = saveText, onClose, onSaved }: Props) {
  const [title, setTitle] = useState(text?.title ?? '');
  const [body, setBody] = useState(text?.body ?? '');
  const [forPractice, setForPractice] = useState(text?.forPractice ?? true);
  const [forExam, setForExam] = useState(text?.forExam ?? false);
  const [shared, setShared] = useState(text?.shared ?? false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const clean = normalizeText(body);
  const bad = untypableChars(clean);
  const noUse = !forPractice && !forExam;
  const canSave = !busy && title.trim() !== '' && clean !== '' && bad.length === 0 && !noUse;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!canSave) return;
    setBusy(true);
    setError(null);
    try {
      await save({ ...(text ? { id: text.id } : {}), title: title.trim(), body: clean, forPractice, forExam, shared });
      onSaved();
    } catch (err) {
      setError(toSpanishError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog title={text ? 'Editar texto' : 'Nuevo texto'} onClose={onClose}>
      <form className="dialog-body" onSubmit={submit}>
        <label className="field"><span>Título</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={120} />
        </label>
        <label className="field"><span>Texto</span>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={8} maxLength={20000} required />
        </label>
        <p className="muted small">{`${clean.length} caracteres`}</p>
        {bad.length > 0 && (
          <p role="alert" className="error">{`Estos caracteres no se pueden escribir con un teclado español: ${bad.join(' ')}. Cámbialos antes de guardar.`}</p>
        )}
        {clean && clean !== body && (
          <details><summary>Vista previa (así lo escribirá el alumnado)</summary><pre className="text-preview">{clean}</pre></details>
        )}
        <fieldset className="stack" style={{ border: 0, padding: 0, gap: 6 }}>
          <label><input type="checkbox" checked={forPractice} onChange={(e) => setForPractice(e.target.checked)} /> Para practicar</label>
          <label><input type="checkbox" checked={forExam} onChange={(e) => setForExam(e.target.checked)} /> Para exámenes</label>
          <label><input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} /> Compartir con el departamento</label>
        </fieldset>
        {noUse && <p className="error">Marca al menos un uso</p>}
        {error && <p role="alert" className="error">{error}</p>}
        <div className="dialog-actions">
          <button type="button" className="btn" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn btn-primary" disabled={!canSave}>Guardar</button>
        </div>
      </form>
    </Dialog>
  );
}
