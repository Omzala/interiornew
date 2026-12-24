import details from '../data/project-images.json';

const AVIF = [480, 960, 1600];

export const photoSrc = (slug, id) => `/projects/${slug}/img_${id}.jpg`;

/** Everything needed to show one project photo well: sources, true size, placeholder colour and depth map. */
export function imageSet(src) {
  const d = details[src] ?? { width: 4, height: 3, color: '#cfc6ba' };
  const base = src.replace(/\.jpg$/, '');
  return {
    width: d.width,
    height: d.height,
    ratio: d.width / d.height,
    color: d.color,
    avif: AVIF.map((w) => `${base}-${w}.avif ${w}w`).join(', '),
    jpg: `${base}-320.jpg 320w, ${base}-1000.jpg 1000w, ${src} 2000w`,
    src: `${base}-1000.jpg`,
    full: src,
    depth: base.replace('/projects/', '/depth/') + '.webp',
  };
}
