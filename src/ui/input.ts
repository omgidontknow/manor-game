import { S } from '../state.ts';
import { KEY } from '../core.ts';
import { sendCrew } from '../sim/people.ts';
import { visit } from '../sim/tips.ts';
import { endDay } from '../sim/day.ts';
import { dayDone } from '../sim/turn.ts';
import { loadState } from '../sim/save.ts';
import { $ } from './dom.ts';
import { save } from './platform.ts';
import {
  DIARY_START,
  TALK_START,
  diaryShown,
  render,
  renderStanding,
  setDiaryShown,
  setTalkShown,
  talkShown
} from './render.ts';
import { act, noteOut, pact } from './controller.ts';
import type { NpcId, PlaceId } from '../types.ts';

$('map').addEventListener('click', e => {
  if (window.__dragged) return;
  const g = (e.target as HTMLInputElement).closest<HTMLButtonElement>('.loc');
  if (g) goTo(g.dataset.id as PlaceId); // the map only draws ids the rules gave it
});
$('map').addEventListener('keydown', e => {
  const g = (e.target as HTMLInputElement).closest<HTMLButtonElement>('.loc');
  if (g && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    goTo(g.dataset.id as PlaceId);
    (document.querySelector(`.loc[data-id="${S.sel}"]`) as HTMLElement | null)?.focus();
  }
});
$('panel').addEventListener('click', e => {
  const p = (e.target as HTMLInputElement).closest<HTMLButtonElement>('.pchip');
  if (p) {
    S.person = p.dataset.p as NpcId; // the view only writes ids the rules gave it
    save();
    render();
    return;
  }
  if ((e.target as HTMLInputElement).closest<HTMLButtonElement>('#backBtn')) {
    S.person = null;
    save();
    render();
    return;
  }
  const b = (e.target as HTMLInputElement).closest<HTMLButtonElement>('.act');
  if (b && !b.disabled) {
    if (b.dataset.c) {
      const n0 = S.today.length;
      sendCrew(b.dataset.c as NpcId, Number(b.dataset.i));
      if (S.today.length > n0) noteOut(n0);
      if (dayDone()) {
        endDay();
        return;
      }
    } else if (b.dataset.pa != null) pact(+b.dataset.pa);
    else act(Number(b.dataset.i));
  }
  if ((e.target as HTMLInputElement).id === 'endBtn') endDay();
});

$('debug').addEventListener('change', e => {
  S.debug = (e.target as HTMLInputElement).checked;
  save();
  render();
});
$('voicesChk').addEventListener('change', e => {
  S.voices = (e.target as HTMLInputElement).checked;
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
    newGame.dataset.armed = '1';
    newGame.textContent = 'Tap again to wipe your save';
    setTimeout(() => {
      delete newGame.dataset.armed;
      newGame.textContent = 'New game';
    }, 3000);
  }
});

// Choosing a place on the map. Anyone there with a tip for you tells you it straight away.
function goTo(id: PlaceId) {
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
  if ((e.target as HTMLInputElement).id === 'talkMore') {
    setTalkShown(talkShown + 6);
    renderStanding();
  } else if ((e.target as HTMLInputElement).id === 'talkLess') {
    setTalkShown(TALK_START);
    renderStanding();
    $('talkabout').scrollIntoView({ block: 'start' });
  } else if ((e.target as HTMLInputElement).id === 'diaryMore') {
    setDiaryShown(diaryShown + 7);
    render();
  } else if ((e.target as HTMLInputElement).id === 'diaryLess') {
    setDiaryShown(DIARY_START);
    render();
    $('diary').scrollIntoView({ block: 'start' });
  }
});
export { newGame, confirmNew, goTo };
