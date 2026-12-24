import { LOCS } from '../content/places.ts';
import { BG, BORO, WIN } from '../content/mapart.ts';
import { BG_BASE, DECO_DEFS, DECO_OVER, glyph, litWindows } from './mapdeco.ts';
import { keys } from '../state.ts';
import { S } from '../current.ts';
import { streetLevel } from '../reveal.ts';
import { locOf } from '../sim/people.ts';
import { homeLoc } from '../sim/home.ts';
import { myCorners } from '../sim/arches.ts';
import { firmsYouControl } from '../sim/own.ts';
import { CORNER_LOC, FIRMS } from '../content/world.ts';
import { RACKETS } from '../content/rackets.ts';
import { $ } from './dom.ts';
import { save } from './platform.ts';
import { dispatch } from './dispatch.ts';
import type { NpcId, Place, PlaceId } from '../types.ts';

// A pinch in progress, or a one-finger drag.
type Gesture =
  | { pinch: 1; d0: number; z0: number; anchor: number[]; moved?: undefined }
  | { pinch?: undefined; x: number; y: number; c: number[]; moved: boolean };
// Where a place's name could go: anchor, position, size and box; c is how much it overlaps.
interface Spot {
  a: string;
  x: number;
  y: number;
  fs: number;
  b: number[];
  c?: number;
}
// Saving the view waits until the wheel has been still for a moment.
let saveTimer: ReturnType<typeof setTimeout>;
const boroOf = (id: PlaceId) => LOCS[id].b || 'kf';
const maxZoom = () => Math.max(1, S.vb![2] / 200);
function curView() {
  const [x, y, w, h] = S.vb!,
    z = Math.min(Math.max(S.zoom || 1, 1), maxZoom());
  if (z <= 1.001) return [x, y, w, h];
  const nw = w / z,
    nh = h / z;
  let [cx, cy] = S.pan || [LOCS[S.sel].x, LOCS[S.sel].y];
  cx = Math.max(x + nw / 2, Math.min(x + w - nw / 2, cx));
  cy = Math.max(y + nh / 2, Math.min(y + h - nh / 2, cy));
  return [cx - nw / 2, cy - nh / 2, nw, nh];
}
// The light through the day on the day map, washed over the ground and under the places: a pale gold morning, a
// plain afternoon, an amber evening going violet at the bottom, and dusk once your actions are done.
const MOODS =
  '<linearGradient id="mood0" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1c9" stop-opacity=".9"/><stop offset="1" stop-color="#d8e6f0" stop-opacity=".55"/></linearGradient>' +
  '<linearGradient id="mood2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6b06a" stop-opacity=".55"/><stop offset="1" stop-color="#9a86c0" stop-opacity=".5"/></linearGradient>' +
  '<linearGradient id="mood3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7c86b8" stop-opacity=".6"/><stop offset="1" stop-color="#3f4a78" stop-opacity=".6"/></linearGradient>';
// The light through the day: a morning, an evening and a dusk wash, all drawn every time, only the one for now showing
// (none in the afternoon). The map is redrawn from scratch at every change, so each wash starts at the strength it
// had a moment ago and fades to its new one (CSS), and the light shifts slowly instead of jumping.
const MOOD_OF = [0, -1, 2, 3];
// Windows light up as the evening comes in, and fade the same way (none by day).
const LIT_OF = [0, 0, 0.65, 0.95];
let moodWas: Record<string, string> = {},
  litWas: string | null = null;
const mood = (x: number, y: number, w: number, h: number) =>
  [0, 2, 3]
    .map(
      i =>
        // a little past the frame: a box that isn't the map's shape shows more than the frame
        `<rect class="mood" data-m="${i}" x="${x - w * 0.15}" y="${y - h * 0.15}" width="${w * 1.3}" height="${h * 1.3}" fill="url(#mood${i})" style="opacity:${moodWas[i] ?? (MOOD_OF[Math.min(S.slot, 3)] === i ? 1 : 0)}"/>`
    )
    .join('');
// Where each wash is right now, mid-fade included, before the map is redrawn.
function keepMood(svg: Element) {
  moodWas = {};
  svg.querySelectorAll<SVGElement>('.mood').forEach(r => (moodWas[r.dataset.m!] = getComputedStyle(r).opacity));
  const l = svg.querySelector<SVGElement>('.lit');
  litWas = l ? getComputedStyle(l).opacity : null;
}
// ...and after it, each wash heads for its strength for now.
function fadeMood(svg: Element) {
  const on = MOOD_OF[Math.min(S.slot, 3)];
  svg.getBoundingClientRect(); // the starting strengths take effect first, so the change is a fade
  svg.querySelectorAll<SVGElement>('.mood').forEach(r => (r.style.opacity = Number(r.dataset.m) === on ? '1' : '0'));
  const l = svg.querySelector<SVGElement>('.lit');
  if (l) l.style.opacity = String(LIT_OF[Math.min(S.slot, 3)]);
}
// Names are placed by their measured widths, so once the web fonts are in (and whenever another arrives, such as the
// crew map's hand), the map is drawn again: labels placed with a stand-in font's widths could overlap.
if (typeof document !== 'undefined' && document.fonts) {
  const again = () => document.getElementById('map')?.childElementCount && drawMap();
  document.fonts.ready.then(again);
  document.fonts.addEventListener?.('loadingdone', again);
}
// Your territory: corners you hold, your lock-up, where your rackets are run from, and the bases of firms you run.
function heldPlaces(): Set<PlaceId> {
  const out = new Set<PlaceId>(myCorners(S).map(k => CORNER_LOC[k]));
  if (S.lockup) out.add('lockup');
  Object.keys(S.rk || {}).forEach(k => RACKETS[k] && out.add(RACKETS[k].where as PlaceId));
  firmsYouControl(S).forEach(c => c.f !== 'own' && FIRMS[c.f] && out.add(FIRMS[c.f].base));
  return out;
}
// A tag sprayed by a place you hold, like a crew's mark on a wall: a crown over a looped scrawl, with a haze of
// overspray. Under the place's dot and name, so it never hides them.
const TAG =
  'M-3 -4.4 L-1.6 -6.6 L0 -4.8 L1.6 -6.6 L3 -4.4 M-5.6 1.8 C-5 -3.6 -1.6 -3.8 -0.6 0.6 C0.4 4.6 3.2 3.6 4.2 -1.8 M-6.4 4.6 Q0 2.6 6.6 3.6';
const tagAt = (x: number, y: number, k: number) =>
  `<g class="tag" transform="translate(${x} ${y}) rotate(-9) scale(${k * 1.25})"><path class="spray" d="${TAG}"/><path d="${TAG}"/></g>`;
function drawMap() {
  const look = S.mapStyle === 'crew' ? 'crew' : S.mapStyle === 'night' ? 'night' : 'day';
  const [vx, vy, vw, vh] = curView(),
    k = vw / 400,
    few = k > 1.45,
    fs = (look === 'crew' ? 14 : 11) * k;
  const seen = S.seen.filter(
    id => LOCS[id] && !(id === 'lockup' && !S.lockup) && !(LOCS[id].home && id !== homeLoc(S))
  );
  const glow =
    look === 'night'
      ? seen.map(id => `<circle cx="${LOCS[id].x}" cy="${LOCS[id].y}" r="${26 * k}" fill="url(#glow)"/>`).join('')
      : '';
  const shown = labelPlan(seen, vx, vy, vw, vh, k, fs, few);
  // Places you've never been to are drawn faint until you go; your flat has a house in its dot.
  const home = homeLoc(S),
    been = new Set<PlaceId>([...(S.been || []), S.sel, S.loc, ...(home ? [home] : [])]);
  const held = heldPlaces(),
    tags = seen
      .filter(id => held.has(id))
      .map(id => tagAt(LOCS[id].x + 1 * k, LOCS[id].y - 16 * k, k))
      .join('');
  const pts = seen
    .map(id => {
      const l = LOCS[id],
        sel = id === S.sel,
        cls =
          (sel ? ' sel' : '') +
          (id === home ? ' home' : '') +
          (held.has(id) ? ' held' : '') +
          (been.has(id) ? '' : ' new'),
        house =
          id === home
            ? `<path class="house" d="M${l.x - 4.2 * k} ${l.y + 3.6 * k}V${l.y - 0.6 * k}L${l.x} ${l.y - 4.4 * k}L${l.x + 4.2 * k} ${l.y - 0.6 * k}V${l.y + 3.6 * k}Z"/>`
            : '',
        lvl = streetLevel(S.area[id] || 0);
      const ring =
        lvl >= 2 && look !== 'crew'
          ? `<circle cx="${l.x}" cy="${l.y}" r="${(lvl === 3 ? 17 : 14) * k}" fill="none" stroke="var(--brick)" stroke-width="${1.5 * k}" stroke-dasharray="${3 * k} ${3 * k}"/>`
          : '';
      const P = shown[id] as Spot | undefined, // places get a spot; '@' borough keys get 1
        label = P
          ? `<text x="${P.x}" y="${P.y}" text-anchor="${P.a}" style="font-size:${P.fs}px;stroke-width:${(3 * k * P.fs) / fs}px">${l.s || l.n}</text>`
          : '';
      return `<g class="loc${cls}" data-id="${id}" tabindex="0" role="button" aria-label="${l.n}${id === home ? ', your home' : been.has(id) ? '' : ', not been yet'}${lvl >= 2 ? ', police about' : ''}">${ring}<circle class="dot" cx="${l.x}" cy="${l.y}" r="${8 * k}" style="stroke-width:${(sel ? 3 : 1.5) * k}px"/>${house}${look === 'day' && id !== home ? glyph(id, l.x, l.y, k) : ''}${label}<circle class="hit" cx="${l.x}" cy="${l.y}" r="${20 * k}"/></g>`;
    })
    .join('');
  const boros = few
    ? Object.entries(BORO)
        .filter(([b]) => seen.some(id => boroOf(id) === b) && shown['@' + b])
        .map(
          ([b, [n, x, y]]) =>
            `<text class="boro" x="${x}" y="${y}" style="font-size:${15 * k}px;stroke-width:${3 * k}px">${n}</text>`
        )
        .join('')
    : '';
  let extra = '';
  if (look === 'crew') {
    const NOTES: Partial<Record<PlaceId, [string, number, number, string]>> = {
      police: ['Old Bill. Avoid', 1, 19, 'end'],
      arches: ["Ray's lot", 0, 19, 'start'],
      station: ['phones!', 0, 19, 'end'],
      pawn: ['Bernie = cash', 0, 19, 'start'],
      flat: ['home', 0, 19, 'start'],
      retail: ['guards are lazy', 0, -14, 'end'],
      gate: ['Connie', 0, 19, 'start'],
      velvet: ["Julian's. Keep out", 1, 19, 'start'],
      nick: ['Central. AVOID', 1, 19, 'end'],
      scrap: ['Fergal = metal', 0, 19, 'start'],
      boats: ['Lena (papers)', 0, 19, 'start']
    };
    if (!few)
      extra = keys(NOTES)
        .filter(id => seen.includes(id))
        .map(id => {
          const [t, red, dy, side] = NOTES[id]!;
          const l = LOCS[id],
            end = side === 'end';
          return `<text class="note${red ? ' red' : ''}" x="${end ? l.x - 14 * k : l.x + 14 * k}" y="${l.y + dy * k}" text-anchor="${side}" style="font-size:${13 * k}px" transform="rotate(-3 ${l.x} ${l.y + dy * k})">${t}</text>`;
        })
        .join('');
    extra += seen
      .map(id => {
        const l = LOCS[id],
          lvl = streetLevel(S.area[id] || 0),
          jobs = new Set(S.hist.filter(h => h.loc === id).map(h => h.d)).size;
        let o = '';
        if (lvl >= 2) {
          const r = (lvl === 3 ? 19 : 15) * k;
          o += `<path class="scrib" style="stroke-width:${2 * k}px" d="M${l.x - r} ${l.y - 2} C${l.x - r} ${l.y - r - 2} ${l.x + r + 3} ${l.y - r} ${l.x + r} ${l.y + 1} C${l.x + r - 1} ${l.y + r} ${l.x - r + 2} ${l.y + r + 1} ${l.x - r - 2} ${l.y - 4}"/>`;
        }
        if (jobs)
          o += `<text class="xmark" x="${l.x - 13 * k}" y="${l.y - 7 * k}" text-anchor="middle" style="font-size:${16 * k}px">${'✗'.repeat(Math.min(jobs, 4))}</text>`;
        return o;
      })
      .join('');
  }
  const svg = $('map');
  keepMood(svg);
  svg.setAttribute('viewBox', `${vx} ${vy} ${vw} ${vh}`);
  svg.innerHTML = `<defs><radialGradient id="glow"><stop offset="0" stop-color="#ffb347" stop-opacity=".45"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>${MOODS}${look === 'day' ? DECO_DEFS : ''}</defs>${look === 'day' ? BG_BASE + DECO_OVER : BG}${look === 'night' ? WIN : ''}${look === 'day' ? mood(vx, vy, vw, vh) + litWindows(litWas ?? String(LIT_OF[Math.min(S.slot, 3)])) : ''}${glow}${boros}${tags}${pts}${extra}`;
  const wrap = $('mapwrap');
  wrap.classList.toggle('crew', look === 'crew');
  wrap.classList.toggle('night', look === 'night');
  wrap.dataset.slot = String(Math.min(S.slot, 3)); // the light through the day (CSS)
  fadeMood(svg);
  svg.classList.toggle('crew', look === 'crew');
  svg.classList.toggle('pan', (S.zoom || 1) > 1.001);
  svg.classList.toggle('far', few); // zoomed right out: street names give way to places
  const sw = (inner: string) => `<svg viewBox="-11 -11 22 22" aria-hidden="true">${inner}</svg>`;
  $('key').innerHTML = (
    look === 'crew'
      ? [
          [sw('<circle r="7" fill="none" stroke="#c0262d" stroke-width="2.4"/>'), 'Selected'],
          [
            sw('<path d="M-9 -1 C-9 -10 10 -9 9 0 C8 9 -8 9 -10 -3" fill="none" stroke="#c0262d" stroke-width="2"/>'),
            'Police about'
          ],
          [
            sw('<text y="5" text-anchor="middle" style="font:700 16px Caveat,cursive;fill:#c0262d">✗</text>'),
            'Days you did a job here this week'
          ]
        ]
      : [
          [sw('<circle r="7" style="fill:var(--panel);stroke:var(--brick)" stroke-width="3"/>'), 'Selected'],
          [
            sw(
              '<circle r="7" style="fill:var(--panel);stroke:var(--dim)" stroke-width="1.5"/><path d="M-4.2 3.6V-.6L0-4.4 4.2-.6V3.6Z" style="fill:var(--ink)"/>'
            ),
            'Your flat'
          ],
          [
            sw('<circle r="7" style="fill:var(--panel);stroke:var(--dim)" stroke-width="1.5" opacity=".5"/>'),
            'Not been yet'
          ],
          [
            sw(
              '<circle r="5" style="fill:var(--panel);stroke:var(--dim)" stroke-width="1.5"/><circle r="9.5" fill="none" style="stroke:var(--brick)" stroke-width="1.5" stroke-dasharray="3 3"/>'
            ),
            'Police about (bigger ring: crawling with police)'
          ],
          ...(tags ? [[sw(tagAt(0, 0, 1.25)), 'Yours: a corner, racket, lock-up or firm you run']] : [])
        ]
  )
    .map(([i, t]) => `<li>${i}${t}</li>`)
    .join('');
}

{
  // Pinch or scroll to zoom, drag to pan.
  const svg = $('map'),
    P = new Map();
  let g: Gesture | null = null;
  // The drawing is fitted inside the box, centred (a wide screen's box isn't the map's shape): screen px per map unit,
  // and where the drawing starts.
  const fit = () => {
    const r = svg.getBoundingClientRect(),
      v = curView(),
      s = Math.min(r.width / v[2], r.height / v[3]);
    return { s, x: r.left + (r.width - v[2] * s) / 2, y: r.top + (r.height - v[3] * s) / 2 };
  };
  const toWorld = (cx: number, cy: number) => {
    const f = fit(),
      v = curView();
    return [v[0] + (cx - f.x) / f.s, v[1] + (cy - f.y) / f.s];
  };
  const setZoom = (z: number, anchor: number[], screen: number[]) => {
    z = Math.min(Math.max(z, 1), maxZoom());
    if (z <= 1.001) {
      dispatch({ type: 'view', zoom: z, pan: null }, { save: false });
      return;
    }
    // Keep the map point under the finger or pointer where it is: the new view is fitted in the box, centred.
    const r = svg.getBoundingClientRect(),
      s = Math.min(r.width / (S.vb![2] / z), r.height / (S.vb![3] / z));
    dispatch(
      {
        type: 'view',
        zoom: z,
        pan: [anchor[0] - (screen[0] - r.left - r.width / 2) / s, anchor[1] - (screen[1] - r.top - r.height / 2) / s]
      },
      { save: false }
    );
  };
  const mid = () => {
    const a = [...P.values()];
    return [(a[0].x + a[1].x) / 2, (a[0].y + a[1].y) / 2];
  };
  const dist = () => {
    const a = [...P.values()];
    return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
  };
  svg.addEventListener('pointerdown', e => {
    if (e.isPrimary) {
      P.clear();
      g = null;
    }
    if (P.size >= 2) return;
    P.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (P.size === 2) {
      const m = mid();
      g = { pinch: 1, d0: dist(), z0: S.zoom || 1, anchor: toWorld(m[0], m[1]) };
      window.__dragged = true;
    } else if (P.size === 1) {
      const v = curView();
      g = { x: e.clientX, y: e.clientY, c: [v[0] + v[2] / 2, v[1] + v[3] / 2], moved: false };
    }
  });
  svg.addEventListener('pointermove', e => {
    if (!P.has(e.pointerId) || !g) return;
    P.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (g.pinch && P.size === 2) {
      const m = mid();
      setZoom((g.z0 * dist()) / g.d0, g.anchor, m);
      drawMap();
      return;
    }
    if (!g.pinch && (S.zoom || 1) > 1.001) {
      const dx = e.clientX - g.x,
        dy = e.clientY - g.y;
      if (!g.moved && Math.abs(dx) + Math.abs(dy) < 6) return;
      g.moved = true;
      window.__dragged = true;
      const sc = 1 / fit().s;
      dispatch({ type: 'view', pan: [g.c[0] - dx * sc, g.c[1] - dy * sc] }, { save: false });
      drawMap();
    }
  });
  const up = (e: PointerEvent) => {
    P.delete(e.pointerId);
    if (P.size === 0) {
      if (g && (g.pinch || g.moved)) save();
      g = null;
      setTimeout(() => {
        window.__dragged = false;
      }, 0);
    } else if (P.size === 1 && g && g.pinch) {
      const p = [...P.values()][0],
        v = curView();
      g = { x: p.x, y: p.y, c: [v[0] + v[2] / 2, v[1] + v[3] / 2], moved: true };
    }
  };
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  svg.addEventListener('pointerleave', e => {
    if (e.pointerType === 'mouse') up(e);
  });
  svg.addEventListener(
    'wheel',
    e => {
      e.preventDefault();
      setZoom((S.zoom || 1) * Math.exp(-e.deltaY * 0.0015), toWorld(e.clientX, e.clientY), [e.clientX, e.clientY]);
      drawMap();
      clearTimeout(saveTimer);
      saveTimer = setTimeout(save, 300);
    },
    { passive: false }
  );
}

// Which places get a name on the map. Names are drawn at a fixed size on screen, so when the map is zoomed out
// they'd pile up: place them in order of importance (where you are, home, live tips, places you've been, the rest)
// and skip any that would overlap one already drawn. Each tries the right of its dot first, then the left.
// Where each place's name goes. Every place in view gets its name, all at one size for the current zoom. Names are
// placed most useful first (where you are, home, live tips, places you've been, the rest), each trying eight spots round
// its dot and taking the first that overlaps nothing already drawn, or else the one that overlaps least. If any name
// had to overlap, the whole map tries again a size smaller (down to two steps), and keeps the clearest result.
// A name's width as drawn, measured in the labels' own font (it changes with the look), not guessed from how many
// letters it has: a guess runs short on wide names and they end up over each other. Per pixel of font size.
const ruler = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null;
const widths = new Map<string, number>();
// Borough names are measured the same way, in their own font (`.boro`, spacing included).
function nameWidth(s: string, f: number, boro = false): number {
  const probe = document.querySelector(boro ? '#map text.boro' : '#map .loc text'),
    cs = probe ? getComputedStyle(probe) : null,
    font = `${cs ? cs.fontWeight : boro ? 700 : 600} 100px ${cs ? cs.fontFamily : boro ? '"Barlow Condensed", sans-serif' : 'Barlow, sans-serif'}`,
    key = font + '|' + s;
  let w = widths.get(key);
  if (w == null) {
    if (!ruler) return s.length * f * 0.56;
    // letter spacing (in ems) isn't in measureText
    if (boro)
      ruler.letterSpacing = cs
        ? cs.letterSpacing.replace(/[\d.]+px/, n => (parseFloat(n) / parseFloat(cs.fontSize)) * 100 + 'px')
        : '2px';
    else ruler.letterSpacing = '0px';
    ruler.font = font;
    w = ruler.measureText(s).width / 100;
    if (document.fonts && document.fonts.status === 'loaded') widths.set(key, w); // not cached until the font's in
  }
  return w * f + 3; // and the outline drawn round it
}

// Returns {id:{x,y,a,fs}} with each name's anchor point and the size.
function labelPlan(
  seen: PlaceId[],
  vx: number,
  vy: number,
  vw: number,
  vh: number,
  k: number,
  fs: number,
  few: boolean
) {
  const tipLocs = new Set([...(S.opps || []).map(o => o.loc), ...(S.tipsHeld || []).map(h => locOf(S, h.who))]),
    been = new Set((S.hist || []).map(h => h.loc));
  const rank = (id: PlaceId) => (id === S.sel ? 0 : id === homeLoc(S) ? 1 : tipLocs.has(id) ? 2 : been.has(id) ? 3 : 4);
  const inView = (id: PlaceId) => {
    const l = LOCS[id];
    return l.x >= vx && l.x <= vx + vw && l.y >= vy && l.y <= vy + vh;
  };
  const order = seen
    .filter(inView)
    .sort((a: PlaceId, b: PlaceId) => rank(a) - rank(b) || (LOCS[a].rv || 0) - (LOCS[b].rv || 0));
  const dots = seen.map((id: PlaceId) => {
    const l = LOCS[id],
      r = 8 * k;
    return { id, b: [l.x - r, l.y - r, l.x + r, l.y + r] };
  });
  const over = (a: number[], b: number[]) =>
    Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const spots = (l: Place, f: number): Spot[] => {
    const w = nameWidth(l.s || l.n, f),
      h = f * 1.45, // as tall as the text draws, top of the capitals to the tails of g and y (and a hair more)
      g = 11 * k,
      dy = f * 0.35;
    const at: [string, number, number][] = [
      ['start', l.x + g, l.y + dy],
      ['end', l.x - g, l.y + dy],
      ['middle', l.x, l.y - g],
      ['middle', l.x, l.y + g + f * 0.8],
      ['start', l.x + g * 0.7, l.y - g * 0.7],
      ['end', l.x - g * 0.7, l.y - g * 0.7],
      ['start', l.x + g * 0.7, l.y + g * 0.7 + f * 0.6],
      ['end', l.x - g * 0.7, l.y + g * 0.7 + f * 0.6],
      // further out, for a crowded spot: still clearly its dot's
      ['middle', l.x, l.y - g - f * 0.9],
      ['middle', l.x, l.y + g + f * 1.7],
      ['start', l.x + g * 0.7, l.y - g * 0.7 - f * 0.9],
      ['end', l.x - g * 0.7, l.y - g * 0.7 - f * 0.9],
      ['start', l.x + g * 0.7, l.y + g * 0.7 + f * 1.5],
      ['end', l.x - g * 0.7, l.y + g * 0.7 + f * 1.5],
      ['start', l.x + g * 1.7, l.y + dy],
      ['end', l.x - g * 1.7, l.y + dy]
    ];
    return at.map(([a, x, y]) => ({
      a,
      x,
      y,
      fs: f,
      b:
        a === 'start'
          ? [x, y - f * 1.07, x + w, y - f * 1.07 + h]
          : a === 'end'
            ? [x - w, y - f * 1.07, x, y - f * 1.07 + h]
            : [x - w / 2, y - f * 1.07, x + w / 2, y - f * 1.07 + h]
    }));
  };
  const plan = (f: number) => {
    const taken: number[][] = [],
      out: Record<string, Spot | 1> = {};
    let clash = 0;
    // Running into another name, covering half of another place's icon, or going off the edge is a clash;
    // brushing an icon's edge only costs a little. A name over an icon hid it: "Police station" sat on the estate
    // agents, and a tap there could only mean one of them.
    const dotArea = (8 * k * 2) ** 2;
    const covers = (b: number[], self?: PlaceId) =>
      self ? dots.some(o => o.id !== self && over(b, o.b) > dotArea * 0.5) : false;
    const hit = (b: number[], self?: PlaceId) =>
      taken.reduce((s, o) => s + over(b, o), 0) +
      (covers(b, self) ? 1e3 : 0) +
      (b[0] < vx || b[2] > vx + vw || b[1] < vy || b[3] > vy + vh ? 1e6 : 0);
    const cost = (b: number[], self: PlaceId) =>
      dots.reduce((s, o) => s + (o.id === self ? 0 : over(b, o.b)), 0) * 0.01 + hit(b);
    const place = (id: PlaceId) => {
      let best: Spot | null = null;
      for (const s of spots(LOCS[id], f)) {
        const c = cost(s.b, id) + (covers(s.b, id) ? 1e3 : 0);
        if (c === 0) {
          best = s;
          best.c = 0;
          break;
        }
        if (!best || c < best.c!) {
          best = s;
          best.c = c;
        }
      }
      best = best!; // every place has spots
      // A label with no clear spot is left off rather than drawn over another (even your home's), unless it's the
      // place you've picked: the dot is still there, and picking it shows its name.
      if (hit(best.b, id) > 0 && rank(id) > 0) {
        clash++;
        return;
      }
      out[id] = best;
      taken.push(best.b);
    };
    order.filter((id: PlaceId) => rank(id) <= 1).forEach(place);
    // Zoomed out, borough names show (they sit under the dots) unless the picked place or home is already there; other
    // place names keep clear of them.
    if (few)
      Object.entries(BORO).forEach(([b, [n, x, y]]) => {
        const bf = 15 * k,
          w = nameWidth(n, bf, true) + 4 * k;
        const box = [x - w / 2, y - bf, x + w / 2, y + bf * 0.2];
        // the place you've picked and your home are placed first, and always show: a borough name under one gives way
        if (taken.some(o => over(box, o) > 0)) return;
        out['@' + b] = 1;
        taken.push(box);
      });
    order.filter((id: PlaceId) => rank(id) > 1).forEach(place);
    return { out, clash };
  };
  let best: { out: Record<string, Spot | 1>; clash: number } | null = null;
  // The full size if every label fits; otherwise a little smaller (smaller still when zoomed right out), with the
  // fewest left off.
  for (const f of [fs, fs * 0.85, fs * 0.72, fs * 0.62, fs * 0.54]) {
    const p = plan(f);
    if (!best || p.clash < best.clash) best = p;
    if (p.clash === 0) break;
  }
  return best!.out;
}
export { boroOf, maxZoom, curView, drawMap, labelPlan };
