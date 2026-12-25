/*
 * Shaders for the baked house. Light is path-traced offline (four times of day)
 * and stored as irradiance; the surface colour stays live, so walls and fabric
 * can be repainted in the browser at no extra cost.
 */

/** Uniforms shared by every material (one object, so a change reaches all of them). */
export const sharedUniforms = () => ({
  uMix: { value: 0 },
  uExposure: { value: 1 },
  uTime: { value: 0 },
  uLamp: { value: 0 },
  uGobo: { value: 1 },
  uClay: { value: 0 },
  uWipe: { value: 1 },
  uGrow: { value: 1 },
  uBuild: { value: 0 },
  uEnvHi: { value: null },
  uEnvLo: { value: null },
  uEnvWin: { value: null },
  uBalance: { value: null },
  uDiya: { value: 0 },
});

const TONE = /* glsl */ `
vec3 agxCurve(vec3 x){ vec3 a = x*x, b = a*a; return 15.5*b*a - 40.14*b*x + 31.96*b - 6.868*a*x + .4298*a + .1191*x - .00232; }
vec3 tone(vec3 v){
  const mat3 m = mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);
  const mat3 i = mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
  v = clamp(log2(max(m*v, 1e-6)), -12.47393, 4.026069);
  v = agxCurve((v + 12.47393)/16.5);
  v = pow(max(v, 0.), vec3(1.26));
  float l = dot(v, vec3(.2126,.7152,.0722));
  v = l + 1.05*(v - l);
  return clamp(i*v, 0., 1.);
}`;

export const VERT = /* glsl */ `
attribute vec2 uv1;
uniform float uTime, uGrow, uBuild;
varying vec2 vLm; varying vec2 vUv0; varying vec3 vPos; varying vec3 vN; varying vec4 vCol; varying vec4 vClip;
void main(){
  vLm = uv1; vUv0 = uv;
  #ifdef USE_COLOR_ALPHA
    vCol = color;
  #else
    vCol = vec4(1.);
  #endif
  vec4 w = modelMatrix * vec4(position, 1.);
  vPos = w.xyz;
  #ifdef SWAY
    float h = max(0., w.y - .5);
    w.x += sin(uTime*1.1 + w.z*2.3 + w.y*1.7)*.012*h; w.z += cos(uTime*.9 + w.x*2.1)*.009*h;
  #endif
  #ifdef DRAPE
    float dr = clamp(1. - w.y/3.2, 0., 1.);
    w.x += sin(uTime*.8 + w.z*3.)*.02*dr*dr; w.z += sin(uTime*.6 + w.z*2. + w.y)*.012*dr*dr;
  #endif
  if(uBuild > .5){
    // the room builds itself in a wave that starts at the back corner
    float d = length(vec2(w.x + 5.4, w.z + 7.))/10.5;
    float g = clamp(uGrow*2. - d, 0., 1.); g = g*g*(3. - 2.*g);
    w.y *= g;
  }
  vN = normalize(mat3(modelMatrix) * normal);
  vClip = projectionMatrix * viewMatrix * w;
  gl_Position = vClip;
}`;

const FRAG_HEAD = /* glsl */ `
uniform sampler2D uLA, uLB; uniform float uSA, uSB, uMix, uExposure, uTime, uLamp, uGobo, uClay, uWipe, uBuild;
uniform vec3 uEnvHi, uEnvLo, uEnvWin, uTint, uBalance; uniform float uDiya;
varying vec2 vLm; varying vec2 vUv0; varying vec3 vPos; varying vec3 vN; varying vec4 vCol; varying vec4 vClip;
${TONE}
vec3 baked(vec2 uv){ vec3 a = texture2D(uLA, uv).rgb, b = texture2D(uLB, uv).rgb; return mix(a*a*uSA, b*b*uSB, uMix); }
float lum(vec3 c){ return dot(c, vec3(.2126,.7152,.0722)); }
// a room-shaped environment: soft ceiling, darker floor, bright windows either side
vec3 env(vec3 r){
  vec3 c = mix(uEnvLo, uEnvHi, smoothstep(-.35, .75, r.y));
  float win = smoothstep(.55, .8, abs(r.x))*smoothstep(-.25, .05, r.y)*smoothstep(.72, .5, r.y);
  float bar = smoothstep(.02, .05, abs(fract(atan(r.z, abs(r.x))*2.6) - .5));
  return c + uEnvWin*win*bar;
}
// the diyas on the doorstep, as one warm light low in front of the door
vec3 diyaGlow(vec3 n){
  if(uDiya <= 0.) return vec3(0.);
  vec3 l = vec3(0., .22, 1.2) - vPos; float d = dot(l, l);
  return uDiya*vec3(1., .47, .17)*max(0., .3 + .7*dot(n, l)/sqrt(d))*1./(.35 + d);
}
vec3 clay(vec3 a){
  if(uClay <= 0.) return a;
  float edge = (vPos.x + 5.4)/8.*.82 + (vPos.y)/3.7*.18;
  float k = uClay*(1. - smoothstep(edge - .03, edge + .03, uWipe*1.08 - .04));
  return mix(a, vec3(.86,.85,.825), k);
}
`;

/** Living leaf shadow: follow the sun back to a branch that hangs in front of the wall. */
const LEAVES = /* glsl */ `
float leaf(vec2 a){ a.y -= .395*max(0., a.x - 1.); return texture2D(uGoboTex, a).r; } // past the picture's edge the branch carries on at its own angle
vec3 leafShade(vec3 irr){
  vec3 sun = vec3(.4218, .7314, .5363); vec2 s = vPos.xy + sun.xy*(3.6 - vPos.z)/sun.z; vec2 wob = vec2(sin(uTime*.62 + s.y*1.1), cos(uTime*.47 + s.x*.9));
  float sh = max(leaf((s - vec2(-1.35, 3.5))/6.4 + wob*.0052), .8*leaf((s - vec2(-5.6, 5.9))/7.6 + wob.yx*.0085));
  float lit = smoothstep(.3, .75, lum(irr)/max(.05, mix(uSA, uSB, uMix)));
  return mix(vec3(1.), vec3(.40, .455, .52), sh*uGobo*lit);
}`;

const TAIL = /* glsl */ `
  gl_FragColor = vec4(tone(col*uExposure), 1.);
`;

/** Matte surfaces share one body; `ALBEDO` and extras are switched by defines. */
export const FRAG_SURFACE = /* glsl */ `
${FRAG_HEAD}
uniform sampler2D uTex, uGoboTex;
${LEAVES}
void main(){
  #ifndef PAINT
    if(uBuild > .5 && vPos.y > 3.6) discard; // no ceiling in the model, so nothing hangs from it
  #endif
  vec3 irr = baked(vLm);
  if(uBuild > .5) irr = max(irr, vec3(.26)*(1. - uLamp));
  #if defined(WOOD) || defined(MATTE)
    // the baked light is too soft for reeding and slats, so lean on the side each room's windows are on
    float windows = vPos.z < -7.2 && vPos.z > -13.8 ? -1. : 1.; vec3 nn = normalize(vN);
    irr *= .86 + .36*dot(nn, vec3(windows*.5, .35, .62));
  #endif
  vec3 alb = uTint;
  vec3 V = normalize(cameraPosition - vPos), N = normalize(vN);
  irr += diyaGlow(N);
  #ifdef PAINT
    vec3 an = abs(N); vec2 q = an.x > .6 ? vPos.zy : (an.y > .6 ? vPos.xz : vPos.xy);
    float g = texture2D(uTex, q*.137).r*.6 + texture2D(uTex, q.yx*.53 + .37).r*.4;
    alb *= .915 + .15*g;
  #endif
  #ifdef WOOD
    alb = vCol.rgb*(.62 + .62*texture2D(uTex, (vUv0 - .5)*12.*vec2(1.15, .55)).r);
  #endif
  #ifdef SOFT
    alb = vCol.rgb*(.66 + .4*texture2D(uTex, (vUv0 - .5)*12.*3.1).r);
  #endif
  #ifdef FABRIC
    alb = uTint*(.8 + .24*texture2D(uTex, (vUv0 - .5)*12.*4.3).r);
  #endif
  #ifdef RUG
    alb = texture2D(uTex, vUv0).rgb; alb *= alb;
  #endif
  #ifdef MATTE
    alb = vCol.rgb;
  #endif
  #ifdef LEAF
    if(!gl_FrontFacing) N = -N;
    float v1 = fract(sin(dot(floor(vPos*9.), vec3(12.9,78.2,37.7)))*43758.5);
    alb = mix(vec3(.075,.115,.04), vec3(.19,.235,.09), v1); irr = max(irr, vec3(lum(irr)*.6));
  #endif
  alb = clay(alb);
  #ifdef GOBO
    irr *= leafShade(irr);
  #endif
  vec3 col = alb*irr;
  #ifdef LINEN
    col = alb*(irr*1.1 + uEnvWin*.1);
  #endif
  #ifdef FABRIC
    col += uTint*pow(1. - max(0., dot(N, V)), 3.)*irr*.55*(1. - uClay);
  #endif
  #ifdef MATTE
    float f = (.035 + .5*pow(1. - max(0., dot(N, V)), 5.))*vCol.a;
    col += env(reflect(-V, N))*f*min(1., lum(irr)*1.6)*(1. - .8*uClay);
  #endif
  #ifdef METAL
    float occ = .35 + .65*min(1., lum(irr)*1.3);
    col = mix(vec3(.80,.54,.26)*(env(reflect(-V, N))*1.25*occ + irr*.22), vec3(.79,.775,.745)*irr, uClay*(1. - uWipe));
  #endif
  #ifdef GLOW
    float rim = max(0., dot(N, V));
    vec3 off = tone(vec3(.93,.9,.85)*irr*uExposure); vec3 on = mix(vec3(1.,.66,.32), vec3(1.,.93,.78), smoothstep(.1, .85, rim));
    gl_FragColor = vec4(mix(off, on, clamp(uLamp, 0., 1.)), 1.); return;
  #endif
  #ifdef CUT
    col = uTint; gl_FragColor = vec4(col, 1.); return;
  #endif
  col *= uBalance;
  ${TAIL}
}`;

export const FRAG_FLOOR = /* glsl */ `
${FRAG_HEAD}
uniform sampler2D uTex, uGoboTex, uReflect; uniform float uReflectOn;
${LEAVES}
#ifdef RANGOLI
uniform sampler2D uRangTex; uniform float uRang;
#endif
void main(){
  vec3 irr = baked(vLm);
  if(uBuild > .5) irr = max(irr, vec3(.34)*(1. - uLamp));
  vec2 q = vPos.xz;
  vec3 alb = texture2D(uTex, q/1.55).rgb; alb *= alb;
  // brass strips set into the terrazzo, as in so many mid-century homes here
  vec2 g = abs(fract((q + vec2(.8, .1))/1.6) - .5)*1.6; vec2 w = fwidth(q)*.75 + .0022; float strip = max(smoothstep(w.x, 0., .8 - g.x), smoothstep(w.y, 0., .8 - g.y));
  alb = mix(alb, vec3(.42,.29,.15), strip*.55*(1. - uClay));
  float powder = 0.;
  #ifdef RANGOLI
    // the doorstep rangoli, poured from the centre outwards
    vec2 rq = (q - vec2(0., 1.72))/2.5 + .5; vec2 rc = rq - .5; float rr = length(rc)*2., ra = atan(rc.y, rc.x)/6.2832 + .5;
    if(rr < 1.02){ vec4 rg = texture2D(uRangTex, rq); float pour = smoothstep(0., .035, uRang*1.32 - rr - fract(ra*16.)*.045); powder = rg.a*pour; alb = mix(alb, rg.rgb*rg.rgb*1.06, powder*.94); }
  #endif
  alb = clay(alb);
  #ifdef GOBO
    irr *= leafShade(irr);
  #endif
  #ifdef RANGOLI
    if(uDiya > 0.){
      float s = 0.;
      for(int i = 0; i < DIYAS; i++){
        float k = float(i), a = k*6.2831853/float(DIYAS); vec2 d = q - vec2(0., 1.72) - DIYA_RING*vec2(cos(a), sin(a)); float d2 = dot(d, d);
        s += clamp(uDiya*float(DIYAS + 2) - k, 0., 1.)*(1. + .1*sin(uTime*9. + k*4.))*(.009/(.009 + d2) + .042/(.22 + d2));
      }
      irr += s*vec3(1., .47, .17)*1.55;
    }
  #endif
  vec3 col = alb*irr*uBalance;
  vec3 V = normalize(cameraPosition - vPos);
  float fr = (.035 + .72*pow(1. - max(0., V.y), 4.2))*(1. - .75*powder);
  if(uReflectOn > .5){
    vec2 uv = vClip.xy/vClip.w*.5 + .5; float dist = length(cameraPosition - vPos);
    float spread = clamp(dist*.004, .008, .03); vec3 r = textureLod(uReflect, uv, 1.6).rgb*.34;
    r += textureLod(uReflect, uv + vec2(0., spread*.5), 2.4).rgb*.22 + textureLod(uReflect, uv - vec2(0., spread*.5), 2.4).rgb*.22;
    r += textureLod(uReflect, uv + vec2(0., spread*1.25), 3.2).rgb*.11 + textureLod(uReflect, uv - vec2(0., spread*1.25), 3.2).rgb*.11; col += r*r*4.*fr*(1. - .7*strip);
  } else col += uEnvHi*fr*.5*(1. - uClay);
  ${TAIL}
}`;

export const FRAG_SKY = /* glsl */ `
uniform vec3 uZen, uHor, uGround, uSunCol, uSunDir; uniform float uTime, uExposure, uStars, uMoon;
varying vec3 vPos;
${TONE}
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
// Laxmi Vilas Palace, far off: a long arcaded front, domes and one tall tower
float dome(float x, float c, float r, float base){ float k = r*r - (x - c)*(x - c); return k > 0. ? base + sqrt(k)*1.25 : 0.; }
float palace(float x){
  float h = step(abs(x), 9.)*1.05 + step(abs(x + 5.5), 1.6)*.35 + step(abs(x - 6.4), 1.3)*.3;
  h = max(h, step(abs(x - 1.2), .72)*4.3); h = max(h, dome(x, 1.2, .62, 4.3)); h = max(h, step(abs(x - 1.2), .05)*5.7);
  h = max(h, dome(x, -5.5, .95, 1.4)); h = max(h, dome(x, -8.2, .5, 1.05)); h = max(h, dome(x, -2.2, .7, 1.05)); h = max(h, dome(x, 4.0, .55, 1.05)); h = max(h, dome(x, 6.4, .85, 1.35)); h = max(h, dome(x, 8.4, .45, 1.05));
  h = max(h, step(abs(x + 5.5), .04)*3.1); return max(h, step(abs(x - 6.4), .04)*2.9);
}
void main(){
  vec3 d = normalize(vPos - cameraPosition);
  float y = d.y; vec3 c = mix(uHor, uZen, pow(clamp(y*1.25, 0., 1.), .62));
  float s = max(0., dot(d, uSunDir)); c += uSunCol*(pow(s, 5.)*.16 + pow(s, 60.)*.5);
  // tree line, two depths
  float a = atan(d.x, -d.z)*5.; float t1 = -.014 + .036*vn(vec2(a*1.6, 3.)) + .012*vn(vec2(a*7., 9.)); float t2 = -.03 + .044*vn(vec2(a*2.7 + 9., 7.)) + .018*vn(vec2(a*13., 2.));
  float px = (atan(d.x, -d.z) + .14)*52., py = (y - .011)/.0165, ph = palace(px);
  if(ph > 0. && y > -.04){
    float in_ = smoothstep(.05, -.05, py - ph); vec3 stone = mix(uGround, uHor, .42);
    stone += uStars*vec3(.62, .30, .12)*(.18 + .82*exp(-max(py, 0.)*.55))*(.7 + .3*step(.5, fract(px*1.3))); // floodlit after dark
    vec2 wg = vec2(px*2.6, py*1.7); vec2 wi = floor(wg); float lit = step(.42, h2(wi + 5.))*smoothstep(.3, .2, length((fract(wg) - .5)*vec2(1.15, .62)))*step(py, ph - .25);
    c = mix(c, stone + uStars*lit*vec3(1.6, .95, .42), in_);
  }
  c = mix(c, mix(uGround, uHor, .5), smoothstep(t1 + .006, t1 - .006, y)); c = mix(c, uGround, smoothstep(t2 + .005, t2 - .005, y));
  if(uStars > .01 && y > .08){
    vec2 g = vec2(atan(d.x, -d.z), y)*vec2(46., 60.); vec2 id = floor(g); float r = h2(id); vec2 o = fract(g) - .5 - (vec2(h2(id + 3.), h2(id + 7.)) - .5)*.7;
    c += uStars*step(.86, r)*smoothstep(.09, .0, length(o))*(.5 + .5*sin(uTime*(1. + r*3.) + r*40.))*vec3(1.,.93,.86)*1.5;
  }
  vec3 md = normalize(vec3(.105, .245, -1.)); float m = max(0., dot(d, md)); c += uMoon*(smoothstep(.99955, .99966, m)*vec3(1.9,1.8,1.6) + (pow(m, 1400.)*.3 + pow(m, 160.)*.09)*vec3(.72,.8,1.));
  gl_FragColor = vec4(tone(c*uExposure), 1.);
}`;

export const SKY_VERT = /* glsl */ `varying vec3 vPos; void main(){ vec4 w = modelMatrix*vec4(position, 1.); vPos = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; gl_Position.z = gl_Position.w*.99999; }`;

/** Lamp halos and string lights: camera-facing additive sprites. */
export const HALO_VERT = /* glsl */ `
attribute vec4 aHalo; attribute vec3 aCol; varying vec2 vQ; varying vec3 vC; uniform float uTime;
void main(){ vQ = position.xy; vC = aCol; vec4 mv = viewMatrix*vec4(aHalo.xyz, 1.); mv.xy += position.xy*aHalo.w; mv.z += .12; gl_Position = projectionMatrix*mv; }`;
export const HALO_FRAG = /* glsl */ `
varying vec2 vQ; varying vec3 vC; uniform float uPower;
void main(){ float d = length(vQ); float g = pow(max(0., 1. - d), 2.6); gl_FragColor = vec4(vC*g*uPower, 1.); }`;

/** Sun shafts through the arched windows. */
export const SHAFT_VERT = /* glsl */ `
attribute vec4 aOff; varying vec2 vQ; varying float vK;
void main(){ vQ = position.xy; vK = aOff.w; vec3 p = vec3(aOff.x, position.y*1.475 + 1.495 + aOff.y, position.x*.75 + aOff.z); gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.); }`;
export const SHAFT_FRAG = /* glsl */ `
varying vec2 vQ; varying float vK; uniform vec3 uCol; uniform float uPower;
void main(){
  vec2 p = vec2(vQ.x*.75, vQ.y*1.475); float r = .75; vec2 q = vec2(p.x, max(0., p.y - (1.475 - r))); float d = p.y > 1.475 - r ? r - length(q) : min(r - abs(p.x), p.y + 1.475);
  float a = smoothstep(0., .12 + .3*vK, d); float bars = .55 + .45*smoothstep(.0, .06, abs(abs(p.x) - .02));
  gl_FragColor = vec4(uCol*a*bars*uPower*pow(1. - vK, 1.5), 1.);
}`;

/** Diyas: clay oil lamps in a ring around the rangoli. `uDiya` runs from 0 to 1 and lights them one by one. */
export const DIYA = { count: 11, ring: 1.36, z: 1.72 };
export const DIYA_DEFINES = { DIYAS: DIYA.count, DIYA_RING: DIYA.ring.toFixed(2) };
export const BOWL_VERT = /* glsl */ `
varying vec3 vN; varying float vR;
void main(){ vR = length(position.xz)/.06; vN = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position, 1.); }`;
export const BOWL_FRAG = /* glsl */ `
varying vec3 vN; varying float vR; uniform float uDiya, uExposure;
${TONE}
void main(){
  float up = max(0., normalize(vN).y), oil = smoothstep(.95, .3, vR)*up;
  vec3 c = vec3(.34, .12, .05)*(vec3(.10, .12, .17) + uDiya*vec3(1., .5, .2)*(.10 + 1.5*oil));
  gl_FragColor = vec4(tone(c*uExposure), 1.);
}`;
export const FLAME_VERT = /* glsl */ `
attribute vec4 aFlame; uniform float uTime, uDiya; varying vec2 vM; varying float vK, vS;
void main(){
  float k = aFlame.w; vK = clamp(uDiya*DIYA_STEPS - k, 0., 1.); vS = .5*sin(uTime*9. + k*4.) + .5*sin(uTime*13.7 + k*7.);
  vM = position.xy*.3; float lean = (vM.y + .3)*.05*sin(uTime*1.9 + k*2.3 + vS*.4);
  vec4 mv = viewMatrix*modelMatrix*vec4(aFlame.xyz, 1.); mv.xy += vec2(vM.x + lean, vM.y*sign(modelMatrix[1][1])); mv.z += .06; gl_Position = projectionMatrix*mv;
}`;
export const FLAME_FRAG = /* glsl */ `
varying vec2 vM; varying float vK, vS;
void main(){
  float glow = pow(max(0., 1. - length(vM)/.3), 3.2)*.34*(1. + .12*vS);
  float y = (vM.y + .035)/(.105*(.35 + .65*vK)*(1. + .09*vS)), w = .021*sin(3.14159*pow(clamp(y, 0., 1.), .55)), x = abs(vM.x)/max(w, 1e-4);
  float a = smoothstep(1., .5, x)*step(0., y)*step(y, 1.);
  vec3 c = mix(vec3(1., .46, .10), vec3(1., .92, .66), smoothstep(1., .1, x)*smoothstep(1., .2, y));
  gl_FragColor = vec4((vec3(1., .5, .18)*glow + c*a)*vK, 1.);
}`;
