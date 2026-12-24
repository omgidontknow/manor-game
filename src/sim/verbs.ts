import { isHappening } from '../happened.ts';
import type { Item } from '../happened.ts';
import { theItem } from '../words.ts';
import type { GameState } from '../types.ts';
// ---------- Actions as data ----------
// Content declares actions and jobs as plain data: what they need, what they cost, what they do, and the words.
// This file holds the fixed vocabulary they're written in. New verbs and conditions are code; new actions are data.
//
// An action: {l, h, needs:[condition…], hint, do:[effect…]}
// A job (a crime with risk): {job:{id, …odds and pay…, needs, hint, win, fail, onWin:[effect…]}}
// A condition is [name, …args]; an effect is [verb, …args]. Text may hold {placeholders} filled from WORDS below.
import type { Action, ActionDef, ActionSrc, Clause, EffectCtx, Good, Job, JobDef, NpcId, PlaceId } from '../types.ts';

// Conditions an action can need.
// Who at the Arches would put you forward for work: the boss or anyone in the crew who's met you and doesn't mind you.
import { T } from '../tuning.ts';
import { LOCS } from '../content/places.ts';
import { GOSSIPS } from '../content/gossip.ts';
import { NPCS } from '../content/people.ts';
import { CORNERS } from '../content/world.ts';
import { ACTS, ORDERS, ORDER_JOB } from '../content/jobs.ts';
import { HOME_ACTS } from '../content/homes.ts';
import { FACTS } from '../content/facts.ts';
import { exRate } from '../content/money.ts';
import { MEMS } from '../content/memories.ts';
import { BUYERS } from '../content/boroughs.ts';
import { N, byName, keys, npc, regard, short } from '../state.ts';
import {
  addFact,
  bernieRate,
  between,
  boroOfLoc,
  bulk,
  chance,
  dateShort,
  dayAhead,
  factText,
  glut,
  heat,
  log,
  money,
  pick,
  soldLog,
  weekdayOf,
  lookNow,
  lookBefore,
  earn,
  spend
} from '../core.ts';
import { trueTalk } from '../reveal.ts';
import { has_mem, remember, spread } from './memory.ts';
import { jobRisk, payMult, runJob, skillOf } from './jobs.ts';
// The clues the police hold that describe how you look (content/facts.ts: look).
const lookFacts = (S: GameState) => Object.keys(S.facts).filter(k => FACTS[k] && FACTS[k].look);
import { present } from './arches.ts';
import { firmIsYours, firmMembers } from './firm.ts';
import { forBernie, forBuyer, soldOrderElsewhere } from './tips.ts';
import { addRep, aw } from './standing.ts';
import { catchUp, heardBefore, heardKey, nearHere } from './news.ts';
import { isBoss } from './boss.ts';
import { home, homeRoom, roomWords, stashAtHome } from './home.ts';
import { firmPhone, topUp } from './phone.ts';

const archesCrewMet = (S: GameState) =>
  [npc(S.ar.boss)].concat(firmMembers(S, 'arches')).filter(id => id && present(S, id) && N(S, id).met);
const archesVouch = (S: GameState) => archesCrewMet(S).filter(id => regard(S, id) >= 1);
// Other modules add their own entries (sim/init.ts), so the table is open.
const NEEDS: Record<string, (...a: any[]) => boolean> = {
  cash: (S: GameState, n) => S.cash >= n,
  noHandset: (S: GameState) => !S.handset && !firmPhone(S),
  handset: (S: GameState) => !!S.handset,
  firmPhone: (S: GameState) => firmPhone(S),
  phoneNeedsCredit: (S: GameState) => !firmPhone(S), // a firm's phone never needs topping up
  carryingKind: (S: GameState, k) => S.goods.some(g => g.k === k),
  goods: (S: GameState, n = 1) => S.goods.length >= n,
  sellableTo: (S: GameState, k) => S.goods.some(g => (BUYERS[k].rates[g.k] || 0) > 0 || forBuyer(S, g, BUYERS[k].who)),
  flagUntil: (S: GameState, k) => S.flags[k] >= S.day,
  doneThisWeek: (S: GameState, ids, b, n) =>
    S.hist.filter(h => ids.includes(h.a) && !h.c && (!b || boroOfLoc(h.loc) === b) && S.day - h.d < 7).length >= n,
  supply: (S: GameState, n = 1) => S.supply >= n,
  carrying: (S: GameState) => S.goods.length > 0 || S.supply > 0,
  notBoss: (S: GameState) => !isBoss(S) && !firmIsYours(S, 'arches'), // the Arches is someone else's (not yours, nor run for you)
  boss: (S: GameState) => isBoss(S),
  notWar: (S: GameState) => !S.ar.war,
  war: (S: GameState) => !!S.ar.war,
  flag: (S: GameState, k) => !!S.flags[k],
  expired: (S: GameState, k) => !(byName(S)[k] > S.day), // nothing of this kind still running (a burner, a solicitor…)
  running: (S: GameState, k) => byName(S)[k] > S.day,
  noOrder: (S: GameState) => !S.order,
  orderDue: (S: GameState) => S.day >= (S.flags.orderNext ?? 0),
  onDay: (S: GameState, d) => weekdayOf(S.day) === d,
  // Bernie gives orders only to people he's done business with: you've sold him a few things
  bernieOrders: (S: GameState) => !!N(S, 'bernie').met && (S.toBernie || 0) >= T.jobs.ordersAfter,
  homeless: (S: GameState) => !home(S),
  hostelFree: (S: GameState) => S.hostel !== S.day,
  hostelCash: (S: GameState) => S.cash >= T.homeless.hostel,
  orderToSteal: (S: GameState) => !!S.order && !S.order.got,
  orderReady: (S: GameState) => !!(S.order && S.order.got),
  driverFree: (S: GameState) => S.driver !== S.day,
  yardAccess: (S: GameState) => S.gate > S.day || !!S.flags.connie,
  // The Arches know you: someone there rates you (Dex hands out the runs), or you've already run for them.
  archesKnows: (S: GameState) => (S.ar.runs || 0) >= 1 || archesVouch(S).length > 0, // anyone in the crew who knows you can put you forward
  // ...and trust you: several clean runs, and the people who matter rate you.
  archesTrusts: (S: GameState) =>
    (S.ar.runs || 0) >= T.boss.runsForTrust &&
    (regard(S, npc(S.ar.boss)) >= 2 ||
      firmMembers(S, 'arches').some((id: NpcId) => N(S, id).met && regard(S, id) >= 3)),
  rayTrusts: (S: GameState) =>
    !(
      S.ar.boss === 'ray' &&
      (has_mem(S, 'ray', 'backed-dex-against-me') || has_mem(S, 'ray', 'promised-dex-your-backing'))
    ),
  bossKnowsYou: (S: GameState, gate: string) => aw(S, S.ar.boss) >= byName(T.gates)[gate],
  archesCorner: (S: GameState) => Object.values(S.ar.corners).includes('arches'),
  stashHas: (S: GameState) => S.stash.goods.length > 0 || S.stash.supply > 0,
  hoodieKnown: (S: GameState) => lookFacts(S).some(k => S.facts[k].known),
  cutWouldHelp: (S: GameState) => lookFacts(S).some(k => S.facts[k].known && !S.facts[k].cut),
  homeHas: (S: GameState) => S.hs.goods.length > 0 || S.hs.supply > 0,
  homeRoom: (S: GameState) => homeRoom(S) > 0,
  inDebt: (S: GameState) => S.debt > 0,
  notLocked: (S: GameState) => !S.locked
};
// A condition starting with ! means its opposite.
const meets = (S: GameState, needs: Clause[] | undefined) =>
  (needs || []).every(([k, ...a]: Clause) => {
    const neg = k[0] === '!',
      n = neg ? k.slice(1) : k;
    if (!NEEDS[n]) throw new Error('Unknown condition: ' + n);
    return neg !== !!NEEDS[n](S, ...a);
  });

// Words that depend on the state, for {placeholders} in action text.
const WEEKDAY_WORDS = {
  crowd: (S: GameState) => (weekdayOf(S.day) === 'Saturday' ? 'the Saturday crush' : 'the crush round the stalls'),
  nextSunday: (S: GameState) => {
    let d = S.day + 1;
    while (weekdayOf(d) !== 'Sunday') d++;
    return dayAhead(S, d) === 'tomorrow' ? 'tomorrow' : dateShort(d);
  }
};
// Other modules add their own entries (sim/init.ts), so the table is open.
// Bernie's prices this week, against what things usually fetch: "100% for phones" meant nothing to a new player.
const rateWord = (r: number) =>
  r >= 1.15
    ? 'well over the odds'
    : r > 1.03
      ? 'a bit over the odds'
      : r >= 0.97
        ? 'the going rate'
        : r >= 0.85
          ? 'a bit under the going rate'
          : 'well under the going rate';
function bernieRates(S: GameState) {
  const p = rateWord(bernieRate(S, 'phone')),
    g = rateWord(bernieRate(S, 'goods'));
  return p === g ? `Paying ${p} for everything this week` : `Paying ${p} for phones and ${g} for other goods this week`;
}
const WORDS: Record<string, (...a: any[]) => string | number> = {
  ...WEEKDAY_WORDS,
  cash: (S: GameState, c) => money(c.cash),
  archesNoVouch: (S: GameState) => {
    const m = archesCrewMet(S);
    return m.length
      ? `${m.map(short).join(' and ')} know${m.length > 1 ? '' : 's'} you, but won't put you forward. Get on better with one of them`
      : 'Nobody at the Arches knows you yet. Get to know one of the crew first';
  },
  archesPayer: (S: GameState) => {
    const m = firmMembers(S, 'arches');
    if (m.includes('dex')) return 'Dex';
    const v = archesVouch(S).find(id => id !== S.ar.boss) || m[0];
    return v ? short(v) : short(npc(S.ar.boss));
  }, // whoever hands out the runs now
  order: (S: GameState) => (S.order ? S.order.item : ''),
  orderAt: (S: GameState) => (S.order ? LOCS[S.order.at || 'retail'].n : ''),
  who: (S: GameState, c) => (c && c.cid ? short(c.cid) : 'You'),
  look: (S: GameState) => lookNow(S),
  lookBefore: (S: GameState) => lookBefore(S),
  orderPay: (S: GameState) => (S.order ? money(S.order.pay) : ''),
  orderUntil: (S: GameState) => (S.order && S.order.until ? dateShort(S.order.until) : ''),
  // rent isn't paid at the landlord's: it comes out of your cash on rent night, and the hint says so
  rentNext: (S: GameState) => {
    const d = Math.ceil(S.day / 7) * 7;
    const h = home(S);
    return `${h ? money(h.rent) + ' ' : ''}rent comes out of your cash ${d === S.day ? 'tonight' : dayAhead(S, d) === 'tomorrow' ? 'tomorrow night' : 'on ' + dateShort(d)}`;
  },
  orderNext: (S: GameState) => {
    const d = S.flags.orderNext ?? S.day;
    return dayAhead(S, d) === 'tomorrow' ? 'tomorrow' : 'on ' + dateShort(d);
  },
  // the last day each still works (they stop working on the day stored)
  handsetPrice: () => money(T.phone.handset),
  clearPrice: () => money(T.phone.clear),
  creditPrice: () => money(T.phone.credit),
  creditUntil: (S: GameState) => dateShort(S.credit - 1),
  creditLeft: (S: GameState) => (S.credit > S.day ? `, on top of what's left (until ${dateShort(S.credit - 1)})` : ''),
  solicitorUntil: (S: GameState) => dateShort(S.solicitor - 1),
  fakeIdUntil: (S: GameState) => dateShort(S.fakeId - 1),
  lockupUntil: (S: GameState) => dateShort(S.lockup - 1),
  supply: (S: GameState) => S.supply,
  deals: (S: GameState) => `${S.supply} deal${S.supply === 1 ? '' : 's'}`,
  fit: (S: GameState) => S.fit || 0,
  stashed: (S: GameState) =>
    `${S.stash.goods.length} item${S.stash.goods.length === 1 ? '' : 's'} and ${S.stash.supply} deal${S.stash.supply === 1 ? '' : 's'}`,
  homeStashed: (S: GameState) =>
    `${S.hs.goods.length} item${S.hs.goods.length === 1 ? '' : 's'} and ${S.hs.supply} deal${S.hs.supply === 1 ? '' : 's'}`,
  debt: (S: GameState) => money(S.debt),
  room: (S: GameState) => roomWords(S),
  lockedNote: (S: GameState) => (S.locked ? '. Pay it all to get back in' : ''),
  exchangeRates: (S: GameState) =>
    `Pays about ${Math.round(exRate(S, 'phone') * 100)}% for phones and ${Math.round(exRate(S, 'goods') * 100)}% for goods. Bernie never hears about it`,
  bernieRates: (S: GameState) => {
    const s = S;
    return `${s.goods.some(g => forBernie(S, g)) ? `Includes what his buyer wants, at the agreed ${money(s.goods.filter(g => forBernie(S, g)).reduce((a, g) => a + g.pay!, 0))}. ` : ''}${bernieRates(S)}${s.goods.length > 1 ? `, less ${Math.round((1 - bulk(s.goods.length)) * 100)}% for taking the lot` : ''}`;
  }
};
const fill = (S: GameState, t: string, c?: Record<string, unknown>) =>
  t.replace(/\{(\w+)\}/g, (m: string, k: string) => {
    if (!WORDS[k]) throw new Error('Unknown placeholder: ' + k);
    return String(WORDS[k](S, c || {})); // as replace() would
  });
// Text fixed once at load, such as a story choice's label: its placeholders may only use words that never read
// the game (tuning numbers). There is no game yet when it is filled.
const fillFixed = (t: string) => fill(null as unknown as GameState, t);

// What actions can do.
// Other modules add their own entries (sim/init.ts), so the table is open.
const VERBS: Record<string, (...a: any[]) => unknown> = {
  hostel: (S: GameState) => {
    spend(S, T.homeless.hostel);
    S.hostel = S.day;
    log(S, { k: 'hostel', cash: T.homeless.hostel });
  },
  getHandset: (S: GameState) => {
    S.handset = 1;
  },
  // a stolen phone off your hands and into your pocket: the most valuable one goes
  keepPhone: (S: GameState) => {
    const ph = S.goods.filter(g => g.k === 'phone').sort((a, b) => b.v - a.v)[0];
    S.goods = S.goods.filter(g => g !== ph);
    S.handset = 1;
  },
  topUp: (S: GameState) => topUp(S),
  spend: (S: GameState, n) => {
    spend(S, n);
  },
  earn: (S: GameState, n) => {
    earn(S, n);
  },
  add: (S: GameState, k, n) => {
    if (k === 'cash') return n < 0 ? VERBS.spend(S, -n) : VERBS.earn(S, n); // money counts in the day's table
    byName(S)[k] = (byName(S)[k] || 0) + n;
  },
  supply: (S: GameState, n) => {
    S.supply += n;
  },
  meet: (S: GameState, id) => {
    N(S, id).met = true;
  },
  remember: (S: GameState, id, k, w, kind, d) => remember(S, id, k, w, kind, d),
  heat: (S: GameState, loc, n) => heat(S, loc, n),
  fact: (S: GameState, k, p = 1) => {
    if (p >= 1 || chance(S, 'police', p)) addFact(S, k);
  },
  rep: (S: GameState, n) => addRep(S, n),
  until: (S: GameState, k, days) => {
    // "for two weeks" from today runs to the same weekday two weeks on: the solicitor's two weeks used to end a day
    // short (13 days on the calendar). Running means > today, so the last day is today + days.
    byName(S)[k] = days > 0 ? S.day + days + 1 : S.day + days;
  },
  reveal: (S: GameState, loc) => {
    if (!S.seen.includes(loc)) S.seen.push(loc);
  },
  say: (S: GameState, c, t, cls) => log(S, { k: 'line', t: fill(S, t, c) }, cls),
  sayOne: (S: GameState, ts, cls) => log(S, { k: 'line', t: pick(S, 'words', ts) }, cls),
  gossip: (S: GameState, pool) => {
    const l = trueTalk(S, GOSSIPS[pool]).filter(g => !heardBefore(S, g[1]));
    if (!l.length) return log(S, { k: 'nothingNew' });
    // the first you haven't heard: which one you hear marks it heard, so it can't ride on the words dice
    const g = l[0];
    S.flags[heardKey(g[1])] = 1;
    log(S, { k: 'gossip', who: g[0], said: g[1] });
  },
  // Catch up on what's been going on round here; if there's nothing waiting, ordinary gossip.
  catchUp: (S: GameState, teller, pool) => {
    if (!catchUp(S, nearHere(S, S.sel), teller)) VERBS.gossip(S, pool);
  },
  chance: (S: GameState, c: EffectCtx, p, yes, no) =>
    runEffects(S, chance(S, c.dice || 'events', p) ? yes : no || [], c),
  ifSelf: (S: GameState, c, list) => {
    if (!c.cid) runEffects(S, list, c);
  },
  seenBy: (S: GameState, c, id, pMet, pNew, list) => {
    if (chance(S, 'people', N(S, id).met ? pMet : pNew)) runEffects(S, list, c);
  },
  spread: (S: GameState, id, good, deed) => spread(S, id, good, deed),
  countRun: (S: GameState) => {
    S.ar.runs = (S.ar.runs || 0) + 1;
    if (present(S, S.ar.boss) && S.ar.boss !== 'you')
      remember(S, S.ar.boss, 'reliable-on-the-runs', 0.5, 'favour', { t: 0.3 });
  },
  // Finding out what the police know: someone tells you one fact they've heard.
  askAround: (S: GameState, who, none) => {
    const hid = Object.keys(S.facts).filter(k => !S.facts[k].known);
    if (hid.length) {
      const k = pick(S, 'people', hid);
      S.facts[k].known = true;
      log(S, { k: 'askAround', lead: who, knows: factText(S, k) }, 'bad');
    } else if (Object.keys(S.facts).length) log(S, { k: 'askAroundOld' });
    // "Nobody's heard the police asking about you" only when they truly have nothing: it was said the morning
    // after Sully and Jaz had told you what the police had
    else log(S, { k: 'line', t: none });
  },
  gazette: (S: GameState) => {
    const hid = Object.keys(S.facts).filter(k => !S.facts[k].known);
    if (hid.length && chance(S, 'people', 0.35)) {
      const k = pick(S, 'people', hid);
      S.facts[k].known = true;
      log(S, { k: 'gazetteKnows', knows: factText(S, k) }, 'bad');
    } else
      log(S, {
        k: 'line',
        t: pick(S, 'words', [
          'Gazette: “Velvet nightclub licence review postponed again.”',
          'Gazette: “Council to rezone the old docks for luxury flats.”',
          'Gazette: “Rise in phone thefts across Thamesford, police say.”',
          'Gazette: “Copper theft costs railway thousands.”'
        ])
      });
  },
  // A whole new look (clothes and a cut): every description of how you look that the police hold stops fitting, and
  // officers are half as sure of your face.
  shakeDescription: (S: GameState) => {
    lookFacts(S).forEach(k => delete S.facts[k]);
    S.flags.looks = (S.flags.looks || 0) + 1;
    keys(NPCS)
      .filter(id => NPCS[id].police)
      .forEach(id => {
        N(S, id).fam = (N(S, id).fam || 0) / 2;
      });
  },
  // A fresh cut alone: each description the police hold fits a little less (once per description), and officers are
  // a bit less sure of your face. Works whether or not you know what they have.
  freshCut: (S: GameState) => {
    lookFacts(S)
      .filter(k => !S.facts[k].cut)
      .forEach(k => {
        S.facts[k].cut = true;
        S.facts[k].w -= T.police.cutEase;
        if (S.facts[k].w <= 0) delete S.facts[k];
      });
    keys(NPCS)
      .filter(id => NPCS[id].police)
      .forEach(id => {
        N(S, id).fam = (N(S, id).fam || 0) * T.police.cutFace;
      });
  },
  ifHoodieKnown: (S: GameState, c, yes, no) => runEffects(S, NEEDS.hoodieKnown(S) ? yes : no, c),
  ifCutHelps: (S: GameState, c, yes, no) => runEffects(S, NEEDS.cutWouldHelp(S) ? yes : no, c),
  train: (S: GameState) => {
    S.fit = Math.min(5, (S.fit || 0) + 1);
  },
  // Selling and buying.
  sellAllBernie: (S: GameState) => {
    const s = S;
    const one = (g => (g.length === 1 ? itemOf(g[0]) : null))(S.goods.filter(g => g.k !== 'car'));
    let t = 0;
    const cars = s.goods.filter(g => g.k === 'car');
    s.goods = s.goods.filter(g => g.k !== 'car');
    const n = s.goods.length,
      ord = s.goods.filter(g => forBernie(S, g)),
      rest = s.goods.filter(g => !forBernie(S, g));
    soldOrderElsewhere(S, rest, 'bernie');
    rest.forEach(g => {
      t += g.v * bernieRate(S, g.k);
      s.sales.push({ k: g.k, d: s.day });
    });
    t *= bulk(rest.length);
    t += ord.reduce((a, g) => a + g.pay!, 0);
    if (ord.length) remember(S, 'bernie', 'came-through-for-my-buyer', 1.5, 'favour', { t: 1, r: 0.5 });
    s.goods = [];
    N(S, 'bernie').met = true;
    remember(S, 'bernie', 'brings-me-good-stuff', 0.5, 'money', { t: 0.2 });
    earn(s, t);
    s.sold += n;
    s.toBernie = (s.toBernie || 0) + n;
    s.goods = cars;
    soldLog(S, ord.concat(rest), { k: 'bernieTook', n, item: one, cash: t, glut: glut(S), car: !!cars.length }, 'good');
  },
  sellOneBernie: (S: GameState) => {
    const s = S;
    const cars = s.goods.filter(g => g.k === 'car');
    s.goods = s.goods.filter(g => g.k !== 'car');
    s.goods.sort((a, b) => (forBernie(S, b) ? b.pay! : b.v) - (forBernie(S, a) ? a.pay! : a.v));
    const g = s.goods.shift()!, // only offered while you hold something
      t = forBernie(S, g) ? g.pay! : g.v * bernieRate(S, g.k);
    if (forBernie(S, g)) remember(S, 'bernie', 'came-through-for-my-buyer', 1.5, 'favour', { t: 1, r: 0.5 });
    s.goods.push(...cars);
    s.sales.push({ k: g.k, d: s.day });
    earn(s, t);
    s.sold += 1;
    soldLog(S, [g], { k: 'bernieOne', item: itemOf(g), cash: t, glut: glut(S) }, 'good');
  },
  sellAllFergal: (S: GameState) => {
    const one = (g => (g.length === 1 ? itemOf(g[0]) : null))(S.goods.filter(g => g.k !== 'car'));
    const cars = S.goods.filter(g => g.k === 'car');
    S.goods = S.goods.filter(g => g.k !== 'car');
    soldOrderElsewhere(S, S.goods, 'fergal');
    const soldF = S.goods.slice();
    let t = 0;
    const n = S.goods.length;
    S.goods.forEach(g => (t += g.v * 0.8));
    S.goods = cars;
    earn(S, t);
    S.sold += n;
    N(S, 'fergal').met = true;
    remember(S, 'fergal', 'brings-me-stuff', 0.5, 'money', { t: 0.2 });
    soldLog(S, soldF, { k: 'fergal', n, item: one, cash: t }, 'good');
  },
  sellAllExchange: (S: GameState) => {
    const one = (g => (g.length === 1 ? itemOf(g[0]) : null))(S.goods.filter(g => g.k !== 'car'));
    const cars = S.goods.filter(g => g.k === 'car');
    S.goods = S.goods.filter(g => g.k !== 'car');
    soldOrderElsewhere(S, S.goods, 'exchange');
    const soldE = S.goods.slice();
    let t = 0;
    const n = S.goods.length;
    S.goods.forEach(g => {
      t += g.v * exRate(S, g.k);
      S.sales.push({ k: g.k, d: S.day, at: 'ex' });
    });
    t *= bulk(n);
    S.goods = cars;
    earn(S, t);
    S.sold += n;
    soldLog(S, soldE, { k: 'exchange', n, item: one, cash: t }, 'good');
  },
  // A buyer from BUYERS: takes only the kinds it rates above zero, honours orders promised to it.
  sellTo: (S: GameState, k) => {
    const b = BUYERS[k],
      rate = (g: Good) => b.rates[g.k] || 0,
      sold = S.goods.filter(g => rate(g) > 0 || forBuyer(S, g, b.who)),
      keep = S.goods.filter(g => !sold.includes(g));
    if (!sold.length) {
      log(S, { k: 'line', t: b.none });
      return;
    }
    soldOrderElsewhere(S, sold, b.who);
    let t = 0,
      ord = 0;
    sold.forEach(g => {
      if (forBuyer(S, g, b.who)) {
        t += g.pay!;
        ord++;
      } else t += g.v * rate(g);
    });
    S.goods = keep;
    earn(S, t);
    S.sold += sold.length;
    N(S, b.who).met = true;
    remember(
      S,
      b.who,
      ord ? 'came-through-for-my-buyer' : b.memory,
      ord ? 1.5 : 0.5,
      ord ? 'favour' : 'money',
      ord ? { t: 1, r: 0.5 } : { t: 0.2 }
    );
    soldLog(
      S,
      sold,
      {
        k: 'buyer',
        buyer: k,
        n: sold.length,
        item: sold.length === 1 ? itemOf(sold[0]) : null,
        cash: t,
        left: !!keep.length
      },
      'good'
    );
  },
  addGoods: (S: GameState, n, item, k, lo, hi) => {
    for (let i = 0; i < n; i++) S.goods.push({ n: item, v: between(S, 'jobs', lo, hi), k });
  },
  newOrder: (S: GameState) => {
    // never the same place twice running: a fence who sent you back to the same shop would be asking for a pattern
    const known = ORDERS.filter(
        o => (S.seen || []).includes(o.at) && o.item !== S.lastOrder && o.at !== S.flags.lastOrderAt
      ),
      o = pick(S, 'jobs', known.length ? known : ORDERS.filter(o => o.at === 'retail'));
    S.order = {
      item: o.item,
      at: o.at,
      pay: between(S, 'jobs', ...T.jobs.orderPay),
      got: false,
      until: S.day + T.jobs.orderDays
    };
    S.lastOrder = o.item;
    S.flags.lastOrderAt = o.at;
    log(S, { k: 'order', item: o.item, at: o.at, pay: S.order.pay, until: S.order.until });
  },
  gotOrder: (S: GameState, c) => {
    S.order!.got = true;
    if (c && c.cid) S.order!.by = c.cid;
  },
  deliverOrder: (S: GameState) => {
    const o = S.order!,
      by = o.by && N(S, o.by) && N(S, o.by).crew ? o.by : null,
      v = by ? o.pay * T.jobs.crewShare : o.pay;
    earn(S, v);
    log(S, { k: 'orderPaid', item: o.item, pay: o.pay, by: by || null, keep: v }, 'good');
    S.order = null;
    S.flags.orderNext = S.day + T.jobs.orderGap; // a fence's buyers come along now and then, not on demand
  },
  takeCorner: (S: GameState) => {
    const s = S,
      k = Object.keys(CORNERS).find(k => s.ar.corners[k] === 'arches')!; // only offered while they hold one
    s.ar.corners[k] = 'you';
    s.ar.war = true;
    heat(S, 'ferndale', 2);
    addRep(S, 1);
    remember(S, npc(s.ar.boss), 'took-a-corner-off-us', 4, 'threat', { t: -3, r: 1 });
    if (present(S, 'taz')) remember(S, 'taz', 'pushed-me-off-my-corner', 3, 'threat', { fe: 2, t: -2 });
    log(S, { k: 'tookCorner', corner: k }, 'bad');
  },
  // Storage.
  stashLockup: (S: GameState) => {
    S.stash.goods.push(...S.goods);
    S.stash.supply += S.supply;
    S.goods = [];
    S.supply = 0;
  },
  collectLockup: (S: GameState) => {
    S.goods.push(...S.stash.goods);
    S.supply += S.stash.supply;
    S.stash = { goods: [], supply: 0 };
  },
  stashHome: (S: GameState) => stashAtHome(S),
  collectHome: (S: GameState) => {
    S.goods.push(...S.hs.goods);
    S.supply += S.hs.supply;
    S.hs = { goods: [], supply: 0 };
  },
  payLandlord: (S: GameState) => {
    const s = S,
      p = Math.min(s.cash, s.debt);
    s.cash -= p;
    s.debt -= p;
    s.repaid = (s.repaid || 0) + p;
    if (!s.debt) {
      s.arrears = 0;
      if (s.locked) {
        s.locked = false;
        log(S, { k: 'landlordPaid', cash: p, owe: 0, key: true }, 'good');
        return;
      }
    }
    log(S, { k: 'landlordPaid', cash: p, owe: s.debt, key: false });
  },
  set: (S: GameState, k, v) => {
    byName(S)[k] = v;
  }
};
// Verbs that need the context (who did it, what it paid) take it first.
const CTX = new Set(['say', 'chance', 'ifSelf', 'seenBy', 'ifHoodieKnown', 'ifCutHelps', 'gotOrder']);
function runEffects(S: GameState, list: Clause[] | undefined, c?: EffectCtx) {
  c = c || {};
  (list || []).forEach(([v, ...a]) => {
    if (!VERBS[v]) throw new Error('Unknown verb: ' + v);
    const r = CTX.has(v) ? VERBS[v](S, c, ...a) : VERBS[v](S, ...a);
    if (c.lines && (typeof r === 'string' || isHappening(r))) c.lines.push(r);
  });
}
// Hints: a string (with placeholders), or a list of [condition, text] pairs: the first whose condition holds shows; null always holds.
// Compiled actions live in shared tables made once at load, so everything they do takes the state it acts on.
function hintFor(h: ActionDef['hint'], fallback?: string) {
  if (!h) return undefined;
  if (typeof h === 'string') return (S: GameState) => fill(S, h);
  return (S: GameState) => {
    for (const [need, t] of h) {
      if (!need || meets(S, [need])) return fill(S, t);
    }
    return fill(S, fallback || '');
  };
}

// Turning declared actions into the actions the rules and the interface use.
function compile(src: ActionSrc | Action): Action {
  if (byName(src).compiled || typeof byName(src).run === 'function') return src as Action; // already compiled
  const s = src as ActionSrc; // not compiled, so it's as content declared it
  if ('job' in s && s.job) {
    const j = Object.assign({}, s.job);
    return job(j);
  }
  const def = src as ActionDef;
  return {
    l: def.l,
    h: def.h || '',
    compiled: 1,
    src: def,
    hide: def.hideUnless ? (S: GameState) => !meets(S, def.hideUnless) : undefined,
    ok: def.needs ? (S: GameState) => meets(S, def.needs) : undefined,
    hint: hintFor(def.hint, def.h),
    free: def.free,
    ...(def.once ? { once: 'act:' + def.l } : {}),
    run: (S: GameState) => runEffects(S, def.do, { dice: 'jobs' })
  };
}
function job(j: JobDef) {
  if (j.gotIt && typeof j.gotIt !== 'function') {
    const g = j.gotIt;
    j.gotIt = (S: GameState, cid?: NpcId | null) => fill(S, cid ? g.crew : g.you, { cid });
  }
  if (Array.isArray(j.needs)) {
    const n = j.needs;
    j.ok = (S: GameState) => meets(S, n);
  }
  if (j.hint && typeof j.hint !== 'function') j.hint = hintFor(j.hint, j.h);
  if (typeof j.win === 'string') {
    const w = j.win;
    j.win = (S: GameState, c: number) => fill(S, w, { cash: c });
  }
  if (typeof j.fail === 'string') {
    const f = j.fail; // a failure's words name people too ({archesPayer}), so they're filled like a win's
    j.fail = (S: GameState) => fill(S, f, {});
  }
  if (Array.isArray(j.onWin)) {
    const l = j.onWin;
    j.onWin = (S: GameState, cid?: NpcId | null) => runEffects(S, l, { cid, dice: 'jobs' });
  }
  const c = j as Job; // every word and effect is a function now
  return {
    l: j.l,
    h: j.h,
    ok: c.ok,
    hide: j.hideUnless ? (S: GameState) => !meets(S, j.hideUnless) : undefined,
    hint: c.hint,
    job: 1,
    risk: jobRisk(c),
    skill: skillOf(c),
    pay: (S: GameState) => payMult(S, c, null),
    id: c.id,
    def: c,
    compiled: 1,
    src: { job: j },
    run: (S: GameState) => runJob(S, c, null)
  };
}

// A sale that takes everything a buyer wants reads as selling the one thing when there's only one:
// "Sell the power drill", not "Sell everything". The label follows what you're actually carrying.
const SELLS: Record<string, (S: GameState, ...a: string[]) => Good[]> = {
  sellAllBernie: (S: GameState) => S.goods.filter(g => g.k !== 'car'),
  sellAllFergal: (S: GameState) => S.goods.filter(g => g.k !== 'car'),
  sellAllExchange: (S: GameState) => S.goods.filter(g => g.k !== 'car'),
  sellTo: (S: GameState, k: string) =>
    S.goods.filter(g => (BUYERS[k].rates[g.k] || 0) > 0 || forBuyer(S, g, BUYERS[k].who))
};
// A thing you carry, as a happening names it: what it is and what kind.
const itemOf = (g: Good): Item => ({ n: g.n, k: g.k });

// Stealing to order happens where the thing is: the order's own place, with that place's police facts.
const orderPlace = (S: GameState) => S.order && (S.order.at || 'retail');
const placeFacts = (at: PlaceId) => {
  const j = (ACTS[at] || []).find(a => a.def && a.def.facts);
  return j ? j.def!.facts : ['retailcctv'];
};
function orderActs(S: GameState, id: PlaceId): Action[] {
  if (!S.order || S.order.got || orderPlace(S) !== id) return [];
  return [compile({ job: Object.assign({}, ORDER_JOB, { facts: placeFacts(id) }) })];
}

// For the content linter: every condition, verb and placeholder an action uses must exist.
function lintAction(def: Partial<ActionDef> & { job?: JobDef; win?: string }) {
  const errs: string[] = [],
    need = (n: Clause) => {
      const k = n[0][0] === '!' ? n[0].slice(1) : n[0];
      if (!NEEDS[k]) errs.push('unknown condition ' + k);
    };
  const text = (t: unknown) => {
    if (typeof t === 'string')
      (t.match(/\{(\w+)\}/g) || []).forEach(m => {
        if (!WORDS[m.slice(1, -1)]) errs.push('unknown placeholder ' + m);
      });
  };
  const eff = (l: Clause[] | undefined) =>
    (l || []).forEach(([v, ...a]: Clause) => {
      if (!VERBS[v]) errs.push('unknown verb ' + v);
      a.forEach(x => {
        if (Array.isArray(x) && Array.isArray(x[0])) eff(x);
        else text(x);
      });
      if (v === 'remember' && !MEMS[a[1] as string]) errs.push('unknown memory type ' + a[1]);
    });
  const d = (def.job || def) as Partial<ActionDef> & { onWin?: unknown; win?: unknown };
  (d.needs || []).forEach(need);
  if (Array.isArray(d.hint))
    d.hint.forEach(([n, t]: [Clause | null, string]) => {
      if (n) need(n);
      text(t);
    });
  else text(d.hint);
  eff(d.do);
  if (Array.isArray(d.onWin)) eff(d.onWin);
  text(d.win);
  return errs;
}
// What this module adds to the shared tables. sim/init.js runs it once all content has loaded.
function initVerbs() {
  keys(ACTS).forEach(k => {
    ACTS[k] = ACTS[k]!.map(a => compile(a));
  });
  HOME_ACTS.forEach((a, i) => {
    HOME_ACTS[i] = compile(a);
  });
  Object.values(ACTS)
    .concat([HOME_ACTS])
    .forEach(list =>
      list.forEach(a => {
        const d = (a.src && a.src.do) || a.do,
          v = d && d[0];
        if (!v || !SELLS[v[0]]) return;
        const base = a.l as string, // content's words
          to = (base.match(/ (to|at|through) .*$/) || [''])[0];
        // The label is worked out from the state each time the place's actions are listed (actsFor).
        a.label = (S: GameState) => {
          const g = SELLS[v[0]](S, ...(v.slice(1) as string[]));
          return g.length === 1 ? { k: 'sellOne', item: itemOf(g[0]), to } : base;
        };
      })
    );
}
export {
  archesCrewMet,
  archesVouch,
  NEEDS,
  meets,
  WEEKDAY_WORDS,
  WORDS,
  fill,
  fillFixed,
  VERBS,
  CTX,
  runEffects,
  hintFor,
  compile,
  job,
  SELLS,
  itemOf,
  orderPlace,
  placeFacts,
  orderActs,
  lintAction,
  initVerbs
};
