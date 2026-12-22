// The phone's tabs and the ⋯ menu (docs/mobile.md). Both are views only: switching tab or opening the menu sends no
// command and changes nothing in the game. On a wide screen every pane shows at once and the tab bar is hidden.
import type { JSX } from 'preact';
import { S } from '../current.ts';
import { render } from './render.tsx';

export type Tab = 'map' | 'today' | 'phone' | 'you' | 'crew';
let tab: Tab = 'map';
const tabNow = () => tab;

// Each pane in the page names its tab (data-pane); only the current one shows on a phone.
function showPanes() {
  document.body.dataset.tab = tab;
  document.querySelectorAll<HTMLElement>('[data-pane]').forEach(e => e.classList.toggle('on', e.dataset.pane === tab));
}
function setTab(t: Tab) {
  const again = t === tab;
  tab = t;
  render();
  if (!again || t !== 'map') window.scrollTo({ top: 0 });
}

// Line icons, drawn to one 24-unit grid.
const ICON: Record<Tab, JSX.Element> = {
  map: <path d="M9 4 3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5zM9 4v13.5M15 6.5V20" />,
  today: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  phone: (
    <>
      <rect x="7" y="2.5" width="10" height="19" rx="2" />
      <path d="M10.5 18.5h3" />
    </>
  ),
  you: (
    <>
      <circle cx="12" cy="8" r="3.8" />
      <path d="M4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6" />
    </>
  ),
  crew: (
    <>
      <circle cx="9" cy="8.5" r="3.2" />
      <circle cx="16.5" cy="9.5" r="2.6" />
      <path d="M3 20c.8-3.5 3.2-5.3 6-5.3s5.2 1.8 6 5.3M15 14.6c2.8-.3 5 1.4 6 4.6" />
    </>
  )
};
const NAMES: [Tab, string][] = [
  ['map', 'Map'],
  ['today', 'Today'],
  ['phone', 'Phone'],
  ['you', 'You'],
  ['crew', 'Crew']
];

// How many jobs are on: tips still open and Bernie's order. Shown on the Phone tab, as a phone shows unread.
const jobsOn = () => (S.opps || []).filter(o => o.exp >= S.day).length + (S.order ? 1 : 0);

function Tabs() {
  const n: Partial<Record<Tab, number>> = { phone: jobsOn() };
  return (
    <>
      {NAMES.map(([t, name]) => (
        <button
          class={'tab' + (t === tab ? ' on' : '')}
          id={'tab-' + t}
          aria-current={t === tab ? 'page' : undefined}
          onClick={() => setTab(t)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {ICON[t]}
          </svg>
          <span>{name}</span>
          {n[t] ? <b class="badge">{n[t]}</b> : null}
        </button>
      ))}
    </>
  );
}

// The ⋯ menu: Playtest (voices, hidden numbers, replays) and New game, kept out of the game itself.
const menu = () => document.getElementById('menu')!;
function openMenu() {
  menu().classList.add('open');
  document.getElementById('menuClose')?.focus();
}
function closeMenu() {
  menu().classList.remove('open');
  document.getElementById('menuBtn')?.focus();
}
function wireMenu() {
  document.getElementById('menuBtn')!.onclick = openMenu;
  document.getElementById('menuClose')!.onclick = closeMenu;
  menu().onclick = e => {
    if (e.target === menu()) closeMenu(); // a tap outside the sheet
  };
  menu().onkeydown = e => {
    if (e.key === 'Escape') closeMenu();
  };
}

export { Tabs, tabNow, setTab, showPanes, openMenu, closeMenu, wireMenu };
