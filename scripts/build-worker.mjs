// Empaqueta la web compilada (dist/) dentro de un Worker de Cloudflare que la sirve.
// Uso: npm run build && node scripts/build-worker.mjs  →  genera worker-dist/worker.js
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.json': 'application/json', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json',
};

function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const files = {};
for (const p of walk('dist')) {
  const path = '/' + relative('dist', p).split('\\').join('/');
  if (path === '/_redirects') continue; // la vuelta a index.html la hace el propio Worker
  files[path] = [TYPES[extname(p)] ?? 'application/octet-stream', readFileSync(p).toString('base64')];
}

const worker = `// Generado por scripts/build-worker.mjs: no editar a mano.
const FILES = ${JSON.stringify(files)};
const cache = new Map();
function body(path) {
  if (!cache.has(path)) cache.set(path, Uint8Array.from(atob(FILES[path][1]), (c) => c.charCodeAt(0)));
  return cache.get(path);
}
const SECURITY = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'DENY' };
export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Método no permitido', { status: 405 });
    // Las rutas de la aplicación (/admin, /profesor/…) devuelven index.html.
    const path = FILES[url.pathname] ? url.pathname : '/index.html';
    const headers = {
      ...SECURITY,
      'Content-Type': FILES[path][0],
      'Cache-Control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
    };
    return new Response(request.method === 'HEAD' ? null : body(path), { headers });
  },
};
`;
mkdirSync('worker-dist', { recursive: true });
writeFileSync('worker-dist/worker.js', worker);
console.log(`worker-dist/worker.js: ${Object.keys(files).length} archivos, ${(worker.length / 1024).toFixed(0)} KB`);
