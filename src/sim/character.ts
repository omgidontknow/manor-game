// ---------- Character moments: callbacks, asks and burner texts ----------
// All of these share the news budget, except callbacks, which only happen when you choose to talk to someone.
import type { Action, Ask, Memory, NpcId, Said } from '../types.ts';

// Callbacks: when you talk to someone, they may bring up one specific thing from their memory of you.
import { T } from '../tuning.ts';
import { NPCS } from '../content/people.ts';
import { ASKS, TEXTS } from '../content/asks.ts';
import { N, S, regard, short, isOut } from '../state.ts';
import { chance, dateShort, dayAgo, fillDays, log, pick, pickF } from '../core.ts';
import { memText } from '../reveal.ts';
import { BAD, GOOD, memTop, remember } from './memory.ts';
import { cornerOf } from './people.ts';
import { present } from './arches.ts';
import { closeness } from './news.ts';
import { recallSaid } from './speech.ts';

function callbackFor(id: NpcId) {
  const x = N(id);
  if (S.day - (x.cbDay || -99) < T.character.callbackGap) return null;
  const m = memTop(id, 8)
    .filter(m => m.d < S.day && !m.cb && m.w >= T.character.callbackWeight)
    .sort((a, b) => b.w - a.w)[0];
  if (!m) return null;
  m.cb = S.day;
  x.cbDay = S.day;
  return m;
}
function callbackLine(id: NpcId, m: Memory) {
  return recallSaid(id, m);
}
function callbackLineOld(id: NpcId, m: Memory) {
  const w = dayAgo(m.d),
    when = w.charAt(0).toUpperCase() + w.slice(1),
    t = memText(m);
  if (m.src) return `${t}. ${when}, wasn't it?`;
  if (BAD.includes(m.kind) || m.tag === 'betrayal') return `${when}. ${t}. Don't think I've forgotten.`;
  if (GOOD.includes(m.kind)) return `${when}. ${t}. I remember that.`;
  return `${when}. ${t}. Still thinking about that.`;
}

// Asks: made overnight by people who are close enough to ask, and who don't already have an ask open.
function askDay(news: Said[]) {
  S.asks = S.asks || [];
  // Asks that ran out: only a let-down if it actually reached you.
  S.asks = S.asks.filter(a => {
    if (S.day <= a.due) return true;
    if (a.heard) remember(a.id, 'let-me-down-when-i-asked', 2, 'talk', { t: -1.5 });
    return false;
  });
  if (S.asks.length >= T.character.maxAsks) return;
  const who = Object.keys(ASKS)
    .filter(id => present(id) && S.npc[id] && S.npc[id].met)
    .filter(
      id =>
        !S.asks!.some(a => a.id === id) &&
        S.day - (N(id).askDay || -99) >= T.character.askGap &&
        regard(id) >= 0 &&
        closeness(id) >= T.character.askCloseness
    );
  for (const id of who) {
    if (!chance(T.character.askChance)) continue;
    const a = pick(ASKS[id]);
    N(id).askDay = S.day;
    S.asks.push({ id, k: a.k, made: S.day, due: S.day + a.days, heard: false });
    news.push([
      short(id),
      fillDays(a.t, { due: S.day + a.days }, S.day + 1),
      { direct: 1, w: 2, ask: id, until: S.day + a.days }
    ]);
    return;
  }
}
const askDef = (a: Ask) => (ASKS[a.id] || []).find(d => d.k === a.k);
// The action to do an ask, shown on the person's page once you've heard it.
function askActs(id: NpcId): Action[] {
  return (S.asks || [])
    .filter(a => a.id === id && a.heard)
    .map(a => {
      const d = askDef(a);
      if (!d) return null;
      return {
        l: d.l,
        h: `${d.cost ? `£${d.cost}. ` : ''}${short(id)} asked. By ${dateShort(a.due)}`,
        ok: () => !d.cost || S.cash >= d.cost,
        run: () => {
          if (d.cost) {
            S.cash -= d.cost;
            S.spent += d.cost;
          }
          remember(id, 'came-through-when-i-asked', 2, 'favour', { t: 1.5, r: 0.3 }, { a: { did: d.mem } });
          (d.also || []).forEach(([o, t]) => {
            if (present(o)) remember(o, 'looked-out-for-someone-i-care', 1, 'favour', { t });
          });
          S.asks = S.asks!.filter(x => x !== a);
          log(d.done, 'good');
        }
      };
    })
    .filter(a => a !== null);
}

// Burner texts: only if you have a burner. From whoever you're closest to, in their mood.
function textDay(news: Said[]) {
  if (!(S.burner > S.day)) return;
  const cands = Object.keys(NPCS).filter(
    id =>
      !NPCS[id].police && present(id) && !isOut(N(id)) && S.npc[id].met && closeness(id) >= T.character.textCloseness
  ); // not from custody
  let sent = 0;
  for (const id of cands) {
    if (sent >= T.character.textsPerNight) break;
    if (!chance(T.character.textChance)) continue;
    const g = regard(id),
      pool =
        N(id).crew && g >= 0
          ? cornerOf(id)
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
    const fresh = pool.filter(l => !news.some(n => n[1] === l));
    if (!fresh.length) continue;
    news.push([short(id), pickF(fresh), { direct: 1, w: 1, channel: 'text', until: S.day + 1 }]);
    sent++;
  }
}
export { callbackFor, callbackLine, callbackLineOld, askDay, askDef, askActs, textDay };
