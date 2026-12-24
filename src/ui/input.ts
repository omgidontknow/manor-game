// Taps on the map. (Everything else on screen is a component with its own handlers: see render.tsx.)
import { S } from '../current.ts';
import { $ } from './dom.ts';
import { goTo } from './controller.ts';
import { setSheet } from './psheet.ts';
import type { PlaceId } from '../types.ts';

// Where a tap lands, by what's drawn, not by which element happens to be on top: an icon first (a long name like
// "Quinlan Construction site" used to sit over the deli's icon and win); then a name, anywhere in its box, gaps
// between letters included (where names overlap, the one whose icon is nearer); then the nearest place within TAP px,
// a thumb-sized circle round each whatever the zoom, so a near miss still lands.
const TAP = 24;
function placeAt(x: number, y: number): PlaceId | null {
  const locs = [...document.querySelectorAll<SVGGElement>('#map .loc')].map(g => {
    const r = g.querySelector('.dot')!.getBoundingClientRect(),
      t = g.querySelector('text'),
      cx = r.left + r.width / 2,
      cy = r.top + r.height / 2;
    return {
      id: g.dataset.id as PlaceId,
      d: Math.hypot(cx - x, cy - y),
      r: r.width / 2,
      box: t ? t.getBoundingClientRect() : null
    };
  });
  const by = (a: { d: number }, b: { d: number }) => a.d - b.d;
  const icon = locs.filter(l => l.d <= l.r).sort(by)[0];
  if (icon) return icon.id;
  const name = locs
    .filter(l => l.box && x >= l.box.left - 2 && x <= l.box.right + 2 && y >= l.box.top - 2 && y <= l.box.bottom + 2)
    .sort(by)[0];
  if (name) return name.id;
  const near = locs.filter(l => l.d <= TAP).sort(by)[0];
  return near ? near.id : null;
}
$('map').addEventListener('click', e => {
  if (window.__dragged) return;
  // a click with no position (a screen reader or keyboard "click", detail 0) goes to the place it was sent to, as does
  // one nothing drawn claims
  const g = (e.target as Element).closest<SVGGElement>('.loc'),
    mine = g && (g.dataset.id as PlaceId),
    id = e.detail === 0 && mine ? mine : placeAt(e.clientX, e.clientY) || mine;
  if (id) goTo(id);
  else setSheet('closed'); // a tap on the map itself puts the place sheet away (phones)
});
$('map').addEventListener('keydown', e => {
  const g = (e.target as HTMLInputElement).closest<HTMLButtonElement>('.loc');
  if (g && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    goTo(g.dataset.id as PlaceId);
    (document.querySelector(`.loc[data-id="${S.sel}"]`) as HTMLElement | null)?.focus();
  }
});
export { goTo };
