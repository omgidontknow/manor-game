import type { GameState } from '../types.ts';
import { T } from '../tuning.ts';
import { LOCS } from '../content/places.ts';
import { NPCS } from '../content/people.ts';
import { COPHE } from '../content/world.ts';
import { REPEATS, SKILL } from '../content/jobs.ts';
import { NO_BUYER, SELL_TO } from '../content/boroughs.ts';
import type { Buyers } from '../happened.ts';
import { N, regard, short } from '../state.ts';
import { addFact, between, chance, dateShort, heat, log, money, pick, reps, rnd, weekdayOf, earn } from '../core.ts';
import { fam, knowFace, officerFor, searchChance } from './police.ts';
import { remember } from './memory.ts';
import { present } from './arches.ts';
import { addRep } from './standing.ts';
import { isBoss } from './boss.ts';
import { knowAddress } from './home.ts';
import type { Job, NpcId, PlaceId } from '../types.ts';

// Attention in proportion to the crime. A job's att is what a typical haul of it draws. For a job that takes goods,
// part of that is the attempt (the offence itself: a shop, a person, a house) and the rest is what was taken, at
// T.jobs.poundsPerHeat a point: a failed or small job draws less, a big haul more. Evidence follows the same share.
const mid = (j: Pick<Job, 'lo' | 'hi'>) => ((j.lo || 0) + (j.hi || 0)) / 2;
const haulHeat = (v: number) => Math.min(T.jobs.haulHeatMax, v / T.jobs.poundsPerHeat);
const attemptHeat = (j: Pick<Job, 'att' | 'lo' | 'hi'>) =>
  j.hi ? Math.max(T.jobs.attemptHeatMin, j.att - haulHeat(mid(j))) : j.att;
// How much a job draws, typically: for the menu's word on the risk (menu.ts).
const jobRisk = (j: Pick<Job, 'att' | 'lo' | 'hi'>): 'low' | 'high' | undefined => {
  const t = attemptHeat(j) + (j.hi ? haulHeat(mid(j)) : 0);
  return t <= T.jobs.lowRisk ? 'low' : t >= T.jobs.highRisk ? 'high' : undefined;
};
// Practice: what sort of crime a job is, how far along you are at it, and what that does to your odds. Only jobs you
// do yourself count, and only for you: your crew's work is theirs.
const skillOf = (j: Pick<Job, 'id' | 'deal' | 'sort'>): string | undefined =>
  SKILL[j.id] ||
  (j.deal ? 'dealing' : j.sort === 'errand' ? 'running' : j.sort === 'squeeze' ? 'collecting' : undefined);
function skillStage(S: GameState, k: string) {
  const n = (S.skill || {})[k] || 0;
  return T.jobs.skillSteps.filter(s => n >= s).length;
}
const skillOdds = (S: GameState, k: string | undefined) => (k ? T.jobs.skillOdds[skillStage(S, k)] : 0);
// How much a day's work means to a crew member this week: 1 with no other days worked in the last week, falling
// evenly to 0 on the last day before they'd ask for a day off.
function workWorth(S: GameState, id: NpcId) {
  const days = new Set(N(S, id).jobs.filter(d => d < S.day && S.day - d < 7)).size;
  return Math.max(0, 1 - days / (T.crewWork.dayOffAfter - 1));
}
// What a job's pay is multiplied by: a busy day, the same place again (repeats pay less), a crew member's cut.
// One rule, read by the job when it pays and by its hint ("Bernie pays £15–40" when it would pay £13).
function payMult(S: GameState, j: Job, cid?: NpcId | null, n = reps(S, j.id, S.sel)) {
  const sort = REPEATS[j.sort || (j.deal ? 'deal' : 'theft')],
    nPay = sort.pay ? n : 0,
    busy = j.busy && weekdayOf(S.day) === j.busy;
  return (
    (busy ? T.jobs.busyPay : 1) *
    Math.pow(T.jobs.repeatPay, Math.min(nPay, T.jobs.repeatPayCap)) *
    (cid ? T.jobs.crewShare : 1)
  );
}
function runJob(S: GameState, j: Job, cid?: NpcId | null) {
  const s = S,
    loc = s.sel,
    n = reps(S, j.id, loc),
    area = s.area[loc] || 0,
    c = cid ? N(S, cid) : null, // the crew member doing it, if anyone
    who = cid ? short(cid) : '';
  s.hist.push({ a: j.id, loc, d: s.day, c: cid || null });
  if (!cid && isBoss(S) && !/^opp-/.test(j.id)) s.ar.street = s.day;
  const drv = !cid && s.driver === s.day;
  const cop = officerFor(S, loc),
    // already here earlier today (not "on your way into" a place you'd been all afternoon)
    there = s.hist.slice(0, -1).some(h => h.d === s.day && h.loc === loc && !h.c),
    filed = !!s.facts.caught; // they had your details already
  if (!cid && !drv && cop && chance(S, 'police', searchChance(S, loc))) {
    const cn = NPCS[cop].n,
      she = COPHE[cop] || 'they';
    if (cop === 'barlow' && s.gate > s.day) {
      log(S, { k: 'barlowBlind' });
    } else if (s.goods.length || s.supply) {
      const k = s.goods.length,
        d = s.supply,
        what = { items: k, deals: d };
      s.goods = [];
      s.supply = 0;
      const fake = s.fakeId > s.day;
      if (!fake) {
        addFact(S, 'caught', true);
        if (d) addFact(S, 'possession', true);
      }
      heat(S, loc, d ? 3 : 2);
      N(S, cop).met = true;
      knowFace(S, cop, 3);
      if (fam(S, cop) >= 6) knowAddress(S, 1);
      remember(S, cop, 'searched-and-found', 3, 'talk', { t: -1, r: -0.5 }, { a: { items: k, deals: d } });
      log(S, { k: 'searched', cop, at: loc, what, fake, there, filed }, 'bad', cop);
      s.hist.pop(); // stopped before it started: it doesn't count as a run ("Same run as last time" after a search)
      return;
    } else {
      heat(S, loc, 1);
      N(S, cop).met = true;
      knowFace(S, cop, 1.5);
      remember(S, cop, 'searched-you-and-found-nothing', 1, 'talk', { t: -0.3 });
      log(S, { k: 'searchedClean', cop, at: loc, there }, 'bad', cop);
      s.hist.pop();
      return;
    }
  }
  if (c && chance(S, 'police', Math.min(T.jobs.crewArrestMax, (area + c.h) * T.jobs.crewArrestPer))) {
    c.out = s.day + 3;
    c.h = 0;
    remember(S, cid!, 'got-nicked-doing-a-job', 3, 'talk', { t: -1 });
    log(S, { k: 'crewLifted', who: cid!, at: loc }, 'bad');
    if (regard(S, cid!) < 3 && chance(S, 'police', 0.6))
      addFact(S, `named-${cid}`, false, { k: 'namedFact', who: cid! });
    return;
  }
  // Repeating a job: what changes depends on the sort of work (REPEATS in content/jobs.js). Robbing the same place
  // makes it warier (worse odds, less taken); working for a firm makes the routine noticeable (more police attention
  // only); dealing to the same faces wears them out (lower prices); squeezing the same shops makes them resent you.
  const sort = REPEATS[j.sort || (j.deal ? 'deal' : 'theft')],
    wary = n ? ' ' + sort.say : '',
    rh = Math.pow(T.jobs.repeatHeat, Math.min(n, T.jobs.repeatHeatCap)),
    hm = attemptHeat(j) * rh;
  let drew = hm; // all the attention this job drew, for the evidence it leaves
  const draw = (x: number) => {
    drew += x;
    if (c) {
      heat(S, loc, x * 0.3);
      s.area[loc] = Math.min(20, (s.area[loc] || 0) + x);
      c.h += x;
    } else heat(S, loc, x);
  };
  const nOdds = sort.odds ? n : 0,
    sk = cid ? undefined : skillOf(j),
    practised = skillOdds(S, sk);
  if (sk) s.skill = { ...(s.skill || {}), [sk]: ((s.skill || {})[sk] || 0) + 1 }; // tried, whatever comes of it
  draw(hm);
  const odds = (k: number) =>
    Math.min(
      0.95,
      Math.max(0.15, j.p - T.jobs.repeatOdds * k + practised) +
        (drv ? 0.15 : 0) +
        (j.busy && weekdayOf(S.day) === j.busy ? T.jobs.busyOdds : 0)
    );
  // One roll. If it fails but would have won had you not been here so often, the repeats are why, and the
  // failure says so in place of its usual cause; otherwise it gives its usual cause alone. Never both.
  const roll = rnd(S, 'jobs'),
    byRepeat = roll >= odds(nOdds) && roll < odds(0);
  if (roll < odds(nOdds)) {
    const mult = payMult(S, j, cid, n),
      cut = cid ? ' after their cut' : '';
    if (j.deal) {
      const u = Math.min(s.supply, between(S, 'jobs', 1, 2));
      s.supply -= u;
      const pr = j.price || [30, 40],
        v = u * between(S, 'jobs', pr[0], pr[1]) * mult;
      earn(s, v);
      log(S, { k: 'dealt', by: cid || null, n: u, cash: v, wary }, 'good');
    } else if (j.deliver) {
      const d = j.deliver,
        g = { n: d.item, v: d.v, k: d.k || 'goods', for: d.to, pay: d.pay, by: s.day + d.days };
      s.goods.push(g);
      log(S, { k: 'deliver', item: d.item, to: d.to, pay: d.pay, by: g.by, wary }, 'good');
    } else if (j.gotIt) {
      // the words say what the win did ("good until {creditUntil}"), so the win happens first: the top-up card
      // used to report the old credit date while the status bar showed the new one
      if (j.onWin) j.onWin(S, cid);
      log(S, { k: 'job', t: j.gotIt(S, cid), wary }, 'good');
    } // jobs whose prize isn't goods or cash, e.g. stealing to order
    else if (j.cash) {
      const v = j.cash * mult;
      earn(s, v);
      log(S, cid ? { k: 'crewRun', by: cid, cash: v, wary } : { k: 'job', t: j.win!(S, v), wary }, 'good');
    } else {
      // what's left: a job for goods, which names them and their value
      const got = between(S, 'jobs', j.lo!, j.hi!),
        v = got * mult;
      draw(haulHeat(got) * rh);
      s.goods.push({ n: j.item!, v, k: j.k! });
      log(
        S,
        {
          k: 'gotGoods',
          by: cid || null,
          item: { n: j.item!, k: j.k! },
          buyers: buyersFor(S, j.k!),
          worth: v,
          noBuyer: NO_BUYER[j.k!] || null,
          wary
        },
        'good'
      );
    }
    if (!cid) addRep(S, j.rep || 0.3);
    // Crew value paid work you put their way, tapering as the week fills: the first day's work this week counts
    // in full, each further day less, the seventh nothing, which is when they'd ask for a day off. Past that, more
    // work counts against you (sim/people.ts npcDay). [INVENTED]
    else if (N(S, cid).tired == null) {
      const f = workWorth(S, cid);
      if (f > 0) remember(S, cid, 'gives-me-paid-work', 0.5 * f, 'work', { t: 0.2 * f });
    }
    if (j.onWin && !j.gotIt) j.onWin(S, cid);
  } else {
    if (j.deal && s.supply > 0) s.supply--;
    // A failure gives one cause: being here too often, when that's what tipped it, or the job's own.
    const why = byRepeat && sort.failSay ? sort.failSay : '';
    log(
      S,
      cid ? { k: 'emptyHanded', by: cid, wary: why && ' ' + why } : { k: 'job', t: why || j.fail!(S), wary: '' },
      'bad'
    );
  }
  // A job that drew less than usual leaves less behind; a bigger haul is no more likely to leave a print.
  const evShare = j.att > 0 ? Math.min(1, drew / (j.att * rh)) : 1;
  // Evidence points at whoever did the job. Your crew's evidence and patterns are on them: they're likelier to be
  // lifted, and it reaches your case only if they are, and they talk (above). [SIMPLIFIED]
  if (chance(S, 'police', Math.min(0.8, j.ev * evShare * (cid ? 0.5 : 1) + T.jobs.repeatEvidence * n))) {
    if (c) c.h += T.jobs.crewEvidenceHeat;
    else {
      // a job the menu calls "small enough that nobody chases it hard" leaves evidence that counts for less [INVENTED]
      addFact(S, pick(S, 'police', j.facts), false, undefined, jobRisk(j) === 'low' ? T.jobs.pettyEvidence : 1);
      if (cop) knowFace(S, cop, 1);
    }
  }
  if (n >= 2) {
    if (c) c.h += T.jobs.crewEvidenceHeat / 2;
    else linkJobs(S, j, loc, n + 1);
  }
}
// The police link the same job at the same place into one pattern. How much it weighs follows how hard they chase
// that kind of job; the words say how many jobs they've linked.
function linkJobs(S: GameState, j: Job, loc: PlaceId, n: number) {
  const k = `pat-${j.id}-${loc}`,
    w0 = Math.max(1, Math.min(3, Math.round(j.att))),
    step = T.jobs.patternStep * (jobRisk(j) === 'low' ? T.jobs.pettyEvidence : 1),
    f = S.facts[k],
    // the words count every linked job since the first, and say since when: "this week" was read out at an arrest
    // about jobs spread over a fortnight
    t = {
      k: 'patternFact' as const,
      n: f && f.t && typeof f.t === 'object' && 'n' in f.t ? (f.t.n as number) + 1 : n,
      noun: j.noun!,
      at: loc,
      since:
        f && f.t && typeof f.t === 'object' && 'since' in f.t
          ? (f.t.since as number)
          : Math.min(...S.hist.filter(h => h.a === j.id && h.loc === loc && S.day - h.d < 7).map(h => h.d), S.day)
    };
  if (!f) S.facts[k] = { w: w0, known: false, day: S.day, t };
  else Object.assign(f, { w: Math.min(w0 + T.jobs.patternCap, f.w + step), last: S.day, t });
}

// "Bernie or Sharon should pay about £60", naming only buyers the player can find.
// Who you know that would buy this kind of thing: the ones who'd pay full price, and the ones who'd pay a bit less.
function buyersFor(S: GameState, k: string): Buyers {
  const b = (SELL_TO[k] || SELL_TO.goods).filter(([id, loc]) => S.seen.includes(loc) && present(S, id));
  return { full: b.filter(x => x[2] >= 0.9).map(x => x[0]), less: b.filter(x => x[2] < 0.9).map(x => x[0]) };
}
export { runJob, payMult, workWorth, buyersFor, jobRisk, attemptHeat, haulHeat, skillOf, skillStage };
