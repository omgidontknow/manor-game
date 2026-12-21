// Money pressures: wages, crew who want more, tips that need money up front, returns that may not land.
import { T } from '../tuning.ts';
import { NPCS } from '../content/people.ts';
import { N, keys, regard, short } from '../state.ts';
import { between, chance, dateShort, log, money } from '../core.ts';
import { remember } from './memory.ts';
import { has } from './people.ts';
import { present } from './arches.ts';
import { addRep } from './standing.ts';
import type { DealOpp, GameState, NpcId, Said } from '../types.ts';

const wageOf = (S: GameState, id: NpcId) => N(S, id).wage || T.money.crewWage;
function riseCandidate(S: GameState) {
  return keys(NPCS).find(id => {
    const x = N(S, id);
    if (!x.crew || !present(S, id) || S.day - (x.asked || -99) < T.money.askGap) return false;
    const busy = x.jobs.filter(d => S.day - d < 14).length >= 4 || Object.values(S.ar.work).includes(id);
    return (
      busy &&
      (has(id, 'greedy') || has(id, 'ambitious') || has(id, 'desperate') || regard(S, id) < 4) &&
      chance(S, 'people', 0.35)
    );
  });
}
// A tip that costs money up front.
function oppDeal(S: GameState, o: DealOpp) {
  const what = o.line
    ? `his phone, about ${o.line} regular customers and ${o.supply} deals. They buy off you every night you've got deals`
    : o.buy
      ? `${o.buy.n} ${o.buy.item.toLowerCase()}${o.buy.n > 1 ? 's' : ''}`
      : o.supply
        ? `${o.supply} deals`
        : 'a share';
  return {
    l: `★ ${o.l}`,
    h: `Tip from ${short(o.who)}. ${money(o.stake)} up front${o.fund ? `, ${money(o.fund.back)} back in ${o.fund.days} days if it lands` : ''}. Until ${dateShort(o.exp)}`,
    ok: (s: GameState) => s.cash >= o.stake,
    run: (s: GameState) => {
      s.cash -= o.stake;
      s.spent += o.stake;
      remember(S, o.who, 'did-business-with-me', 1, 'money', { t: 0.5, r: 0.5 });
      addRep(S, o.rep || 0.5);
      if (o.buy) {
        for (let i = 0; i < o.buy.n; i++)
          s.goods.push({ n: o.buy.item, v: between(S, 'tips', o.buy.lo, o.buy.hi), k: 'goods' });
        log(S, `Paid ${short(o.who)} ${money(o.stake)} for ${what}. Bernie should pay well for them.`, 'good');
      } else if (o.line) {
        s.supply += o.supply || 0;
        S.line = { c: (S.line ? S.line.c : 0) + o.line, since: S.day };
        log(
          S,
          `Paid ${short(o.who)} ${money(o.stake)} for the phone, ${o.line} regular customers and ${o.supply} deals. It'll ring tonight: every night you've got deals, they'll buy some.`,
          'good'
        );
      } else if (o.supply) {
        s.supply += o.supply;
        log(S, `Paid ${short(o.who)} ${money(o.stake)} for ${what}.`, 'good');
      } else {
        const fund = o.fund!; // what's left: a stake in someone's venture
        (s.payouts = s.payouts || []).push({
          d: s.day + fund.days,
          back: fund.back,
          p: fund.p,
          who: o.who,
          k: o.k
        });
        log(S, `Gave ${short(o.who)} ${money(o.stake)}. Now you wait.`);
      }
    }
  };
}
function payoutDay(S: GameState, news: Said[]) {
  S.payouts = (S.payouts || []).filter(p => {
    if (S.day < p.d) return true;
    if (p.k) (S.oppLast = S.oppLast || {})[p.k] = S.day;
    if (chance(S, 'tips', p.p)) {
      S.cash += p.back;
      S.earned += p.back;
      remember(S, p.who, 'paid-you-back', 1, 'favour', { t: 0.5 });
      news.push([short(p.who), `It landed. ${money(p.back)}, like I said.`, { must: 1 }]);
    } else {
      remember(S, p.who, 'lost-your-money', 2, 'talk', { t: -1 });
      news.push([short(p.who), "It didn't land. Customs. The money's gone, and I'm not happy either.", { must: 1 }]);
    }
    return false;
  });
}

// A dealer's phone: regular customers who ring every night and buy whatever deals you're carrying.
// Keep them stocked and word spreads; leave them dry and they drift off. An arrest loses the phone.
function lineDay(S: GameState, news: Said[], arrest: unknown) {
  const L = S.line;
  if (!L) return;
  const P = T.money.line;
  if (arrest) {
    S.line = null;
    news.push([
      '',
      "When they arrested you, the police kept the dealer's phone. Its customers will buy elsewhere now.",
      { must: 1, channel: 'line' }
    ]);
    return;
  }
  if (S.supply <= 0) {
    L.c--;
    news.push([
      '',
      L.c > 0
        ? "The dealer's phone kept ringing. You had nothing to sell, and one customer won't call again."
        : "The dealer's phone has gone quiet. Those customers buy elsewhere now.",
      { must: 1, channel: 'line' }
    ]);
    if (L.c <= 0) S.line = null;
    return;
  }
  let n = 0;
  for (let i = 0; i < L.c; i++) if (chance(S, 'jobs', P.buy)) n++;
  n = Math.min(Math.max(n, 1), S.supply);
  let v = 0;
  for (let i = 0; i < n; i++) v += between(S, 'jobs', P.price[0], P.price[1]);
  S.supply -= n;
  S.cash += v;
  S.earned += v;
  const grew = L.c < P.max && chance(S, 'jobs', P.grow);
  if (grew) L.c++;
  news.push([
    '',
    `The dealer's phone rang. You sold ${n} deal${n > 1 ? 's' : ''} for ${money(v)}.${grew ? " A new number, too: word's getting round." : ''}${S.supply ? '' : " That's you out."}`,
    { must: 1, channel: 'line' }
  ]);
}

// The burner running out: a warning the night before its last day, and word when it's dead.
function burnerDay(S: GameState, news: Said[]) {
  if (!S.burner) return;
  const last = S.burner - 1,
    crew = keys(NPCS).some(id => N(S, id).crew && present(S, id));
  if (last === S.day + 1)
    news.push([
      '',
      "Your burner's got one more day in it. Bernie sells another for £30.",
      { must: 1, channel: 'line' }
    ]);
  else if (last === S.day)
    news.push([
      '',
      crew
        ? "Your burner died tonight. You can't call your crew until you get another: Bernie sells them for £30."
        : 'Your burner died tonight. Bernie sells another for £30.',
      { must: 1, channel: 'line' }
    ]);
}
export { wageOf, riseCandidate, oppDeal, payoutDay, lineDay, burnerDay };
