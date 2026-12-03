import type { TypingState } from './engine';

/** Texto que se escribe: verde lo correcto, rojo y subrayado lo erróneo, y la siguiente letra resaltada. */
export default function TextView({ state }: { state: TypingState }) {
  const pos = state.typed.length;
  return (
    <div className="typing-text" data-testid="texto" aria-hidden="true">
      {[...state.target].map((c, i) => {
        const cls = i < pos ? state.marks[i] : i === pos ? 'next' : '';
        const shown = c === '\n' ? '↵' : c === ' ' && cls === 'error' ? '·' : c;
        return (
          <span key={i}>
            <span data-i={i} className={cls}>{shown}</span>
            {c === '\n' && <br />}
          </span>
        );
      })}
    </div>
  );
}
