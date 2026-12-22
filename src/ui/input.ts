// Taps on the map. (Everything else on screen is a component with its own handlers: see render.tsx.)
import { S } from '../current.ts';
import { $ } from './dom.ts';
import { goTo } from './controller.ts';
import { setSheet } from './psheet.ts';
import type { PlaceId } from '../types.ts';

$('map').addEventListener('click', e => {
  if (window.__dragged) return;
  const g = (e.target as HTMLInputElement).closest<HTMLButtonElement>('.loc');
  if (g)
    goTo(g.dataset.id as PlaceId); // the map only draws ids the rules gave it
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
