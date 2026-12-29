// Usage: npm run dev, then: node tools/house/stills.cjs [names]   (needs Playwright)
// Captures the poster and fallback pictures from the real-time house, so the picture and the live view match exactly.
const { chromium } = require('playwright');
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, '../../public/stills/');
fs.mkdirSync(OUT, { recursive: true });
const only = process.argv[2] ? process.argv[2].split(',') : null;
const list = [
  ['door-wide', 1920, 800, 'W', 0, { doors: 0 }, 1920],
  ['door-tall', 880, 1100, 'T', 0, { doors: 0 }, 880],
  ['open', 1600, 900, 'O', 0, { doors: 1 }, 1600],
  ['open-tall', 880, 1500, 'T', 0, { doors: 1 }, 880],
  ['living', 1200, 900, 'A', 0.3, {}, 1200],
  ['office', 1200, 900, 'A', 0.545, {}, 1200],
  ['cafe', 1200, 900, 'A', 0.735, {}, 1200],
  ['terrace', 1200, 900, 'A', 0.95, {}, 1200],
  ['evening', 1600, 1000, 'F', 0, { doors: 0.45 }, 1600],
  ['model', 1200, 900, 'B', 0.6, {}, 1200],
];
(async () => {
  const b = await chromium.launch({
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--enable-unsafe-swiftshader',
    ],
  });
  const p = await b.newPage({ viewport: { width: 1920, height: 1100 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => console.log('pageerror', e.message));
  await p.goto('http://127.0.0.1:5173/tools/house/viewer.html');
  await p.waitForFunction(() => window.ready || window.err, null, { timeout: 60000 });
  if (await p.evaluate(() => window.err)) {
    console.log(await p.evaluate(() => window.err));
    process.exit(1);
  }
  for (const [name, w, h, kind, prog, extra] of list) {
    if (only && !only.includes(name)) continue;
    const url = await p.evaluate(
      async ([w, h, kind, prog, extra]) => {
        const { WALK, BUILD, FRONT, pose, still } = await import('/src/three/rig.js');
        const { BALANCE } = await import('/src/three/looks.js');
        const H = window.h,
          c = H.renderer.domElement;
        const asp = kind === 'T' ? 0.6 : kind === 'W' ? 2 : w / h;
        const o = kind === 'F' ? still(FRONT, asp) : pose(kind === 'B' ? BUILD : WALK, prog, asp);
        if (kind === 'A') {
          o.sx = 0;
        }
        if (kind === 'B') {
          o.sx = 0;
          o.fov = 40;
        }
        c.style.width = w + 'px';
        c.style.height = h + 'px';
        H.resize(w, h, 1.5);
        const st = H.state;
        st.cam.copy(at(...o.cam));
        st.look.copy(at(...o.look));
        st.fov = o.fov;
        st.sx = o.sx;
        st.sy = o.sy;
        st.mood = o.mood;
        st.exposure = kind === 'B' ? 1.4 : o.ex;
        st.level = kind !== 'B';
        st.mode = kind === 'B' ? 'build' : 'walk';
        st.bg = kind === 'B' ? '#f9f6f0' : null;
        st.shaft = kind === 'B' ? 0 : 1;
        st.doors = extra.doors ?? 1;
        const lamps = Math.min(1, Math.max(0, o.mood - 1)) * 0.5;
        st.balance = kind === 'F' ? BALANCE.dusk : BALANCE.day.map((v, i) => v + (BALANCE.lamps[i] - v) * lamps);
        const u = H.uniforms;
        u.uClay.value = kind === 'B' ? 1 : 0;
        u.uWipe.value = kind === 'B' ? 0.55 : 1;
        u.uGrow.value = 1;
        H.setBuildVisible(1);
        H.render(3.2);
        return c.toDataURL('image/png');
      },
      [w, h, kind, prog, extra],
    );
    const buf = Buffer.from(url.split(',')[1], 'base64');
    const img = sharp(buf).resize(w, h);
    await img
      .clone()
      .avif({ quality: 50, effort: 6 })
      .toFile(OUT + name + '.avif');
    await img
      .clone()
      .jpeg({ quality: 80, mozjpeg: true })
      .toFile(OUT + name + '.jpg');
    console.log(
      name,
      fs.statSync(OUT + name + '.avif').size >> 10,
      'KB avif',
      fs.statSync(OUT + name + '.jpg').size >> 10,
      'KB jpg',
    );
  }
  await b.close();
})();
