// Firms: one template for every crew (FIRMS in content/world.js). State lives in S.firms[f]:
//   boss      who runs it: an NPC id, or 'you'
//   installed who you put in charge of it (an NPC id), if it answers to you through someone else; else null
//   grip      how firmly the boss holds it
//   gone      roster members who have left for good
//   roles     the boss's lieutenant, money and muscle (only used when the boss is you)
//   corners, work, backed, dexOut, war, taxPaid, webbRay ... (Arches-only details, kept as they were)
// S.ar is the Arches' state under its old name: the same object as S.firms.arches, never saved twice.
import { FIRMS } from '../content/world.ts';
import { byName, keys, short } from '../state.ts';
import { remember } from './memory.ts';
import { initAr, present, quitCrew } from './arches.ts';
import type { Firm, FirmId, GameState, NpcId, Words } from '../types.ts';
import type { Happened } from '../happened.ts';

const initFirm = (f: FirmId): Firm =>
  f === 'arches'
    ? initAr()
    : { boss: FIRMS[f].boss0, installed: null, grip: FIRMS[f].grip0, gone: [], roles: {}, work: {} };
function setupFirms(s: GameState) {
  if (!s.firms) {
    s.firms = {} as Record<FirmId, Firm>; // filled in just below
    const old = byName(s);
    if (old.ar) {
      s.firms.arches = old.ar;
      delete old.ar;
    }
  } // saves from before firms were data
  for (const f of keys(FIRMS)) if (!s.firms[f]) s.firms[f] = initFirm(f);
  for (const f of keys(s.firms)) {
    const x = s.firms[f];
    x.installed = x.installed || null;
    x.roles = x.roles || {};
    x.gone = x.gone || [];
    x.work = x.work || {};
  }
  if (!Object.getOwnPropertyDescriptor(s, 'ar'))
    Object.defineProperty(s, 'ar', {
      get() {
        return this.firms.arches;
      },
      enumerable: false,
      configurable: true
    });
  return s;
}
// Who's in a firm right now: its roster, still around, not its boss, and not out of it.
const firmMembers = (S: GameState, f: FirmId) => {
  const F = S.firms[f];
  return FIRMS[f].roster.filter(
    (id: NpcId) =>
      present(S, id) &&
      id !== F.boss &&
      !F.gone.includes(id) &&
      !(S.outOf || {})[id] &&
      !(f === 'arches' && id === 'dex' && F.dexOut)
  );
};
const firmOf = (id: NpcId) => keys(FIRMS).find(f => FIRMS[f].roster.includes(id));
// Does the firm answer to you: you run it, or someone you installed does.
const firmIsYours = (S: GameState, f: FirmId) =>
  S.firms[f].boss === 'you' || (!!S.firms[f].installed && S.firms[f].boss === S.firms[f].installed);
const firmBossName = (S: GameState, f: FirmId) => {
  const b = S.firms[f].boss;
  return b === 'you' ? 'You' : short(b!);
};

// When a firm's boss goes (arrested, dead, retired, pushed out), the next heir still in it takes over, a little
// less sure of their grip. If the boss was someone you installed, the firm stops answering to you.
// Returns the line for the night report. (The Arches has its own, story-rich succession in sim/arches.js.)
function firmSucceed(S: GameState, f: FirmId, why: Words): Happened {
  const F = S.firms[f],
    old = F.boss;
  if (old && old !== 'you' && !F.gone.includes(old)) F.gone.push(old);
  const next = FIRMS[f].heirs.find((id: NpcId) => firmMembers(S, f).includes(id)) || firmMembers(S, f)[0] || null;
  if (F.installed === old) F.installed = null;
  if (!next) {
    F.boss = null;
    F.grip = 0;
    return { k: 'succeeded', firm: f, why, next: null };
  }
  F.boss = next;
  F.grip = Math.max(2, FIRMS[f].grip0 - 2);
  F.case = 0;
  F.caseWarned = 0; // a new boss starts with a clean sheet
  return { k: 'succeeded', firm: f, why, next };
}
// Putting one of your own people in charge of a firm you've taken. They leave your crew to run it, and remember
// you trusted them with it. From then on it answers to you through them, for as long as they stay loyal.
function installBoss(S: GameState, f: FirmId, id: NpcId) {
  const F = S.firms[f];
  if (F.boss && F.boss !== 'you' && F.boss !== id && !F.gone.includes(F.boss)) F.gone.push(F.boss);
  quitCrew(S, id);
  F.boss = id;
  F.installed = id;
  F.grip = Math.max(3, FIRMS[f].grip0 - 3);
  F.case = 0;
  F.caseWarned = 0;
  remember(S, id, 'put-me-in-charge', 6, 'favour', { t: 3, r: 2 });
  return { k: 'runsFor', who: id, firm: FIRMS[f].n } as Happened;
}
export { initFirm, setupFirms, firmMembers, firmOf, firmIsYours, firmBossName, firmSucceed, installBoss };
