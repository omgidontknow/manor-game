import type { GameState } from '../types.ts';
// Taking an action. The interface calls these and decides what to show; the rules live here.
// Returns the log entry worth voicing (if any), or null if the action couldn't be taken.
import { NPCS } from '../content/people.ts';
import { keys } from '../state.ts';
import { tagGot } from '../core.ts';
import { setACTING } from './memory.ts';
import { crewFree } from './people.ts';
import { isBoss } from './boss.ts';
import { EVENTS } from './stories.ts';
import type { Action } from '../types.ts';

function takeAction(S: GameState, a: Action | undefined) {
  if (!a || (a.ok && !a.ok(S))) return null;
  if (a.free) {
    S.actFrom = S.logN || 0;
    S.actN = (S.actN || 0) + 1;
    setACTING(S.actN);
    try {
      a.run(S);
    } finally {
      setACTING(0);
    }
    return { free: 1 };
  }
  if (S.slot >= 3) return null; // free actions (booking a bed, a quick word) still work once your own actions are spent
  if (S.sel === 'arches' && isBoss(S)) S.ar.visit = S.day;
  S.loc = S.sel;
  const n0 = S.today.length,
    g0 = S.goods.length,
    id0 = (S.actFrom = S.logN || 0);
  S.actN = (S.actN || 0) + 1;
  setACTING(S.actN);
  try {
    a.run(S);
  } finally {
    setACTING(0);
  }
  S.slot++;
  tagGot(S, g0, n0);
  const fresh = S.today.filter(e => (e.id || 0) > id0),
    entry = fresh.length ? fresh.find(e => e.t.includes('“')) || fresh[fresh.length - 1] : null;
  return { entry };
}
const dayOver = (S: GameState) => S.slot >= 3;
// The day only ends by itself once nobody is left who could still do something: your own actions are spent and
// none of your crew are free and reachable. Until then you can still send crew, or end the day yourself.
const crewCanWork = (S: GameState) => S.burner > S.day && keys(NPCS).some(id => crewFree(S, id));
const dayDone = (S: GameState) => dayOver(S) && !crewCanWork(S);
// A story event's choice.
function chooseEvent(S: GameState, i: number) {
  const e = EVENTS[S.event!],
    c = e && e.choices[i];
  if (!c || (c.ok && !c.ok(S))) return null;
  const out = c.run(S);
  S.event = null;
  return out;
}
export { takeAction, dayOver, crewCanWork, dayDone, chooseEvent };
