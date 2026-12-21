import type { GameState } from '../types.ts';
import { T } from '../tuning.ts';
import { LOCS } from '../content/places.ts';
import { NPCS } from '../content/people.ts';
import { COPHE } from '../content/world.ts';
import { REPEATS } from '../content/jobs.ts';
import { NO_BUYER, SELL_TO } from '../content/boroughs.ts';
import { N, regard, short } from '../state.ts';
import { addFact, between, chance, dateShort, heat, log, money, pick, reps, weekdayOf } from '../core.ts';
import { fam, knowFace, officerFor, searchChance } from './police.ts';
import { remember } from './memory.ts';
import { present } from './arches.ts';
import { addRep } from './standing.ts';
import { isBoss } from './boss.ts';
import { knowAddress } from './home.ts';
import type { Job, NpcId } from '../types.ts';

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
  const cop = officerFor(S, loc);
  if (!cid && !drv && cop && chance(S, 'police', searchChance(S, loc))) {
    const cn = NPCS[cop].n,
      she = COPHE[cop] || 'they';
    if (cop === 'barlow' && s.gate > s.day) {
      log(S, 'Sgt Barlow looks straight through you. Money well spent.');
    } else if (s.goods.length || s.supply) {
      const k = s.goods.length,
        d = s.supply,
        what = [k ? `${k} item${k > 1 ? 's' : ''}` : '', d ? `${d} deal${d > 1 ? 's' : ''}` : '']
          .filter(Boolean)
          .join(' and ');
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
      log(
        S,
        `On your way into ${LOCS[loc].n}, ${cn} stopped and searched you. ${she[0].toUpperCase() + she.slice(1)} took the ${what} you were carrying, and the job's off. ${fake ? "Your fake ID held: the name on the file isn't yours." : 'Your details are on file now.'}`,
        'bad',
        cop
      );
      return;
    } else {
      heat(S, loc, 1);
      N(S, cop).met = true;
      knowFace(S, cop, 1.5);
      remember(S, cop, 'searched-you-and-found-nothing', 1, 'talk', { t: -0.3 });
      log(
        S,
        `On your way into ${LOCS[loc].n}, ${cn} stopped and searched you. Nothing on you, so ${she} let you go after a good look at your face. The job's off: too many eyes on you here today.`,
        'bad',
        cop
      );
      return;
    }
  }
  if (c && chance(S, 'police', Math.min(T.jobs.crewArrestMax, (area + c.h) * T.jobs.crewArrestPer))) {
    c.out = s.day + 3;
    c.h = 0;
    remember(S, cid!, 'got-nicked-doing-a-job', 3, 'talk', { t: -1 });
    log(S, `${who} got lifted by the police at ${LOCS[loc].n}. They'll be out of action for three days.`, 'bad');
    if (regard(S, cid!) < 3 && chance(S, 'police', 0.6))
      addFact(S, `named-${cid}`, false, `${NPCS[cid!].n} named you in a police interview`);
    return;
  }
  // Repeating a job: what changes depends on the sort of work (REPEATS in content/jobs.js). Robbing the same place
  // makes it warier (worse odds, less taken); working for a firm makes the routine noticeable (more police attention
  // only); dealing to the same faces wears them out (lower prices); squeezing the same shops makes them resent you.
  const sort = REPEATS[j.sort || (j.deal ? 'deal' : 'theft')],
    wary = n ? ' ' + sort.say : '',
    hm = j.att * Math.pow(T.jobs.repeatHeat, Math.min(n, T.jobs.repeatHeatCap));
  const nOdds = sort.odds ? n : 0,
    nPay = sort.pay ? n : 0;
  if (c) {
    heat(S, loc, hm * 0.3);
    s.area[loc] = Math.min(20, area + hm);
    c.h += hm;
  } else heat(S, loc, hm);
  if (
    chance(
      S,
      'jobs',
      Math.min(
        0.95,
        Math.max(0.15, j.p - T.jobs.repeatOdds * nOdds) +
          (drv ? 0.15 : 0) +
          (j.busy && weekdayOf(S.day) === j.busy ? T.jobs.busyOdds : 0)
      )
    )
  ) {
    const busy = j.busy && weekdayOf(S.day) === j.busy,
      mult =
        (busy ? T.jobs.busyPay : 1) *
        Math.pow(T.jobs.repeatPay, Math.min(nPay, T.jobs.repeatPayCap)) *
        (cid ? T.jobs.crewShare : 1),
      cut = cid ? ' after their cut' : '';
    if (j.deal) {
      const u = Math.min(s.supply, between(S, 'jobs', 1, 2));
      s.supply -= u;
      const pr = j.price || [30, 40],
        v = u * between(S, 'jobs', pr[0], pr[1]) * mult;
      s.cash += v;
      s.earned += v;
      log(
        S,
        `${cid ? who + ' sold' : 'Sold'} ${u} deal${u > 1 ? 's' : ''} on the estate for ${money(v)}${cut}.${wary}`,
        'good'
      );
    } else if (j.deliver) {
      const d = j.deliver,
        g = { n: d.item, v: d.v, k: d.k || 'goods', for: d.to, pay: d.pay, by: s.day + d.days };
      s.goods.push(g);
      log(
        S,
        `Got the ${d.item.toLowerCase()}. ${short(d.to)} pays ${money(d.pay)} if you get ${d.item.endsWith('s') ? 'them' : 'it'} to him by ${dateShort(g.by)}.${wary}`,
        'good'
      );
    } else if (j.gotIt) {
      log(S, j.gotIt(S, cid) + wary, 'good');
    } // jobs whose prize isn't goods or cash, e.g. stealing to order
    else if (j.cash) {
      const v = j.cash * mult;
      s.cash += v;
      s.earned += v;
      log(S, (cid ? `${who} did the run. You get ${money(v)}${cut}.` : j.win!(S, v)) + wary, 'good');
    } else {
      // what's left: a job for goods, which names them and their value
      const v = between(S, 'jobs', j.lo!, j.hi!) * mult;
      s.goods.push({ n: j.item!, v, k: j.k! });
      log(
        S,
        `${cid ? who + ' got' : 'Got'} ${j.k === 'phone' ? 'a phone' : j.item!.toLowerCase()}. ${whereToSell(S, j.k!, v)}${cut}.${wary}`,
        'good'
      );
    }
    if (!cid) addRep(S, j.rep || 0.3);
    if (j.onWin) j.onWin(S, cid);
  } else {
    if (j.deal && s.supply > 0) s.supply--;
    log(S, cid ? `${who} came back empty-handed.${wary}` : j.fail + wary, 'bad');
  }
  if (chance(S, 'police', Math.min(0.8, j.ev * (cid ? 0.5 : 1) + T.jobs.repeatEvidence * n))) {
    addFact(S, pick(S, 'police', j.facts));
    if (!cid && cop) knowFace(S, cop, 1);
  }
  if (n >= 2)
    addFact(S, `pat-${j.id}-${loc}`, false, `Police have linked ${n + 1} ${j.noun} at ${LOCS[loc].n} this week`);
}

// "Bernie or Sharon should pay about £60", naming only buyers the player can find.
function whereToSell(S: GameState, k: string, v: number) {
  const b = (SELL_TO[k] || SELL_TO.goods).filter(([id, loc]) => S.seen.includes(loc) && present(S, id));
  if (!b.length) return NO_BUYER[k] || `Worth about ${money(v)}`;
  const full = b.filter(x => x[2] >= 0.9).map(x => short(x[0])),
    less = b.filter(x => x[2] < 0.9).map(x => short(x[0]));
  const names = full.length ? full : less;
  return `${names.length > 1 ? names.slice(0, -1).join(', ') + ' or ' + names.at(-1) : names[0]} should pay about ${money(v)}${full.length && less.length ? ` (${less.join(' or ')} a bit less)` : ''}`;
}
export { runJob, whereToSell };
