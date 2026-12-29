/*
 * Runs after `vite build`. Renders every page to real HTML (so search engines and first-time
 * visitors get content immediately), then writes sitemap.xml, robots.txt and 404.html.
 */
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const ssr = path.join(root, 'dist-ssr');
const { render, headHtml, allPaths, metaFor, SITE_URL, studio } = await import(
  pathToFileURL(path.join(ssr, 'entry-server.js')).href
);

const template = await readFile(path.join(dist, 'index.html'), 'utf8');
for (const slot of ['<!--head-->', '<!--app-->'])
  if (!template.includes(slot)) throw new Error(`index.html is missing ${slot}`);
const verification = process.env.GOOGLE_SITE_VERIFICATION || studio.googleVerification;
const HOME_ONLY = /\s*<!--home-->[\s\S]*?<!--\/home-->/g;

async function page(url, file) {
  const html = render(url);
  if (!html || html.length < 400) throw new Error(`${url} rendered almost nothing (${html.length} characters)`);
  let out = template.replace('<!--head-->', () => headHtml(url, { verification })).replace('<!--app-->', () => html);
  if (url !== '/') out = out.replace(HOME_ONLY, '');
  const target = path.join(dist, file);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, out);
}

const paths = allPaths();
for (const p of paths) await page(p, p === '/' ? 'index.html' : `${p.slice(1)}.html`);
await page('/404', '404.html');

const today = new Date().toISOString().slice(0, 10);
const x = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const weight = (p) =>
  p === '/'
    ? '1.0'
    : p.startsWith('/services/') || p === '/projects'
      ? '0.9'
      : p.split('/').length === 4
        ? '0.7'
        : '0.8';
const urls = paths.map((p) => {
  const m = metaFor(p);
  const images = (m.images ?? [])
    .map((i) => `\n    <image:image><image:loc>${x(i.loc)}</image:loc></image:image>`)
    .join('');
  return `  <url>\n    <loc>${x(m.canonical)}</loc>\n    <lastmod>${today}</lastmod>\n    <priority>${weight(p)}</priority>${images}\n  </url>`;
});
await writeFile(
  path.join(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join('\n')}\n</urlset>\n`,
);
await writeFile(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);
await rm(ssr, { recursive: true, force: true });
console.log(`Prerendered ${paths.length} pages + 404, sitemap.xml and robots.txt for ${SITE_URL}`);
