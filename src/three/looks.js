/** Paints, fabrics and the four times of day. Paints are named the way the pigments are named here. */
export const PAINTS = {
  facade: '#b9cdbd', living: '#e5bfb2', office: '#5e2a40', cafe: '#46213a', ceilcafe: '#e0b7a6', terrace: '#b9cdbd', door: '#4c2540',
};
export const FABRICS = { kesar: '#c98a3a', jamun: '#7a2f50', pista: '#8fae96', neel: '#3d5a86' };

const dir = (el, az) => { const e = (el * Math.PI) / 180, a = (az * Math.PI) / 180; return [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]; };

export const MOODS = [
  { id: 'morning', label: 'Morning', envHi: '#fff0e2', envLo: '#8a7468', envWin: '#ffe9cf', envK: 0.55, envW: 1.7, zen: '#8fb4d4', hor: '#fbe3cc', ground: '#7f9279', skyK: 1.15, sunCol: '#ffd9a8', sunK: 1.6, sunDir: dir(27, 64), stars: 0, lamp: 0, gobo: 1 },
  { id: 'noon', label: 'Afternoon', envHi: '#fffaf2', envLo: '#93857a', envWin: '#ffffff', envK: 0.75, envW: 2.0, zen: '#6fa4d6', hor: '#e8f0f2', ground: '#6f8c66', skyK: 1.45, sunCol: '#fff2dc', sunK: 1.2, sunDir: dir(36, -62), stars: 0, lamp: 0, gobo: 0.85 },
  { id: 'evening', label: 'Evening', envHi: '#c99a94', envLo: '#4a3038', envWin: '#ff9d66', envK: 0.34, envW: 0.9, zen: '#5b4a86', hor: '#ff9e6b', ground: '#3b2b44', skyK: 0.85, sunCol: '#ff7a3a', sunK: 1.8, sunDir: dir(5, -80), stars: 0.12, lamp: 0.85, gobo: 0.5 },
  { id: 'night', label: 'Night', envHi: '#6b4a56', envLo: '#1d1424', envWin: '#4a5a9a', envK: 0.22, envW: 0.3, zen: '#0a0c26', hor: '#2c2a5c', ground: '#0b0716', skyK: 0.34, sunCol: '#2a3068', sunK: 0.1, sunDir: dir(-8, -80), stars: 1, lamp: 1, gobo: 0.35 },
];
