/*
 * Prepares project photos for the web:  npm run photos
 *
 * Reads the originals in "project photos/", writes JPEG and AVIF sizes to public/projects/<slug>/
 * and records width, height and average colour in src/data/project-images.json.
 * Existing files are kept unless you pass --force. Originals are never changed.
 */
import { mkdir, readdir, writeFile, access } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const force = process.argv.includes('--force');

/* Add a line here for each new project folder. */
const FOLDERS = {
  'residential/Aaranya 99': 'aaranya-99',
  'residential/ankleshwar': 'ankleshwar',
  'residential/auro vivanta': 'auro-vivanta',
  'residential/hiya horizon': 'hiya-horizon',
  'residential/Krishnapark waghodia': 'krishnapark-waghodia',
  'residential/Samriddhi 60 onyx': 'samriddhi-60-onyx',
  'residential/vriund (2 Properties)': 'vriund-residences',
  'commercial/Ahmedabad office': 'ahmedabad-office',
  'commercial/janmahal Sayajigunj office': 'janmahal-sayajigunj-office',
  'commercial/manjalpur office': 'manjalpur-office',
  'commercial/racecourse office': 'racecourse-office',
  'commercial/studio': 'studio',
  'industrial/Industrial jayant packing': 'jayant-packing',
};
const JPEG = [
  [320, '-320'],
  [1000, '-1000'],
  [2000, ''],
];
const AVIF = [480, 960, 1600];

const exists = (f) =>
  access(f).then(
    () => true,
    () => false,
  );
const jobs = [];
for (const [folder, slug] of Object.entries(FOLDERS)) {
  const dir = path.join(root, 'project photos', folder);
  if (!(await exists(dir))) {
    console.warn('Missing folder:', folder);
    continue;
  }
  for (const file of (await readdir(dir)).sort())
    if (/\.(png|jpe?g)$/i.test(file))
      jobs.push({ src: path.join(dir, file), slug, id: file.split('.')[0].toLowerCase() });
}

const meta = {};
async function run({ src, slug, id }) {
  const out = path.join(root, 'public/projects', slug);
  await mkdir(out, { recursive: true });
  const base = sharp(src).rotate().flatten({ background: '#ffffff' });
  const { data, info } = await base.clone().toBuffer({ resolveWithObject: true });
  const { dominant, channels } = await sharp(data).resize(64).stats();
  const c = channels
    .slice(0, 3)
    .map((ch, i) => Math.round(ch.mean * 0.75 + [dominant.r, dominant.g, dominant.b][i] * 0.25));
  meta[`/projects/${slug}/${id}.jpg`] = {
    width: info.width,
    height: info.height,
    color: `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`,
  };
  for (const [w, suffix] of JPEG) {
    const f = path.join(out, `${id}${suffix}.jpg`);
    if (force || !(await exists(f)))
      await sharp(data).resize({ width: w, withoutEnlargement: true }).jpeg({ quality: 85, mozjpeg: true }).toFile(f);
  }
  for (const w of AVIF) {
    const f = path.join(out, `${id}-${w}.avif`);
    if (force || !(await exists(f)))
      await sharp(data).resize({ width: w, withoutEnlargement: true }).avif({ quality: 52, effort: 4 }).toFile(f);
  }
}
const queue = [...jobs];
await Promise.all(
  Array.from({ length: Math.max(1, Math.min(4, os.cpus().length - 1)) }, async () => {
    for (let j; (j = queue.shift());) await run(j);
  }),
);
await writeFile(
  path.join(root, 'src/data/project-images.json'),
  `${JSON.stringify(Object.fromEntries(Object.entries(meta).sort()), null, 1)}\n`,
);
console.log(`Prepared ${jobs.length} photos.`);
