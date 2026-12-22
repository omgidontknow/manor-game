// Draws the screen from the game. Each part of the page is a Preact component: a redraw changes only what changed,
// so text you're selecting, a History day you've opened, scroll and focus all stay put.
import { render as draw } from 'preact';
import type { VNode } from 'preact';
import { S } from '../current.ts';
import { $ } from './dom.ts';
import { drawMap } from './map.ts';
import { DayBar, Panel } from './panel.tsx';
import { Crew, Diary, Heard, Jobs, OnYou, Patch, StatusLine, Carry, Talk, Texts, Today } from './cards.tsx';
import { Playtest } from './playtest.tsx';
import { redrawSheet } from './sheet.tsx';
import { Tabs, showPanes } from './tabs.tsx';
import { layoutSheet } from './psheet.ts';

// Each part of the page and where it goes.
const PARTS: [string, () => VNode][] = [
  ['sline', () => <StatusLine />],
  ['carry', () => <Carry />],
  ['panel', () => <Panel />],
  ['daybar', () => <DayBar />],
  ['talkabout', () => <Talk />],
  ['log', () => <Today />],
  ['diary', () => <Diary />],
  ['stash', () => <OnYou />],
  ['jobs', () => <Jobs />],
  ['texts', () => <Texts />],
  ['crew', () => <Crew />],
  ['patch', () => <Patch />],
  ['heard', () => <Heard />],
  ['playtest', () => <Playtest />],
  ['tabs', () => <Tabs />]
];
function render() {
  if (!S) return;
  drawMap(); // the map is a drawing: it manages its own SVG
  for (const [id, part] of PARTS) draw(part(), $(id));
  showPanes();
  layoutSheet();
  redrawSheet();
  showStage();
}
// How far up you are shows in the look of the screen (backlog 47), and only once the night's report is closed, so the
// change fades in over the new morning rather than behind the report.
function showStage() {
  const st = String(S.stage || 0),
    root = document.documentElement;
  // the game holds the report (and any story) until you've read it: the screen is redrawn before the report opens
  if (root.dataset.stage === st || S.report || S.event || $('modal').classList.contains('open')) return;
  if (root.dataset.stage) {
    // a step up while you play fades in; the first draw of a game just takes its look
    root.classList.add('restage');
    setTimeout(() => root.classList.remove('restage'), 4500);
  }
  root.dataset.stage = st;
}
export { render };
