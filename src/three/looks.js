/** Wall paints, fabrics and the four times of day in the 3D house. Keep the paints in step with tools/house/house.py. */
export const PAINTS = {
  facade: '#e4d7c3',
  living: '#ebe2d3',
  office: '#d6cfc2',
  cafe: '#ddd0bb',
  ceilcafe: '#efe7da',
  terrace: '#e2d8c7',
};
/** White balance: neutral by day, a little cooler under lamps so paint keeps its own colour. */
export const BALANCE = { day: [1.01, 0.985, 1.035], lamps: [0.94, 0.985, 1.13], dusk: [1.03, 0.99, 0.96] };
export const FABRICS = { camel: '#b4946e', olive: '#85856a', stone: '#cfc5b5', charcoal: '#57514a' };

const dir = (el, az) => {
  const e = (el * Math.PI) / 180,
    a = (az * Math.PI) / 180;
  return [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
};

export const MOODS = [
  {
    id: 'morning',
    label: 'Morning',
    envHi: '#fff0e2',
    envLo: '#8a7468',
    envWin: '#ffe9cf',
    envK: 0.55,
    envW: 1.7,
    zen: '#8fb4d4',
    hor: '#fbe3cc',
    ground: '#7f9279',
    skyK: 1.15,
    sunCol: '#ffd9a8',
    sunK: 1.6,
    sunDir: dir(27, 64),
    lamp: 0,
    gobo: 1,
  },
  {
    id: 'noon',
    label: 'Afternoon',
    envHi: '#fffaf2',
    envLo: '#93857a',
    envWin: '#ffffff',
    envK: 0.75,
    envW: 2.0,
    zen: '#6fa4d6',
    hor: '#e8f0f2',
    ground: '#6f8c66',
    skyK: 1.45,
    sunCol: '#fff2dc',
    sunK: 1.2,
    sunDir: dir(36, -62),
    lamp: 0,
    gobo: 0.85,
  },
  {
    id: 'evening',
    label: 'Evening',
    envHi: '#e6cdb6',
    envLo: '#6b5a4c',
    envWin: '#ffd2a6',
    envK: 0.4,
    envW: 1.0,
    zen: '#b4c8dd',
    hor: '#fff0de',
    ground: '#8d947d',
    skyK: 1.12,
    sunCol: '#ffb87c',
    sunK: 1.4,
    sunDir: dir(7, -80),
    lamp: 0.85,
    gobo: 0.5,
  },
  {
    id: 'night',
    label: 'Dusk',
    envHi: '#b7a690',
    envLo: '#4a4138',
    envWin: '#a9b8d2',
    envK: 0.3,
    envW: 0.5,
    zen: '#a2b8d2',
    hor: '#ffe7d0',
    ground: '#80866f',
    skyK: 0.98,
    sunCol: '#e8b896',
    sunK: 0.35,
    sunDir: dir(-6, -60),
    lamp: 1,
    gobo: 0.3,
  },
];
