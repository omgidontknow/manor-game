// Your own firm (content/rackets.js). S.own: {n, day, rackets:{racketId: crewId}, tax, taxDue, week, weekFrom}.
// You can found one, or take over an existing firm, first. Whichever comes first is the firm you run yourself;
// any firm you take after that, you install someone to run (decided 20 December).
import { T } from '../tuning.ts';
import { NPCS } from '../content/people.ts';
import { FIRMS } from '../content/world.ts';
import { RACKETS } from '../content/rackets.ts';
import { N, byName, isOut, keys, npc, regard, short } from '../state.ts';
import { between, chance, heat, log, money } from '../core.ts';
import { remember } from './memory.ts';
import { cornerOf, has } from './people.ts';
import { present, quitCrew, setRole } from './arches.ts';
import { firmIsYours } from './firm.ts';
import { addRepBorough } from './standing.ts';
import { installArches, isBoss } from './boss.ts';
import { NEEDS, VERBS, WORDS } from './verbs.ts';
import type { Action, BossId, FirmId, GameState, NpcId, PlaceId, Racket, RacketFirm, Said } from '../types.ts';

const ownsFirm = (S: GameState) => !!S.own;
// Saves from before rackets belonged to firms
function migrateRackets(s: GameState) {
  const old = s.own && byName(s.own);
  if (old && old.rackets) {
    s.rk = s.rk || {};
    for (const [k, id] of Object.entries(old.rackets)) s.rk[k] = { firm: 'own', worker: id as NpcId } as Racket; // no since: as it was
    delete old.rackets;
  }
}
const runsAFirm = (S: GameState) => ownsFirm(S) || isBoss(S);
// Rackets belong to a firm you control (decided 20 December): S.rk[k]={firm, worker}. A firm you run yourself (your own,
// or the Arches if you're its boss) has you choose who works each racket; a firm someone runs for you has its boss staff
// it with their own people, and they can turn a racket down if they've a strong reason. S.rkLost[k]=firm: a racket a
// firm took with it when it stopped answering to you.
const rkOf = (S: GameState, k: string) => (S.rk || {})[k];
const racketOf = (S: GameState, id: NpcId) => Object.keys(S.rk || {}).find(k => S.rk![k].worker === id);
const crewNow = (S: GameState) => keys(NPCS).filter(id => N(S, id).crew && present(S, id) && !isOut(S, N(S, id)));
// a racket you could start (you've got the contact and nobody else took it), or one that's already running
const racketsOpen = (S: GameState) =>
  Object.keys(RACKETS).filter(k => rkOf(S, k) || (!(S.rkLost || {})[k] && NEEDS[RACKETS[k].open](S)));
const firmLabel = (S: GameState, f: RacketFirm) => (f === 'own' ? S.own!.n : FIRMS[f].n);
// Firms you control, and how: direct (you choose the workers) or through their boss.
// Who staffs a firm's rackets: you (direct) or its boss.
interface Control {
  f: RacketFirm;
  direct: boolean;
  boss: BossId;
}
function firmsYouControl(S: GameState) {
  const out: Control[] = [];
  if (S.own) out.push({ f: 'own', direct: !S.own.runBy, boss: S.own.runBy || 'you' });
  if (isBoss(S)) out.push({ f: 'arches', direct: true, boss: 'you' });
  keys(S.firms).forEach(f => {
    if (firmIsYours(S, f) && S.firms[f].boss !== 'you' && S.firms[f].installed)
      out.push({ f, direct: false, boss: S.firms[f].boss! });
  });
  return out;
}
const directFirm = (S: GameState) => firmsYouControl(S).find(c => c.direct);
const controls = (S: GameState, f: RacketFirm) => firmsYouControl(S).find(c => c.f === f);
// A strong reason to turn a racket down, in the boss's words; or null.
function refusal(S: GameState, b: NpcId, f: RacketFirm, k: string) {
  const R = RACKETS[k],
    held = Object.values(S.rk || {}).filter(r => r.firm === f).length;
  if (regard(S, b) < 0) return 'Not while you treat me like this.';
  if (R.refuse && R.refuse[f]) return R.refuse[f];
  if (has(b, 'cautious') && R.heat >= 1.5 && !R.suits.includes(f))
    return "Too hot for us, and it's not what we do. Find someone else for that."; // hot work outside their line
  if (held >= 3) return "We've got enough on. Any more and something gets dropped.";
  return null;
}
// How well a racket suits the firm holding it: more money and less heat where it fits, the reverse where it doesn't.
const fit = (k: string, f: RacketFirm) => (f === 'own' ? 1 : RACKETS[k].suits.includes(f) ? 1.2 : 0.8);

// Putting crew on a racket and taking them off (a firm you run yourself), from its place or their card.
function putOnRacket(S: GameState, id: NpcId, k: string, f: RacketFirm) {
  const R = RACKETS[k],
    nm = short(id);
  return {
    l: `Put ${nm} on the ${R.n}`,
    h: `Uses an action. For ${firmLabel(S, f)}. ${R.h}`,
    ok: () => !isOut(S, N(S, id)),
    run: () => {
      (S.rk = S.rk || {})[k] = { firm: f, worker: id, since: S.day };
      remember(S, id, 'put-me-on-the-racket', 1, 'favour', { t: 0.5 });
      log(S, `${nm} is running the ${R.n} for ${firmLabel(S, f)} from tonight.`);
    }
  };
}
function takeOffRacket(S: GameState, id: NpcId, k: string) {
  return {
    l: `Take ${short(id)} off the ${RACKETS[k].n}`,
    h: 'Uses an action',
    run: () => {
      delete S.rk![k];
      log(S, `${short(id)} is off the ${RACKETS[k].n}.`);
    }
  };
}
// Handing a racket to a firm someone runs for you, and taking it back.
function giveRacket(S: GameState, k: string, c: Control) {
  const R = RACKETS[k],
    b = npc(c.boss),
    F = firmLabel(S, c.f);
  return {
    l: `Give the ${R.n} to ${F} (${short(b)})`,
    h: `Uses an action. ${short(b)} staffs it with their own people and takes a share. ${R.suits.includes(c.f) ? 'It suits them.' : "It isn't their kind of work."}`,
    run: () => {
      const no = refusal(S, b, c.f, k);
      if (no) {
        log(S, `${short(b)}: “${no}”`, 'bad');
        return;
      }
      (S.rk = S.rk || {})[k] = { firm: c.f, worker: null, since: S.day };
      remember(S, b, 'trusted-me-with-a-racket', 2, 'favour', { t: 1 });
      log(S, `${short(b)} takes the ${R.n} on for ${F}.`, 'good');
    }
  };
}
function takeRacketBack(S: GameState, k: string, c: Control) {
  const R = RACKETS[k];
  return {
    l: `Take the ${R.n} back from ${short(npc(c.boss))}`,
    h: "Uses an action. They'll remember it",
    run: () => {
      delete S.rk![k];
      remember(S, npc(c.boss), 'took-the-racket-back', 2, 'talk', { t: -2 });
      log(S, `${short(npc(c.boss))} hands the ${R.n} back without a word.`);
    }
  };
}
function racketActs(S: GameState, loc: PlaceId): Action[] {
  if (!S.own && loc === 'lockup' && NEEDS.foundReady(S))
    return [
      {
        l: 'Set up your own firm',
        h: isBoss(S)
          ? 'You run the Arches: one of the two will need someone in charge'
          : 'Your lock-up, your crew, the rackets you could run. Make it a firm',
        free: 1,
        run: () => {
          S.event = 'ownFirm';
        }
      }
    ];
  const ctl = firmsYouControl(S);
  if (!ctl.length) return [];
  const A: Action[] = [],
    d = directFirm(S),
    free = crewNow(S).filter(id => !racketOf(S, id) && !cornerOf(S, id));
  racketsOpen(S)
    .filter(k => RACKETS[k].where === loc)
    .forEach(k => {
      const r = rkOf(S, k);
      if (r) {
        const c = controls(S, r.firm);
        if (!c) {
          delete S.rk![k];
          return;
        }
        if (c.direct && r.worker) A.push(takeOffRacket(S, r.worker, k));
        else if (!c.direct) A.push(takeRacketBack(S, k, c));
        return;
      }
      if (d) {
        if (free.length) free.forEach(id => A.push(putOnRacket(S, id, k, d.f)));
        else
          A.push({
            l: `Nobody free for the ${RACKETS[k].n}`,
            h: 'All your crew are busy or away',
            ok: () => false,
            run: () => {}
          });
      }
      ctl.filter(c => !c.direct).forEach(c => A.push(giveRacket(S, k, c)));
    });
  return A;
}
function racketPersonActs(S: GameState, id: NpcId): Action[] {
  const d = directFirm(S);
  if (!d || !N(S, id).crew) return [];
  const on = racketOf(S, id);
  if (on) return [takeOffRacket(S, id, on)];
  if (cornerOf(S, id)) return [];
  return racketsOpen(S)
    .filter(k => !rkOf(S, k))
    .map(k => putOnRacket(S, id, k, d.f));
}

// Each night: every racket held by a firm you control does its work. Direct: your worker takes the crew cut and the
// heat. Through a boss: their people do it, the boss keeps a share, and the heat lands on the boss. A racket fits some
// firms better than others. Weekly: one line for all your rackets. Plus your own firm's dues to the Arches.
function racketDay(S: GameState, news: Said[]) {
  S.rk = S.rk || {};
  let made = 0;
  const notes: string[] = [];
  for (const [k, r] of Object.entries(S.rk)) {
    const R = RACKETS[k],
      c = controls(S, r.firm);
    if (!c) {
      delete S.rk![k];
      continue;
    }
    const id = r.worker || c.boss;
    if (id === 'you') {
      delete S.rk![k];
      continue;
    }
    const x = N(S, id);
    if (r.worker && (!x.crew || !present(S, id))) {
      delete S.rk![k];
      continue;
    }
    if (isOut(S, x)) continue;
    const m = fit(k, r.firm);
    let v = 0;
    if (R.kind === 'sellSupply') {
      const n = Math.min(S.supply, between(S, 'firms', ...R.per));
      if (!n) {
        notes.push(`Nothing to sell on the ${R.n}.`);
        continue;
      }
      for (let i = 0; i < n; i++) v += between(S, 'firms', ...R.price);
      S.supply -= n;
    } else if (R.kind === 'sellStash') {
      const g = S.stash.goods.filter(g => g.k !== 'car').slice(0, between(S, 'firms', ...R.per));
      if (!g.length) continue;
      g.forEach(it => {
        v += Math.round((it.v || 40) * R.mark);
        S.stash.goods.splice(S.stash.goods.indexOf(it), 1);
      });
    } else if (R.kind === 'job') {
      if (!chance(S, 'firms', R.p)) continue;
      v = between(S, 'firms', ...R.cash);
    } else if (R.kind === 'supply') {
      if ((S.day - (r.since || 0)) % R.every !== 0) continue;
      if (S.cash < R.cost) {
        notes.push(`No money for the ${R.n} this week.`);
        continue;
      }
      const q = Math.round(R.qty * m);
      S.cash -= R.cost;
      S.spent += R.cost;
      S.supply += q;
      notes.push(`The ${R.n} brought back ${q} deals.`);
    }
    if (v) {
      const mine = Math.round(v * m * T.jobs.crewShare * (r.worker ? 1 : 1 - T.firms.managerShare));
      S.cash += mine;
      S.earned += mine;
      made += mine;
    }
    const hm = m > 1 ? 0.7 : m < 1 ? 1.3 : 1;
    x.h = (x.h || 0) + R.crewHeat * hm;
    heat(S, R.where, R.heat * hm);
    if (r.worker && chance(S, 'police', Math.min(0.2, x.h * 0.015))) {
      x.out = S.day + 3;
      x.h = 0;
      notes.push(`${short(id)} was lifted working the ${R.n}. Out for three days.`);
    }
  }
  S.rkWeek = (S.rkWeek || 0) + made;
  notes.forEach(t => news.push(['', t, { must: 1, channel: 'line' }]));
  if (S.day % 7 === 0 && S.rkWeek) {
    news.push(['', `Your rackets made you ${money(S.rkWeek)} this week.`, { must: 1, channel: 'line' }]);
    S.rkWeek = 0;
  }
  const O = S.own;
  if (O && O.runBy && !ownManagerDay(S, news)) return;
  if (O && O.tax && S.day >= O.taxDue! && !isBoss(S) && !firmIsYours(S, 'arches') && present(S, S.ar.boss)) {
    if (S.cash >= O.tax) {
      S.cash -= O.tax;
      S.spent += O.tax;
      O.taxDue! += 7;
    } else {
      O.tax = 0;
      S.ar.war = true;
      remember(S, npc(S.ar.boss), 'wouldnt-pay-to-operate', 3, 'threat', { t: -2 });
      news.push(['', "You missed the Arches' money. They're coming for you.", { must: 1, channel: 'line' }]);
    }
  }
}
// A firm that stops answering to you takes the rackets it held with it.
function firmTakesRackets(S: GameState, f: RacketFirm) {
  Object.keys(S.rk || {}).forEach(k => {
    if (S.rk![k].firm === f) {
      delete S.rk![k];
      (S.rkLost = S.rkLost || {})[k] = f;
    }
  });
}

// Your own firm, run by someone you put in charge: the same loyalty rules as any installed boss (sim/novaks.js):
// neglect if you never go round, two warnings before they turn, and if they turn the firm is theirs, not yours.
// Returns false if the firm has gone.
function ownManagerDay(S: GameState, news: Said[]) {
  const O = S.own!, // only called while someone runs it
    b = O.runBy!,
    P = T.firms;
  if (!present(S, b) || isOut(S, N(S, b))) {
    if (!present(S, b)) {
      news.push([
        '',
        `With ${short(b)} gone, ${O.n} has nobody running it. It's yours to run again.`,
        { must: 1, channel: 'line' }
      ]);
      O.runBy = null;
      Object.keys(S.rk || {}).forEach(k => {
        if (S.rk![k].firm === 'own') delete S.rk![k];
      });
    }
    return true;
  }
  const g = regard(S, b);
  if (S.day - (O.seen || S.day) >= P.neglectDays && (S.day - (O.seen || 0)) % 7 === 0)
    remember(S, b, 'left-me-to-it', 1, 'talk', { t: -0.7 });
  if (g <= P.warnBelow && S.day >= (O.warnedOn || 0) + 5) {
    O.warned = (O.warned || 0) + 1;
    O.warnedOn = S.day;
    news.push([
      '',
      O.warned === 1
        ? `Word is ${short(b)} has been running ${O.n} like it's his own.`
        : `${short(b)} has stopped picking up when you ring.`,
      { must: 1, channel: 'line' }
    ]);
  }
  if (g <= P.turnBelow && (O.warned || 0) >= 2 && (has(b, 'ambitious') || has(b, 'greedy') || g <= P.turnBelow - 2)) {
    remember(S, b, 'stopped-answering-to-you', 4, 'threat', { t: -2 });
    news.push([
      '',
      `${short(b)} has taken ${O.n} for himself, rackets and all. It doesn't answer to you any more.`,
      { must: 1, channel: 'line' }
    ]);
    firmTakesRackets(S, 'own');
    S.own = null;
    return false;
  }
  return true;
}
// What this module adds to the shared tables. sim/init.js runs it once all content has loaded.
function initOwn() {
  Object.assign(NEEDS, {
    hasPhoneLine: (S: GameState) => !!S.line,
    fencedEnough: (S: GameState) => (S.soldEver || 0) + (S.sold || 0) >= 15, // you've sold enough hooky goods to know the trade
    gazDeals: (S: GameState) => !!S.flags.carDeal || (!!N(S, 'gaz').met && regard(S, 'gaz') >= 2),
    knowsAvenues: (S: GameState) => S.seen.includes('avenues') && !!N(S, 'anjali').met,
    knowsSteve: (S: GameState) => !!N(S, 'steve').met && S.seen.includes('wholesale'),
    // founding: no firm yet, a base (the lock-up), someone in your crew, and at least two rackets you could run
    foundReady: (S: GameState) =>
      !ownsFirm(S) && S.lockup > S.day && crewNow(S).length >= (isBoss(S) ? 2 : 1) && racketsOpen(S).length >= 2, // running the Arches too: one more, to put in charge of one of them
    canFound: (S: GameState) => NEEDS.foundReady(S) && S.day - (S.flags.foundLater || -99) >= 7,
    bothFirms: (S: GameState) => !!S.own && isBoss(S) && !S.own.runBy,
    ownDaysAtLeast: (S: GameState, n: number) => !!S.own && S.day - S.own.day >= n
  });
  Object.assign(WORDS, { ownName: (S: GameState) => (S && S.own ? S.own.n : 'your firm') });
  Object.assign(VERBS, {
    found: (S: GameState, name: string) => {
      S.own = { n: name, day: S.day, tax: 0, runBy: null };
      addRepBorough(S, 2, 'kf');
      if (isBoss(S)) S.flags.ownSplit = 1;
      return `${name.charAt(0).toUpperCase() + name.slice(1)} it is.${isBoss(S) ? " You can't run this and the Arches both: one of them needs someone in charge." : " Put your crew on the rackets from the places they're run, or from their cards."}`;
    },
    // someone runs your own firm for you: they staff the rackets and take a share; their loyalty matters like any installed boss
    ownManager: (S: GameState, id: NpcId) => {
      const O = S.own!; // these events only run once the firm exists
      quitCrew(S, id);
      O.runBy = id;
      O.seen = S.day;
      S.flags.ownInstall = 0;
      remember(S, id, 'put-me-in-charge', 6, 'favour', { t: 3, r: 2 });
      setRole(S, id, `Runs ${O.n} for you`);
      return `${short(id)} runs ${O.n} for you now.`;
    },
    ownTax: (S: GameState, v: number) => {
      const O = S.own!;
      O.tax = v;
      O.taxDue = S.day + 7;
    },
    installArches: (S: GameState, id: NpcId) => installArches(S, id),
    ownPromise: (S: GameState) => {
      const b = npc(S.ar.boss);
      if (regard(S, b) >= 3) {
        remember(S, b, 'kept-off-our-corners', 2, 'favour', { t: 0.5 });
        return `${short(b)} takes your word. For now.`;
      }
      S.ar.war = true;
      remember(S, b, 'set-up-on-our-patch', 4, 'threat', { t: -3 });
      return `${short(b)} doesn't know you well enough to take your word. The Arches will come for you.`;
    }
  });
}
export {
  ownsFirm,
  migrateRackets,
  runsAFirm,
  rkOf,
  racketOf,
  crewNow,
  racketsOpen,
  firmLabel,
  firmsYouControl,
  directFirm,
  controls,
  refusal,
  fit,
  putOnRacket,
  takeOffRacket,
  giveRacket,
  takeRacketBack,
  racketActs,
  racketPersonActs,
  racketDay,
  firmTakesRackets,
  ownManagerDay,
  initOwn
};
