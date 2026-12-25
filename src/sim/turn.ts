import type { GameState } from '../types.ts';
// Taking an action. The interface calls these and decides what to show; the rules live here.
// Returns the log entry worth voicing (if any), or null if the action couldn't be taken.
import { NPCS } from '../content/people.ts';
import { N, isOut, keys } from '../state.ts';
import { tagGot } from '../core.ts';
import { setACTING } from './memory.ts';
import { crewFree, locOf } from './people.ts';
import { isBoss } from './boss.ts';
import { phoneOn } from './phone.ts';
import { present } from './arches.ts';
import { EVENTS } from './stories.ts';
import type { Action } from '../types.ts';

// Once-a-day actions (a haircut, the same paper, a favour): done today, they're greyed with the reason until morning.
const doneToday = (S: GameState, a: Action) => !!a.once && (S.did || []).includes(a.once);
const onceADay = (S: GameState, a: Action): Action =>
  a.once
    ? {
        ...a,
        ok: (s: GameState) => !doneToday(s, a) && (!a.ok || a.ok(s)),
        hint: (s: GameState) =>
          // "Done for today" only when it'd be open again tomorrow: "Change your look: Done for today" implied a
          // repeat when there's no description left to shake off, which its own hint says
          doneToday(s, a) && (!a.ok || a.ok(s))
            ? 'Done for today'
            : typeof a.hint === 'function'
              ? a.hint(s)
              : a.hint || a.h
      }
    : a;
// Who you were with today: anyone where you took an action. They can tell you things that night without a phone.
function withHere(S: GameState) {
  const here = keys(NPCS).filter(id => N(S, id).met && locOf(S, id) === S.sel && present(S, id) && !isOut(S, N(S, id)));
  S.withToday = [...new Set([...(S.withToday || []), ...here])];
}
function takeAction(S: GameState, a: Action | undefined) {
  if (!a || (a.ok && !a.ok(S)) || (a && doneToday(S, a))) return null;
  if (a.once) (S.did = S.did || []).push(a.once);
  if (a.free) {
    S.actFrom = S.logN || 0;
    S.actN = (S.actN || 0) + 1;
    setACTING(S.actN);
    try {
      a.run(S);
    } finally {
      setACTING(0);
    }
    withHere(S);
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
  withHere(S);
  tagGot(S, g0, n0);
  return { lines: S.today.filter(e => (e.id || 0) > id0) };
}
const dayOver = (S: GameState) => S.slot >= 3;
// The day only ends by itself once nobody is left who could still do something: your own actions are spent and
// none of your crew are free and reachable. Until then you can still send crew, or end the day yourself.
const crewCanWork = (S: GameState) => phoneOn(S) && keys(NPCS).some(id => crewFree(S, id));
const dayDone = (S: GameState) => dayOver(S) && !crewCanWork(S);
// A story event's choice.
function chooseEvent(S: GameState, i: number) {
  const e = EVENTS[S.event!],
    c = e && e.choices[i];
  if (!c || (c.ok && !c.ok(S))) return null;
  // kept in History with that night, so you can look back at what was put to you and what you said
  const title = typeof e.title === 'function' ? e.title(S) : e.title,
    text = e.text(S);
  const out = c.run(S);
  S.event = null;
  const d = (S.diary || [])[0];
  if (d) d.story = { title, text, chose: c.l, out };
  return out;
}
export { onceADay, doneToday, takeAction, dayOver, crewCanWork, dayDone, chooseEvent };
