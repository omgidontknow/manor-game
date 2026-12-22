// One way into the rules: step(state, command). Every player input is a command, plain data that can be saved
// and replayed. The screen sends commands (ui/dispatch.ts) and draws what comes back; it never changes state.
// For now the rules still work on the shared state `S`: step points `S` at the state it is given.
// (docs/foundations.md step 3: passing state in everywhere instead is the follow-up.)
import { N, short as shortName } from '../state.ts';
import { present } from './arches.ts';
import { locOf, pacts, sendCrew } from './people.ts';
import { actsFor } from './standing.ts';
import { visit } from './tips.ts';
import { endDay } from './day.ts';
import { chooseEvent, dayDone, takeAction } from './turn.ts';
import { loadState } from './save.ts';
import type { Action, GameState, LogLine, NpcId, PlaceId, Words } from '../types.ts';
import type { Happened } from '../happened.ts';
import { keyOf } from '../offer.ts';

export type Command =
  | { type: 'new'; seed: number } // a new game
  | { type: 'go'; at: PlaceId } // choose a place on the map
  | { type: 'meet'; who: NpcId | null } // open someone's page, or go back to the place
  | { type: 'act'; i: number; l: string } // the i-th action at the place you're at (l: its key, keyOf, as a check)
  | { type: 'ask'; who: NpcId; i: number; l: string } // the i-th action on someone's page
  | { type: 'send'; who: NpcId; i: number; l: string } // send a crew member to do the i-th action here
  | { type: 'endDay' }
  | { type: 'choose'; i: number } // a choice in a story event
  | { type: 'dismiss' } // close the night report
  | { type: 'voiceWait'; line: number } // a live voice is being written for a log line
  | { type: 'voiced'; line: number; who: NpcId; t: string | null; off?: boolean } // ... and here it is
  | { type: 'view'; debug?: boolean; voices?: boolean; zoom?: number; pan?: [number, number] | null }; // screen settings

// What the screen needs to know about what just happened.
export interface StepOut {
  ok: boolean; // false: the command did nothing (an action you can't take now)
  n0: number; // where today's log stood before the command
  lines?: LogLine[]; // the lines an action added to today's log (the screen picks one to voice)
  dayEnded?: boolean; // the night report is ready
  told?: Words; // what a story choice led to
}

// Commands that change only how the screen looks. They aren't kept in the replay log, so a replay leaves these
// settings as a new game has them.
const viewOnly = (c: Command) => c.type === 'view' || c.type === 'voiceWait';
const VIEW_FIELDS = ['debug', 'voices', 'zoom', 'pan'] as const;
// The game itself, as text, without the screen settings: what a replay must rebuild.
const gameText = (s: GameState) => {
  const o: Record<string, unknown> = { ...s };
  VIEW_FIELDS.forEach(k => delete o[k]);
  return JSON.stringify(o);
};

// An action named by its place in today's list, checked against its label so a stale command can't run
// something else.
// Commands in a log from before COMMANDS_V checked actions another way, so they no longer replay.
const COMMANDS_V = 3; // 2: actions checked by key, not by label text. 3: the day no longer ends by itself
const pickAct = (list: Action[], i: number, l: string) => (list[i] && keyOf(list[i].l) === l ? list[i] : undefined);

function run(S: GameState, c: Command): StepOut {
  const n0 = S ? S.today.length : 0,
    no = { ok: false, n0 };
  switch (c.type) {
    case 'new':
      return { ok: true, n0: 0 }; // step() has made the game
    case 'go':
      S.sel = c.at;
      S.person = null;
      if (!(S.been || (S.been = [])).includes(c.at)) S.been.push(c.at); // places you've been: the map fades the rest
      S.actFrom = S.logN || 0;
      visit(S, c.at);
      return { ok: true, n0 };
    case 'meet':
      S.person = c.who;
      return { ok: true, n0 };
    case 'act': {
      const r = takeAction(S, pickAct(actsFor(S, S.sel), c.i, c.l));
      if (!r) return no;
      return { ok: true, n0, lines: r.lines, dayEnded: endIfDone(S) };
    }
    case 'ask': {
      const r = takeAction(S, pickAct(pacts(S, c.who), c.i, c.l));
      if (!r) return no;
      return { ok: true, n0, lines: r.lines, dayEnded: endIfDone(S) };
    }
    case 'send': {
      const a = pickAct(actsFor(S, S.sel), c.i, c.l);
      if (a) sendCrew(S, c.who, c.i);
      return { ok: true, n0, dayEnded: endIfDone(S) };
    }
    case 'endDay':
      endDay(S);
      return { ok: true, n0, dayEnded: true };
    case 'choose': {
      const out = chooseEvent(S, c.i);
      if (out == null) return no;
      return { ok: true, n0, told: typeof out === 'object' ? (out as Happened) : String(out) };
    }
    case 'dismiss':
      S.report = null;
      return { ok: true, n0 };
    case 'voiceWait': {
      const e = lineById(S, c.line);
      if (e) e.wait = 1;
      return { ok: !!e, n0 };
    }
    case 'voiced': {
      const e = lineById(S, c.line); // gone if the day ended while the voice was being written
      if (c.t) {
        if (e) {
          e.vq = { who: c.who, t: c.t };
          e.v = 1;
        }
        const x = N(S, c.who);
        (x.said = x.said || []).unshift({ d: S.day, t: c.t });
        x.said = x.said.slice(0, 5);
      }
      if (c.off) S.voices = false;
      if (e) delete e.wait;
      return { ok: true, n0 };
    }
    case 'view':
      if (c.debug !== undefined) S.debug = c.debug;
      if (c.voices !== undefined) S.voices = c.voices;
      if (c.zoom !== undefined) S.zoom = c.zoom;
      if (c.pan !== undefined) S.pan = c.pan;
      return { ok: true, n0 };
  }
}
// After an action the day never ends by itself: you see how your last action (or your crew's) went, then end the day
// when you're ready. The End the day button stands out once nobody can do anything more (dayDone).
const endIfDone = (_S: GameState) => false;
const lineById = (S: GameState, id: number) => S.today.find(e => e.id === id);

// Run one command on a state. Returns the state (the same object, changed) and what the screen needs.
// A new game needs no state: it makes one.
function step(state: GameState | null, c: Command): { state: GameState; out: StepOut } {
  const S = c.type === 'new' ? loadState(null, null, c.seed) : state;
  if (!S) throw new Error('Only a new game can start without a state');
  const out = run(S, c);
  // Someone you were talking to who has gone (or isn't here) closes their page.
  if (S.person && !(locOf(S, S.person) === S.sel && present(S, S.person))) S.person = null;
  return { state: S, out };
}

// Play a game again from its seed and commands. The result must equal the game it was recorded from.
function replay(seed: number, cmds: Command[]) {
  let { state } = step(null, { type: 'new', seed });
  for (const c of cmds) state = step(state, c).state;
  return state;
}

export { step, replay, viewOnly, gameText, COMMANDS_V, keyOf };
