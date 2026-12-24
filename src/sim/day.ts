import type { GameState, Words } from '../types.ts';
// What people tell you at the end of the day. Police knowledge reaches you through them.
// One piece of street talk is generated every night, whether or not it reaches you, so the dice don't depend on
// what you hear. Anything it tells you about what the police know only counts once you've actually heard it.
import { T } from '../tuning.ts';
import { LOCS } from '../content/places.ts';
import { GOSSIP } from '../content/gossip.ts';
import { NPCS } from '../content/people.ts';
import { N, keys, short } from '../state.ts';
import { present } from './arches.ts';
import {
  ARREST_AT,
  WARN_AT,
  wholePounds,
  addFact,
  chance,
  factText,
  lookNow,
  log,
  money,
  pick,
  soldRecently,
  strength,
  spend
} from '../core.ts';
import { FACTS } from '../content/facts.ts';
import { trueTalk } from '../reveal.ts';
import { knowFace } from './police.ts';
import { remember } from './memory.ts';
import { npcDay } from './people.ts';
import { arDay, archesWordDay } from './arches.ts';
import { revealDay } from './city.ts';
import { foldTips, oppDay, ordersDay } from './tips.ts';
import { standingDay } from './standing.ts';
import { deliverNews, heardBefore } from './news.ts';
import { bossDay } from './boss.ts';
import { home, homeDay, homeLoad, homeLoc, homeWordDay, homelessNight } from './home.ts';
import { creditDay, lineDay, payoutDay, wageOf } from './money.ts';
import { askDay, textDay } from './character.ts';
import { firmDay } from './novaks.ts';
import { canTell } from './phone.ts';
import { racketDay } from './own.ts';
import { stageDay } from './stage.ts';
import { pickEvent } from './stories.ts';
import { vanDay } from './kostas.ts';
import type { Arrest, NewsMeta, Said, Word } from '../types.ts';

function wordOnStreet(S: GameState) {
  const f = S.facts,
    hidden = Object.keys(f).filter(k => !f[k].known),
    str = strength(S),
    said = (who: string, t: Words, m?: NewsMeta): Said => [
      who,
      t,
      Object.assign({ direct: 1, w: 0.5, until: S.day, about: null }, m || {})
    ];
  // Word reaches you only from someone who knows you, and without a phone only from someone you were with today.
  if (f.hoodie && !f.hoodie.known && canTell(S, 'Sully') && chance(S, 'people', 0.6))
    return said(
      'Sully',
      { k: 'askedAboutLook', look: lookNow(S) },
      {
        w: 1.5,
        reveal: 'hoodie'
      }
    );
  if (hidden.length && canTell(S, 'Sully') && chance(S, 'people', 0.25)) {
    const k = pick(S, 'people', hidden);
    return said('Sully', { k: 'pikeKnows', knows: factText(S, k) }, { w: 1.5, reveal: k });
  }
  const hot = keys(S.area).filter(k => S.area[k]! >= 4);
  if (hot.length && canTell(S, 'Taz') && chance(S, 'people', 0.5)) {
    const k = pick(S, 'people', hot);
    return said('Taz', { k: 'crawling', at: k });
  }
  if (soldRecently(S, 'phone') >= 3 && canTell(S, 'Bernie') && chance(S, 'people', 0.5))
    return said('Bernie', "Everyone's bringing me phones. Too many. Prices are going to drop.");
  // Idle gossip is told once: a line you've heard isn't said again (Jaz used to repeat his one line every few nights).
  const g = trueTalk(S, GOSSIP).filter(l => canTell(S, l[0]) && !heardBefore(S, l[1]));
  if (!g.length) return null;
  const [who, t] = pick(S, 'people', g);
  return said(who, t, { once: 1 });
}

// The night: everything between one day and the next, as an ordered list of systems. Each takes the state and
// tonight's shared notes (who said what, whether you were arrested, where you slept) and does its part.
// To add a system, add one entry to NIGHT. The order is the game's: changing it changes what happens.
// Each declares the parts of the state it writes; tests/night.js checks every write against that list. Every
// system may also roll its dice and add to the day's log (SHARED).
interface Night {
  rentDay: boolean;
  rent: number; // tonight's rent, settled first
  short: number; // the part of it you couldn't pay, which became debt
  land: Said[]; // what your landlord, your crew and where you slept say: news that must reach you
  news: Said[]; // everything people say tonight; the news system decides what reaches you
  stay: ReturnType<typeof homelessNight> | null; // where you slept, if not at home
  arrest: Arrest | null;
  word: Word[]; // what reached you
}
interface NightSystem {
  id: string;
  writes: readonly (keyof GameState)[];
  run: (S: GameState, n: Night) => void;
}
const newNight = (S: GameState): Night => {
  const rentDay = S.day % T.money.rentEvery === 0;
  return {
    rentDay,
    rent: rentDay && home(S) ? home(S).rent : 0,
    short: 0,
    land: [],
    news: [],
    stay: null,
    arrest: null,
    word: []
  };
};
const pushTo = (S: GameState, n: Night, f: (S: GameState, news: Said[]) => void) => f(S, n.news);

const SHARED: readonly (keyof GameState)[] = ['dice', 'today', 'logN'];
const NIGHT: readonly NightSystem[] = [
  { id: 'rent', writes: ['cash', 'debt', 'earned', 'spent'], run: payRent },
  { id: 'wages', writes: ['cash', 'npc', 'spent'], run: payWages },
  { id: 'debt', writes: ['cash', 'debt', 'repaid', 'spent'], run: settleDebt },
  { id: 'landlord', writes: ['arrears', 'locked'], run: landlord },
  {
    id: 'bed',
    writes: ['area', 'facts', 'flags', 'goods', 'npc', 'rough', 'sofaBan', 'sofaN', 'supply'],
    run: bed
  },
  {
    id: 'arrest',
    writes: ['addr', 'cash', 'facts', 'flags', 'goods', 'hs', 'knock', 'npc', 'rui', 'supply', 'warns'],
    run: arrestNight
  },
  { id: 'coldCase', writes: ['facts'], run: S => coldCase(S) },
  {
    id: 'people',
    writes: ['addr', 'facts', 'firms', 'flags', 'npc', 'rk'],
    run: (S, n) => (n.news = n.land.map(must).concat(npcDay(S)))
  },
  {
    id: 'arches',
    writes: ['addr', 'area', 'cash', 'earned', 'facts', 'firms', 'npc', 'rep'],
    run: (S, n) => pushTo(S, n, arDay)
  },
  { id: 'archesWord', writes: ['flags'], run: (S, n) => pushTo(S, n, archesWordDay) },
  { id: 'homeWord', writes: ['flags'], run: (S, n) => pushTo(S, n, homeWordDay) },
  { id: 'firms', writes: ['cash', 'earned', 'firms'], run: (S, n) => pushTo(S, n, firmDay) },
  {
    id: 'rackets',
    writes: ['ar', 'area', 'cash', 'earned', 'npc', 'own', 'rk', 'rkWeek', 'spent', 'supply'],
    run: (S, n) => pushTo(S, n, racketDay)
  },
  { id: 'boss', writes: ['cash', 'earned', 'firms', 'spent'], run: (S, n) => pushTo(S, n, bossDay) },
  { id: 'reveal', writes: ['seen', 'stash', 'vb'], run: (S, n) => pushTo(S, n, revealDay) },
  { id: 'tips', writes: ['oppLast', 'opps', 'tipsHeld', 'tipsOn'], run: (S, n) => pushTo(S, n, oppDay) },
  { id: 'standing', writes: ['flags', 'npc', 'rep'], run: (S, n) => pushTo(S, n, standingDay) },
  {
    id: 'home',
    writes: ['addr', 'arrears', 'debt', 'evict', 'flags', 'home', 'hs', 'locked', 'npc', 'raided'],
    run: (S, n) => pushTo(S, n, homeDay)
  },
  { id: 'van', writes: ['vanNews'], run: (S, n) => pushTo(S, n, vanDay) },
  { id: 'payouts', writes: ['cash', 'earned', 'npc', 'oppLast', 'payouts'], run: (S, n) => pushTo(S, n, payoutDay) },
  {
    id: 'phoneLine',
    writes: ['cash', 'earned', 'line', 'supply'],
    run: (S, n) => lineDay(S, n.news, n.arrest)
  },
  { id: 'credit', writes: [], run: (S, n) => pushTo(S, n, creditDay) },
  { id: 'stage', writes: ['stage'], run: S => stageDay(S) },
  { id: 'orders', writes: ['flags', 'goods', 'npc', 'order'], run: (S, n) => pushTo(S, n, ordersDay) },
  { id: 'asks', writes: ['asks', 'npc'], run: (S, n) => pushTo(S, n, askDay) },
  { id: 'texts', writes: [], run: (S, n) => pushTo(S, n, textDay) },
  { id: 'street', writes: [], run: street },
  {
    id: 'news',
    writes: ['asks', 'facts', 'flags', 'held', 'journal'],
    run: (S, n) => (n.word = deliverNews(S, n.news))
  },
  { id: 'report', writes: ['report'], run: report },
  { id: 'cool', writes: ['area'], run: cool },
  { id: 'diary', writes: ['diary', 'soldEver'], run: diary },
  {
    id: 'dawn',
    writes: [
      'day',
      'slot',
      'today',
      'did',
      'withToday',
      'start',
      'earned',
      'spent',
      'sold',
      'repaid',
      'low',
      'loc',
      'sel',
      'person',
      'hist',
      'sales'
    ],
    run: dawn
  },
  { id: 'event', writes: ['event', 'flags'], run: S => (S.event = pickEvent(S)) }
];

function endDay(S: GameState) {
  const n = newNight(S);
  for (const sys of NIGHT) sys.run(S, n);
}

const must = (l: Said): Said => [l[0], l[1], { must: 1 }];
function payRent(S: GameState, n: Night) {
  wholePounds(S);
  spend(S, n.rent);
}
function payWages(S: GameState, n: Night) {
  if (!n.rentDay) return;
  keys(NPCS)
    .filter(id => N(S, id).crew)
    .forEach(id => {
      const wg = wageOf(S, id);
      if (S.cash >= wg) {
        spend(S, wg);
        remember(S, id, 'you-pay-me-on-time', 1, 'money', { t: 0.5 });
      } else {
        remember(S, id, 'you-didnt-pay-me', 2, 'talk', { t: -2 });
        n.land.push([short(id), { k: 'unpaid', cash: wg }]);
      }
    });
}
function settleDebt(S: GameState, n: Night) {
  if (S.cash < 0) {
    // What you couldn't pay wasn't spent: it's owed. (The table counts only what left your pocket.)
    n.short = -S.cash;
    S.spent -= n.short;
    S.debt += n.short;
    log(S, { k: 'rentShort', cash: n.short }, 'bad');
    S.cash = 0;
  } else if (S.debt > 0) {
    const p = Math.min(S.cash, S.debt);
    S.cash -= p;
    S.debt -= p;
    S.repaid = (S.repaid || 0) + p;
    log(S, { k: 'debtPaid', cash: p });
  }
}
function landlord(S: GameState, n: Night) {
  const lord = home(S) ? home(S).landlord : 'Your landlord',
    land = n.land;
  if (S.debt > 0) {
    S.arrears++;
    if (S.arrears === 1) land.push([lord, "Rent's short. I want the rest by the end of the week."]);
    else if (S.arrears === 4 && !S.locked) land.push([lord, 'Three more days. Then I change the locks.']);
    else if (S.arrears >= 7 && !S.locked) {
      S.locked = true;
      land.push([lord, 'Locks are changed. You get back in when I get my money.']);
    }
  } else {
    S.arrears = 0;
    if (S.locked) {
      S.locked = false;
      land.push([lord, "Paid up. Here's your new key."]);
    }
  }
}
function bed(S: GameState, n: Night) {
  n.stay = homelessNight(S, S.locked || !home(S), n.land);
}
// The police case, night by night. As it builds, word reaches you: now and then from case strength watchAt, most nights
// from warnAt (each on its own line, so other talk can't crowd it out). Once it's strong enough Webb decides to come
// for you, and someone tells you that night; he knocks the night after, if the case still holds. After a release under
// investigation he needs time to build a new file (rearrestAfter days). [INVENTED: the thresholds and the day's notice]
function arrestNight(S: GameState, n: Night) {
  const P = T.police,
    str = strength(S),
    fresh = S.rui != null && S.day - S.rui < P.rearrestAfter;
  if (S.knock != null && S.day > S.knock) {
    S.knock = undefined;
    if (str >= ARREST_AT) arrest(S, n);
    return;
  }
  const who = warner(S);
  if (str < P.watchAt) S.warns = 0; // the case has gone quiet: the next build-up starts its warnings afresh
  const warned = () => (S.warns = (S.warns || 0) + 1);
  if (str >= ARREST_AT && !fresh && S.knock == null) {
    // Webb never knocks without warning: until you've had warnings on enough nights, you hear one instead, with what
    // you could do about it
    if ((S.warns || 0) < P.warnNights) {
      warned();
      // whoever warns you tells you the description they hold, so you can shake it off
      const look = Object.keys(S.facts).find(k => FACTS[k] && FACTS[k].look);
      if (look) S.facts[look].known = true;
      n.land.push([
        who,
        { k: 'caseClosing', look: look ? String(factText(S, look)) : null, sol: !(S.solicitor > S.day) }
      ]);
      return;
    }
    S.knock = S.day;
    n.land.push([who, { k: 'webbComing' }]);
  } else if (str >= WARN_AT && chance(S, 'police', P.warnOdds)) {
    warned();
    n.land.push([
      who,
      pick(S, 'police', [
        'Someone in a suit was asking about you on the estate today. Be careful.',
        "Pike reckons CID have got a name. Didn't say whose. Didn't have to."
      ])
    ]);
  } else if (str >= P.watchAt && chance(S, 'police', P.watchOdds)) {
    warned();
    n.land.push([
      who,
      pick(S, 'police', [
        "Pike's been asking who you knock about with.",
        'That unmarked car was on the estate again. Same one as yesterday.'
      ])
    ]);
  }
}
// A case goes cold: once you've given the police nothing new for a while, what they hold counts for less each night,
// faster on a night you lie low. A fact worn down to nothing is dropped. [INVENTED: the rates. REAL: without fresh
// evidence, an investigation loses priority; witnesses' memories fade and footage is overwritten]
function coldCase(S: GameState) {
  const P = T.police,
    keys_ = Object.keys(S.facts);
  if (!keys_.length) return;
  const newest = Math.max(...keys_.map(k => S.facts[k].last ?? S.facts[k].day ?? 0));
  if (S.day - newest < P.coldAfter) return;
  const d = P.coldRate * (S.low ? P.coldLowFactor : 1);
  keys_.forEach(k => {
    S.facts[k].w = Math.round((S.facts[k].w - d) * 100) / 100;
    if (S.facts[k].w <= 0) delete S.facts[k];
  });
}
// Who brings you word of the police: someone from the estate who's about and can tell you (they know you, and you've
// a phone or saw them today), else the estate's rumour, which reaches you where you live.
function warner(S: GameState) {
  const id = (['jaz', 'sully', 'taz'] as const).find(id => present(S, id) && !N(S, id).out && canTell(S, id));
  return id ? short(id) : 'Word on the estate';
}
function arrest(S: GameState, n: Night) {
  const sol = S.solicitor > S.day,
    seized = Math.round(S.cash / (sol ? 4 : 2)),
    goods = S.goods.length,
    deals = S.supply,
    put: Words[] = [];
  S.cash -= seized;
  S.goods = [];
  S.supply = 0;
  Object.keys(S.facts).forEach(k => {
    if (!S.facts[k].known) put.push(factText(S, k)); // what Webb puts to you that you didn't know he had
    S.facts[k].w = Math.floor(S.facts[k].w / 2);
    S.facts[k].known = true;
    if (S.facts[k].w <= 0) delete S.facts[k];
  });
  knowFace(S, 'reid', 3);
  knowFace(S, 'webb', 3);
  // Arrested at home, your flat is searched too: what you keep there is taken, and it goes on the case.
  // [REAL, to verify: PACE s.32 and s.18 let police search premises after an arrest. SIMPLIFIED: always, and only at home]
  let flat = 0;
  if ((n.stay || 'home') === 'home' && home(S) && homeLoad(S)) {
    flat = homeLoad(S);
    S.hs = { goods: [], supply: 0 };
    addFact(S, 'raid', true, { k: 'raidFact', n: flat });
    if (S.facts.raid) S.facts.raid.w += Math.floor(flat / 3);
  }
  // they take your address only if they didn't have it, and a knock at your own door means they did
  const addr = (S.addr || 0) < T.home.arrestAddress && (n.stay || 'home') !== 'home';
  S.addr = Math.max(S.addr || 0, T.home.arrestAddress);
  // once they've got your address, nobody warns you they're looking for it (Sully used to, the night after the knock)
  Object.assign((S.flags.addrWarn = S.flags.addrWarn || {}), { a2: 1, a4: 1 });
  // and nobody tells you the officer who's just arrested you knows your face now
  S.flags.famwebb3 = 1;
  S.rui = S.day;
  n.arrest = {
    seized,
    items: goods + deals,
    goods,
    deals,
    sol,
    from: n.stay || 'home',
    morning: S.day + 1, // 5am is the next morning: the report is the night's, the arrest is the morning's
    put,
    flat,
    addr,
    lose: sol ? 0 : n.stay === 'rough' ? 2 : 1
  };
}
function street(S: GameState, n: Night) {
  const w = wordOnStreet(S);
  if (w) n.news.push(w);
}
function report(S: GameState, n: Night) {
  S.report = {
    day: S.day,
    start: S.start,
    end: S.cash,
    earned: S.earned,
    spent: S.spent,
    repaid: S.repaid || 0,
    rent: n.rent - n.short,
    debt: S.debt,
    lines: foldTips(S.today.slice()),
    word: n.word,
    goods: S.goods.length,
    // What the unsold goods are worth: the same value each "should pay about" line gave when you got them.
    worth: S.goods.reduce((a, g) => a + g.v, 0),
    arrest: n.arrest,
    seized: n.arrest ? n.arrest.seized : 0
  };
}
// Heat cools overnight, faster if you stayed in and lay low.
function cool(S: GameState) {
  const d = 1 + (S.low ? T.police.lieLowCool : 0);
  keys(S.area).forEach(k => {
    S.area[k] = Math.max(0, S.area[k]! - d);
  });
}
function diary(S: GameState) {
  const rp = S.report!; // tonight's, made by the report system
  (S.diary = S.diary || []).unshift({
    day: rp.day,
    lines: rp.lines.map(l => ({ f: l.f, t: l.t, vq: l.vq, c: l.c, v: l.v })),
    word: rp.word,
    earned: Math.round(rp.earned),
    spent: Math.round(rp.spent),
    repaid: Math.round(rp.repaid || 0),
    debt: Math.round(S.debt),
    end: Math.round(rp.end),
    arrest: rp.arrest || false
  });
  S.diary = S.diary.slice(0, 90);
  S.soldEver = (S.soldEver || 0) + (S.sold || 0);
}
// Morning: a new day. An arrest without a solicitor, or a night on the street, costs you the morning.
function dawn(S: GameState, n: Night) {
  S.day++;
  S.slot = Math.min(2, (n.arrest && !n.arrest.sol ? 1 : 0) + (n.stay === 'rough' ? 1 : 0));
  S.today = [];
  S.did = [];
  S.withToday = [];
  S.start = S.cash;
  S.earned = 0;
  S.spent = 0;
  S.sold = 0;
  S.repaid = 0;
  S.low = false;
  S.loc = S.sel = homeLoc(S) || 'ferndale';
  S.person = null;
  S.hist = S.hist.filter(h => S.day - h.d < 7);
  S.sales = S.sales.filter(x => S.day - x.d < 7);
}
export { wordOnStreet, endDay, NIGHT, SHARED, newNight };
