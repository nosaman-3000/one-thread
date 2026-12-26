// The page as a plain host would serve it.   node serve.mjs [port] [--lan]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url)), port = +(process.argv[2] || 5206), types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if (!f.startsWith(root + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end() }
  const e = path.extname(f), h = { 'Content-Type': types[e] || 'application/octet-stream', 'Cache-Control': 'no-store' }, zip = /html|js|css|json|svg/.test(e) && /gzip/.test(q.headers['accept-encoding'] || ''); if (zip) h['Content-Encoding'] = 'gzip'; r.writeHead(200, h); const s = fs.createReadStream(f); zip ? s.pipe(zlib.createGzip()).pipe(r) : s.pipe(r) })
  .listen(port, process.argv.includes('--lan') ? '0.0.0.0' : '127.0.0.1', () => console.log('one thread', port)); // --lan: only when a real phone on the same wifi should see it
