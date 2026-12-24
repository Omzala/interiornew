/*
 * The visitor's own look for the living room: paint, fabric and time of day. Shared between the
 * controls, the 3D stage and the consultation form (so the choice travels into the brief).
 */
import { FABRICS, MOODS, PAINTS } from '../three/looks';

export const ROOM_PAINTS = [
  { id: 'gulabi', label: 'Gulabi', hex: PAINTS.living, chip: '#e5bfb2' },
  { id: 'pista', label: 'Pista', hex: '#b4c9b6', chip: '#b4c9b6' },
  { id: 'chuna', label: 'Chuna', hex: '#e6e2d6', chip: '#e6e2d6' },
  { id: 'neel', label: 'Neel', hex: '#7f97b8', chip: '#7f97b8' },
  { id: 'jamun', label: 'Jamun', hex: '#6d3550', chip: '#6d3550' },
];
export const ROOM_FABRICS = [
  { id: 'kesar', label: 'Kesar velvet', hex: FABRICS.kesar },
  { id: 'pista', label: 'Pista velvet', hex: FABRICS.pista },
  { id: 'jamun', label: 'Jamun velvet', hex: FABRICS.jamun },
  { id: 'neel', label: 'Neel velvet', hex: FABRICS.neel },
];
export const ROOM_HOURS = MOODS.map((m) => ({ id: m.id, label: m.label }));

const KEY = 'anvee-look';
const mixHex = (a, b, t) => {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const A = p(a),
    B = p(b);
  return `#${A.map((v, i) =>
    Math.round(v + (B[i] - v) * t)
      .toString(16)
      .padStart(2, '0'),
  ).join('')}`;
};

let house = null,
  wallTo = null,
  fabTo = null,
  Colour = null;
export const look = {
  /** null = follow the story; otherwise the hour the visitor chose (0..3). */
  mood: null,
  /** 0 = front doors shut, 1 = open (the contact section opens them as the form fills up). */
  knock: 0.12,
  attach(h) {
    house = h;
    Colour = h.paintTarget('living').constructor;
  },
  detach() {
    house = null;
    wallTo = fabTo = null;
    this.mood = null;
  },
  paint(hex) {
    if (Colour) wallTo = new Colour(hex);
  },
  fabric(hex) {
    if (Colour) fabTo = new Colour(hex);
  },
  hour(i) {
    this.mood = i;
  },
  ease(dt) {
    if (!house) return;
    const k = 1 - Math.exp(-5 * dt);
    if (wallTo) house.paintTarget('living').lerp(wallTo, k);
    if (fabTo) house.fabricTarget().lerp(fabTo, k);
  },
  ground: (dark) => mixHex('#eef1ea', '#2a0f26', dark),
  save(v) {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(v));
    } catch {
      /* private mode: the choice just stays on this page */
    }
  },
  read() {
    try {
      return JSON.parse(sessionStorage.getItem(KEY) || 'null');
    } catch {
      return null;
    }
  },
  clear() {
    try {
      sessionStorage.removeItem(KEY);
    } catch {
      /* nothing to clear */
    }
  },
};
