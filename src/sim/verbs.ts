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
import { exRate } from '../content/money.ts';
import { MEMS } from '../content/memories.ts';
import { BUYERS } from '../content/boroughs.ts';
import { N, S, byName, keys, npc, regard, short } from '../state.ts';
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
  pickF,
  soldLog,
  weekdayOf
} from '../core.ts';
import { trueTalk } from '../reveal.ts';
import { has_mem, remember, spread } from './memory.ts';
import { runJob } from './jobs.ts';
import { present } from './arches.ts';
import { firmIsYours, firmMembers } from './firm.ts';
import { forBernie, forBuyer, soldOrderElsewhere } from './tips.ts';
import { addRep, aw } from './standing.ts';
import { catchUp, nearHere } from './news.ts';
import { isBoss } from './boss.ts';
import { home, homeRoom, roomWords, stashAtHome } from './home.ts';

const archesCrewMet = () => [npc(S.ar.boss)].concat(firmMembers('arches')).filter(id => id && present(id) && N(id).met);
const archesVouch = () => archesCrewMet().filter(id => regard(id) >= 1);
// Other modules add their own entries (sim/init.ts), so the table is open.
const NEEDS: Record<string, (...a: any[]) => boolean> = {
  cash: n => S.cash >= n,
  goods: (n = 1) => S.goods.length >= n,
  sellableTo: k => S.goods.some(g => (BUYERS[k].rates[g.k] || 0) > 0 || forBuyer(g, BUYERS[k].who)),
  flagUntil: k => S.flags[k] >= S.day,
  doneThisWeek: (ids, b, n) =>
    S.hist.filter(h => ids.includes(h.a) && !h.c && (!b || boroOfLoc(h.loc) === b) && S.day - h.d < 7).length >= n,
  supply: (n = 1) => S.supply >= n,
  carrying: () => S.goods.length > 0 || S.supply > 0,
  notBoss: () => !isBoss() && !firmIsYours('arches'), // the Arches is someone else's (not yours, nor run for you)
  boss: () => isBoss(),
  notWar: () => !S.ar.war,
  war: () => !!S.ar.war,
  flag: k => !!S.flags[k],
  expired: k => !(byName(S)[k] > S.day), // nothing of this kind still running (a burner, a solicitor…)
  running: k => byName(S)[k] > S.day,
  noOrder: () => !S.order,
  onDay: d => weekdayOf(S.day) === d,
  // Bernie gives orders only to people he's done business with: you've sold him a few things
  bernieOrders: () => !!N('bernie').met && (S.toBernie || 0) >= T.jobs.ordersAfter,
  homeless: () => !home(),
  hostelFree: () => S.hostel !== S.day,
  hostelCash: () => S.cash >= T.homeless.hostel,
  orderToSteal: () => !!S.order && !S.order.got,
  orderReady: () => !!(S.order && S.order.got),
  driverFree: () => S.driver !== S.day,
  yardAccess: () => S.gate > S.day || !!S.flags.connie,
  // The Arches know you: someone there rates you (Dex hands out the runs), or you've already run for them.
  archesKnows: () => (S.ar.runs || 0) >= 1 || archesVouch().length > 0, // anyone in the crew who knows you can put you forward
  // ...and trust you: several clean runs, and the people who matter rate you.
  archesTrusts: () =>
    (S.ar.runs || 0) >= T.boss.runsForTrust &&
    (regard(npc(S.ar.boss)) >= 2 || firmMembers('arches').some((id: NpcId) => N(id).met && regard(id) >= 3)),
  rayTrusts: () =>
    !(S.ar.boss === 'ray' && (has_mem('ray', 'backed-dex-against-me') || has_mem('ray', 'promised-dex-your-backing'))),
  bossKnowsYou: (gate: string) => aw(S.ar.boss) >= byName(T.gates)[gate],
  archesCorner: () => Object.values(S.ar.corners).includes('arches'),
  stashHas: () => S.stash.goods.length > 0 || S.stash.supply > 0,
  hoodieKnown: () => !!(S.facts.hoodie && S.facts.hoodie.known),
  homeHas: () => S.hs.goods.length > 0 || S.hs.supply > 0,
  homeRoom: () => homeRoom() > 0,
  inDebt: () => S.debt > 0,
  notLocked: () => !S.locked
};
// A condition starting with ! means its opposite.
const meets = (needs: Clause[] | undefined) =>
  (needs || []).every(([k, ...a]: Clause) => {
    const neg = k[0] === '!',
      n = neg ? k.slice(1) : k;
    if (!NEEDS[n]) throw new Error('Unknown condition: ' + n);
    return neg !== !!NEEDS[n](...a);
  });

// Words that depend on the state, for {placeholders} in action text.
const WEEKDAY_WORDS = {
  crowd: () => (weekdayOf(S.day) === 'Saturday' ? 'the Saturday crush' : 'the crush round the stalls'),
  nextSunday: () => {
    let d = S.day + 1;
    while (weekdayOf(d) !== 'Sunday') d++;
    return dayAhead(d) === 'tomorrow' ? 'tomorrow' : dateShort(d);
  }
};
// Other modules add their own entries (sim/init.ts), so the table is open.
const WORDS: Record<string, (...a: any[]) => string | number> = {
  ...WEEKDAY_WORDS,
  cash: c => money(c.cash),
  archesNoVouch: () => {
    const m = archesCrewMet();
    return m.length
      ? `${m.map(short).join(' and ')} know${m.length > 1 ? '' : 's'} you, but won't put you forward. Get on better with one of them`
      : 'Nobody at the Arches knows you yet. Get to know one of the crew first';
  },
  archesPayer: () => {
    const m = firmMembers('arches');
    if (m.includes('dex')) return 'Dex';
    const v = archesVouch().find(id => id !== S.ar.boss) || m[0];
    return v ? short(v) : short(npc(S.ar.boss));
  }, // whoever hands out the runs now
  order: () => (S.order ? S.order.item : ''),
  orderAt: () => (S.order ? LOCS[S.order.at || 'retail'].n : ''),
  who: c => (c && c.cid ? short(c.cid) : 'You'),
  orderPay: () => (S.order ? money(S.order.pay) : ''),
  // the last day each still works (they stop working on the day stored)
  burnerUntil: () => dateShort(S.burner - 1),
  solicitorUntil: () => dateShort(S.solicitor - 1),
  fakeIdUntil: () => dateShort(S.fakeId - 1),
  lockupUntil: () => dateShort(S.lockup - 1),
  supply: () => S.supply,
  deals: () => `${S.supply} deal${S.supply === 1 ? '' : 's'}`,
  fit: () => S.fit || 0,
  stashed: () =>
    `${S.stash.goods.length} item${S.stash.goods.length === 1 ? '' : 's'} and ${S.stash.supply} deal${S.stash.supply === 1 ? '' : 's'}`,
  homeStashed: () =>
    `${S.hs.goods.length} item${S.hs.goods.length === 1 ? '' : 's'} and ${S.hs.supply} deal${S.hs.supply === 1 ? '' : 's'}`,
  debt: () => money(S.debt),
  room: () => roomWords(),
  lockedNote: () => (S.locked ? '. Pay it all to get back in' : ''),
  exchangeRates: () =>
    `Pays about ${Math.round(exRate('phone') * 100)}% for phones and ${Math.round(exRate('goods') * 100)}% for goods. Bernie never hears about it`,
  bernieRates: () => {
    const s = S;
    return `${s.goods.some(forBernie) ? `Includes what his buyer wants, at the agreed ${money(s.goods.filter(forBernie).reduce((a, g) => a + g.pay!, 0))}. ` : ''}Paying about ${Math.round(bernieRate('phone') * 100)}% for phones and ${Math.round(bernieRate('goods') * 100)}% for other goods this week${s.goods.length > 1 ? `, minus ${Math.round((1 - bulk(s.goods.length)) * 100)}% for taking the lot` : ''}`;
  }
};
const fill = (t: string, c?: Record<string, unknown>) =>
  t.replace(/\{(\w+)\}/g, (m: string, k: string) => {
    if (!WORDS[k]) throw new Error('Unknown placeholder: ' + k);
    return String(WORDS[k](c || {})); // as replace() would
  });

// What actions can do.
// Other modules add their own entries (sim/init.ts), so the table is open.
const VERBS: Record<string, (...a: any[]) => unknown> = {
  hostel: () => {
    S.cash -= T.homeless.hostel;
    S.spent += T.homeless.hostel;
    S.hostel = S.day;
    log(`You paid ${money(T.homeless.hostel)} for a bunk at the hostel tonight. A locker, a curfew, and a bed.`);
  },
  spend: n => {
    S.cash -= n;
    S.spent += n;
  },
  earn: n => {
    S.cash += n;
    S.earned += n;
  },
  add: (k, n) => {
    byName(S)[k] = (byName(S)[k] || 0) + n;
  },
  supply: n => {
    S.supply += n;
  },
  meet: id => {
    N(id).met = true;
  },
  remember: (id, k, w, kind, d) => remember(id, k, w, kind, d),
  heat: (loc, n) => heat(loc, n),
  fact: (k, p = 1) => {
    if (p >= 1 || chance(p)) addFact(k);
  },
  rep: n => addRep(n),
  until: (k, days) => {
    byName(S)[k] = S.day + days;
  },
  reveal: loc => {
    if (!S.seen.includes(loc)) S.seen.push(loc);
  },
  say: (c, t, cls) => log(fill(t, c), cls),
  sayOne: (ts, cls) => log(pickF(ts), cls),
  gossip: pool => {
    const l = trueTalk(GOSSIPS[pool]);
    if (!l.length) return;
    const g = pick(l);
    log(`${g[0]}: “${g[1]}”`);
  },
  // Catch up on what's been going on round here; if there's nothing waiting, ordinary gossip.
  catchUp: (teller, pool) => {
    if (!catchUp(nearHere(S.sel), teller)) VERBS.gossip(pool);
  },
  chance: (c, p, yes, no) => runEffects(chance(p) ? yes : no || [], c),
  ifSelf: (c, list) => {
    if (!c.cid) runEffects(list, c);
  },
  seenBy: (c, id, pMet, pNew, list) => {
    if (chance(N(id).met ? pMet : pNew)) runEffects(list, c);
  },
  spread: (id, good, deed) => spread(id, good, deed),
  countRun: () => {
    S.ar.runs = (S.ar.runs || 0) + 1;
    if (present(S.ar.boss) && S.ar.boss !== 'you')
      remember(S.ar.boss, 'reliable-on-the-runs', 0.5, 'favour', { t: 0.3 });
  },
  // Finding out what the police know: someone tells you one fact they've heard.
  askAround: (who, none) => {
    const hid = Object.keys(S.facts).filter(k => !S.facts[k].known);
    if (hid.length) {
      const k = pick(hid);
      S.facts[k].known = true;
      log(`${who}${factText(k).toLowerCase()}.”`, 'bad');
    } else log(none);
  },
  gazette: () => {
    const hid = Object.keys(S.facts).filter(k => !S.facts[k].known);
    if (hid.length && chance(0.35)) {
      const k = pick(hid);
      S.facts[k].known = true;
      log(
        `A Gazette story about a police operation in Kilnfield. Reading between the lines, they know: ${factText(k).toLowerCase()}.`,
        'bad'
      );
    } else
      log(
        pick([
          'Gazette: “Velvet nightclub licence review postponed again.”',
          'Gazette: “Council to rezone the old docks for luxury flats.”',
          'Gazette: “Rise in phone thefts across Thamesford, police say.”',
          'Gazette: “Copper theft costs railway thousands.”'
        ])
      );
  },
  shakeDescription: () => {
    delete S.facts.hoodie;
    keys(NPCS)
      .filter(id => NPCS[id].police)
      .forEach(id => {
        N(id).fam = (N(id).fam || 0) / 2;
      });
  },
  ifHoodieKnown: (c, yes, no) => runEffects(NEEDS.hoodieKnown() ? yes : no, c),
  train: () => {
    S.fit = Math.min(5, (S.fit || 0) + 1);
  },
  // Selling and buying.
  sellAllBernie: () => {
    const s = S;
    S.lastSold = (g => (g.length === 1 ? theItem(g[0]) : null))(S.goods.filter(g => g.k !== 'car'));
    let t = 0;
    const cars = s.goods.filter(g => g.k === 'car');
    s.goods = s.goods.filter(g => g.k !== 'car');
    const n = s.goods.length,
      ord = s.goods.filter(g => forBernie(g)),
      rest = s.goods.filter(g => !forBernie(g));
    soldOrderElsewhere(rest, 'bernie');
    rest.forEach(g => {
      t += g.v * bernieRate(g.k);
      s.sales.push({ k: g.k, d: s.day });
    });
    t *= bulk(rest.length);
    t += ord.reduce((a, g) => a + g.pay!, 0);
    if (ord.length) remember('bernie', 'came-through-for-my-buyer', 1.5, 'favour', { t: 1, r: 0.5 });
    s.goods = [];
    N('bernie').met = true;
    remember('bernie', 'brings-me-good-stuff', 0.5, 'money', { t: 0.2 });
    s.cash += t;
    s.earned += t;
    s.sold += n;
    s.toBernie = (s.toBernie || 0) + n;
    s.goods = cars;
    soldLog(
      ord.concat(rest),
      `Bernie took ${n === 1 && s.lastSold ? s.lastSold : n + ' item' + (n > 1 ? 's' : '')} for ${money(t)}.${n > 1 ? ' He knocked a bit off for taking the lot.' : ''}${glut()}${cars.length ? " He wouldn't go near the car." : ''}`,
      'good'
    );
  },
  sellOneBernie: () => {
    const s = S;
    const cars = s.goods.filter(g => g.k === 'car');
    s.goods = s.goods.filter(g => g.k !== 'car');
    s.goods.sort((a, b) => (forBernie(b) ? b.pay! : b.v) - (forBernie(a) ? a.pay! : a.v));
    const g = s.goods.shift()!, // only offered while you hold something
      t = forBernie(g) ? g.pay! : g.v * bernieRate(g.k);
    if (forBernie(g)) remember('bernie', 'came-through-for-my-buyer', 1.5, 'favour', { t: 1, r: 0.5 });
    s.goods.push(...cars);
    s.sales.push({ k: g.k, d: s.day });
    s.cash += t;
    s.earned += t;
    s.sold += 1;
    soldLog([g], `Bernie gave you ${money(t)} for ${theItem(g)}.${glut()}`, 'good');
  },
  sellAllFergal: () => {
    S.lastSold = (g => (g.length === 1 ? theItem(g[0]) : null))(S.goods.filter(g => g.k !== 'car'));
    const cars = S.goods.filter(g => g.k === 'car');
    S.goods = S.goods.filter(g => g.k !== 'car');
    soldOrderElsewhere(S.goods, 'fergal');
    const soldF = S.goods.slice();
    let t = 0;
    const n = S.goods.length;
    S.goods.forEach(g => (t += g.v * 0.8));
    S.goods = cars;
    S.cash += t;
    S.earned += t;
    S.sold += n;
    N('fergal').met = true;
    remember('fergal', 'brings-me-stuff', 0.5, 'money', { t: 0.2 });
    soldLog(
      soldF,
      `Fergal weighed ${n === 1 && S.lastSold ? S.lastSold : 'it all'} and paid ${money(t)}. “Same again whenever.”`,
      'good'
    );
  },
  sellAllExchange: () => {
    S.lastSold = (g => (g.length === 1 ? theItem(g[0]) : null))(S.goods.filter(g => g.k !== 'car'));
    const cars = S.goods.filter(g => g.k === 'car');
    S.goods = S.goods.filter(g => g.k !== 'car');
    soldOrderElsewhere(S.goods, 'exchange');
    const soldE = S.goods.slice();
    let t = 0;
    const n = S.goods.length;
    S.goods.forEach(g => {
      t += g.v * exRate(g.k);
      S.sales.push({ k: g.k, d: S.day, at: 'ex' });
    });
    t *= bulk(n);
    S.goods = cars;
    S.cash += t;
    S.earned += t;
    S.sold += n;
    soldLog(
      soldE,
      `The man at the Exchange counted out ${money(t)} for ${n === 1 && S.lastSold ? S.lastSold : n + ' item' + (n > 1 ? 's' : '')} without looking up.`,
      'good'
    );
  },
  // A buyer from BUYERS: takes only the kinds it rates above zero, honours orders promised to it.
  sellTo: k => {
    const b = BUYERS[k],
      rate = (g: Good) => b.rates[g.k] || 0,
      sold = S.goods.filter(g => rate(g) > 0 || forBuyer(g, b.who)),
      keep = S.goods.filter(g => !sold.includes(g));
    if (!sold.length) {
      log(b.none);
      return;
    }
    soldOrderElsewhere(sold, b.who);
    let t = 0,
      ord = 0;
    sold.forEach(g => {
      if (forBuyer(g, b.who)) {
        t += g.pay!;
        ord++;
      } else t += g.v * rate(g);
    });
    S.goods = keep;
    S.cash += t;
    S.earned += t;
    S.sold += sold.length;
    N(b.who).met = true;
    remember(
      b.who,
      ord ? 'came-through-for-my-buyer' : b.memory,
      ord ? 1.5 : 0.5,
      ord ? 'favour' : 'money',
      ord ? { t: 1, r: 0.5 } : { t: 0.2 }
    );
    soldLog(
      sold,
      (sold.length === 1
        ? b.line.replace(/\{n\} \w+\{s\}/, theItem(sold[0]))
        : b.line.replace('{n}', String(sold.length)).replace('{s}', sold.length > 1 ? 's' : '')
      ).replace('{cash}', money(t)) + (keep.length ? ` ${b.leaves}` : ''),
      'good'
    );
  },
  addGoods: (n, item, k, lo, hi) => {
    for (let i = 0; i < n; i++) S.goods.push({ n: item, v: between(lo, hi), k });
  },
  newOrder: () => {
    const known = ORDERS.filter(o => (S.seen || []).includes(o.at) && o.item !== S.lastOrder),
      o = pick(known.length ? known : ORDERS.filter(o => o.at === 'retail'));
    S.order = { item: o.item, at: o.at, pay: between(...T.jobs.orderPay), got: false };
    S.lastOrder = o.item;
    log(`Bernie wants a ${o.item} from ${LOCS[o.at].n}. He'll pay ${money(S.order.pay)}.`);
  },
  gotOrder: c => {
    S.order!.got = true;
    if (c && c.cid) S.order!.by = c.cid;
  },
  deliverOrder: () => {
    const o = S.order!,
      by = o.by && N(o.by) && N(o.by).crew ? o.by : null,
      v = by ? o.pay * T.jobs.crewShare : o.pay;
    S.cash += v;
    S.earned += v;
    log(
      `Bernie paid ${money(o.pay)} for the ${o.item}.${by ? ` ${short(by)} took a cut for getting it: you keep ${money(v)}.` : ''}`,
      'good'
    );
    S.order = null;
  },
  takeCorner: () => {
    const s = S,
      k = Object.keys(CORNERS).find(k => s.ar.corners[k] === 'arches')!; // only offered while they hold one
    s.ar.corners[k] = 'you';
    s.ar.war = true;
    heat('ferndale', 2);
    addRep(1);
    remember(npc(s.ar.boss), 'took-a-corner-off-us', 4, 'threat', { t: -3, r: 1 });
    if (present('taz')) remember('taz', 'pushed-me-off-my-corner', 3, 'threat', { fe: 2, t: -2 });
    log(`You took the ${CORNERS[k]}. The Arches will want it back.`, 'bad');
  },
  // Storage.
  stashLockup: () => {
    S.stash.goods.push(...S.goods);
    S.stash.supply += S.supply;
    S.goods = [];
    S.supply = 0;
  },
  collectLockup: () => {
    S.goods.push(...S.stash.goods);
    S.supply += S.stash.supply;
    S.stash = { goods: [], supply: 0 };
  },
  stashHome: () => stashAtHome(),
  collectHome: () => {
    S.goods.push(...S.hs.goods);
    S.supply += S.hs.supply;
    S.hs = { goods: [], supply: 0 };
  },
  payLandlord: () => {
    const s = S,
      p = Math.min(s.cash, s.debt);
    s.cash -= p;
    s.debt -= p;
    s.repaid = (s.repaid || 0) + p;
    if (!s.debt) {
      s.arrears = 0;
      if (s.locked) {
        s.locked = false;
        log(`Paid the landlord ${money(p)}. You got a new key without a word.`, 'good');
        return;
      }
    }
    log(`Paid the landlord ${money(p)}.${s.debt ? ` You still owe ${money(s.debt)}.` : ' All square.'}`);
  },
  set: (k, v) => {
    byName(S)[k] = v;
  }
};
// Verbs that need the context (who did it, what it paid) take it first.
const CTX = new Set(['say', 'chance', 'ifSelf', 'seenBy', 'ifHoodieKnown', 'gotOrder']);
function runEffects(list: Clause[] | undefined, c?: EffectCtx) {
  c = c || {};
  (list || []).forEach(([v, ...a]) => {
    if (!VERBS[v]) throw new Error('Unknown verb: ' + v);
    const r = CTX.has(v) ? VERBS[v](c, ...a) : VERBS[v](...a);
    if (typeof r === 'string' && c.lines) c.lines.push(r);
  });
}
// Hints: a string (with placeholders), or a list of [condition, text] pairs: the first whose condition holds shows; null always holds.
function hintFor(h: ActionDef['hint'], fallback?: string) {
  if (!h) return undefined;
  if (typeof h === 'string') return () => fill(h);
  return () => {
    for (const [need, t] of h) {
      if (!need || meets([need])) return fill(t);
    }
    return fill(fallback || '');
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
    hide: def.hideUnless ? () => !!S && !meets(def.hideUnless) : undefined,
    ok: def.needs ? () => meets(def.needs) : undefined,
    hint: hintFor(def.hint, def.h),
    free: def.free,
    run: () => runEffects(def.do)
  };
}
function job(j: JobDef) {
  if (j.gotIt && typeof j.gotIt !== 'function') {
    const g = j.gotIt;
    j.gotIt = (cid?: NpcId | null) => fill(cid ? g.crew : g.you, { cid });
  }
  if (Array.isArray(j.needs)) {
    const n = j.needs;
    j.ok = () => meets(n);
  }
  if (j.hint && typeof j.hint !== 'function') j.hint = hintFor(j.hint, j.h);
  if (typeof j.win === 'string') {
    const w = j.win;
    j.win = (c: number) => fill(w, { cash: c });
  }
  if (Array.isArray(j.onWin)) {
    const l = j.onWin;
    j.onWin = (cid?: NpcId | null) => runEffects(l, { cid });
  }
  const c = j as Job; // every word and effect is a function now
  return {
    l: j.l,
    h: j.h,
    ok: c.ok,
    hint: c.hint,
    job: 1,
    id: c.id,
    def: c,
    compiled: 1,
    src: { job: j },
    run: () => runJob(c, null)
  };
}

// A sale that takes everything a buyer wants reads as selling the one thing when there's only one:
// "Sell the power drill", not "Sell everything". The label follows what you're actually carrying.
const SELLS: Record<string, (...a: string[]) => Good[]> = {
  sellAllBernie: () => S.goods.filter(g => g.k !== 'car'),
  sellAllFergal: () => S.goods.filter(g => g.k !== 'car'),
  sellAllExchange: () => S.goods.filter(g => g.k !== 'car'),
  sellTo: (k: string) => S.goods.filter(g => (BUYERS[k].rates[g.k] || 0) > 0 || forBuyer(g, BUYERS[k].who))
};
const theItem = (g: Good) => (g.k === 'phone' ? 'the phone' : `the ${g.n.charAt(0).toLowerCase() + g.n.slice(1)}`);

// Stealing to order happens where the thing is: the order's own place, with that place's police facts.
const orderPlace = () => S.order && (S.order.at || 'retail');
const placeFacts = (at: PlaceId) => {
  const j = (ACTS[at] || []).find(a => a.def && a.def.facts);
  return j ? j.def!.facts : ['retailcctv'];
};
function orderActs(id: PlaceId): Action[] {
  if (!S.order || S.order.got || orderPlace() !== id) return [];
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
  Object.keys(ACTS).forEach(k => {
    ACTS[k] = ACTS[k].map(compile);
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
        const base = a.l,
          to = (base.match(/ (to|at|through) .*$/) || [''])[0],
          sold = () => SELLS[v[0]](...(v.slice(1) as string[]));
        Object.defineProperty(a, 'l', {
          get: () => {
            if (typeof S === 'undefined' || !S || !S.goods) return base;
            const g = sold();
            return g.length === 1 ? `Sell ${theItem(g[0])}${to}` : base;
          },
          configurable: true
        });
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
  VERBS,
  CTX,
  runEffects,
  hintFor,
  compile,
  job,
  SELLS,
  theItem,
  orderPlace,
  placeFacts,
  orderActs,
  lintAction,
  initVerbs
};
