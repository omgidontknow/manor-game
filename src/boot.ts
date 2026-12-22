import { T } from './tuning.ts';
import { LOCS } from './content/places.ts';
import { NPCS } from './content/people.ts';
import { S, setS } from './current.ts';
import { KEY } from './core.ts';
import { takeOver } from './sim/boss.ts';
import { endDay } from './sim/day.ts';
import { isSave, loadState } from './sim/save.ts';
import { loadLog, save, setLog } from './ui/platform.ts';
import { COMMANDS_V } from './sim/step.ts';
import { newSeed } from './ui/dispatch.ts';
import { freshGame, showEvent, showIntro, showReport } from './ui/sheet.tsx';
import { render } from './ui/render.tsx';
import { closeMenu, wireMenu } from './ui/tabs.tsx';
import { wireCarry } from './ui/cards.tsx';
import { $ } from './ui/dom.ts';
import { wireSheet } from './ui/psheet.ts';
import type { GameState } from './types.ts';

const start = (d: GameState | null) => {
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
  } catch (e) {}
  const isNew = !isSave(d) && !isSave(saved);
  // A save from before each system had its own dice was played with other dice: its commands no longer replay it.
  const oldDice = !isNew && !(isSave(d) ? d : saved)?.dice;
  setS(loadState(d, saved, newSeed()));
  // The commands that made this game, kept with the save. A save from before they were kept starts a log here.
  const kept = oldDice ? null : loadLog(S.seed0!);
  setLog(kept ?? { v: COMMANDS_V, seed: S.seed0!, whole: isNew, cmds: [] });
  window.claude?.hot?.snapshot?.(() => S);
  wireMenu();
  wireCarry();
  wireSheet();
  render();
  if (freshGame()) showIntro();
  else if (S.report) showReport();
  else if (S.event) showEvent();
  $('howTo').onclick = () => {
    closeMenu();
    showIntro();
  };
};
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
// Developer access for testing tools (open the page with #dev). Never needed in play.
if (location.hash.includes('dev'))
  window.__manor = {
    get S() {
      return S;
    },
    set S(v) {
      setS(v);
    },
    render,
    save,
    LOCS,
    NPCS,
    T,
    // Rules act on the game they are given: here, the one on screen.
    takeOver: (...a: Parameters<typeof takeOver> extends [unknown, ...infer A] ? A : never) => takeOver(S, ...a),
    endDay: () => endDay(S),
    showEvent
  };
export { start };
