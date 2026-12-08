import { useState } from 'react';
import { BRAND_SUBTITLE } from './Brand';

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

export default function PasswordReveal({ username, password, fullName }: { username: string; password: string; fullName?: string }) {
  const [copied, setCopied] = useState(false);
  const text = `Usuario: ${username}\nClave: ${password}`;

  async function copy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
  }

  function print() {
    const w = window.open('', '_blank', 'width=480,height=400');
    if (!w) return;
    w.document.write(`<!doctype html><meta charset="utf-8"><title>Acceso a Meca-Rey</title>
      <body style="font-family:system-ui;padding:32px"><h1 style="margin:0">Meca-Rey</h1><p>${BRAND_SUBTITLE}</p>
      ${fullName ? `<p><strong>${escapeHtml(fullName)}</strong></p>` : ''}
      <p style="font-size:20px">Usuario: <strong>${escapeHtml(username)}</strong><br>Clave: <strong>${escapeHtml(password)}</strong></p>
      <p>Guarda esta ficha. Si olvidas la clave, pídele a tu profesor/a una nueva.</p></body>`);
    w.document.close();
    w.print();
  }

  return (
    <div className="stack">
      <div className="secret">
        <div>Usuario: <strong>{username}</strong></div>
        <div>Clave: <strong>{password}</strong></div>
      </div>
      <p className="error">Apúntala ahora: no se volverá a mostrar.</p>
      <div className="dialog-actions">
        <button type="button" className="btn" onClick={copy}>Copiar</button>
        <button type="button" className="btn" onClick={print}>Imprimir ficha</button>
      </div>
      {copied && <p className="ok" role="status">Copiado.</p>}
    </div>
  );
}
