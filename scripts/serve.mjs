/* Serves dist/ the way the host does: clean URLs, real 404s, compression. Usage: npm run preview [port] */
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { createGzip } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const port = Number(process.argv[2]) || 4173;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml',
  '.txt': 'text/plain',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
  '.bin': 'application/octet-stream',
};
const isFile = (f) => existsSync(f) && statSync(f).isFile();

createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (url !== '/' && url.endsWith('/')) {
    res.writeHead(308, { Location: url.replace(/\/+$/, '') });
    res.end();
    return;
  }
  const base = path.normalize(path.join(dist, url));
  if (!base.startsWith(dist)) {
    res.writeHead(403);
    res.end();
    return;
  }
  const file = [base, `${base}.html`, path.join(base, 'index.html')].find(isFile);
  const target = file ?? path.join(dist, '404.html');
  const ext = path.extname(target);
  const head = {
    'Content-Type': TYPES[ext] ?? 'application/octet-stream',
    'Cache-Control': url.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
  };
  const zip =
    /html|javascript|css|json|xml|svg|plain/.test(head['Content-Type']) &&
    /gzip/.test(req.headers['accept-encoding'] ?? '');
  res.writeHead(
    file ? 200 : 404,
    zip
      ? { ...head, 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' }
      : { ...head, 'Content-Length': statSync(target).size },
  );
  if (zip) createReadStream(target).pipe(createGzip()).pipe(res);
  else createReadStream(target).pipe(res);
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}`));
