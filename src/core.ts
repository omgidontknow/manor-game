// Hooks the interface fills in. The rules call these; they never touch the screen themselves.
import { T } from './tuning.ts';
import {
  money,
  CAL_START,
  DAYN,
  MONN,
  dateOf,
  dateShort,
  dateLong,
  weekdayOf,
  ordinal,
  daysAgo,
  heldSince
} from './words.ts';
import { LOCS } from './content/places.ts';
import { FACTS } from './content/facts.ts';
import { byName, keys, regard } from './state.ts';
import { initNpc } from './sim/people.ts';
import { initAr } from './sim/arches.ts';
import { knowAddress } from './sim/home.ts';
import { itemOf } from './sim/verbs.ts';
import { noticeLead } from './sim/kostas.ts';
import type { Dice, GameState, Good, LogLine, Memory, NpcId, PlaceId, Words } from './types.ts';
import type { Happened, Glut } from './happened.ts';

const ARREST_AT = T.police.arrestAt,
  WARN_AT = T.police.warnAt;

const KEY = 'manor-phase0-v1';
const fresh = (seed: number) => ({
  day: 1,
  slot: 0,
  cash: T.money.startCash,
  debt: 0,
  loc: 'flat',
  sel: 'flat',
  goods: [],
  order: null,
  seed, // the screen picks a new game's seed: the rules never read the clock
  seed0: seed,
  dice: newDice(seed),
  today: [],
  start: T.money.startCash,
  earned: 0,
  spent: 0,
  sold: 0,
  report: null,
  area: {},
  facts: {},
  hist: [],
  skill: {},
  sales: [],
  low: false,
  debug: false,
  v: 3,
  npc: initNpc(),
  rep: 0,
  flags: {},
  person: null,
  ...DEFCOPY(),
  firms: { arches: initAr() }
});
const DEF = {
  mapStyle: 'day',
  voices: true,
  seen: null,
  vb: null,
  zoomIn: false,
  pan: null,
  stash: { goods: [], supply: 0 },
  fit: 0,
  fakeId: 0,
  gate: 0,
  lockup: 0,
  event: null,
  clean: 0,
  supply: 0,
  stage: 0,
  handset: 0,
  credit: 0,
  withToday: [],
  driver: 0,
  solicitor: 0,
  arrears: 0,
  locked: false,
  home: 'flat',
  hs: { goods: [], supply: 0 },
  addr: 0,
  payouts: []
};
const DEFCOPY = () => JSON.parse(JSON.stringify(DEF));
const migrate = (s: GameState) => {
  if (s.v === 1) {
    Object.assign(s, { v: 2, area: {}, facts: {}, hist: [], sales: [], low: false, debug: false });
    s.goods.forEach((g: Good) => (g.k = g.n === 'Phone' ? 'phone' : 'goods'));
  }
  if (s.v === 2) {
    Object.assign(s, { v: 3, npc: initNpc(), rep: 0, flags: {}, person: null });
  }
  const dc = DEFCOPY();
  for (const k in dc) if (byName(s)[k] === undefined) byName(s)[k] = byName(dc)[k]; // fields added since the save was made
  if (s.npc) {
    const f = initNpc();
    for (const id of keys(f)) if (!s.npc[id]) s.npc[id] = f[id];
  }
  if (s.clean) {
    s.cash += Math.round(s.clean);
    s.clean = 0;
  }
  if (s.npc)
    for (const id of keys(s.npc)) {
      const x = s.npc[id];
      x.mc = x.mc || 0;
      x.mem.forEach((m: Memory) => {
        if (m.k === undefined) {
          m.k = m.t!;
          delete m.t;
          x.mc = x.mc! + 1;
          m.id = x.mc;
          m.kind = /threat|lean|grass/i.test(m.k)
            ? 'threat'
            : /money|paid/i.test(m.k)
              ? 'money'
              : /help|ran|looked/i.test(m.k)
                ? 'favour'
                : 'talk';
          m.refs = [];
        }
      });
    }
  return s;
};
// The dice: one seeded stream per system, each made from the game's seed and the system's name. A roll in one
// system never moves another's dice, so adding a roll to the police changes nothing about which jobs come off
// (docs/foundations.md step 4). Words only choose which line is said: they never change what happens.
const DICE = ['police', 'people', 'jobs', 'firms', 'tips', 'events', 'words'] as const;
// The stream's starting point: the seed mixed with the name (FNV-1a), so each system's dice differ.
const diceStart = (seed: number, name: Dice) => {
  let h = (0x811c9dc5 ^ seed) | 0;
  for (const ch of name) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193);
  return h | 0;
};
const newDice = (seed: number) => Object.fromEntries(DICE.map(d => [d, diceStart(seed, d)])) as Record<Dice, number>;
// Mulberry32, one step of the named stream.
const rnd = (S: GameState, d: Dice) => {
  let t = (S.dice[d] = (S.dice[d] + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const between = (S: GameState, d: Dice, a: number, b: number) => Math.round(a + rnd(S, d) * (b - a));
const chance = (S: GameState, d: Dice, p: number) => rnd(S, d) < p;
const pick = <T>(S: GameState, d: Dice, a: readonly T[]): T => a[Math.floor(rnd(S, d) * a.length)];
// A coming day as people say it: "today", "tomorrow", "Friday" within the week, "the 21st" beyond.
// from: the day it's said, if not today (overnight news is heard tomorrow).
const dayAhead = (S: GameState, d: number, from?: number) => {
  const n = d - (from || S.day);
  return n <= 0 ? 'today' : n === 1 ? 'tomorrow' : n < 7 ? weekdayOf(d) : `the ${ordinal(dateOf(d).getUTCDate())}`;
};
// A past day as people say it: "earlier", "yesterday", "on Monday" this week, "last Monday", "a couple of weeks back",
// "earlier this month", "back in March". Vaguer the further back it is, the way people remember.
const dayAgo = (S: GameState, d: number) => daysAgo(S.day, d);
// Fill {dueDay}-style slots in what someone says with how they'd name the day.
const fillDays = (S: GameState, text: string, map: Record<string, number | null | undefined>, from?: number) =>
  text.replace(/\{(\w+)\}/g, (m, k: string) => (map[k] != null ? dayAhead(S, map[k], from) : m));
// The day's log records what happened, as data; the words are worked out when it's shown (src/tell.ts).
const log = (S: GameState, f: Happened, c?: string, sp?: NpcId | null) => {
  const e: LogLine = { f, c: c || '', id: (S.logN = (S.logN || 0) + 1), ...(sp ? { sp } : {}) };
  S.today.push(e);
  if ('said' in f && typeof f.said === 'string' && typeof noticeLead === 'function') noticeLead(S, f.said);
  return e;
};
// Things picked up by an action are tagged with the line that reported them, so a sale the same day can join that line.
function tagGot(S: GameState, g0: number, n0: number) {
  const e = S.today
    .slice(n0)
    .filter(x => x.c !== 'bad')
    .pop();
  if (e)
    S.goods.slice(g0).forEach(g => {
      if (!g.gotId) {
        g.gotId = e.id;
        g.gotDay = S.day;
      }
    });
}
// A sale of things you got today is one update with how you got them: "Got a phone. Bernie took the phone for £48."
function soldLog(S: GameState, sold: Good[], sale: Happened, c: string) {
  const es = sold.map(g => g.gotDay === S.day && S.today.find(x => x.id === g.gotId)).filter(Boolean) as LogLine[];
  if (!sold.length || es.length !== sold.length) return log(S, sale, c);
  const got = [...new Set(es)];
  S.today = S.today.filter(x => !got.includes(x));
  // "Got a phone. Bernie took it for £48."
  const e = log(S, { k: 'withGot', got, sale, it: sold.length === 1 ? itemOf(sold[0]) : null }, c);
  // A line that stands in for others keeps their tip, so the night report can still fold the tip in with it.
  const tipped = got.find(x => x.tip);
  if (tipped) Object.assign(e, { tip: tipped.tip, part: tipped.part, who: tipped.who, what: tipped.what });
  return e;
}
const reps = (S: GameState, id: string, loc: PlaceId) =>
  S.hist.filter(h => h.a === id && h.loc === loc && S.day - h.d < 7).length;
const strength = (S: GameState) => Object.values(S.facts).reduce((a, f) => a + f.w, 0);
const factText = (S: GameState, k: string): Words => S.facts[k].t || FACTS[k].t;
const soldRecently = (S: GameState, k: string) => S.sales.filter(x => x.k === k && !x.at && S.day - x.d < 7).length;
const bernieRate = (S: GameState, k: string) =>
  Math.max(0.4, 1 - 0.12 * soldRecently(S, k)) *
  (S.npc ? 1 + Math.max(-0.1, Math.min(0.1, regard(S, 'bernie') * 0.02)) : 1);
const bulk = (n: number) => Math.max(0.75, 1 - 0.05 * (n - 1));
// A buyer's grumble about the market, when Bernie's had too much of something lately.
const glut = (S: GameState): Glut =>
  bernieRate(S, 'phone') < 0.7 ? 'phone' : bernieRate(S, 'goods') < 0.7 ? 'goods' : null;

// scale: how much this piece of evidence counts (petty jobs' evidence counts for less).
// Your look, as a description gives it. Changing your look moves you on to the next: a description the police take
// afterwards is of the new one, not the grey hoodie you binned (Webb used to put the hoodie to you after). [INVENTED]
const LOOKS = ['grey hoodie', 'black puffer jacket', 'navy tracksuit top', 'dark cap and a green jacket'];
const lookNow = (S: GameState) => LOOKS[(S.flags.looks || 0) % LOOKS.length];
const lookBefore = (S: GameState) => LOOKS[((((S.flags.looks || 0) - 1) % LOOKS.length) + LOOKS.length) % LOOKS.length];
function addFact(S: GameState, k: string, known?: boolean, text?: Words, scale = 1) {
  if (!text && FACTS[k] && FACTS[k].look && S.flags.looks) text = FACTS[k].t.replace(LOOKS[0], lookNow(S));
  const f = S.facts[k];
  if (/^(grass|named)-/.test(k) && !f) knowAddress(S, 2);
  if (f) {
    f.w += scale;
    f.last = S.day;
    if (known) f.known = true;
  } else
    S.facts[k] = { w: (FACTS[k] ? FACTS[k].w : 3) * scale, known: !!known, day: S.day, ...(text ? { t: text } : {}) };
}
// Roughly how long the police have had a fact, counted from the last time it was added to.
const factSince = (S: GameState, k: string) => {
  const f = S.facts[k];
  return f && f.day != null ? heldSince(S.day, f.last ?? f.day) : undefined;
};
const boroOfLoc = (loc: PlaceId) => (LOCS[loc] && LOCS[loc].b) || 'kf';
// Heat is where you've been seen: police come where it's high. (Overall and per-borough attention were kept
// too, but nothing ever read them; they went in step 5.)
function heat(S: GameState, loc: PlaceId, amount: number) {
  S.area[loc] = Math.min(20, (S.area[loc] || 0) + amount);
}
// All money in and out goes through these two, and is whole pounds when it lands: the game only ever shows whole
// pounds, and pay worked out as a share (×0.85 a repeat, a crew cut) used to leave pennies the player couldn't see.
// Each returns the pounds it actually moved.
function earn(S: GameState, v: number) {
  const p = Math.round(v);
  S.cash += p;
  S.earned += p;
  return p;
}
function spend(S: GameState, v: number) {
  const p = Math.round(v);
  S.cash -= p;
  S.spent += p;
  return p;
}
// A backstop at rent, for older saves that already hold pennies: that's all the game ever shows. Pay multipliers (×0.85 a repeat) left fractions, so £119.9999
// showed as £120 and came up short on £120 rent, leaving a "£0" debt that blocked moving and couldn't be paid off.
function wholePounds(S: GameState) {
  // the pennies rounded off or on go in the day's money table, so it still adds up
  const d = Math.round(S.cash) - S.cash;
  S.cash += d;
  if (d > 0) S.earned = (S.earned || 0) + d;
  else S.spent = (S.spent || 0) - d;
  S.debt = Math.round(S.debt || 0);
}
export {
  earn,
  spend,
  wholePounds,
  LOOKS,
  lookNow,
  lookBefore,
  factSince,
  ARREST_AT,
  WARN_AT,
  KEY,
  fresh,
  DEF,
  DEFCOPY,
  migrate,
  rnd,
  between,
  chance,
  pick,
  DICE,
  newDice,
  money,
  CAL_START,
  DAYN,
  MONN,
  dateOf,
  dateShort,
  dateLong,
  weekdayOf,
  ordinal,
  dayAhead,
  dayAgo,
  fillDays,
  log,
  tagGot,
  soldLog,
  reps,
  strength,
  factText,
  soldRecently,
  bernieRate,
  bulk,
  glut,
  addFact,
  boroOfLoc,
  heat
};
