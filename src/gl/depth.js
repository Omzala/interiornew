/*
 * Photographs as spaces. Each project photo has a depth map (public/depth), so it can be drawn with
 * real parallax: near things move more than far things, and nearer things cover what is behind them.
 * Optionally the photo sits behind an arched opening in a thick wall.
 *
 * One hidden WebGL context draws every photo and copies the result to ordinary 2D canvases, so any
 * number of them can be on the page, scroll natively and be clipped or animated with CSS.
 */
import { clamp, damp, onTick } from '../lib/ticker';
import { listenForTilt, tilt } from '../lib/tilt';

const VS = `#version 300 es
in vec2 p; out vec2 q; void main(){ q = p*.5 + .5; gl_Position = vec4(p, 0., 1.); }`;

const FS = `#version 300 es
precision highp float;
in vec2 q; out vec4 o;
uniform sampler2D uImg, uDep; uniform vec2 uSize, uFit, uShift; uniform float uZoom, uLight, uThick, uArch, uHasDepth; uniform vec3 uPaint, uLamp;
float dep(vec2 u){
  if(uHasDepth > .5) return texture(uDep, u).r;
  vec2 c = abs(u - vec2(.5, .46))*2.; return clamp(max(c.x*.9, c.y)*.75, 0., 1.); // a plain room: walls near, middle far
}
// signed distance to an arched opening; p in units of its half width, h = height / half width
float arch(vec2 p, float h, float k){
  float top = h - k; vec2 d = vec2(abs(p.x) - 1., -p.y); float box = max(d.x, d.y);
  float a = length(vec2(p.x, p.y - top)*vec2(1., 1./max(k, .001))) - 1.;
  return p.y > top ? a : box;
}
void main(){
  float asp = uSize.y/uSize.x*2.; vec2 p = vec2(q.x*2. - 1., q.y*asp); float aa = 2./uSize.x;
  float alpha = 1.; float jamb = 0.; vec2 n = vec2(0.);
  if(uArch > 0.){
    alpha = smoothstep(aa, -aa, arch(p, asp, uArch));
    if(alpha <= 0.){ o = vec4(0.); return; }
    // the back edge of the wall, displaced by the viewpoint: what shows between the two is the jamb
    float s = 1. - uThick*.55; vec2 mid = vec2(0., asp*.5); vec2 off = uShift*vec2(2., asp)*uThick*7.5; vec2 b = (p - mid - off)/s + mid; b.y -= uThick*.12;
    float d = arch(b, asp, uArch); jamb = smoothstep(-aa, aa, d);
    float e = .01; n = normalize(vec2(arch(b + vec2(e, 0.), asp, uArch) - d, arch(b + vec2(0., e), asp, uArch) - d) + 1e-5);
  }
  vec2 u = (q - .5)*uFit; vec2 S = uShift*uFit; vec2 gx = dFdx(u), gy = dFdy(u);
  // walk from the nearest layer back until the photo's own depth is met
  const int N = 30; float f = .32, t = 1., dt = 1./float(N), pd = 0., pt = 1.; vec2 uv = u, puv = u;
  float miss = -1., pg = -1., mt = 1.; vec2 muv = u; // the closest near miss on the way
  for(int i = 0; i <= N; i++){
    uv = u/(1. + uZoom*(t - .15)) - S*(t - f) + .5; float z = dep(uv), g = z - t;
    if(g >= 0.){ float c = pt - pd; float w = c/(g + c + 1e-4); t = mix(pt, t, clamp(w, 0., 1.)); uv = u/(1. + uZoom*(t - .15)) - S*(t - f) + .5; break; }
    if(pg > g && pg > miss){ miss = pg; muv = puv; mt = pt; }
    pg = g; puv = uv; pd = z; pt = t; t -= dt;
  }
  uv = clamp(uv, .001, .999); vec3 c = textureGrad(uImg, uv, gx, gy).rgb;
  // narrowly missing something well in front means this pixel is on its outline: blend, so outlines stay smooth
  float rim = smoothstep(-.13, 0., miss)*smoothstep(.05, .14, mt - t);
  c = mix(c, textureGrad(uImg, clamp(muv, .001, .999), gx, gy).rgb, rim);
  float L = dot(c, vec3(.3,.59,.11)); vec3 dark = vec3(.10,.075,.15)*(.25 + L*.6); c = mix(dark, c*mix(uLamp, vec3(1.), smoothstep(.55, 1., uLight)), uLight);
  if(jamb > 0.){
    vec3 bounce = textureLod(uImg, clamp(uv, .06, .94), 5.).rgb*uLight; float side = .52 + .3*n.x + .2*n.y;
    float depthIn = clamp(-arch(p, asp, uArch)/max(uThick*.8, .001), 0., 1.);
    vec3 w = uPaint*(.34 + .42*side)*(1. - .28*depthIn)*(.35 + .65*uLight) + bounce*uPaint*(.12 + .5*depthIn);
    if(n.y < -.6) w = uPaint*(.4 + .42*uLight) + bounce*uPaint*.4; // the sill catches the light
    c = mix(c, w, jamb);
  }
  o = vec4(c*alpha, alpha);
}`;

let core = null;

function boot() {
  if (core !== null) return core;
  core = false;
  if (!document.documentElement.classList.contains('gpu')) return core; // decided in index.html
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: true,
  });
  if (!gl) return core;
  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = {};
  for (const n of [
    'uImg',
    'uDep',
    'uSize',
    'uFit',
    'uShift',
    'uZoom',
    'uLight',
    'uThick',
    'uArch',
    'uHasDepth',
    'uPaint',
    'uLamp',
  ])
    u[n] = gl.getUniformLocation(prog, n);
  gl.uniform1i(u.uImg, 0);
  gl.uniform1i(u.uDep, 1);
  gl.disable(gl.BLEND);
  gl.clearColor(0, 0, 0, 0);
  core = { canvas, gl, u, w: 0, h: 0, tex: new Map() };
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    core = false;
    views.forEach((v) => v.onLost?.());
  });
  return core;
}

function texture(key, source, grey) {
  const { gl, tex } = core;
  const known = tex.get(key);
  if (known) {
    known.used = performance.now();
    return known.t;
  }
  const t = gl.createTexture();
  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  if (grey) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, source);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  if (!grey) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, grey ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR);
  tex.set(key, { t, used: performance.now() });
  if (tex.size > 40) {
    // let go of photos nobody has looked at for a while
    const old = [...tex.entries()].sort((a, b) => a[1].used - b[1].used).slice(0, 12);
    old.forEach(([k, v]) => {
      gl.deleteTexture(v.t);
      tex.delete(k);
    });
  }
  return t;
}

const views = new Set();
const pointer = { x: 0.5, y: 0.5, live: false };
let stop = null;

function draw(v) {
  const c = core;
  if (!c) return;
  const { gl, u } = c;
  const W = v.canvas.width,
    H = v.canvas.height;
  if (W > c.w || H > c.h) {
    c.w = Math.max(c.w, W);
    c.h = Math.max(c.h, H);
    c.canvas.width = c.w;
    c.canvas.height = c.h;
  }
  const img = texture(v.img.currentSrc || v.img.src, v.img, false);
  const dep = v.depth ? texture(v.depth.src, v.depth, true) : null;
  gl.viewport(0, c.h - H, W, H);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, img);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, dep ?? img);
  const box = W / H,
    pic = v.img.naturalWidth / v.img.naturalHeight;
  const over = 1 / v.over;
  gl.uniform2f(u.uFit, (box > pic ? 1 : box / pic) * over, (box > pic ? pic / box : 1) * over);
  gl.uniform2f(u.uSize, W, H);
  gl.uniform2f(u.uShift, v.sx, v.sy);
  gl.uniform1f(u.uZoom, v.zoom);
  gl.uniform1f(u.uLight, v.light);
  gl.uniform1f(u.uThick, v.thick);
  gl.uniform1f(u.uArch, v.arch);
  gl.uniform1f(u.uHasDepth, dep ? 1 : 0);
  gl.uniform3fv(u.uPaint, v.paint);
  gl.uniform3fv(u.uLamp, v.lamp);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  v.ctx.clearRect(0, 0, W, H);
  v.ctx.drawImage(c.canvas, 0, 0, W, H, 0, 0, W, H);
}

let scale = 1,
  slow = 0,
  frames = 0;
/** On weaker graphics, soften the photos a little before letting movement stutter. */
function pace(dt) {
  frames += 1;
  if (dt > 0.03) slow += 1;
  if (frames < 45) return;
  if (slow > 24 && scale > 0.55) {
    scale *= 0.78;
    views.forEach((v) => v.size());
  }
  frames = 0;
  slow = 0;
}

function tick(now, dt) {
  const vw = window.innerWidth,
    vh = window.innerHeight;
  let drawn = 0;
  for (const v of views) {
    if (!v.on || !v.ready) continue;
    const r = v.canvas.getBoundingClientRect();
    if (r.bottom < -40 || r.top > vh + 40 || r.right < -40 || r.left > vw + 40 || !r.width) continue;
    const cx = (r.left + r.width / 2) / vw - 0.5,
      cy = (r.top + r.height / 2) / vh - 0.5;
    // mouse, then phone tilt, then plain scrolling: each moves the viewpoint
    const px = pointer.live ? pointer.x - 0.5 : tilt.x,
      py = pointer.live ? 0.5 - pointer.y : -tilt.y;
    const tx = clamp(px - cx * 0.55, -0.8, 0.8) * v.amp,
      ty = clamp(py * 0.55 + cy * 0.6, -0.8, 0.8) * v.amp;
    v.sx = damp(v.sx, tx, 4.5, dt);
    v.sy = damp(v.sy, ty, 5.5, dt);
    v.zoom = damp(v.zoom, v.zoomTo, v.zoomSpeed, dt);
    v.light = damp(v.light, v.lightTo, v.lightSpeed, dt);
    const key = `${v.sx.toFixed(4)}|${v.sy.toFixed(4)}|${v.zoom.toFixed(3)}|${v.light.toFixed(3)}|${v.canvas.width}x${v.canvas.height}`;
    if (key === v.key) continue;
    v.key = key;
    draw(v);
    drawn += 1;
    if (!v.shown) {
      v.shown = true;
      v.onShow?.();
    }
  }
  if (drawn) pace(dt);
}

function onMove(e) {
  if (e.pointerType === 'mouse') {
    pointer.x = e.clientX / window.innerWidth;
    pointer.y = e.clientY / window.innerHeight;
    pointer.live = true;
  }
}

const hexToRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

/**
 * Bring a photo to life on `canvas`. `img` is the <img> already on the page (its loaded file is reused).
 * Returns null when WebGL is unavailable, in which case the plain photo simply stays.
 */
export function depthView(
  canvas,
  img,
  depthUrl,
  {
    arch = 0,
    thick = 0.09,
    paint = '#c3d1c4',
    amp = 0.05,
    over = 1.08,
    light = 1,
    lamp = [1, 0.86, 0.68],
    maxDpr = arch ? 1.5 : 1.75,
    onShow,
  } = {},
) {
  if (!boot()) return null;
  const v = {
    canvas,
    img,
    ctx: canvas.getContext('2d'),
    depth: null,
    ready: false,
    on: false,
    shown: false,
    key: '',
    sx: 0,
    sy: 0,
    zoom: 0,
    zoomTo: 0,
    zoomSpeed: 3,
    light,
    lightTo: light,
    lightSpeed: 7,
    arch,
    thick,
    paint: hexToRgb(paint),
    lamp,
    amp,
    over,
    onShow,
    onLost: () => canvas.classList.remove('is-on'),
  };
  const size = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      k = Math.min(window.devicePixelRatio || 1, maxDpr) * scale;
    const W = Math.max(2, Math.round(w * k)),
      H = Math.max(2, Math.round(h * k));
    if (W !== canvas.width || H !== canvas.height) {
      canvas.width = W;
      canvas.height = H;
      v.key = '';
    }
  };
  v.size = size;
  const ro = new ResizeObserver(size);
  ro.observe(canvas);
  size();
  let dead = false,
    asked = false;
  const load = async () => {
    if (asked) return;
    asked = true;
    if (!img.complete || !img.naturalWidth)
      await new Promise((res) => {
        img.addEventListener('load', res, { once: true });
        img.addEventListener('error', res, { once: true });
      });
    if (dead || !img.naturalWidth) return;
    const d = new Image();
    d.decoding = 'async';
    d.src = depthUrl;
    try {
      await Promise.all([d.decode(), img.decode?.().catch(() => {})]);
      v.depth = d;
    } catch {
      v.depth = null;
    }
    if (!dead) v.ready = true;
  };
  const io = new IntersectionObserver(
    (es) => {
      v.on = es[es.length - 1].isIntersecting;
      if (v.on) load();
    },
    { rootMargin: '15% 0px' },
  );
  io.observe(canvas);
  views.add(v);
  if (!stop) {
    listenForTilt();
    window.addEventListener('pointermove', onMove, { passive: true });
    const off = onTick(tick, 20);
    stop = () => {
      off();
      window.removeEventListener('pointermove', onMove);
    };
  }
  return {
    view: v,
    light(to, speed = 7) {
      v.lightTo = to;
      v.lightSpeed = speed;
    },
    zoom(to, speed = 3) {
      v.zoomTo = to;
      v.zoomSpeed = speed;
    },
    destroy() {
      dead = true;
      ro.disconnect();
      io.disconnect();
      views.delete(v);
      if (!views.size && stop) {
        stop();
        stop = null;
      }
    },
  };
}
