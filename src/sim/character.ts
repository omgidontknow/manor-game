import type { GameState } from '../types.ts';
// ---------- Character moments: callbacks, asks and burner texts ----------
// All of these share the news budget, except callbacks, which only happen when you choose to talk to someone.
import { phoneOn } from './phone.ts';
import type { Action, Ask, Memory, NpcId, Said } from '../types.ts';

// Callbacks: when you talk to someone, they may bring up one specific thing from their memory of you.
import { T } from '../tuning.ts';
import { NPCS } from '../content/people.ts';
import { ASKS, TEXTS } from '../content/asks.ts';
import { N, isOut, keys, regard, short } from '../state.ts';
import { chance, dateShort, dayAgo, fillDays, log, pick } from '../core.ts';
import { memText } from '../reveal.ts';
import { BAD, GOOD, memTop, remember } from './memory.ts';
import { cornerOf, locOf } from './people.ts';
import { streetLevel } from '../reveal.ts';
import { present } from './arches.ts';
import { closeness } from './news.ts';
import { recallSaid } from './speech.ts';

function callbackFor(S: GameState, id: NpcId) {
  const x = N(S, id);
  if (S.day - (x.cbDay || -99) < T.character.callbackGap) return null;
  const m = memTop(S, id, 8)
    .filter(m => m.d < S.day && !m.cb && m.w >= T.character.callbackWeight)
    .sort((a, b) => b.w - a.w)[0];
  if (!m) return null;
  m.cb = S.day;
  x.cbDay = S.day;
  return m;
}
function callbackLine(S: GameState, id: NpcId, m: Memory) {
  return recallSaid(S, id, m);
}

// Asks: made overnight by people who are close enough to ask, and who don't already have an ask open.
function askDay(S: GameState, news: Said[]) {
  S.asks = S.asks || [];
  // Asks that ran out: only a let-down if it actually reached you. The night of its last day is when it runs out:
  // "walk Kai home tonight" used to stay on Jaz's page the day after, then count as a let-down a night late.
  S.asks = S.asks.filter(a => {
    if (S.day < a.due) return true;
    if (a.heard) remember(S, a.id, 'let-me-down-when-i-asked', 2, 'talk', { t: -1.5 });
    return false;
  });
  if (S.asks.length >= T.character.maxAsks) return;
  const who = keys(ASKS)
    .filter(id => present(S, id) && S.npc[id] && S.npc[id].met)
    .filter(
      id =>
        !S.asks!.some(a => a.id === id) &&
        S.day - (N(S, id).askDay || -99) >= T.character.askGap &&
        regard(S, id) >= 0 &&
        closeness(S, id) >= T.character.askCloseness
    );
  for (const id of who) {
    if (!chance(S, 'people', T.character.askChance)) continue;
    const a = pick(S, 'people', ASKS[id]!);
    N(S, id).askDay = S.day;
    S.asks.push({ id, k: a.k, made: S.day, due: S.day + a.days, heard: false });
    news.push([
      short(id),
      fillDays(S, a.t, { due: S.day + a.days }, S.day + 1),
      { direct: 1, w: 2, ask: id, until: S.day + a.days }
    ]);
    return;
  }
}
const askDef = (a: Ask) => (ASKS[a.id] || []).find(d => d.k === a.k);
// The action to do an ask, shown on the person's page once you've heard it.
function askActs(S: GameState, id: NpcId): Action[] {
  return (S.asks || [])
    .filter(a => a.id === id && a.heard)
    .map(a => {
      const d = askDef(a);
      if (!d) return null;
      return {
        l: { k: 'asked', l: d.l, who: id, cost: d.cost || 0, due: a.due } as const,
        ok: () => !d.cost || S.cash >= d.cost,
        run: () => {
          if (d.cost) {
            S.cash -= d.cost;
            S.spent += d.cost;
          }
          remember(S, id, 'came-through-when-i-asked', 2, 'favour', { t: 1.5, r: 0.3 }, { a: { did: d.mem } });
          (d.also || []).forEach(([o, t]) => {
            if (present(S, o)) remember(S, o, 'looked-out-for-someone-i-care', 1, 'favour', { t });
          });
          S.asks = S.asks!.filter(x => x !== a);
          log(S, { k: 'line', t: d.done }, 'good');
        }
      };
    })
    .filter(a => a !== null);
}

// Texts: only if your phone works. From whoever you're closest to, in their mood.
// What makes a text that claims something true, for the person sending it tonight.
const TEXT_TRUE: Record<string, (S: GameState, id: NpcId) => boolean> = {
  ranToday: (S, id) => S.today.some(l => l.f && l.f.k === 'crewRun' && l.f.by === id), // a job of yours came off
  policeNear: (S, id) => streetLevel(S.area[locOf(S, id)] || 0) >= 2,
  quietHere: (S, id) => streetLevel(S.area[locOf(S, id)] || 0) === 0,
  lowStock: S => S.supply <= T.character.lowStock,
  wantsWork: (S, id) => !!N(S, id).crew && !N(S, id).jobs.some(d => S.day - d <= 1) && !(N(S, id).low! > S.day)
};
function textDay(S: GameState, news: Said[]) {
  if (!phoneOn(S)) return;
  const cands = keys(NPCS).filter(
    id =>
      !NPCS[id].police &&
      present(S, id) &&
      !isOut(S, N(S, id)) &&
      S.npc[id].met &&
      closeness(S, id) >= T.character.textCloseness
  ); // not from custody
  let sent = 0;
  for (const id of cands) {
    if (sent >= T.character.textsPerNight) break;
    if (!chance(S, 'people', T.character.textChance)) continue;
    const g = regard(S, id),
      pool =
        N(S, id).crew && g >= 0
          ? cornerOf(S, id)
            ? TEXTS.corner.concat(TEXTS.crew)
            : TEXTS.crew
          : g >= 3
            ? TEXTS.warm
            : g <= -5
              ? TEXTS.hostile
              : g <= -2
                ? TEXTS.cold
                : null;
    if (!pool) continue;
    const fresh = pool
      .filter(l => typeof l === 'string' || TEXT_TRUE[l[1]](S, id))
      .map(l => (typeof l === 'string' ? l : l[0]))
      .filter(l => !news.some(n => n[1] === l));
    if (!fresh.length) continue;
    news.push([short(id), pick(S, 'words', fresh), { direct: 1, w: 1, channel: 'text', until: S.day + 1 }]);
    sent++;
  }
}
export { callbackFor, callbackLine, askDay, askDef, askActs, textDay };
