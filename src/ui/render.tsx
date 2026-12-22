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
}
export { render };
