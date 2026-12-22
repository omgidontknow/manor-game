// Taps on the map. (Everything else on screen is a component with its own handlers: see render.tsx.)
import { S } from '../current.ts';
import { $ } from './dom.ts';
import { goTo } from './controller.ts';
import { setSheet } from './psheet.ts';
import type { PlaceId } from '../types.ts';

// A tap goes to the nearest place within TAP px of it (a thumb-sized circle round each, whatever the zoom), so a
// near miss still lands and, where two places are close, the nearer one wins.
const TAP = 24;
function nearest(x: number, y: number): PlaceId | null {
  let best: PlaceId | null = null,
    d = TAP;
  document.querySelectorAll<SVGGElement>('#map .loc').forEach(g => {
    const r = g.querySelector('.dot')!.getBoundingClientRect(),
      e = Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y);
    if (e <= d) [best, d] = [g.dataset.id as PlaceId, e]; // the map only draws ids the rules gave it
  });
  return best;
}
$('map').addEventListener('click', e => {
  if (window.__dragged) return;
  const g = (e.target as HTMLInputElement).closest<HTMLButtonElement>('.loc'),
    id = nearest(e.clientX, e.clientY) || (g && (g.dataset.id as PlaceId));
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
