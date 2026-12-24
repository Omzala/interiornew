import { useEffect, useRef } from 'react';
import { clamp, damp, lerp, onTick, smooth, span } from '../lib/ticker';
import { BUILD, FRONT, WALK, pose, still } from '../three/rig';
import { look as shared } from './look';

/*
 * One fixed canvas behind the home page. Three stretches of the page are see-through and give it a job:
 *   #walk     walk through the house as you scroll
 *   #process  a plan drawing that becomes a finished room, then a room you can restyle
 *   #contact  the front of the house in the evening
 * Everywhere else it is covered, and nothing is drawn.
 */
const STOPS = [
  { id: 'living', a: 0.205, b: 0.395 }, { id: 'office', a: 0.468, b: 0.595 }, { id: 'cafe', a: 0.668, b: 0.8 }, { id: 'terrace', a: 0.885, b: 2 },
];
const CLOCK = [[0, 7], [0.2, 8], [0.4, 11.5], [0.5, 14.5], [0.62, 18.2], [0.7, 19.6], [0.85, 21], [1, 21.75]];
const clockAt = (p) => { let i = 0; while (i < CLOCK.length - 2 && p > CLOCK[i + 1][0]) i += 1; const [a, b] = [CLOCK[i], CLOCK[i + 1]]; return lerp(a[1], b[1], span(p, a[0], b[0])); };
const clockText = (h) => { const m = Math.round((h * 60) / 5) * 5, hh = Math.floor(m / 60), mm = m % 60; return `${((hh + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${hh < 12 ? 'am' : 'pm'}`; };

export default function Stage() {
  const host = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const root = document.documentElement;
    if (!root.classList.contains('house-on')) return undefined;
    const el = host.current, canvas = canvasRef.current;
    const $ = (s) => document.querySelector(s);
    const walk = $('#walk'), proc = $('#process'), contact = $('#contact');
    const wall = $('.hero-wall'), cue = $('.walk-cue'), dial = $('.dial'), dialText = $('.dial-text'), skip = $('.walk-skip');
    const stops = STOPS.map((s) => ({ ...s, el: $(`[data-stop="${s.id}"]`), k: 0 }));
    const steps = [...document.querySelectorAll('[data-step]')], dims = [...document.querySelectorAll('.dim')], controls = $('.restyle');
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    const small = Math.min(window.innerWidth, window.innerHeight) < 700;
    const quality = coarse || small || (navigator.deviceMemory && navigator.deviceMemory <= 4) ? 'low' : 'high';
    const maxDpr = Math.min(window.devicePixelRatio || 1, quality === 'low' ? 1.5 : 1.75);
    let house = null, plan = null, DIMS = [], dead = false, ratio = maxDpr, born = 0;
    const s = { p: 0, bp: 0, zone: '', mx: 0, my: 0, tx: 0, ty: 0, doors: 0, rang: 0, ref: null, mood: null, frames: 0, slow: 0, last: 0, tick: 0 };
    const P = { cam: [0, 0, 0], look: [0, 0, 0] }, Q = { cam: [0, 0, 0], look: [0, 0, 0] };

    const size = () => ({ w: el.clientWidth, h: el.clientHeight });
    const fit = () => { if (!house) return; const { w, h } = size(); house.resize(w, h, ratio); s.ref = null; s.dirty = true; };
    const set = (out) => {
      const st = house.state; st.cam.copy(house.at(...out.cam)); st.look.copy(house.at(...out.look));
      st.fov = out.fov; st.sx = out.sx; st.sy = out.sy; st.mood = out.mood; st.exposure = out.ex;
    };

    async function start() {
      try {
        const [{ createHouse, at }, { createPlan, DIMENSIONS }] = await Promise.all([import('../three/house.js'), import('../three/planLines.js')]);
        if (dead) return;
        const h = await createHouse(canvas, { quality, dpr: ratio });
        if (dead) { h.dispose(); return; }
        h.at = at; plan = createPlan(); plan.mesh.visible = false; h.extras.add(plan.mesh); DIMS = DIMENSIONS; house = h; shared.attach(h);
        fit(); set(pose(WALK, 0, size().w / size().h, P)); h.state.doors = 0; h.render(0); await h.compile(); h.render(0);
        if (dead) return;
        el.classList.add('is-live'); born = performance.now();
        h.loadMoods(['noon', 'evening', 'night']).catch(() => {});
      } catch (err) {
        if (err?.code !== 'NO_WEBGL') console.warn('The 3D house could not start; showing pictures instead.', err);
        if (!dead) { house?.dispose(); house = null; root.classList.remove('house-on'); }
      }
    }

    const onMove = (e) => { if (e.pointerType === 'mouse') { s.tx = e.clientX / window.innerWidth - 0.5; s.ty = e.clientY / window.innerHeight - 0.5; } };
    const inView = (r, vh) => r && r.bottom > 0 && r.top < vh;
    const progress = (r, vh) => clamp(-r.top / Math.max(1, r.height - vh));

    function tick(now, dt) {
      const vh = window.innerHeight;
      const rw = walk?.getBoundingClientRect(), rp = proc?.getBoundingClientRect(), rc = contact?.getBoundingClientRect();
      const zone = inView(rw, vh) ? 'walk' : inView(rp, vh) ? 'process' : inView(rc, vh) ? 'contact' : '';
      if (zone !== s.zone) { s.zone = zone; el.dataset.zone = zone; root.classList.toggle('dock-off', zone === 'walk' || zone === 'process'); if (zone === 'process') s.bp = progress(rp, vh); }
      if (!zone) return;
      // copy follows the scroll even before the 3D is ready
      if (zone === 'walk') {
        const target = progress(rw, vh); s.p = Math.abs(target - s.p) > 0.35 ? target : damp(s.p, target, 7.5, dt); const p = s.p;
        for (const st of stops) { const k = smooth(span(p, st.a, st.a + 0.03)) * (1 - smooth(span(p, st.b - 0.03, st.b))); if (Math.abs(k - st.k) > 0.001 || k === 0 || k === 1) { st.k = k; if (st.el) { st.el.style.setProperty('--k', k.toFixed(3)); st.el.classList.toggle('is-on', k > 0.5); } } }
        const tone = p > 0.41 ? 'dark' : 'light'; if (walk.dataset.tone !== tone) walk.dataset.tone = tone;
        if (cue) cue.style.opacity = 1 - span(p, 0.004, 0.03);
        if (skip) { const on = p > 0.02 && p < 0.86; skip.classList.toggle('is-on', on); }
        if (dial) { const h = clockAt(p); dial.style.setProperty('--t', ((h - 6) / 17).toFixed(4)); dial.classList.toggle('is-on', p > 0.02 && p < 0.985); dial.classList.toggle('is-night', h > 18.6); const tx = clockText(h); if (dialText && dialText.textContent !== tx) dialText.textContent = tx; }
      }
      if (zone === 'process') {
        const target = progress(rp, vh); s.bp = Math.abs(target - s.bp) > 0.35 ? target : damp(s.bp, target, 7, dt); const p = s.bp;
        const at = p < 0.2 ? 0 : p < 0.45 ? 1 : p < 0.7 ? 2 : 3;
        steps.forEach((n, i) => { n.classList.toggle('is-on', i === at); n.classList.toggle('is-past', i < at); n.style.setProperty('--fill', clamp((p - [0, 0.2, 0.45, 0.7][i]) / [0.2, 0.25, 0.25, 0.2][i]).toFixed(3)); });
        const night = p > 0.755; proc.classList.toggle('is-night', night); if ((proc.dataset.tone === 'dark') !== night) { proc.dataset.tone = night ? 'dark' : 'light'; proc.dataset.ground = night ? '#2a0f26' : '#eef1ea'; } const ready = p > 0.93; if (controls && controls.inert === ready) { controls.inert = !ready; proc.classList.toggle('is-ready', ready); }
      }
      if (!house) return;

      // a visible tab with nothing changing on a phone does not need every frame
      s.tick += 1; if (quality === 'low' && s.tick % 2 && now - s.last > 2.5 && zone !== 'process') { return; }
      const { w, h } = size(), aspect = w / h, st = house.state;
      s.mx = damp(s.mx, s.tx, 2.6, dt); s.my = damp(s.my, s.ty, 2.6, dt);

      if (zone === 'walk') {
        const open = clamp((performance.now() - born - 350) / 2300); s.doors = Math.max(smooth(open), span(s.p, 0.01, 0.05)); s.rang = clamp((performance.now() - born - 900) / 2600);
        pose(WALK, s.p, aspect, P); st.level = true; st.mode = 'walk'; st.bg = null; st.doors = s.doors; st.rangoli = Math.max(s.rang, span(s.p, 0, 0.04)); st.shaft = 1; st.reflect = 1;
        house.uniforms.uClay.value = 0; house.uniforms.uGrow.value = 1; plan.mesh.visible = false; dims.forEach((d) => { d.style.opacity = 0; });
        const sway = 0.16 * (1 - span(s.p, 0.05, 0.14)) + 0.09; P.cam[0] += s.mx * sway; P.cam[2] -= s.my * sway * 0.45; if (s.p > 0.16) { P.look[0] += s.mx * 0.5; }
        set(P); if (st.mood !== P.mood) st.mood = P.mood; if (Math.abs(s.p - s.lastP) > 0.0004) s.last = now; s.lastP = s.p;
        house.render(now);
        if (wall) {
          // the headline is painted on the facade: project two points of the wall and move the text with them
          if (!s.ref) { const base = pose(WALK, 0, aspect, Q); set(base); house.render(now); s.ref = [house.project(-2, 0, 1.5, {}), house.project(-1, 0, 1.5, {})]; set(P); house.render(now); }
          const a = house.project(-2, 0, 1.5, {}), b = house.project(-1, 0, 1.5, {}), [A, B] = s.ref, k = (b.x - a.x) / (B.x - A.x), gone = !(P.cam[1] < -0.6) || k > 5 || k <= 0;
          wall.classList.toggle('is-past', gone || s.p > 0.09); if (gone) wall.style.opacity = 0;
          if (!gone) { wall.style.transform = `translate(${(a.x - A.x * k).toFixed(2)}px, ${(a.y - A.y * k).toFixed(2)}px) scale(${k.toFixed(4)})`; wall.style.opacity = 1 - smooth(span(k, 1.9, 3.4)); }
        }
      } else if (zone === 'process') {
        const p = s.bp, u = house.uniforms; pose(BUILD, p, aspect, P); st.mode = 'build'; st.doors = 1; st.shaft = 0; st.reflect = p > 0.5 ? 1 : 0;
        u.uGrow.value = smooth(span(p, 0.2, 0.43)); u.uClay.value = 1; u.uWipe.value = smooth(span(p, 0.46, 0.68)); if (p > 0.7) u.uClay.value = 0;
        const dark = smooth(span(p, 0.7, 0.82)); st.bg = shared.ground(dark); proc.style.setProperty('--dark', dark.toFixed(3));
        st.level = false; const show = p > 0.18; house.setBuildVisible(show ? u.uGrow.value : 0); plan.set(smooth(span(p, 0.0, 0.19)) * 1.02, 1 - span(p, 0.26, 0.42));
        if (p > 0.9) { P.cam[0] += s.mx * 0.5; P.cam[2] -= s.my * 0.16; }
        if (s.mood === null) s.mood = P.mood; const want = shared.mood ?? P.mood; s.mood = shared.mood === null ? P.mood : damp(s.mood, want, 3.2, dt); if (p < 0.86) { shared.mood = null; s.mood = P.mood; }
        set(P); st.mood = s.mood; st.exposure = lerp(1.62, [1.7, 1.55, 1.85, 2.0][Math.round(clamp(s.mood, 0, 3))], span(p, 0.7, 0.9)); shared.ease(dt); house.render(now);
        dims.forEach((d, i) => { const q = house.project(...DIMS[i].at, {}); d.style.transform = `translate(-50%, -50%) translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px)`; d.style.opacity = span(p, 0.14, 0.19) * (1 - span(p, 0.22, 0.28)); });
      } else {
        still(FRONT, aspect, P); st.level = true; P.cam[0] += s.mx * 0.3; P.cam[2] -= s.my * 0.12; st.mode = 'walk'; st.bg = null; st.shaft = 1; st.reflect = 1; st.rangoli = 1;
        house.uniforms.uClay.value = 0; house.uniforms.uGrow.value = 1; plan.mesh.visible = false; s.doors = damp(s.doors, shared.knock, 2.2, dt); st.doors = s.doors; set(P); house.render(now);
      }

      // drop resolution, never smoothness, on slower machines
      if (performance.now() - born > 3500) { s.frames += 1; if (dt > 0.03) s.slow += 1; if (s.frames >= 50) { if (s.slow > 26 && ratio > 0.7) { ratio = Math.max(0.7, ratio * 0.8); fit(); } s.frames = 0; s.slow = 0; } }
    }

    // Tabbing to a link in a room walks there, so nothing in the house is out of reach of the keyboard.
    const onFocus = (e) => {
      const stop = stops.find((x) => x.el?.contains(e.target)); const p = stop ? (stop.a + Math.min(stop.b, 1)) / 2 : wall?.contains(e.target) ? 0 : null;
      if (p === null || (stop ? stop.k > 0.5 : s.p < 0.05) || !e.target.matches(':focus-visible')) return;
      const r = walk.getBoundingClientRect(); window.scrollTo({ top: r.top + window.scrollY + (r.height - window.innerHeight) * p, behavior: 'auto' });
    };
    walk?.addEventListener('focusin', onFocus);
    window.addEventListener('pointermove', onMove, { passive: true });
    const ro = new ResizeObserver(fit); ro.observe(el);
    const off = onTick(tick, 10);
    const idle = window.requestIdleCallback ? window.requestIdleCallback(start, { timeout: 900 }) : setTimeout(start, 250);
    return () => {
      dead = true; off(); ro.disconnect(); window.removeEventListener('pointermove', onMove); walk?.removeEventListener('focusin', onFocus);
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle); else clearTimeout(idle);
      root.classList.remove('dock-off'); shared.detach(); plan?.dispose(); house?.dispose(); el.classList.remove('is-live');
    };
  }, []);

  return (
    <div className="stage" ref={host} aria-hidden="true">
      <picture className="stage-poster">
        <source media="(max-aspect-ratio: 1/1)" type="image/avif" srcSet="/stills/door-tall.avif" />
        <source media="(max-aspect-ratio: 1/1)" srcSet="/stills/door-tall.jpg" />
        <source type="image/avif" srcSet="/stills/door-wide.avif" />
        <img src="/stills/door-wide.jpg" alt="" fetchPriority="high" decoding="async" />
      </picture>
      <canvas ref={canvasRef} />
    </div>
  );
}
