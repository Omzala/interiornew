// The doorstep rangoli, drawn from nested arches in the house colours.  Usage: node rangoli.cjs <out.png>  (needs Playwright)
const { chromium } = require('playwright');
const fs = require('fs');
const C = {
  chuna: '#f6f1e6',
  kesar: '#eea23a',
  jamun: '#8c2f57',
  gulabi: '#e79c93',
  pista: '#6f9e86',
  neel: '#3d5f96',
};
const P = [];
const R = Math.PI * 2,
  rad = (n, f) => Array.from({ length: n }, (_, i) => f((i * R) / n, i)).join('');
const arch = (a, r0, w, h, o) => {
  // an arched doorway standing on radius r0, pointing outwards
  const d = (a * 180) / Math.PI + 90;
  return `<g transform="rotate(${d.toFixed(2)}) translate(0 ${-r0})"><path d="M${-w / 2} 0V${-(h - w / 2)}a${w / 2} ${w / 2} 0 0 1 ${w} 0V0z" ${o}/></g>`;
};
const petal = (a, r0, w, h, o) =>
  `<g transform="rotate(${((a * 180) / Math.PI + 90).toFixed(2)}) translate(0 ${-r0})"><path d="M0 0C${w} ${-h * 0.3} ${w * 0.72} ${-h * 0.78} 0 ${-h}C${-w * 0.72} ${-h * 0.78} ${-w} ${-h * 0.3} 0 0z" ${o}/></g>`;
const dot = (a, r, s, c) =>
  `<circle cx="${(Math.cos(a) * r).toFixed(1)}" cy="${(Math.sin(a) * r).toFixed(1)}" r="${s}" fill="${c}"/>`;
const ring = (r, w, c) => `<circle r="${r}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const n = 16,
  h = R / n / 2;
let s =
  `<circle r="26" fill="${C.kesar}"/>${ring(33, 5, C.chuna)}` +
  rad(8, (a) => petal(a, 38, 17, 62, `fill="${C.jamun}" stroke="${C.chuna}" stroke-width="4"`)) +
  rad(8, (a) => petal(a + R / 16, 44, 11, 44, `fill="${C.gulabi}"`)) +
  ring(112, 5, C.chuna) +
  rad(32, (a) => dot(a, 123, 4.2, C.kesar)) +
  ring(134, 4, C.chuna) +
  rad(
    n,
    (a) =>
      arch(a, 142, 50, 96, `fill="${C.pista}" stroke="${C.chuna}" stroke-width="5"`) +
      arch(a, 142, 32, 72, `fill="${C.gulabi}"`) +
      arch(a, 142, 15, 46, `fill="${C.jamun}"`),
  ) +
  rad(n, (a) => dot(a + h, 232, 7, C.kesar) + dot(a + h, 214, 4, C.chuna)) +
  ring(256, 4, C.chuna) +
  rad(n * 2, (a, i) => petal(a, 262, 13, 46, `fill="${i % 2 ? C.neel : C.kesar}" fill-opacity=".96"`)) +
  ring(318, 5, C.chuna) +
  rad(64, (a) => dot(a, 331, 4.4, C.chuna)) +
  rad(n, (a) => petal(a, 340, 15, 38, `fill="${C.jamun}"`) + dot(a + h, 354, 6, C.gulabi) + dot(a, 388, 5, C.chuna));
// powder edge: roughen like hand-poured colour
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="-400 -400 800 800"><filter id="p" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".22" numOctaves="2" seed="4" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="5.5" xChannelSelector="R" yChannelSelector="G" result="d"/><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="2" seed="9" result="g"/><feColorMatrix in="g" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -2.2 2.15" result="m"/><feComposite in="d" in2="m" operator="in"/></filter><g filter="url(#p)">${s}</g></svg>`;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 800, height: 800 } });
  await p.setContent(`<style>*{margin:0}</style>${svg}`);
  await p.screenshot({ path: process.argv[2], omitBackground: true });
  await b.close();
})();
