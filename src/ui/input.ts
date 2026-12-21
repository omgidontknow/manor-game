import { S } from '../current.ts';
import { KEY } from '../core.ts';
import { $ } from './dom.ts';
import { LOG_KEY } from './platform.ts';
import { checkReplay, dispatch, newSeed, replayText } from './dispatch.ts';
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
import { act, endTheDay, goTo, pact, send } from './controller.ts';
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
    dispatch({ type: 'meet', who: p.dataset.p as NpcId }); // the view only draws ids the rules gave it
    render();
    return;
  }
  if ((e.target as HTMLInputElement).closest<HTMLButtonElement>('#backBtn')) {
    dispatch({ type: 'meet', who: null });
    render();
    return;
  }
  const b = (e.target as HTMLInputElement).closest<HTMLButtonElement>('.act');
  if (b && !b.disabled) {
    if (b.dataset.c) {
      send(b.dataset.c as NpcId, Number(b.dataset.i));
      return;
    } else if (b.dataset.pa != null) pact(+b.dataset.pa);
    else act(Number(b.dataset.i));
  }
  if ((e.target as HTMLInputElement).id === 'endBtn') endTheDay();
});

$('debug').addEventListener('change', e => {
  dispatch({ type: 'view', debug: (e.target as HTMLInputElement).checked });
  render();
});
$('voicesChk').addEventListener('change', e => {
  dispatch({ type: 'view', voices: (e.target as HTMLInputElement).checked });
});
const newGame = $('newGame'),
  confirmNew = () => {
    localStorage.removeItem(KEY);
    localStorage.removeItem(LOG_KEY);
    dispatch({ type: 'new', seed: newSeed() });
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
// Replays (debug panel).
$('replayCopy').addEventListener('click', () => {
  const o = $('replayOut') as HTMLTextAreaElement;
  o.value = replayText();
  o.style.display = '';
  o.select();
});
$('replayCheck').addEventListener('click', () => {
  $('replayResult').textContent = checkReplay();
});
