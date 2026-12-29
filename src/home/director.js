/*
 * Directs the 3D house behind the home page. Reads where the page is scrolled to and decides what the
 * camera, light, doors and drawing should do. Three stretches of the page are see-through:
 *
 *   #walk     walk through the house as you scroll
 *   #process  a plan drawing that becomes a finished room, which you can then restyle
 *   #contact  the front of the house in the evening
 *
 * Everywhere else the canvas is covered and nothing is drawn.
 */
import { clamp, damp, lerp, onTick, smooth, span } from '../lib/ticker';
import { listenForTilt, tilt } from '../lib/tilt';
import { BALANCE } from '../three/looks';
import { BUILD, FRONT, WALK, pose, still } from '../three/rig';
import { look } from './look';

/** Scroll ranges (share of the walk) during which each room's card is up. */
const STOPS = [
  { id: 'living', from: 0.205, to: 0.395 },
  { id: 'office', from: 0.468, to: 0.595 },
  { id: 'cafe', from: 0.668, to: 0.8 },
  { id: 'terrace', from: 0.885, to: 2 },
];
/** Where each step of the process section begins, and where the last one ends. */
const STEPS = [0, 0.2, 0.45, 0.7, 0.9];
/** Exposure for morning, afternoon, evening and night in the finished room. */
const ROOM_EXPOSURE = [1.56, 1.4, 1.56, 1.3];

const exposureAt = (mood) => {
  const i = Math.min(2, Math.floor(mood));
  return lerp(ROOM_EXPOSURE[i], ROOM_EXPOSURE[i + 1], clamp(mood - i));
};
/** Neutral by day, corrected for lamplight by `share` once the lamps are on. */
const balanceAt = (mood, share) => BALANCE.day.map((v, i) => lerp(v, BALANCE.lamps[i], span(mood, 1, 2) * share));
const blankPose = () => ({ cam: [0, 0, 0], look: [0, 0, 0] });

export function directHouse(stage, canvas) {
  const root = document.documentElement;
  const one = (q) => document.querySelector(q),
    all = (q) => [...document.querySelectorAll(q)];
  const walk = one('#walk'),
    process = one('#process'),
    contact = one('#contact');
  const wall = one('.hero-wall'),
    cue = one('.walk-cue'),
    hint = one('.look-hint'),
    tabs = one('.rooms');
  const stops = STOPS.map((s) => ({
    ...s,
    el: one(`[data-stop="${s.id}"]`),
    tab: one(`[data-room="${s.id}"]`),
    shown: 0,
  }));
  const steps = all('[data-step]'),
    dims = all('.dim'),
    controls = one('.restyle');

  const modest =
    window.matchMedia('(pointer: coarse)').matches ||
    Math.min(window.innerWidth, window.innerHeight) < 700 ||
    (navigator.deviceMemory ?? 8) <= 4;
  const quality = modest ? 'low' : 'high';
  let ratio = Math.min(window.devicePixelRatio || 1, 1.75);

  let house = null,
    plan = null,
    dimensions = [],
    born = 0,
    asleep = 0, // set while the system has taken the graphics context away
    drawn = false, // whether the stage has a picture for the current stretch of the page
    dead = false;
  let zone = '',
    doors = 0,
    hour = null,
    wallAtStart = null;
  const at = { walk: 0, process: 0 }; // smoothed scroll progress
  const eye = { x: 0, y: 0, toX: 0, toY: 0 }; // pointer or phone tilt, -0.5..0.5
  const turn = { now: 0, to: 0, from: 0, startX: 0, startY: 0, id: null, live: false, used: false }; // looking around by dragging, in radians
  const pace = { frames: 0, slow: 0, count: 0, movedAt: 0, last: 0 };
  const now_ = blankPose(),
    start_ = blankPose();

  /* ---------------------------------------------------------------- setting up */
  const aspect = () => stage.clientWidth / stage.clientHeight;
  // Resizing wipes the canvas, so it waits until just before the next picture is drawn: no blank frames.
  let resized = true;
  const fit = () => {
    resized = true;
  };
  const refit = () => {
    if (!resized) return;
    resized = false;
    house.resize(stage.clientWidth, stage.clientHeight, ratio);
    wallAtStart = null;
  };
  const aim = (p) => {
    const s = house.state;
    s.cam.copy(house.at(...p.cam));
    s.look.copy(house.at(...p.look));
    s.fov = p.fov;
    s.sx = p.sx;
    s.sy = p.sy;
    s.mood = p.mood;
    s.exposure = p.ex;
  };

  async function build() {
    try {
      const [{ createHouse, at: toWorld }, { createPlan, DIMENSIONS }] = await Promise.all([
        import('../three/house.js'),
        import('../three/planLines.js'),
      ]);
      if (dead) return;
      const h = await createHouse(canvas, { quality, dpr: ratio });
      if (dead) {
        h.dispose();
        return;
      }
      h.at = toWorld;
      house = h;
      dimensions = DIMENSIONS;
      plan = createPlan();
      plan.mesh.visible = false;
      h.extras.add(plan.mesh);
      look.attach(h);
      refit();
      aim(pose(WALK, 0, aspect(), now_));
      h.render(0);
      await h.compile();
      h.render(0);
      if (dead) return;
      stage.classList.add('is-live');
      born = performance.now();
      // the light someone is about to need comes first; a missing hour falls back to the nearest one
      h.loadMoods(zone === 'contact' ? ['night', 'evening', 'noon'] : ['noon', 'evening', 'night']).catch(() => {});
    } catch (err) {
      if (err?.code !== 'NO_WEBGL') console.warn('The 3D house could not start; showing pictures instead.', err);
      if (!dead) {
        house?.dispose();
        house = null;
        root.classList.remove('house-on');
      }
    }
  }

  /* ---------------------------------------------------------------- page: cards, clock, steps */
  function pageWalk(p) {
    for (const s of stops) {
      const k = smooth(span(p, s.from, s.from + 0.03)) * (1 - smooth(span(p, s.to - 0.03, s.to)));
      if (k === s.shown || !s.el) continue;
      s.shown = k;
      s.el.style.setProperty('--k', k.toFixed(3));
      s.el.classList.toggle('is-on', k > 0.5);
      s.tab?.classList.toggle('is-here', k > 0.5);
    }
    cue.style.opacity = 1 - span(p, 0.004, 0.03);
    tabs.classList.toggle('is-on', p > 0.06);
    hint.classList.toggle('is-on', !turn.used && p > 0.22 && p < 0.385);
    root.classList.toggle('dock-off', p > 0.05);
  }

  function pageProcess(p) {
    const current = p < STEPS[1] ? 0 : p < STEPS[2] ? 1 : p < STEPS[3] ? 2 : 3;
    steps.forEach((n, i) => {
      n.classList.toggle('is-on', i === current);
      n.style.setProperty('--fill', span(p, STEPS[i], STEPS[i + 1]).toFixed(3));
    });
    const night = p > 0.755,
      ready = p > 0.95;
    process.classList.toggle('is-night', night);
    process.classList.toggle('is-ready', ready);
    controls.inert = !ready;
    const ground = night ? '#dfd1bc' : '#f9f6f0';
    if (process.dataset.ground !== ground) process.dataset.ground = ground;
  }

  /* ---------------------------------------------------------------- picture: one function per zone */
  /** Turn the head by however far the visitor has dragged. */
  function lookAround(pose_, dt) {
    turn.now = damp(turn.now, turn.to, turn.live ? 14 : 5, dt);
    if (Math.abs(turn.now) < 0.0005) return;
    const x = pose_.look[0] - pose_.cam[0],
      y = pose_.look[1] - pose_.cam[1],
      c = Math.cos(turn.now),
      s = Math.sin(turn.now);
    pose_.look[0] = pose_.cam[0] + x * c - y * s;
    pose_.look[1] = pose_.cam[1] + x * s + y * c;
  }

  function drawWalk(time, dt, p) {
    const s = house.state,
      age = performance.now() - born;
    pose(WALK, p, aspect(), now_);
    doors = Math.max(smooth(clamp((age - 350) / 2300)), span(p, 0.01, 0.05));
    Object.assign(s, {
      level: true,
      mode: 'walk',
      bg: null,
      doors,
      shaft: 1,
      reflect: 1,
    });
    const sway = 0.09 + 0.16 * (1 - span(p, 0.05, 0.14));
    now_.cam[0] += eye.x * sway;
    now_.cam[2] -= eye.y * sway * 0.45;
    if (p > 0.16) now_.look[0] += eye.x * 0.5;
    if (Math.abs(p - pace.last) > 0.0004 || turn.live) pace.movedAt = time;
    if (!turn.live) turn.to *= Math.max(0, 1 - Math.abs(p - pace.last) * 60); // walking on turns the head back
    pace.last = p;
    lookAround(now_, dt);
    if (!wallAtStart) {
      aim(pose(WALK, 0, aspect(), start_));
      house.render(time);
      wallAtStart = [house.project(-2, 0, 1.5, {}), house.project(-1, 0, 1.5, {})];
    }
    aim(now_);
    s.mood = house.settle(now_.mood, dt);
    s.balance = balanceAt(s.mood, 0.5);
    house.render(time);
    paintHeadline(p);
  }

  /** The headline is painted on the facade: project two points of the wall and move the text with them. */
  function paintHeadline(p) {
    const [a0, b0] = wallAtStart,
      a = house.project(-2, 0, 1.5, {}),
      b = house.project(-1, 0, 1.5, {}),
      k = (b.x - a.x) / (b0.x - a0.x);
    const passed = now_.cam[1] > -0.6 || k > 5 || k <= 0;
    wall.classList.toggle('is-past', passed || p > 0.09);
    wall.style.opacity = passed ? 0 : 1 - smooth(span(k, 1.9, 3.4));
    if (!passed)
      wall.style.transform = `translate(${(a.x - a0.x * k).toFixed(2)}px, ${(a.y - a0.y * k).toFixed(2)}px) scale(${k.toFixed(4)})`;
  }

  function drawProcess(time, dt, p) {
    const s = house.state,
      u = house.uniforms;
    pose(BUILD, p, aspect(), now_);
    const dark = smooth(span(p, 0.7, 0.82)),
      grown = smooth(span(p, 0.2, 0.43));
    Object.assign(s, {
      level: false,
      mode: 'build',
      bg: look.ground(dark),
      doors: 1,
      shaft: 0,
      reflect: p > 0.5 ? 1 : 0,
    });
    u.uGrow.value = grown;
    u.uClay.value = p > 0.7 ? 0 : 1;
    u.uWipe.value = smooth(span(p, 0.46, 0.68));
    house.setBuildVisible(p > 0.18 ? grown : 0);
    plan.set(smooth(span(p, 0, 0.19)) * 1.02, 1 - span(p, 0.26, 0.42));
    if (p > 0.9) {
      now_.cam[0] += eye.x * 0.5;
      now_.cam[2] -= eye.y * 0.16;
    } else turn.to = 0;
    lookAround(now_, dt);

    // the hour follows the story until the visitor picks one, and again if they scroll back
    if (p < 0.86) look.mood = null;
    hour = look.mood === null || hour === null ? now_.mood : damp(hour, look.mood, 3.2, dt);
    aim(now_);
    s.mood = house.settle(hour, dt);
    s.exposure = lerp(1.45, exposureAt(s.mood), span(p, 0.7, 0.9));
    s.balance = balanceAt(s.mood, 1);
    look.ease(dt);
    house.render(time);

    dims.forEach((d, i) => {
      const q = house.project(...dimensions[i].at, {});
      d.style.transform = `translate(-50%, -50%) translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px)`;
      d.style.opacity = span(p, 0.14, 0.19) * (1 - span(p, 0.22, 0.28));
    });
  }

  function drawContact(time, dt) {
    still(FRONT, aspect(), now_);
    now_.cam[0] += eye.x * 0.3;
    now_.cam[2] -= eye.y * 0.12;
    doors = damp(doors, look.knock, 2.2, dt);
    const dusk = house.settle(now_.mood, dt) / now_.mood;
    aim(now_);
    Object.assign(house.state, {
      level: true,
      mode: 'walk',
      bg: null,
      doors,
      shaft: 1,
      reflect: 1,
      mood: dusk * now_.mood,
      exposure: lerp(1.05, now_.ex, dusk),
      balance: BALANCE.day.map((v, i) => lerp(v, BALANCE.dusk[i], dusk)),
    });
    house.render(time);
  }

  /* ---------------------------------------------------------------- every frame */
  const inView = (r) => r.bottom > 0 && r.top < window.innerHeight;
  const progress = (r) => clamp(-r.top / Math.max(1, r.height - window.innerHeight));
  /** Ease toward the scroll position, but jump when someone follows a link across the page. */
  const follow = (key, target, dt) => {
    at[key] = Math.abs(target - at[key]) > 0.35 ? target : damp(at[key], target, 7.5, dt);
    return at[key];
  };

  function tick(time, dt) {
    const rw = walk.getBoundingClientRect(),
      rp = process.getBoundingClientRect();
    const next = inView(rw)
      ? 'walk'
      : inView(rp)
        ? 'process'
        : inView(contact.getBoundingClientRect())
          ? 'contact'
          : '';
    if (next !== zone) {
      zone = next;
      stage.dataset.zone = zone;
      if (!zone) {
        stage.classList.remove('is-drawn');
        drawn = false;
      }
      root.classList.toggle('dock-off', Boolean(zone) && zone !== 'walk');
      turn.to = turn.now = 0;
      if (zone === 'contact') doors = look.knock;
      if (zone === 'process') at.process = progress(rp);
      if (zone !== 'process' && house) {
        house.uniforms.uClay.value = 0;
        house.uniforms.uGrow.value = 1;
        plan.mesh.visible = false;
      }
    }
    if (!zone) return;
    if (zone === 'walk') pageWalk(follow('walk', progress(rw), dt));
    if (zone === 'process') pageProcess(follow('process', progress(rp), dt));
    if (!house || asleep) return;

    // while nothing is moving, a phone only needs every other frame
    pace.count += 1;
    if (modest && zone !== 'process' && pace.count % 2 && time - pace.movedAt > 2.5) return;

    if (tilt.live) {
      eye.toX = tilt.x * 1.6;
      eye.toY = tilt.y;
    }
    eye.x = damp(eye.x, eye.toX, 2.6, dt);
    eye.y = damp(eye.y, eye.toY, 2.6, dt);
    refit();
    if (zone === 'walk') drawWalk(time, dt, at.walk);
    else if (zone === 'process') drawProcess(time, dt, at.process);
    else drawContact(time, dt);
    if (!drawn) {
      drawn = true;
      requestAnimationFrame(() => zone && stage.classList.add('is-drawn'));
    }
    keepPace(dt);
  }

  /** On slower machines give up resolution, never smoothness. */
  function keepPace(dt) {
    if (performance.now() - born < 3500) return;
    pace.frames += 1;
    if (dt > 0.03) pace.slow += 1;
    if (pace.frames < 50) return;
    if (pace.slow > 26 && ratio > 0.7) {
      ratio = Math.max(0.7, ratio * 0.8);
      fit();
    }
    pace.frames = 0;
    pace.slow = 0;
  }

  /* ---------------------------------------------------------------- losing and regaining the graphics card */
  /** Phones take WebGL away from pages in the background. Show the picture until it is given back. */
  const onLost = (e) => {
    e.preventDefault();
    stage.classList.remove('is-live', 'is-drawn');
    drawn = false;
    clearTimeout(asleep);
    asleep = setTimeout(() => root.classList.remove('house-on'), 12000); // not coming back: use the pictures
  };
  const onRestored = () => {
    clearTimeout(asleep);
    asleep = 0;
    if (dead || !house) return;
    root.classList.add('house-on');
    fit();
    stage.classList.add('is-live');
  };

  /* ---------------------------------------------------------------- listening */
  const onMove = (e) => {
    if (e.pointerType === 'mouse') {
      eye.toX = e.clientX / window.innerWidth - 0.5;
      eye.toY = e.clientY / window.innerHeight - 0.5;
    }
  };
  /** Dragging sideways looks around the room; dragging up or down is still scrolling. */
  const canTurn = () => (zone === 'walk' && at.walk > 0.2) || (zone === 'process' && at.process > 0.93);
  const onDown = (e) => {
    if (!canTurn() || e.target.closest('a, button, input, label, .chip-card, .restyle')) return;
    Object.assign(turn, { id: e.pointerId, startX: e.clientX, startY: e.clientY, from: turn.to, live: false });
  };
  const onDrag = (e) => {
    if (turn.id !== e.pointerId) return;
    const dx = e.clientX - turn.startX,
      dy = e.clientY - turn.startY;
    if (!turn.live) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) turn.id = null;
      if (Math.abs(dx) < 8 || turn.id === null) return;
      turn.live = turn.used = true;
      root.classList.add('is-looking');
    }
    turn.to = clamp(turn.from + (dx / window.innerWidth) * (modest ? 1.15 : 1.5), -0.75, 0.75);
  };
  const onUp = (e) => {
    if (turn.id !== e.pointerId) return;
    turn.id = null;
    turn.live = false;
    root.classList.remove('is-looking');
  };
  /** Tabbing to a link in a room walks there, so nothing in the house is out of reach of the keyboard. */
  const onFocus = (e) => {
    if (!e.target.matches(':focus-visible')) return;
    const stop = stops.find((x) => x.el?.contains(e.target));
    if (stop ? stop.shown > 0.5 : !wall.contains(e.target) || at.walk < 0.05) return;
    const p = stop ? (stop.from + Math.min(stop.to, 1)) / 2 : 0,
      r = walk.getBoundingClientRect();
    window.scrollTo({ top: r.top + window.scrollY + (r.height - window.innerHeight) * p });
  };

  listenForTilt();
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);
  walk.addEventListener('focusin', onFocus);
  window.addEventListener('pointermove', onMove, { passive: true });
  const looks = [
    ['pointerdown', onDown],
    ['pointermove', onDrag],
    ['pointerup', onUp],
    ['pointercancel', onUp],
  ];
  looks.forEach(([type, fn]) => window.addEventListener(type, fn, { passive: true }));
  const sizes = new ResizeObserver(fit);
  sizes.observe(stage);
  const stopTicking = onTick(tick, 10);
  const idle = window.requestIdleCallback
    ? window.requestIdleCallback(build, { timeout: 900 })
    : setTimeout(build, 250);

  return () => {
    dead = true;
    stopTicking();
    sizes.disconnect();
    window.removeEventListener('pointermove', onMove);
    looks.forEach(([type, fn]) => window.removeEventListener(type, fn));
    root.classList.remove('is-looking');
    walk.removeEventListener('focusin', onFocus);
    canvas.removeEventListener('webglcontextlost', onLost);
    canvas.removeEventListener('webglcontextrestored', onRestored);
    clearTimeout(asleep);
    if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
    else clearTimeout(idle);
    root.classList.remove('dock-off');
    stage.classList.remove('is-live', 'is-drawn');
    look.detach();
    plan?.dispose();
    house?.dispose();
  };
}
