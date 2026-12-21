import type { GameState } from '../types.ts';
// ---------- Standing: your name is local, and opinion of you is personal ----------
// Perception is personal and spreads through relationships.
// Each NPC has aw: how much they know of the player (0-10). People learn it firsthand (seeing, dealing with,
// being on the receiving end) and pass it on each night along friendships, rivalries and proximity.
// Police share familiarity with the player's face along their own network, strongest within a borough.
import { T } from '../tuning.ts';
import { NPCS, RELS } from '../content/people.ts';
import { BOROUGHS, COMMUNITIES, COPHE } from '../content/world.ts';
import { ACTS } from '../content/jobs.ts';
import { HOME_ACTS } from '../content/homes.ts';
import { N, keys, short } from '../state.ts';
import { boroOfLoc, chance, pick, rnd } from '../core.ts';
import { COMM_SHORT, aboutYou, commWord } from '../reveal.ts';
import { fam } from './police.ts';
import { cornerActs, locOf } from './people.ts';
import { present } from './arches.ts';
import { oppActs } from './tips.ts';
import { archesActs } from './boss.ts';
import { homeLoc, homeOffers } from './home.ts';
import { orderActs } from './verbs.ts';
import { racketActs } from './own.ts';
import { vanActs } from './kostas.ts';
import type { Action, BoroughId, BossId, FirmId, NpcId, NpcState, PlaceId, Said } from '../types.ts';

const aw = (S: GameState, id: BossId) => (id !== 'you' && S.npc && S.npc[id] && S.npc[id].aw) || 0;
function hear(S: GameState, id: NpcId, n: number) {
  const x = N(S, id);
  x.aw = Math.max(0, Math.min(10, (x.aw || 0) + n));
}
const npcsAt = (S: GameState, loc: PlaceId) =>
  keys(NPCS).filter(id => !NPCS[id].police && present(S, id) && locOf(S, id) === loc);
// Word of something you did: whoever is there sees it; if nobody is, it goes round the borough as rumour.
function addRep(S: GameState, n: number, loc?: PlaceId) {
  loc = loc || S.sel || 'flat';
  const here = npcsAt(S, loc);
  if (here.length) here.forEach(id => hear(S, id, n * T.perception.witnessed));
  else rumour(S, n, boroOfLoc(loc));
  toTheirFace(S, n);
}
// Something nobody saw happen, that the whole borough hears about (founding a firm).
function addRepBorough(S: GameState, n: number, b: BoroughId) {
  rumour(S, n, b);
  toTheirFace(S, n);
}
function rumour(S: GameState, n: number, b: BoroughId) {
  keys(NPCS)
    .filter(id => !NPCS[id].police && present(S, id) && boroOfLoc(locOf(S, id)) === b)
    .forEach(id => hear(S, id, n * T.perception.rumour));
}
function toTheirFace(S: GameState, n: number) {
  if (S.person && !NPCS[S.person].police) hear(S, S.person, n * T.perception.toTheirFace);
  S.rep = keys(NPCS).reduce((a, id) => a + aw(S, id), 0);
}
const repIn = (S: GameState, b: BoroughId) =>
  keys(NPCS)
    .filter(id => !NPCS[id].police && boroOfLoc(locOf(S, id)) === b)
    .reduce((a, id) => a + aw(S, id), 0);
const linked = (a: NpcId, b: NpcId) => (RELS[a] || []).some(([o]) => o === b) || (RELS[b] || []).some(([o]) => o === a);
function tie(S: GameState, i: NpcId, j: NpcId) {
  const pi = !!NPCS[i].police,
    pj = !!NPCS[j].police;
  if (pi !== pj) return 0;
  const bi = boroOfLoc(locOf(S, i)),
    bj = boroOfLoc(locOf(S, j));
  if (pi) {
    if (['webb', 'nair'].includes(i) || ['webb', 'nair'].includes(j)) return T.perception.copDetective;
    return bi === bj ? T.perception.copSameBorough : T.perception.copCity;
  }
  if (linked(i, j)) return T.perception.tieLinked;
  if (locOf(S, i) === locOf(S, j)) return T.perception.tieSamePlace;
  return bi === bj ? T.perception.tieSameBorough : T.perception.tieCity;
}
function perceptionDay(S: GameState) {
  const ids = keys(NPCS).filter(id => present(S, id)),
    nA: Partial<Record<NpcId, number>> = {},
    nF: Partial<Record<NpcId, number>> = {};
  ids.forEach(j => {
    let a = 0,
      f = 0;
    ids.forEach(i => {
      if (i === j) return;
      const w = tie(S, i, j);
      if (!w) return;
      a += w * Math.max(0, aw(S, i) * T.perception.hearsayCeiling - aw(S, j));
      if (NPCS[i].police) f += w * Math.max(0, fam(S, i) * T.perception.copHearsayCeiling - fam(S, j));
    });
    nA[j] = a * T.perception.spread;
    nF[j] = f * T.perception.copSpread;
  });
  ids.forEach(j => {
    const x = N(S, j);
    x.aw = Math.min(10, (x.aw || 0) * T.perception.fade + nA[j]!);
    if (NPCS[j].police) x.fam = Math.min(10, (x.fam || 0) + nF[j]!);
  });
  S.rep = ids.reduce((a, id) => a + aw(S, id), 0);
}

function community(S: GameState, ids: NpcId[]) {
  const m = ids.filter((id: NpcId) => NPCS[id] && N(S, id).met && present(S, id));
  if (!m.length) return null;
  const avg = (f: (x: NpcState) => number) => m.reduce((a, id: NpcId) => a + f(N(S, id)), 0) / m.length;
  return { n: m.length, of: ids.length, g: avg(x => x.t * 0.6 + x.r * 0.4), fe: avg(x => x.fe), r: avg(x => x.r) };
}

function standingDay(S: GameState, news: Said[]) {
  perceptionDay(S);
  for (const b of keys(BOROUGHS)) {
    const sp = BOROUGHS[b].local,
      rows = BOROUGHS[b].milestones;
    rows.forEach(([n, t, line]) => {
      const k = `aw${b}${t}`;
      if (
        !S.flags[k] &&
        keys(NPCS).filter(id => !NPCS[id].police && boroOfLoc(locOf(S, id)) === b && aw(S, id) >= t).length >= n
      ) {
        S.flags[k] = 1;
        aboutYou(news, [present(S, sp) ? short(sp) : 'The street', line]);
      }
    });
  }
  commRemark(S, news);
  copRemark(S, news);
}

function commRemark(S: GameState, news: Said[]) {
  if (!chance(S, 'people', 0.35)) return;
  const said = S.flags.cw || {};
  const opts = COMMUNITIES.map(([n, ids]): [string, NpcId[], ReturnType<typeof community>] => [
    n,
    ids,
    community(S, ids)
  ]).filter(
    ([n, , c]) =>
      c && c.n >= 2 && S.day - ((S.flags.cr || {})[n] || -99) >= 4 && commWord(c) !== (said[n] || 'Undecided about you')
  );
  if (!opts.length) return;
  const [n, ids, c] = opts[Math.floor(rnd(S, 'people') * opts.length)];
  const sp = ids.filter(id => N(S, id).met && present(S, id) && !NPCS[id].police);
  if (!sp.length) return;
  const who = pick(S, 'people', sp),
    C = COMM_SHORT[n];
  const w = commWord(c!), // the filter kept only communities with a view
    line = {
      'Afraid of you': `${C} are scared of you. Nobody says it, but they are.`,
      'With you': `${C} have got your back. Mostly.`,
      'Warm to you': `${C} reckon you're alright.`,
      'Respect you': `${C} don't like you, but they respect you.`,
      'Undecided about you': `${C} haven't made their minds up about you.`,
      'Wary of you': `${C} are wary of you. Watch yourself.`,
      'Against you': `${C} are turning against you. I'd keep your head down.`
    }[w];
  (S.flags.cr = S.flags.cr || {})[n] = S.day;
  (S.flags.cw = S.flags.cw || {})[n] = w;
  aboutYou(news, [short(who), line]);
}
function copRemark(S: GameState, news: Said[]) {
  keys(NPCS)
    .filter(id => NPCS[id].police)
    .forEach(id => {
      [3, 6].forEach(t => {
        const k = `fam${id}${t}`;
        if (fam(S, id) >= t && !S.flags[k]) {
          S.flags[k] = 1;
          const g = (BOROUGHS[boroOfLoc(locOf(S, id))] || BOROUGHS.kf).local;
          if (!present(S, g)) return;
          aboutYou(news, [
            short(g),
            t === 3
              ? `${NPCS[id].n} knows your face now. Asked me who you run with.`
              : `${NPCS[id].n} has got it in for you. Stay out of ${COPHE[id] === 'she' ? 'her' : 'his'} way.`
          ]);
        }
      });
    });
}

const actsFor = (S: GameState, id: PlaceId): Action[] =>
  oppActs(S, id)
    .concat(
      orderActs(S, id),
      ACTS[id] || [],
      homeOffers(S, id),
      vanActs(S, id),
      archesActs(S, id),
      cornerActs(S, id),
      racketActs(S, id),
      id === homeLoc(S) ? HOME_ACTS : []
    )
    .filter(a => !(a.hide && a.hide(S))) // an action that makes no sense right now isn't shown
    .map(a => (a.label ? { ...a, l: a.label(S) } : a)); // an action that makes no sense right now isn't shown
export {
  aw,
  hear,
  npcsAt,
  addRep,
  addRepBorough,
  repIn,
  linked,
  tie,
  perceptionDay,
  community,
  standingDay,
  commRemark,
  copRemark,
  actsFor
};
