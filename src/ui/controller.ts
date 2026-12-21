// Player input → rules → screen.
import { S } from '../state.ts';
import { UI } from '../core.ts';
import { pacts } from '../sim/people.ts';
import { actsFor } from '../sim/standing.ts';
import { endDay } from '../sim/day.ts';
import { dayDone, takeAction } from '../sim/turn.ts';
import { setLastOut, voice } from './voice.ts';
import { showEvent } from './events.ts';

function pact(i: number) {
  const who = S.person!, // a person's page is open
    a = pacts(who)[i],
    n0 = S.today.length,
    r = takeAction(a);
  if (!r) return;
  noteOut(n0);
  if (r.entry) voice(who, a.l, r.entry);
  if (dayDone()) endDay();
  else UI.changed();
}
function act(i: number) {
  const n0 = S.today.length,
    r = takeAction(actsFor(S.sel)[i]);
  if (!r) return;
  noteOut(n0);
  if (dayDone()) endDay();
  else {
    UI.changed();
    if (S.event) showEvent();
  }
} // some actions open a decision, e.g. setting up your firm
// Remember where the last action's lines start, then bring them into view once the panel is redrawn.
function noteOut(n0: number) {
  setLastOut({ loc: S.sel, person: S.person || null, from: S.actFrom || 0, day: S.day }); // lines are found by id: a sale can fold an earlier line into a new one
  setTimeout(() => {
    const o = document.getElementById('outcome');
    if (o && o.getBoundingClientRect().top < 70) o.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, 30);
}
export { pact, act, noteOut };
