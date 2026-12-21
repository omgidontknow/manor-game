import type { GameState } from '../types.ts';
// ---------- Phase 4: the Arches power struggle, territory and story events ----------
import { T } from '../tuning.ts';
import { NPCS, RECRUIT } from '../content/people.ts';
import { CORNERS, CORNER_LOC } from '../content/world.ts';
import { N, isOut, npc, regard, short } from '../state.ts';
import { addFact, between, chance, dateShort, heat, log, money } from '../core.ts';
import { has_mem, remember } from './memory.ts';
import { firmIsYours, firmMembers } from './firm.ts';
import { isBoss, takeOver } from './boss.ts';
import { NEEDS, archesVouch } from './verbs.ts';
import type { BossId, CornerHolder, NpcId, PlaceId, Said } from '../types.ts';

const initAr = () => ({
  boss: 'ray' as BossId,
  grip: 7,
  webbRay: 3,
  backed: null,
  dexOut: false,
  war: false,
  taxPaid: 0,
  corners: { north: 'arches', south: 'arches', rec: 'arches' } as Record<string, CornerHolder>,
  work: {},
  gone: []
});
const role = (S: GameState, id: NpcId) => N(S, id).role || NPCS[id].role;
const present = (S: GameState, id: BossId) =>
  id === 'you' || !Object.values(S.firms).some(F => (F.gone || []).includes(id)); // gone from any firm: off the map for good
const canRecruit = (S: GameState, id: NpcId) => RECRUIT.includes(id) || (S.ar.free || []).includes(id);
const bossName = (S: GameState) => (S.ar.boss === 'you' ? 'you' : short(S.ar.boss));
const myCorners = (S: GameState) => Object.keys(CORNERS).filter(k => S.ar.corners[k] === 'you');
function leave(S: GameState, id: NpcId, why: string) {
  if (!S.ar.gone.includes(id)) S.ar.gone.push(id);
  quitCrew(S, id);
  N(S, id).role = why;
}
// Someone stops working for you, for whatever reason: off your crew, off any corner, out of any role. The one way to do it.
function quitCrew(S: GameState, id: NpcId) {
  const x = N(S, id);
  x.crew = false;
  Object.keys(S.rk || {}).forEach(k => {
    if (S.rk![k].worker === id) delete S.rk![k];
  });
  Object.keys(S.ar.work || {}).forEach(k => {
    if (S.ar.work[k] === id) delete S.ar.work[k];
  });
  Object.keys(S.ar.roles || {}).forEach(r => {
    if (S.ar.roles![r] === id) delete S.ar.roles![r];
  });
}
// Belt and braces, and old saves: nobody works a corner or holds a role for you unless they're on your crew and still around.
function tidyCrew(S: GameState) {
  const ok = (id: NpcId) => N(S, id) && N(S, id).crew && present(S, id);
  Object.keys(S.rk || {}).forEach(k => {
    const w = S.rk![k].worker;
    if (w && !ok(w)) delete S.rk![k];
  });
  Object.keys(S.ar.work || {}).forEach(k => {
    if (!ok(S.ar.work[k])) delete S.ar.work[k];
  });
  if (isBoss(S))
    Object.keys(S.ar.roles || {}).forEach(r => {
      if (!ok(S.ar.roles![r])) delete S.ar.roles![r];
    });
}
function setRole(S: GameState, id: NpcId, r: string) {
  N(S, id).role = r;
}
function arrestMember(S: GameState, id: NpcId) {
  S.ar.grip = Math.max(0, S.ar.grip - 1);
  leave(S, id, 'In prison on remand');
}

// Who takes over when the boss falls.
function succession(S: GameState, why: string) {
  const lines = [why];
  const cands = (['dex', 'shona'] satisfies NpcId[]).filter(id => present(S, id) && !(id === 'dex' && S.ar.dexOut));
  let next: NpcId =
    cands.length === 2
      ? S.ar.backed === 'shona'
        ? 'shona'
        : S.ar.backed === 'dex'
          ? 'dex'
          : chance(S, 'firms', 0.6)
            ? 'dex'
            : 'shona'
      : cands[0] || 'taz';
  S.ar.boss = next;
  S.ar.grip = 5;
  S.ar.lt = false;
  S.ar.war = false;
  setRole(S, next, 'Boss of the Arches crew');
  N(S, next).loc = 'arches';
  lines.push(`${short(next)} runs the Arches now.`);
  const other = cands.find(c => c !== next);
  if (other) {
    if (regard(S, other) >= 0 && chance(S, 'firms', 0.5)) {
      leave(S, other, 'Walked away from the Arches crew');
      lines.push(`${short(other)} won't work for ${short(next)} and has walked away.`);
      (S.ar.free = S.ar.free || []).push(other);
    } else lines.push(`${short(other)} stays on, for now. Watch that space.`);
  }
  if (present(S, 'lee') && N(S, 'lee').mem.length >= 0 && S.ar.gone.includes('ray')) {
    leave(S, 'lee', 'Out of work since Ray went');
    (S.ar.free = S.ar.free || []).push('lee');
    lines.push("Lee was Ray's man. With Ray gone, he's out of a job, and open to offers.");
  }
  if (present(S, 'taz')) {
    setRole(S, 'taz', 'Arches crew lieutenant');
    lines.push('Taz moves up to lieutenant.');
  }
  if (present(S, 'kai') && N(S, 'kai').t < 4) {
    setRole(S, 'kai', '16 now, dealing on the estate for the Arches');
    lines.push('Kai has been moved up to dealing. Jaz is furious.');
    remember(S, 'jaz', 'kai-got-pulled-in-deeper', 1, 'talk', { t: -0.3 });
  }
  const g = regard(S, next);
  if (S.ar.backed === next) {
    const told = next === 'shona' && has_mem(S, 'shona', 'caught-dex-for-me');
    remember(S, next, told ? 'helped-me-to-the-top' : 'backed-me-when-it-mattered', 5, 'favour', { t: 3, r: 2 });
    S.ar.corners.north = 'you';
    lines.push(
      told
        ? "Shona hasn't forgotten you told her about Dex. The North Tower corner is yours."
        : `${short(next)} hasn't forgotten who backed them. The North Tower corner is yours.`
    );
  } else if (g <= -3) {
    S.ar.war = true;
    lines.push(`${short(next)} has no time for you. Expect trouble from the Arches.`);
  }
  return lines;
}

function coup(S: GameState, there: PlaceId) {
  const dex = 3 + (S.ar.backed === 'dex' ? 2 : 0) + (there ? 2 : 0) + (regard(S, 'shona') < 0 ? 1 : 0),
    ray = S.ar.grip + (present(S, 'lee') ? 2 : 0) + (present(S, 'shona') && S.ar.backed !== 'dex' ? 1 : 0);
  let out = '';
  if (there) {
    heat(S, 'arches', 3);
    if (chance(S, 'firms', 0.4)) {
      S.slot = Math.min(2, S.slot + 1);
      out += "You took a fist to the face in the middle of it. You'll lose tomorrow morning. ";
    }
  }
  if (dex + between(S, 'firms', -2, 2) >= ray) {
    leave(S, 'ray', 'Retired to Spain. Nobody believes it');
    const l = succession(S, `Dex took the Arches. Ray is “retiring to Spain”.`);
    out += l.join(' ');
  } else {
    S.ar.dexOut = true;
    S.ar.grip += 2;
    leave(S, 'dex', 'Ran out of Kilnfield after a failed move on Ray');
    out += 'Dex lost. Lee and Shona held the Arches, and Dex has been run out of Kilnfield.';
    // Showing up for Dex is backing him; having only promised to, then staying away, is something less, and they remember which.
    if (S.ar.backed === 'dex') {
      if (there) {
        remember(S, 'ray', 'backed-dex-against-me', 6, 'threat', { t: -8 });
        if (present(S, 'lee')) remember(S, 'lee', 'backed-dex', 4, 'threat', { t: -4 });
        S.ar.war = true;
        out += ' Ray knows whose side you were on.';
      } else {
        remember(S, 'ray', 'promised-dex-your-backing', 4, 'threat', { t: -4 });
        out += ' Ray has heard you promised Dex your backing, even if you stayed away.';
      }
    }
  }
  return out;
}

// Nightly Arches world: Ray's grip slips, Webb's case on Ray grows, corners pay.
function arDay(S: GameState, news: Said[]) {
  const a = S.ar;
  tidyCrew(S);
  if (a.boss === 'ray') {
    a.grip = Math.max(0, a.grip - T.arches.gripSlip);
    a.webbRay! += T.arches.webbCaseGrowth;
  }
  if (a.boss === 'ray' && a.webbRay! >= T.arches.webbArrestsRay && present(S, 'ray')) {
    leave(S, 'ray', 'Arrested by DS Webb, held on remand');
    if (a.lt) {
      news.push([
        'The estate',
        'Ray Coyle was arrested at dawn. DS Webb finally got him.',
        { must: 1, about: 'ray', w: 3 }
      ]);
      takeOver(S, S.flags.grass ? 'webb' : 'heir').forEach(t =>
        news.push(['The estate', t, { must: 1, about: null, w: 3 }])
      );
      return;
    }
    succession(S, 'Ray Coyle was arrested at dawn. DS Webb finally got him.').forEach(t =>
      news.push(['The estate', t, { about: 'ray', w: 3 }])
    );
  }
  let take = 0;
  for (const k of myCorners(S)) {
    const w = a.work[k];
    if (!w || !N(S, w).crew || isOut(S, N(S, w))) continue;
    const v = between(S, 'firms', ...T.arches.cornerTake);
    take += v;
    N(S, w).h += 1;
    heat(S, CORNER_LOC[k], 0.5);
    if (chance(S, 'police', Math.min(0.25, (S.area[CORNER_LOC[k]] || 0) * 0.03 + N(S, w).h * 0.02))) {
      N(S, w).out = S.day + 3;
      delete a.work[k];
      remember(S, w, 'got-nicked-on-your-corner', 3, 'talk', { t: -1.5 });
      news.push(['The estate', `${short(w)} got lifted on the ${CORNERS[k]}.`, { must: 1, about: w }]);
      if (regard(S, w) < 3 && chance(S, 'firms', 0.6))
        addFact(S, `named-${w}`, false, `${NPCS[w].n} named you in a police interview`);
    }
  }
  if (take) {
    S.cash += take;
    S.earned += take;
    log(S, `Your corners brought in ${money(take)} overnight.`, 'good');
  }
  cornerRentDay(S, news);
}
// A corner rented from the Arches costs £100 a week, paid automatically. Can't pay, and they take it back.
function cornerRentDay(S: GameState, news: Said[]) {
  const r = S.ar.rent;
  if (!r) return;
  if (S.ar.corners[r.k] !== 'you' || isBoss(S)) {
    S.ar.rent = null;
    return;
  }
  if (S.day < r.due) return;
  if (S.cash >= T.arches.cornerRent) {
    S.cash -= T.arches.cornerRent;
    S.spent += T.arches.cornerRent;
    r.due += 7;
    S.ar.taxPaid = S.day;
    news.push([
      '',
      `${money(T.arches.cornerRent)} went to the Arches for the ${CORNERS[r.k]}. Next due ${dateShort(r.due)}.`,
      { must: 1, channel: 'line' }
    ]);
  } else {
    S.ar.corners[r.k] = 'arches';
    delete S.ar.work[r.k];
    S.ar.rent = null;
    remember(S, npc(S.ar.boss), 'didnt-pay-for-the-corner', 2, 'money', { t: -1.5, r: -0.5 });
    news.push([
      '',
      `You couldn't find ${money(T.arches.cornerRent)} for the ${CORNERS[r.k]}. The Arches have taken it back.`,
      { must: 1, channel: 'line' }
    ]);
  }
}

// The Arches tell you, through a person, when something opens up: work once they know you, the longer run once
// they trust you. Said once each, by whoever hands out the work (Dex, or Taz, or Shona if Dex has gone).
function archesWordDay(S: GameState, news: Said[]) {
  if (isBoss(S) || firmIsYours(S, 'arches') || S.ar.war) return;
  // The offer comes from whoever hands out the runs, and says why it's coming now: who put in a word for you.
  const v = archesVouch(S)
      .filter(id => id !== S.ar.boss)
      .sort((a, b) => regard(S, b) - regard(S, a))[0],
    m = firmMembers(S, 'arches');
  const by = m.includes('dex') ? 'dex' : v || m[0];
  if (!by) return;
  if (!S.flags.archesKnowSaid && NEEDS.archesKnows(S) && NEEDS.rayTrusts(S)) {
    S.flags.archesKnowSaid = 1;
    const why =
      v && v !== by
        ? `${short(v)} says you're alright. `
        : S.ar.runs
          ? ''
          : "You've been about and you keep your mouth shut. ";
    news.push([
      short(by),
      `${why}If you want work, come to the Arches. Packages to the estate, fifty a run. Don't open them.`,
      { direct: 1, w: 3 }
    ]);
  } else if (S.flags.archesKnowSaid && !S.flags.archesTrustSaid && NEEDS.archesTrusts(S) && NEEDS.rayTrusts(S)) {
    S.flags.archesTrustSaid = 1;
    news.push([
      short(by),
      `${S.ar.runs} runs and not one went missing. ${short(npc(S.ar.boss))}'s noticed. There's a longer one if you want it, from the Arches over to Saltwharf. Ninety quid.`,
      { direct: 1, w: 3 }
    ]);
  }
}
export {
  initAr,
  role,
  present,
  canRecruit,
  bossName,
  myCorners,
  leave,
  quitCrew,
  tidyCrew,
  setRole,
  arrestMember,
  succession,
  coup,
  arDay,
  cornerRentDay,
  archesWordDay
};
