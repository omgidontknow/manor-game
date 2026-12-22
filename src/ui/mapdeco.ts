// What makes the map a place rather than a diagram (backlog 45), worked out once from the drawing (content/mapart.ts):
// buildings with shadows, roofs and a little variety; tower blocks on the estates and awnings on the shopping streets;
// windows that light up in the evening; a few cars and people on the move; and a small drawing of what each place is.
// Screen only: nothing here is in the rules, and it uses no dice (each building's look comes from its position).
import { BG } from '../content/mapart.ts';
import { LOCS } from '../content/places.ts';
import type { PlaceId } from '../types.ts';

// A building's look, fixed by where it stands (the same every time the map is drawn).
const hash = (x: number, y: number) => {
  let h = (Math.imul(Math.round(x * 10), 73856093) ^ Math.imul(Math.round(y * 10), 19349663)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
};
const near = (ids: PlaceId[], x: number, y: number, r: number) =>
  ids.some(id => LOCS[id] && Math.hypot(LOCS[id].x - x, LOCS[id].y - y) < r);
// The estates (tower blocks) and the shopping streets (shopfronts with awnings).
const ESTATES: PlaceId[] = ['ferndale', 'harrowtowers', 'tower'];
const SHOPS: PlaceId[] = [
  'high',
  'pawn',
  'olympia',
  'bookies',
  'laundrette',
  'parade',
  'deli',
  'antiques',
  'caff',
  'market',
  'barber',
  'cafe'
];

const f = (n: number) => +n.toFixed(1);
// The drawing's buildings and roads where they really are: some sit in a group moved by a translate().
type Bit = { tag: string; attrs: string; dx: number; dy: number };
const BITS: Bit[] = [];
// The drawing's words (street names, the river), lifted out so they can go back on top of the buildings' new faces.
let words = '';
{
  const at: [number, number][] = [[0, 0]];
  for (const m of BG.matchAll(/<(\/?)(\w+)([^>]*?)(\/?)>/g)) {
    const [, close, tag, attrs, self] = m;
    if (tag === 'g') {
      if (close) at.pop();
      else {
        const t = /translate\((-?[\d.]+)[ ,]+(-?[\d.]+)\)/.exec(attrs),
          [px, py] = at[at.length - 1];
        at.push(t ? [px + +t[1], py + +t[2]] : [px, py]);
      }
      continue;
    }
    if (!close && self) BITS.push({ tag, attrs, dx: at[at.length - 1][0], dy: at[at.length - 1][1] });
    if (!close && !self && tag === 'text') {
      const end = BG.indexOf('</text>', m.index!) + 7,
        [dx, dy] = at[at.length - 1];
      words +=
        dx || dy ? `<g transform="translate(${dx} ${dy})">${BG.slice(m.index, end)}</g>` : BG.slice(m.index, end);
    }
  }
}
const attr = (b: Bit, n: string) => (new RegExp(`\\b${n}="([^"]*)"`).exec(b.attrs) || [])[1];
let under = '', // shadows, drawn over the city's drawing
  over = '', // each building's face again over its shadow, then roofs, window rows and awnings
  lit = ''; // the windows that light up in the evening
for (const b of BITS.filter(b => b.tag === 'rect' && attr(b, 'class') === 'bld')) {
  const [x, y, w, h] = [+attr(b, 'x') + b.dx, +attr(b, 'y') + b.dy, +attr(b, 'width'), +attr(b, 'height')],
    cx = x + w / 2,
    cy = y + h / 2,
    r = hash(x, y);
  under += `<rect class="bsh" x="${f(x + 2.4)}" y="${f(y + 3)}" width="${w}" height="${h}"/>`;
  const tower = near(ESTATES, cx, cy, 70) && w >= 10 && h >= 10,
    shop = !tower && near(SHOPS, cx, cy, 55) && w >= 12;
  over += `<rect class="bcap v${r % 3}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
  if (tower) {
    // a tower block: darker, with rows of windows
    over += `<rect class="tw" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
    for (let wy = y + 2.5; wy < y + h - 2; wy += 3.2)
      over += `<path class="twr" d="M${f(x + 2)} ${f(wy)}H${f(x + w - 2)}"/>`;
  } else if (w > 9 && h > 9) {
    // a roof: an inset line, and on the bigger ones a plant box
    over += `<rect class="roof" x="${f(x + 2.2)}" y="${f(y + 2.2)}" width="${f(w - 4.4)}" height="${f(h - 4.4)}"/>`;
    if (w * h > 500) over += `<rect class="rbox" x="${f(x + w * 0.62)}" y="${f(y + h * 0.25)}" width="4" height="3"/>`;
  }
  if (shop)
    over += `<rect class="awn a${(r >>> 3) % 4}" x="${f(x + 1)}" y="${f(y + h - 1.2)}" width="${f(w - 2)}" height="1.9"/>`;
  // windows that light up as the evening comes in: a few per building, more in the towers
  const n = tower ? 6 + (r % 6) : 1 + (r % 3);
  for (let i = 0; i < n; i++) {
    const q = hash(x + i * 7.1, y - i * 3.3);
    lit += `<rect x="${f(x + 1.5 + ((q % 1000) / 1000) * Math.max(1, w - 4.5))}" y="${f(y + 1.5 + (((q >>> 10) % 1000) / 1000) * Math.max(1, h - 4.5))}" width="1.8" height="1.8"/>`;
  }
}

// Life on the main roads: cars both ways, each in its own lane, spaced so none catch each other up; and a few people
// ambling on the shopping streets. SMIL times count from when the map was first drawn, so a redraw doesn't restart them.
let life = '',
  roadDefs = '';
let ri = 0;
for (const b of BITS.filter(b => b.tag === 'path' && attr(b, 'class') === 'rd')) {
  const sw = +(attr(b, 'stroke-width') || 0);
  if (sw < 7) continue;
  const pts = [...attr(b, 'd').matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(p => [+p[1] + b.dx, +p[2] + b.dy]),
    d = 'M' + pts.map(p => p.join(' ')).join(' L');
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const id = `road${ri++}`;
  roadDefs += `<path id="${id}" d="${d}"/>`;
  const dur = f(len / 16), // map units a second: an unhurried drive
    r = hash(len, sw);
  for (let c = 0; c < 2; c++) {
    const back = c % 2 === 1,
      at = (-((r >>> (c * 4)) % 100) / 100) * dur;
    life += `<rect class="car c${(r >>> (c * 3)) % 4}" x="-2.6" y="${back ? 0.5 : -2.9}" width="5.2" height="2.4" rx="0.8"><animateMotion dur="${dur}s" begin="${f(at)}s" repeatCount="indefinite" rotate="auto"${back ? ' keyPoints="1;0" keyTimes="0;1" calcMode="linear"' : ''}><mpath href="#${id}"/></animateMotion></rect>`;
  }
  // people on foot where there are shops along the road
  if (pts.some(([x, y]) => near(SHOPS, x, y, 45)))
    for (let p = 0; p < 3; p++) {
      const a = ((r >>> (p * 5)) % 60) / 100 + 0.2;
      life += `<circle class="walker" r="1.1" cy="${p % 2 ? 4.6 : -4.6}"><animateMotion dur="${f(len / 2.5)}s" begin="${f(-p * 9)}s" repeatCount="indefinite" keyPoints="${f(a)};${f(a + 0.08)};${f(a)}" keyTimes="0;0.5;1" calcMode="linear"><mpath href="#${id}"/></animateMotion></circle>`;
    }
}

// A small drawing of what each place is, inside its dot (in a box from -4.5 to 4.5, drawn at the map's scale).
const GLYPHS: Record<string, string> = {
  pub: '<path d="M-2.6-3.4H2.6L2-.2V3.4H-2V-.2Z"/><path d="M-2.4-1.8H2.4" />',
  train: '<rect x="-3" y="-3.6" width="6" height="5.6" rx="1.2"/><path d="M-3-.6H3M-1.8 2l-1.2 1.8M1.8 2l1.2 1.8"/>',
  police: '<path d="M-2.4 3.4H2.4M-1.8 3.4V-1.4H1.8V3.4M-1.2-1.4V-3.2H1.2V-1.4"/>',
  shop: '<path d="M-3-1.6H3L2.4 3.4H-2.4Z"/><path d="M-1.4-1.6V-2.8A1.4 1.4 0 0 1 1.4-2.8V-1.6"/>',
  pawn: '<circle cx="-2" cy="1.8" r="1.3"/><circle cx="2" cy="1.8" r="1.3"/><circle cx="0" cy="-1.8" r="1.3"/>',
  food: '<path d="M-2.6-1.6H1.8V1.6A2 2 0 0 1-.2 3.4H-.6A2 2 0 0 1-2.6 1.6Z"/><path d="M1.8-.8H2.6A1 1 0 0 1 2.6 1.2H1.8"/>',
  estate: '<path d="M-3 3.6V-3.6H.4V3.6M.4-1H3V3.6"/><path d="M-1.9-2H-.7M-1.9 0H-.7M-1.9 2H-.7"/>',
  arch: '<path d="M-3.6 3.4V-.4A3.6 3.6 0 0 1 3.6-.4V3.4M-1.6 3.4V-.2A1.6 1.6 0 0 1 1.6-.2V3.4"/>',
  wash: '<rect x="-3" y="-3.4" width="6" height="6.8" rx=".8"/><circle cx="0" cy=".6" r="1.8"/>',
  bet: '<rect x="-2.8" y="-2.8" width="5.6" height="5.6" rx="1"/><circle cx="-1.1" cy="-1.1" r=".5"/><circle cx="1.1" cy="1.1" r=".5"/>',
  tree: '<circle cx="0" cy="-1" r="2.6"/><path d="M0 1.6V3.8"/>',
  car: '<path d="M-3.4 1.4V-.2L-2.2-2.4H2.2L3.4-.2V1.4Z"/><circle cx="-1.8" cy="2.2" r=".7"/><circle cx="1.8" cy="2.2" r=".7"/>',
  boat: '<path d="M-3.6.8H3.6L2.4 3H-2.4Z"/><path d="M0 .8V-3.6L2.4.2"/>',
  crate: '<rect x="-3.2" y="-2.6" width="6.4" height="5.2"/><path d="M-1.1-2.6V2.6M1.1-2.6V2.6"/>',
  barber:
    '<rect x="-1.2" y="-3.6" width="2.4" height="7.2" rx="1"/><path d="M-1.2-1.6L1.2-2.8M-1.2.8L1.2-.4M-1.2 3.2L1.2 2"/>',
  gym: '<path d="M-2.2 0H2.2M-2.2-1.8V1.8M2.2-1.8V1.8M-3.4-1V1M3.4-1V1"/>',
  key: '<circle cx="-1.6" cy="-1.6" r="1.6"/><path d="M-.4-.4L3 3M1.6 1.6L.8 2.4M2.4 2.4L1.6 3.2"/>',
  star: '<path d="M0-3.6L1 -1.1 3.6-1 1.6.7 2.3 3.4 0 1.9-2.3 3.4-1.6.7-3.6-1-1-1.1Z"/>',
  cross: '<path d="M0-3.6V3.6M-2.4-1.4H2.4"/>',
  gem: '<path d="M-3.2-.8L-1.6-3H1.6L3.2-.8 0 3.4Z"/><path d="M-3.2-.8H3.2"/>',
  houses: '<path d="M-3.6 3.2V-.2L-1.6-2.4.4-.2V3.2M.4 3.2V.6L2-1 3.6.6V3.2"/>',
  lock: '<rect x="-2.6" y="-.6" width="5.2" height="4" rx=".6"/><path d="M-1.6-.6V-2A1.6 1.6 0 0 1 1.6-2V-.6"/>',
  bus: '<rect x="-3.4" y="-3" width="6.8" height="5.4" rx="1"/><path d="M-3.4-.4H3.4"/><circle cx="-1.8" cy="2.8" r=".6"/><circle cx="1.8" cy="2.8" r=".6"/>'
};
const KIND: Partial<Record<PlaceId, string>> = {
  crown: 'pub',
  anchor: 'pub',
  royaloak: 'pub',
  wine: 'pub',
  station: 'train',
  tube: 'train',
  police: 'police',
  nick: 'police',
  high: 'shop',
  retail: 'shop',
  market: 'shop',
  parade: 'shop',
  deli: 'shop',
  antiques: 'shop',
  exchange: 'shop',
  wholesale: 'shop',
  carboot: 'shop',
  pawn: 'pawn',
  olympia: 'food',
  caff: 'food',
  cafe: 'food',
  ferndale: 'estate',
  harrowtowers: 'estate',
  halls: 'estate',
  arches: 'arch',
  laundrette: 'wash',
  bookies: 'bet',
  rec: 'tree',
  green: 'tree',
  golf: 'tree',
  carwash: 'car',
  chopshop: 'car',
  tyres: 'car',
  superstore: 'car',
  depot: 'bus',
  pier: 'boat',
  boats: 'boat',
  scrap: 'crate',
  warehouse: 'crate',
  yard: 'crate',
  gate: 'crate',
  site: 'crate',
  haulage: 'crate',
  barber: 'barber',
  gym: 'gym',
  agents: 'key',
  security: 'key',
  velvet: 'star',
  church: 'cross',
  jewellers: 'gem',
  avenues: 'houses',
  lockup: 'lock'
};
const glyphDefs = Object.entries(GLYPHS)
  .map(([k, g]) => `<g id="gl-${k}" class="gl">${g}</g>`)
  .join('');
// The drawing for a place, at x,y and the map's scale k (none for a home: it has its house).
const glyph = (id: PlaceId, x: number, y: number, k: number) =>
  KIND[id]
    ? `<use class="gly" href="#gl-${KIND[id]}" transform="translate(${f(x)} ${f(y)}) scale(${f(k * 1.05)})"/>`
    : '';

const DECO_DEFS = glyphDefs + roadDefs;
const DECO_OVER = `<g class="deco">${under}${over}</g><g class="life" aria-hidden="true">${life}</g>${words}`;
// The drawing itself, with its words left to DECO_OVER.
const BG_BASE = BG.replace(/<text[^>]*>[^<]*<\/text>/g, '');
// The windows, drawn over the light's wash so they glow; at the strength given (see map.ts, which fades it).
const litWindows = (o: string) => `<g class="lit" style="opacity:${o}">${lit}</g>`;
export { BG_BASE, DECO_DEFS, DECO_OVER, litWindows, glyph, KIND };
