// ---------- Portraits: original flat cartoon faces whose expression follows the NPC's mood ----------
import type { Look, NpcId } from '../types.ts';
const LOOK: Partial<Record<NpcId, Look>> = {
  ray: { s: '#e0b49a', h: 'balding', hc: '#bdbdbd', c: '#2b2f3a', x: ['stubble', 'collar'] },
  dex: { s: '#7a4b2f', h: 'fade', hc: '#1b1b1b', c: '#1f1f1f', x: ['chain'] },
  shona: { s: '#f1c7a8', h: 'bun', hc: '#b5532c', c: '#4a4f5c', x: ['glasses', 'collar'] },
  lee: { s: '#e8b896', h: 'bald', hc: '#000', c: '#151515', x: ['scar', 'thick'] },
  taz: { s: '#b07b52', h: 'side', hc: '#1b1b1b', c: '#2f5d8a', x: ['beard', 'zip'] },
  kai: { s: '#8a5a3b', h: 'curly', hc: '#1b1b1b', c: '#3f7d4e', x: ['hood', 'young'] },
  jaz: { s: '#5b3a26', h: 'short', hc: '#1b1b1b', c: '#e5e7eb', x: ['cap'], cap: '#d97706' },
  ricky: { s: '#f0c3a0', h: 'buzz', hc: '#7a5a3a', c: '#14532d', x: ['tattoo', 'collar'] },
  nadia: { s: '#f3d2b8', h: 'ponytail', hc: '#e6c36a', c: '#3b2f2f', x: ['shades', 'zip'] },
  sully: { s: '#e9b998', h: 'messy', hc: '#6b4a2e', c: '#6b7a4a', x: ['stubble', 'hood'] },
  bernie: { s: '#e7b897', h: 'balding', hc: '#9e9e9e', c: '#8b6f47', x: ['glasses', 'tie'] },
  maureen: { s: '#f2c9b0', h: 'perm', hc: '#cfcfcf', c: '#9b4d7a', x: ['earrings'] },
  kostas: { s: '#d4a07a', h: 'short', hc: '#1b1b1b', c: '#f4f4f0', x: ['moustache', 'apron'] },
  reid: { s: '#f0c4a8', h: 'bun', hc: '#6b4a2e', c: '#1d2533', x: ['police', 'hivis'] },
  pike: { s: '#e9b896', h: 'short', hc: '#c0622b', c: '#1d2533', x: ['police', 'hivis'] },
  webb: { s: '#6d4630', h: 'buzz', hc: '#2a2a2a', c: '#2d3748', x: ['tie', 'collar', 'greying'] }
};

Object.assign(LOOK, {
  connie: { s: '#efc6aa', h: 'perm', hc: '#e2e2e2', c: '#1f3b4d', x: ['earrings', 'collar'] },
  mick: { s: '#e8b896', h: 'buzz', hc: '#6b4a2e', c: '#2b2b2b', x: ['thick', 'scar', 'stubble'] },
  tuan: { s: '#d9a877', h: 'short', hc: '#1b1b1b', c: '#e07b1a', x: ['hivis'] },
  fergal: { s: '#efb48f', h: 'messy', hc: '#b4512b', c: '#3d4a2e', x: ['beard', 'thick'] },
  dawn: { s: '#f1c4a3', h: 'ponytail', hc: '#2d1f17', c: '#6d1f2f', x: ['earrings'] },
  billy: { s: '#e5b394', h: 'balding', hc: '#e0e0e0', c: '#283a5a', x: ['cap', 'stubble'], cap: '#283a5a' },
  yusuf: { s: '#c99268', h: 'side', hc: '#1b1b1b', c: '#22313f', x: ['beard', 'zip'] },
  aisha: { s: '#6e4429', h: 'bun', hc: '#1b1b1b', c: '#d4682a', x: ['earrings'] },
  deano: { s: '#ecbf9f', h: 'messy', hc: '#8a6a3a', c: '#556070', x: ['hood', 'stubble'] },
  lena: { s: '#f4d6c2', h: 'short', hc: '#2b2b2b', c: '#4b3b5b', x: ['glasses'] },
  barlow: { s: '#e9b190', h: 'balding', hc: '#8a8a8a', c: '#1d2533', x: ['police', 'moustache', 'thick'] },
  adeyemi: { s: '#5c3a24', h: 'bun', hc: '#1b1b1b', c: '#1d2533', x: ['police', 'hivis'] },
  julian: { s: '#f0c9ad', h: 'side', hc: '#c9a24a', c: '#111111', x: ['collar'] },
  saskia: { s: '#e8bc9c', h: 'ponytail', hc: '#151515', c: '#7a1f3d', x: ['earrings'] },
  rocco: { s: '#d6a27a', h: 'bald', hc: '#000', c: '#101010', x: ['thick', 'beard'] },
  theo: { s: '#f3cfb4', h: 'messy', hc: '#d8b25a', c: '#355e8c', x: ['young', 'collar'] },
  freddie: { s: '#f2cdb2', h: 'side', hc: '#6b4a2e', c: '#d8d2c0', x: ['collar', 'shades'] },
  hugo: { s: '#efbfa0', h: 'balding', hc: '#b0b0b0', c: '#28324a', x: ['tie', 'glasses'] },
  ollie: { s: '#e8c0a0', h: 'side', hc: '#3a2a1a', c: '#2f3b52', x: ['tie'] },
  mira: { s: '#a8714a', h: 'ponytail', hc: '#141414', c: '#0f766e', x: ['zip'] },
  kwame: { s: '#4e3020', h: 'fade', hc: '#141414', c: '#f5f5f4', x: ['beard', 'apron'] },
  nell: { s: '#f4d2bc', h: 'bun', hc: '#8a3b1e', c: '#5b6b3a', x: ['glasses'] },
  nair: { s: '#a87552', h: 'bun', hc: '#141414', c: '#1f2937', x: ['collar', 'earrings'] },
  dunn: { s: '#f0c4a8', h: 'short', hc: '#d1a14a', c: '#1d2533', x: ['police', 'hivis', 'young'] }
});
export { LOOK };
