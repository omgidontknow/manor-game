import { T } from './tuning.js';
import { LOCS } from './content/places.js';
import { NPCS } from './content/people.js';
import { S, setS } from './state.js';
import { KEY } from './core.js';
import { takeOver } from './sim/boss.js';
import { endDay } from './sim/day.js';
import { loadState } from './sim/save.js';
import { save } from './ui/platform.js';
import { showEvent } from './ui/events.js';
import { showReport } from './ui/report.js';
import { render } from './ui/render.js';

const start = d => {
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(KEY));
  } catch (e) {}
  loadState(d, saved);
  window.claude?.hot?.snapshot?.(() => S);
  render();
  if (S.report) showReport();
  else if (S.event) showEvent();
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
    takeOver,
    endDay,
    showEvent
  };
export { start };
