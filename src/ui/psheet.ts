// The place panel as a bottom sheet over the map, on a phone (docs/mobile.md, step 2). A view only: opening, dragging
// and closing it send no command. Three heights: closed, peek (the space under the map, or a little more) and full
// (up to the status bar). The grip drags between them, and a tap on it toggles peek and full. On a wide screen the
// panel sits beside the map as before and none of this applies.
import { $ } from './dom.ts';

export type SheetAt = 'closed' | 'peek' | 'full';
let at: SheetAt = 'peek';
const phone = () => matchMedia('(max-width:820px)').matches;
const sheetAt = () => at;

// How tall peek and full are, from where the map and the bars are right now.
function heights() {
  const vh = innerHeight,
    tabs = ($('tabs').getBoundingClientRect().height || 0) + ($('daybar').getBoundingClientRect().height || 0), // and the day bar on them
    bar = document.querySelector('.statbar')!.getBoundingClientRect().bottom,
    map = $('mapwrap').getBoundingClientRect().bottom,
    full = Math.max(160, vh - tabs - bar);
  return { full, peek: Math.round(Math.min(full, Math.max(full * 0.42, vh - tabs - map))) };
}
function layoutSheet() {
  document.body.dataset.sheet = at;
  if (!phone()) return;
  const h = heights(),
    r = document.documentElement.style;
  r.setProperty('--sheet-peek', h.peek + 'px');
  r.setProperty('--sheet-full', h.full + 'px');
  $('grip').setAttribute('aria-expanded', String(at === 'full'));
  $('grip').setAttribute('aria-label', at === 'full' ? 'Lower the panel' : 'Raise the panel over the map');
}
function setSheet(s: SheetAt) {
  at = s;
  layoutSheet();
}
// A place or person chosen: the sheet comes up (if it was closed) with its top in view.
function openSheet() {
  if (at === 'closed') setSheet('peek');
  $('panel').scrollTop = 0;
}

// Dragging the grip: the sheet follows the finger, then settles at the nearest height (or closes, if pulled down past
// most of peek). A tap with no movement toggles peek and full.
function wireSheet() {
  const grip = $('grip'),
    sheet = $('psheet');
  let drag: { y: number; h: number; moved: boolean } | null = null;
  grip.onpointerdown = e => {
    if (!phone()) return;
    drag = { y: e.clientY, h: sheet.getBoundingClientRect().height, moved: false };
    grip.setPointerCapture(e.pointerId);
    sheet.classList.add('dragging');
  };
  grip.onpointermove = e => {
    if (!drag) return;
    const dy = e.clientY - drag.y;
    if (!drag.moved && Math.abs(dy) < 6) return;
    drag.moved = true;
    sheet.style.height = Math.max(0, Math.min(heights().full, drag.h - dy)) + 'px';
  };
  const end = () => {
    if (!drag) return;
    const moved = drag.moved,
      h = sheet.getBoundingClientRect().height,
      { peek, full } = heights();
    drag = null;
    sheet.classList.remove('dragging');
    sheet.style.height = '';
    if (!moved) setSheet(at === 'full' ? 'peek' : 'full');
    else setSheet(h < peek * 0.6 ? 'closed' : Math.abs(h - peek) <= Math.abs(h - full) ? 'peek' : 'full');
  };
  grip.onpointerup = end;
  grip.onpointercancel = end;
  grip.onclick = e => {
    if (e.detail === 0) setSheet(at === 'full' ? 'peek' : 'full'); // the keyboard: pointer taps are handled above
  };
  addEventListener('resize', layoutSheet);
}

export { sheetAt, setSheet, openSheet, layoutSheet, wireSheet };
