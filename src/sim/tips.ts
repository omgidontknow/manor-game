import { T } from '../tuning.ts';
import { phoneOn } from './phone.ts';
import { LOCS } from '../content/places.ts';
import { NPCS } from '../content/people.ts';
import { BORO_N } from '../content/world.ts';
import { OPPS } from '../content/tips.ts';
import { N, isOut, keys, regard, short } from '../state.ts';
import { chance, dateShort, fillDays, log, money, pick, rnd, earn, spend } from '../core.ts';
import { remember } from './memory.ts';
import { locOf } from './people.ts';
import { present } from './arches.ts';
import { addRep, aw } from './standing.ts';
import { closeness } from './news.ts';
import { oppDeal } from './money.ts';
import { job } from './verbs.ts';
import type { Happened } from '../happened.ts';
import type {
  Action,
  DealOpp,
  GameOpp,
  GameState,
  Good,
  LogLine,
  NpcId,
  OpenOpp,
  Opp,
  PlaceId,
  Said
} from '../types.ts';

function oppJob(S: GameState, o: OpenOpp) {
  const need = o.needSupply;
  return job({
    id: 'opp-' + o.k,
    l: { k: 'tip', l: o.l, who: o.who, exp: o.exp, need: need || 0, short: !!need && S.supply < need },
    k: o.k2,
    item: o.item,
    lo: o.lo,
    hi: o.hi,
    cash: o.cash,
    p: o.p!, // a job tip carries its odds
    att: o.att!,
    ev: o.ev!,
    facts: o.facts || ['hoodie'],
    noun: 'jobs like this',
    rep: (o.rep || 0) + 0.6,
    deliver: o.deliver,
    ok: need ? (s: GameState) => s.supply >= need : undefined,
    win: (_: GameState, c: number) => ({ k: 'tipWon', cash: c }) as Happened,
    fail: 'It went wrong. You got out with nothing, but the chance has gone.',
    onWin: (S: GameState) => {
      if (need) S.supply -= need;
      remember(S, o.who, 'made-good-on-my-tip', 1, 'favour', { t: 0.6, r: 0.6 });
    }
  });
}
function oppGame(S: GameState, o: GameOpp): Action {
  return {
    l: { k: 'tipGame', l: o.l, who: o.who, stake: o.stake, exp: o.exp },
    ok: (s: GameState) => s.cash >= o.stake,
    run: (s: GameState) => {
      if (chance(S, 'tips', o.p)) {
        earn(s, o.win - o.stake);
        addRep(S, 0.5);
        log(S, { k: 'cardsWon', cash: o.win - o.stake }, 'good');
      } else {
        spend(s, o.stake);
        log(S, { k: 'cardsLost' }, 'bad');
      }
    }
  };
}
function oppActs(S: GameState, loc: PlaceId): Action[] {
  return (S.opps || [])
    .filter(o => o.loc === loc && o.exp >= S.day)
    .map(o => {
      const a: Action = o.game ? oppGame(S, o as GameOpp) : o.stake ? oppDeal(S, o as DealOpp) : oppJob(S, o);
      const run = a.run;
      a.run = s => {
        const n0 = S.today.length;
        run(s);
        tagTip(S, n0, o, 'done');
        S.opps = S.opps!.filter(x => x !== o);
      };
      a.opp = 1; // a tip being acted on
      a.oppK = o.k;
      return a;
    });
}
function oppDay(S: GameState, news: Said[]) {
  S.opps = (S.opps || []).filter(o => o.exp > S.day);
  // Tips nobody came to hear lapse quietly.
  S.tipsHeld = (S.tipsHeld || []).filter(h => {
    if (h.by > S.day && present(S, h.who)) return true;
    (S.oppLast = S.oppLast || {})[h.k] = S.day;
    return false;
  });
  // More people who know you well means more chances come your way.
  const met = Object.values(S.npc).filter(x => x.met).length,
    close = OPPS.map(o => o.who).filter(
      (w, i, a) => a.indexOf(w) === i && present(S, w) && S.npc[w].met && closeness(S, w) >= T.jobs.tipTextCloseness
    ).length;
  const n =
    Math.min(
      tipRoom(S, S.day + 1) - S.tipsHeld.length,
      T.jobs.tipsMax,
      1 +
        (keys(NPCS).filter(id => aw(S, id) >= 2).length >= 4 ? 1 : 0) +
        (met >= 8 && chance(S, 'tips', 0.5) ? 1 : 0) +
        Math.floor(close / T.jobs.closePerTip)
    ) -
    S.opps.length -
    S.tipsHeld.length;
  // Only people who know you pass you tips, and only for places you can find.
  const pool = OPPS.filter(
    o =>
      S.seen.includes(o.loc) &&
      present(S, o.who) &&
      !isOut(S, N(S, o.who)) &&
      S.npc[o.who].met &&
      tipFree(S, o.k) &&
      !S.tipsHeld!.some(h => h.who === o.who)
  );
  for (let i = 0; i < n && pool.length; i++) {
    // people who know you better are likelier to think of you
    const wts = pool.map(o => 1 + closeness(S, o.who) * T.jobs.tipCloseWeight);
    let x = rnd(S, 'tips') * wts.reduce((a, b) => a + b, 0),
      j = 0;
    while (j < pool.length - 1 && (x -= wts[j]) > 0) j++;
    const o = pool.splice(j, 1)[0];
    // one tip per person at a time: drop their other chances from tonight's pool
    for (let q = pool.length - 1; q >= 0; q--) if (pool[q].who === o.who) pool.splice(q, 1);
    if (phoneOn(S) && closeness(S, o.who) >= T.jobs.tipTextCloseness) {
      const e = openTip(S, o, S.day + 1);
      news.push([short(o.who), tipSaid(S, o, S.day + 1, e), { direct: 1, w: 3, channel: 'text', until: S.day + 1 }]);
    } else {
      S.tipsHeld.push({ k: o.k, who: o.who, by: S.day + T.jobs.tipWait });
      news.push([
        short(o.who),
        { k: 'askingAfter', who: o.who, at: locOf(S, o.who) },
        { direct: 1, w: 2, channel: 'line', until: S.day + 1 }
      ]);
    }
  }
}

// Goods promised to a buyer: worth the agreed price to them until the deadline, and a grudge if it slips.
// Goods stolen to order for this buyer, still in time: they carry the agreed price.
const forBuyer = (S: GameState, g: Good, who: NpcId) => g.for === who && g.pay && S.day <= g.by!;
const forBernie = (S: GameState, g: Good) => forBuyer(S, g, 'bernie');
// Selling goods promised to one buyer to someone else: the one you promised remembers.
function soldOrderElsewhere(S: GameState, sold: Good[], buyer: NpcId | PlaceId) {
  (sold || S.goods).forEach(g => {
    if (g.for && g.for !== buyer && forBuyer(S, g, g.for)) {
      remember(S, g.for, 'sold-my-buyers-goods-somewhere', 2, 'talk', { t: -2 });
      g.by = -1;
    }
  });
}
function ordersDay(S: GameState, news: Said[]) {
  // Bernie's order ends: his buyer waits a week for something not yet stolen, then goes elsewhere. (It used to wait
  // for ever, and block any new order.) Older saves' orders get a week from now.
  if (S.order && !S.order.got) {
    if (S.order.until == null) S.order.until = S.day + T.jobs.orderDays;
    else if (S.day >= S.order.until) {
      news.push(['Bernie', { k: 'orderLapsed', item: S.order.item }, { must: 1 }]);
      S.order = null;
      S.flags.orderNext = S.day + 1;
    }
  }
  [S.goods, S.hs.goods, S.stash.goods].forEach(l =>
    l.forEach(g => {
      if (g.for && g.by! >= 0 && g.by! < S.day) {
        g.by = -1;
        remember(S, g.for, 'let-my-buyer-down', 2, 'talk', { t: -1.5, r: -0.5 });
        news.push([short(g.for), "My buyer's gone elsewhere. Don't promise me things you can't do.", { must: 1 }]);
      }
    })
  );
}

// Every tip says where to go and for how long, so the player never has to hunt for it.
// What someone tells you is one spoken line with everything you need in it: what, where, and how long you've got.
// The place is added in their words unless they've already named it; the deadline is said as time left, not a day number.
const GENERIC = new Set([
  'the',
  'your',
  'old',
  'a',
  'of',
  'and',
  '&',
  'park',
  'street',
  'estate',
  'station',
  'market',
  'yard',
  'club',
  'room',
  'shop',
  'car',
  'co',
  'gold',
  'in'
]);
const PROPER = new Set([
  'Kilnfield',
  'Saltwharf',
  'Ferndale',
  'Harrowgate',
  'Hollins',
  'Ashby',
  'Eastmarsh',
  'Salt',
  'Thamesford',
  'Quayside',
  'Harrow',
  'Big',
  'Sunday',
  'Tilley',
  'University'
]);
function placeSaid(loc: PlaceId, text: string) {
  const l = LOCS[loc],
    low = (text || '').toLowerCase(),
    name = l.n;
  const words = name
    .toLowerCase()
    .replace(/[^a-z' ]/g, ' ')
    .split(/\s+/)
    .filter(w => w && !GENERIC.has(w));
  // Already said: the full name, or any distinctive word of it ("the golf club", "at the Vine", "the dock gate").
  if (low.includes(name.toLowerCase()) || words.some(w => new RegExp('\\b' + w + '\\b').test(low))) return '';
  // "the dock gate", "the ferry pier": a name made of everyday words reads as a thing, not a proper name.
  const plain = /^[A-Z][a-z]+( [a-z]+)+$/.test(name) && !PROPER.has(name.split(' ')[0]);
  let n = /^The /.test(name) ? name.replace(/^The /, 'the ') : plain ? 'the ' + name.toLowerCase() : name;
  if (/(street|estate)$/i.test(name) && !/^the /.test(n)) n = 'the ' + n;
  const pre = /(street|estate)$/i.test(name) ? 'on' : 'at',
    bn = l.b && l.b !== 'kf' ? BORO_N[l.b] : '',
    far = bn && !name.includes(bn) ? ` in ${bn}` : '';
  return `It's ${pre} ${n}${far}.`;
}
const timeSaid = (S: GameState, exp: number, from?: number) => {
  const n = exp - (from || S.day);
  return n <= 0
    ? 'Has to be today.'
    : n === 1
      ? "You've got till tomorrow."
      : `You've got ${['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'][n] || n} days.`;
};
// Words that already say when: then the deadline isn't said twice.
const SAYS_WHEN =
  /\b(tonight|today|tomorrow|this week|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|the \d+(st|nd|rd|th)|by nine|by ten|fortnight|every night|most mornings)\b/i;
// from: the day it's heard (a text sent overnight is read tomorrow); exp: when it closes, if already open.
const tipSaid = (S: GameState, o: Opp, from?: number, exp0?: number) => {
  const exp: number = exp0 || S.day + tipOpenFor(o);
  // o is the tip as written (OPPS): the money is said with the same bonus openTip fixes on the open tip
  const w = fillDays(S, withBonus(S, o).tip, { until: exp, back: o.fund ? S.day + o.fund.days : null }, from);
  return [w, placeSaid(o.loc, w), SAYS_WHEN.test(w) ? '' : timeSaid(S, exp, from)].filter(Boolean).join(' ');
};
const tipWhere = (o: Opp, exp: number) =>
  `${o.l} at ${LOCS[o.loc].n}${LOCS[o.loc].b && LOCS[o.loc].b !== 'kf' ? `, ${BORO_N[LOCS[o.loc].b!]}` : ''}. Until ${dateShort(exp)}.`;

// A tip can come round again only once it's fully over (offer gone, any money back)
// and T.jobs.tipGap days have passed since. S.oppLast[k] = the day it last ended.
function tipFree(S: GameState, k: string) {
  if (S.opps!.some(x => x.k === k)) return false;
  if ((S.tipsHeld || []).some(h => h.k === k)) return false;
  if ((S.payouts || []).some(p => p.k === k)) return false;
  const last = (S.oppLast || {})[k];
  return last == null || S.day - last >= T.jobs.tipGap;
}

// The tip is live from the moment you hear it.
// How long a tip stays open: its own window if the words say so ("tonight", "by tomorrow"), otherwise the usual.
const tipOpenFor = (o: Opp) => (o.open != null ? o.open : T.jobs.tipOpen);
// from: the day you hear it. A tip texted overnight is open from tomorrow, so a "tonight" tip isn't over before it arrives.
// Tips build up: none on your first day, one a day for the next couple, then more as the days go by, up to the
// daily most. Counted by the day you hear them, however they reach you.
const tipsAllowed = (d: number) =>
  d <= 1 ? 0 : Math.min(T.jobs.tipsDaily, 1 + Math.floor((d - 2) / T.jobs.tipRampDays));
const tipRoom = (S: GameState, d: number) => tipsAllowed(d) - ((S.tipsOn || {})[d] || 0);
function noteTip(S: GameState, d: number) {
  S.tipsOn = S.tipsOn || {};
  S.tipsOn[d] = (S.tipsOn[d] || 0) + 1;
  Object.keys(S.tipsOn).forEach(k => {
    if (+k < S.day - 7) delete S.tipsOn![k];
  });
}
// A closer friend's tip pays better. The bonus is fixed when you're told, and the words say it: Ricky's "£80, no
// questions" used to pay £86, worked out again at the end from how close you were by then.
function withBonus(S: GameState, o: Opp): Opp {
  const b = tipBonus(S, o.who),
    up = (v?: number) => (v ? Math.round(v * b) : v),
    t = o.cash ? o.tip.replace(`£${o.cash}`, `£${up(o.cash)}`) : o.tip;
  return { ...o, tip: t, cash: up(o.cash), lo: up(o.lo), hi: up(o.hi) };
}
function openTip(S: GameState, o: Opp, from?: number) {
  noteTip(S, from || S.day);
  const e = (from || S.day) + tipOpenFor(o);
  o = withBonus(S, o);
  S.opps!.push({ ...o, exp: e });
  (S.oppLast = S.oppLast || {})[o.k] = e;
  return e;
}
// Going somewhere: anyone there holding a tip for you tells you it.
function visit(S: GameState, loc: PlaceId) {
  bumpInto(S, loc);
  const here = (S.tipsHeld || [])
    .filter(h => locOf(S, h.who) === loc && present(S, h.who))
    .slice(0, Math.max(0, tipRoom(S, S.day)));
  if (!here.length) return;
  S.tipsHeld = S.tipsHeld!.filter(h => !here.includes(h));
  here.forEach(h => {
    const o = OPPS.find(x => x.k === h.k);
    if (!o) return;
    openTip(S, o);
    N(S, h.who).met = true;
    const n0 = S.today.length;
    log(S, { k: 'tip', who: h.who, said: tipSaid(S, o) }, 'tip');
    tagTip(S, n0, o, 'heard');
  });
}

// Asking someone what they've heard: they may have something for you there and then.
function askTip(S: GameState, id: NpcId) {
  const mine = OPPS.filter(o => o.who === id && S.seen.includes(o.loc) && tipFree(S, o.k));
  if (!mine.length || tipRoom(S, S.day) <= 0 || !chance(S, 'tips', T.jobs.tipOnAsk)) return;
  const o = pick(S, 'tips', mine);
  openTip(S, o);
  const n0 = S.today.length;
  log(S, { k: 'tip', who: id, said: tipSaid(S, o) }, 'tip');
  tagTip(S, n0, o, 'heard');
}

// Bumping into someone who knows you: now and then they've got something for you.
// Decided once per person per day from a hash, so tapping around neither farms tips nor uses up the world's dice.
const dayRoll = (S: GameState, id: string) => {
  let h = (S.seed0 || 0) ^ (S.day * 2654435761);
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return ((h >>> 0) % 10000) / 10000;
};
function bumpInto(S: GameState, loc: PlaceId) {
  const seen = S.bumped && S.bumped.d === S.day ? S.bumped : (S.bumped = { d: S.day, ids: [] });
  keys(NPCS)
    .filter(
      id =>
        locOf(S, id) === loc &&
        present(S, id) &&
        S.npc[id].met &&
        regard(S, id) >= T.jobs.bumpRegard &&
        !seen.ids.includes(id) &&
        !(S.tipsHeld || []).some(h => h.who === id)
    )
    .forEach(id => {
      seen.ids.push(id);
      if (
        S.opps!.length + (S.tipsHeld || []).length >= T.jobs.tipsMax ||
        tipRoom(S, S.day) <= 0 ||
        dayRoll(S, id) >= T.jobs.tipOnBump
      )
        return;
      const mine = OPPS.filter(o => o.who === id && S.seen.includes(o.loc) && tipFree(S, o.k));
      if (!mine.length) return;
      const o = mine[Math.floor(dayRoll(S, id + '#') * mine.length)];
      openTip(S, o);
      const n0 = S.today.length;
      log(S, { k: 'tip', who: id, said: tipSaid(S, o) }, 'tip');
      tagTip(S, n0, o, 'heard');
    });
}

// Someone who knows you well puts you onto the better end of a job.
const tipBonus = (S: GameState, who: NpcId) => 1 + Math.min(T.jobs.tipBonusMax, closeness(S, who) * T.jobs.tipBonusPer);

// Mark the day's lines that belong to a tip, so the night report can tell its story in one line.
function tagTip(S: GameState, n0: number, o: Opp, part: string) {
  S.today.slice(n0).forEach(l => {
    l.tip = o.k;
    l.part = part;
    l.who = o.who;
    l.what = o.l;
  });
}
// The night report and History: a tip you heard and followed up the same day becomes one line,
// "★ Ricky's tip, collect a bag from left luggage: It came off. £80." Tips you didn't act on stay as they were.
function foldTips(lines: LogLine[]) {
  const done: Record<string, LogLine[]> = {};
  lines.forEach((l: LogLine) => {
    if (l.tip && l.part === 'done') (done[l.tip] = done[l.tip] || []).push(l);
  });
  // A tip you've only heard so far is still one line: who told you, and where and until when.
  const heard: Record<string, LogLine[]> = {};
  lines.forEach((l: LogLine) => {
    if (l.tip && l.part === 'heard' && !done[l.tip]) (heard[l.tip] = heard[l.tip] || []).push(l);
  });
  const out: LogLine[] = [];
  lines.forEach((l: LogLine) => {
    if (l.tip && heard[l.tip]) {
      const hs = heard[l.tip];
      if (hs[0] === l) {
        const one: LogLine = { ...l, f: { k: 'tipHeard', parts: hs } };
        delete one.vq; // each part keeps its own voice
        delete one.t;
        out.push(one);
      }
      return;
    }
    if (!l.tip || !done[l.tip]) {
      out.push(l);
      return;
    }
    if (l.part === 'heard') return;
    const ds = done[l.tip];
    if (ds[0] !== l) return;
    const c = ds.some(x => x.c === 'bad') ? 'bad' : ds.some(x => x.c === 'good') ? 'good' : '';
    out.push({ f: { k: 'tipDone', who: l.who!, what: l.what!, parts: ds }, c });
  });
  return out;
}
export {
  oppJob,
  oppGame,
  oppActs,
  oppDay,
  forBuyer,
  forBernie,
  soldOrderElsewhere,
  ordersDay,
  GENERIC,
  PROPER,
  placeSaid,
  timeSaid,
  SAYS_WHEN,
  tipSaid,
  tipWhere,
  tipFree,
  tipOpenFor,
  tipsAllowed,
  tipRoom,
  noteTip,
  openTip,
  visit,
  askTip,
  dayRoll,
  bumpInto,
  tipBonus,
  tagTip,
  foldTips
};
