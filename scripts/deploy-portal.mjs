// Publica la web de acceso (portal/) en Cloudflare Pages: https://reyapps.pages.dev
// Mete los archivos dentro de un _worker.js, así se sube en una sola petición.
// Uso: CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... node scripts/deploy-portal.mjs
import { readFileSync } from 'node:fs';

const { CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: account } = process.env;
if (!token || !account) throw new Error('Faltan CLOUDFLARE_API_TOKEN o CLOUDFLARE_ACCOUNT_ID');
const PROJECT = process.env.PAGES_PROJECT ?? 'reyapps';

const files = {
  '/': ['text/html; charset=utf-8', readFileSync('portal/index.html', 'utf8')],
  '/favicon.svg': ['image/svg+xml', readFileSync('portal/favicon.svg', 'utf8')],
};
const worker = `// Generado por scripts/deploy-portal.mjs: no editar a mano.
const FILES = ${JSON.stringify(files)};
export default {
  async fetch(request) {
    const { pathname } = new URL(request.url);
    const [type, body] = FILES[pathname] ?? FILES['/'];
    return new Response(request.method === 'HEAD' ? null : body, { headers: {
      'Content-Type': type,
      'Cache-Control': pathname === '/favicon.svg' ? 'public, max-age=86400' : 'public, max-age=300',
      'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin',
    } });
  },
};
`;

const form = new FormData();
form.set('manifest', '{}');
form.set('branch', 'main');
form.set('_worker.js', new Blob([worker], { type: 'application/javascript+module' }), '_worker.js');
const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/pages/projects/${PROJECT}/deployments`, {
  method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form,
});
const data = await res.json();
if (!data.success) throw new Error(JSON.stringify(data.errors));
console.log(`Publicado: https://${PROJECT}.pages.dev (${data.result.url})`);
