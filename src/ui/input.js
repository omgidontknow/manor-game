import { S } from '../state.js';
import { KEY } from '../core.js';
import { sendCrew } from '../sim/people.js';
import { visit } from '../sim/tips.js';
import { endDay } from '../sim/day.js';
import { dayDone } from '../sim/turn.js';
import { loadState } from '../sim/save.js';
import { $ } from './dom.js';
import { save } from './platform.js';
import {
  DIARY_START,
  TALK_START,
  diaryShown,
  render,
  renderStanding,
  setDiaryShown,
  setTalkShown,
  talkShown
} from './render.js';
import { act, noteOut, pact } from './controller.js';

$('map').addEventListener('click', e => {
  if (window.__dragged) return;
  const g = e.target.closest('.loc');
  if (g) goTo(g.dataset.id);
});
$('map').addEventListener('keydown', e => {
  const g = e.target.closest('.loc');
  if (g && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    goTo(g.dataset.id);
    document.querySelector(`.loc[data-id="${S.sel}"]`)?.focus();
  }
});
$('panel').addEventListener('click', e => {
  const p = e.target.closest('.pchip');
  if (p) {
    S.person = p.dataset.p;
    save();
    render();
    return;
  }
  if (e.target.closest('#backBtn')) {
    S.person = null;
    save();
    render();
    return;
  }
  const b = e.target.closest('.act');
  if (b && !b.disabled) {
    if (b.dataset.c) {
      const n0 = S.today.length;
      sendCrew(b.dataset.c, +b.dataset.i);
      if (S.today.length > n0) noteOut(n0);
      if (dayDone()) {
        endDay();
        return;
      }
    } else if (b.dataset.pa != null) pact(+b.dataset.pa);
    else act(+b.dataset.i);
  }
  if (e.target.id === 'endBtn') endDay();
});

$('debug').addEventListener('change', e => {
  S.debug = e.target.checked;
  save();
  render();
});
$('voicesChk').addEventListener('change', e => {
  S.voices = e.target.checked;
  save();
});
const newGame = $('newGame'),
  confirmNew = () => {
    localStorage.removeItem(KEY);
    loadState(null, null);
    save();
    $('modal').classList.remove('open');
    render();
  };
newGame.addEventListener('click', () => {
  if (newGame.dataset.armed) {
    delete newGame.dataset.armed;
    newGame.textContent = 'New game';
    confirmNew();
  } else {
    newGame.dataset.armed = 1;
    newGame.textContent = 'Tap again to wipe your save';
    setTimeout(() => {
      delete newGame.dataset.armed;
      newGame.textContent = 'New game';
    }, 3000);
  }
});

// Choosing a place on the map. Anyone there with a tip for you tells you it straight away.
function goTo(id) {
  S.sel = id;
  S.person = null;
  const n0 = S.today.length;
  S.actFrom = S.logN || 0;
  visit(id);
  if (S.today.length > n0) noteOut(n0);
  save();
  render();
}

// History: show older days a week at a time, or fold back to the last few.
document.addEventListener('click', e => {
  if (e.target.id === 'talkMore') {
    setTalkShown(talkShown + 6);
    renderStanding();
  } else if (e.target.id === 'talkLess') {
    setTalkShown(TALK_START);
    renderStanding();
    $('talkabout').scrollIntoView({ block: 'start' });
  } else if (e.target.id === 'diaryMore') {
    setDiaryShown(diaryShown + 7);
    render();
  } else if (e.target.id === 'diaryLess') {
    setDiaryShown(DIARY_START);
    render();
    $('diary').scrollIntoView({ block: 'start' });
  }
});
export { newGame, confirmNew, goTo };
