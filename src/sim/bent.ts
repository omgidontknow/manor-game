// Working an officer (backlog 66, step 4). A greedy officer you've paid before can be asked to do something about
// the case, for money he sets and only as far as his nerve goes; each ask risks Professional Standards catching him,
// which puts a serious fact on your case and burns him. Offering money to an honest officer is itself an offence.
// [REAL: police corruption exists and is investigated by Professional Standards departments; offering a bribe is an
// offence under the Bribery Act 2010 s.1. INVENTED: the asks, prices, nerve and odds.]
import type { Action, GameState, NpcId } from '../types.ts';
import { T } from '../tuning.ts';
import { N, regard } from '../state.ts';
import { chance, log } from '../core.ts';
import { remember } from './memory.ts';
import { leave } from './arches.ts';

type Ask = 'lose' | 'weaken' | 'drop';
const ASKS: Ask[] = ['lose', 'weaken', 'drop'];

const officer = (id: NpcId) => (T.bent.officers as Record<string, { price: number; nerve: number }>)[id];
const askCost = (id: NpcId, i: number) => Math.round((T.bent.asks[i].cost * officer(id).price) / 10) * 10;
const exposeOdds = (S: GameState, id: NpcId, i: number) =>
  Math.min(0.9, T.bent.asks[i].expose + T.bent.exposeEach * (N(S, id).asks || 0));

function doAsk(S: GameState, id: NpcId, a: Ask) {
  const i = ASKS.indexOf(a),
    cost = askCost(id, i),
    x = N(S, id);
  S.cash -= cost;
  S.spent += cost;
  x.asks = (x.asks || 0) + 1;
  if (chance(S, 'police', exposeOdds(S, id, i))) {
    // Caught: he's suspended, and what he did for you is now evidence against you.
    leave(S, id, 'Suspended from duty');
    x.bribed = false;
    S.facts[`bent-${id}`] = { w: T.bent.burnedWeight, known: true, day: S.day, t: { k: 'bentFact', who: id } };
    log(S, { k: 'bentBurned', who: id }, 'bad');
    return;
  }
  const ks = Object.keys(S.facts);
  if (a === 'lose') {
    const k = ks.reduce((b, k) =>
      (S.facts[k].last ?? S.facts[k].day ?? 0) > (S.facts[b].last ?? S.facts[b].day ?? 0) ? k : b
    );
    delete S.facts[k];
  } else if (a === 'weaken') ks.forEach(k => (S.facts[k].w = Math.floor(S.facts[k].w / 2)));
  else {
    S.facts = {};
    S.knock = undefined;
    S.warns = 0;
  }
  Object.keys(S.facts).forEach(k => S.facts[k].w <= 0 && delete S.facts[k]);
  remember(S, id, 'you-paid-me-well', 2, 'money', { t: 1 });
  log(S, { k: 'bentDid', who: id, ask: a }, 'good');
}

// What you can ask a greedy officer you've paid before.
function bentActs(S: GameState, id: NpcId): Action[] {
  const o = officer(id);
  if (!o) return [];
  const x = N(S, id);
  return ASKS.slice(0, o.nerve).map((a, i) => {
    const cost = askCost(id, i);
    return {
      l: { k: 'askBent' as const, who: id, ask: a, cost },
      hide: () => !x.bribed,
      ok: () => S.cash >= cost && regard(S, id) >= T.bent.asks[i].trust && Object.keys(S.facts).length > 0,
      hint: () =>
        !Object.keys(S.facts).length
          ? "There's nothing on file to lose"
          : regard(S, id) < T.bent.asks[i].trust
            ? "He doesn't trust you enough for that yet"
            : undefined,
      run: () => doAsk(S, id, a)
    };
  });
}

// Offering an honest officer money: always refused, and it goes on your case.
function offerHonest(S: GameState, id: NpcId): Action {
  return {
    l: { k: 'offerHonest', who: id },
    hide: () => !N(S, id).met,
    run: () => {
      S.facts[`offered-${id}`] = { w: T.bent.offeredWeight, known: true, day: S.day, t: { k: 'offeredFact', who: id } };
      remember(S, id, 'tried-to-buy-me', 3, 'talk', { t: -2, r: -1 });
      log(S, { k: 'honestNo', who: id }, 'bad');
    }
  };
}
export { bentActs, offerHonest };
