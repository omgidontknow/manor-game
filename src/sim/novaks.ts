// Rising in another firm and running it through someone you've installed (first used for the Novaks).
// Story conditions and effects used by content/novaks.js, and the nightly business of firms that answer to you.

// Putting someone in charge, and what that does to everyone who expected the job.
import { T } from '../tuning.ts';
import { LOCS } from '../content/places.ts';
import { NPCS } from '../content/people.ts';
import { FIRMS } from '../content/world.ts';
import { N, S, isOut, keys, npc, regard, short } from '../state.ts';
import { between, heat, money } from '../core.ts';
import { remember } from './memory.ts';
import { has } from './people.ts';
import { present, setRole } from './arches.ts';
import { firmIsYours, firmMembers, firmOf, firmSucceed, installBoss } from './firm.ts';
import { NEEDS, VERBS } from './verbs.ts';
import { firmTakesRackets } from './own.ts';
import { tuned } from './stories.ts';
import type { FirmId, NpcId, Said } from '../types.ts';

function installFrom(f: FirmId, id: NpcId) {
  const line = installBoss(f, id);
  S.flags.novakTaken = 0;
  const out = [line];
  if (f === 'novak') {
    if (S.flags.ilonaPact && id !== 'ilona' && present('ilona')) {
      remember('ilona', 'passed-over', 5, 'threat', { t: -6 });
      (S.outOf = S.outOf || {}).ilona = 1;
      out.push('Ilona walks out of the yard without a word.');
    }
    if (present('vince') && firmMembers('novak').includes('vince') && id !== 'vince') {
      (S.outOf = S.outOf || {}).vince = 1;
      remember('vince', 'took-the-yard', 6, 'threat', { t: -6 });
      S.flags.vinceGrudge = 1;
      out.push("Vince won't take orders from your people. He's gone, and he'll be back.");
    }
  }
  S.firms[f].seen = S.firms[f].since = S.day;
  return out.join(' ');
}

// Each night, for every firm that answers to you through someone you installed:
//  - they send money up (less if they're cooling on you);
//  - if you leave them to it too long, they notice;
//  - if they've turned against you, the warnings come first, through people; then they stop answering to you;
//  - the police case on them grows, slowly; if it lands, they're lifted and the firm passes on.
// Plus the slow police case on a boss who isn't yours (Marek's, which can open the door for you).
function firmDay(news: Said[]) {
  for (const f of Object.keys(S.firms)) {
    const F = S.firms[f],
      P = T.firms;
    if (f === 'arches' && !(F.installed && firmIsYours('arches'))) continue; // the Arches has its own rules until someone runs it for you
    if (F.boss && F.boss !== 'you' && !firmIsYours(f)) F.case = (F.case || 0) + P.caseDrift;
    if (!firmIsYours(f) || F.boss === 'you') continue;
    const b = F.boss!, // a firm that answers to you has a boss
      g = regard(b);
    const v = Math.round(between(...P.tribute) * (g >= 2 ? 1 : g >= 0 ? 0.8 : 0.5));
    S.cash += v;
    S.earned += v;
    F.week = (F.week || 0) + v;
    if (S.day > (F.since || 0) && (S.day - (F.since || 0)) % 7 === 0) {
      news.push([
        '',
        `${short(b)} sent up ${money(F.week)} from ${FIRMS[f].n} this week.`,
        { must: 1, channel: 'line' }
      ]);
      F.week = 0;
    }
    if (S.day - (F.seen || S.day) >= P.neglectDays && (S.day - (F.seen || 0)) % 7 === 0)
      remember(b, 'left-me-to-it', 1, 'talk', { t: -0.7 });
    if (g <= P.warnBelow && S.day >= (F.warnedOn || 0) + 5) {
      F.warned = (F.warned || 0) + 1;
      F.warnedOn = S.day;
      news.push([
        '',
        F.warned === 1
          ? `Word is ${short(b)} has been running ${FIRMS[f].n} like it's his own.`
          : `${short(b)} has stopped picking up when you ring.`,
        { must: 1, channel: 'line' }
      ]);
    }
    if (g <= P.turnBelow && (F.warned || 0) >= 2 && (has(b, 'ambitious') || has(b, 'greedy') || g <= P.turnBelow - 2)) {
      F.installed = null;
      firmTakesRackets(f);
      remember(b, 'stopped-answering-to-you', 4, 'threat', { t: -2 });
      news.push([
        '',
        `${short(b)} doesn't send money any more. ${FIRMS[f].n.charAt(0).toUpperCase() + FIRMS[f].n.slice(1)} don't answer to you now.`,
        { must: 1, channel: 'line' }
      ]);
      continue;
    }
    F.case = (F.case || 0) + P.caseDriftYours;
    if (F.case >= P.caseFall * 0.7 && !F.caseWarned) {
      F.caseWarned = 1;
      news.push([
        '',
        `Police have been sitting outside ${LOCS[FIRMS[f].base].n}. ${short(b)} should be careful.`,
        { must: 1, channel: 'line' }
      ]);
    }
    if (F.case >= P.caseFall) {
      F.case = 0;
      F.caseWarned = 0;
      firmTakesRackets(f);
      const line = firmSucceed(f, `${short(b)} was arrested.`);
      news.push(['', line + " They don't answer to you any more.", { must: 1, channel: 'line' }]);
    }
  }
}
// What this module adds to the shared tables. sim/init.js runs it once all content has loaded.
function initNovaks() {
  Object.assign(NEEDS, {
    firmRuns: (f: FirmId, n: number | string) => (S.firms[f].runs || 0) >= tuned(n),
    firmCaseAtLeast: (f: FirmId, n: number | string) => (S.firms[f].case || 0) >= tuned(n),
    firmBossIs: (f: FirmId, id: NpcId) => S.firms[f].boss === id,
    firmYours: (f: FirmId) => firmIsYours(f),
    crewMember: (id: NpcId) => !!N(id).crew && present(id) && !isOut(N(id)),
    // someone you could put in charge: one of your crew, or an ally who backed you
    canInstall: (f: FirmId) =>
      keys(NPCS).some(id => N(id).crew && present(id) && !isOut(N(id))) ||
      (f === 'novak' && !!S.flags.ilonaPact && present('ilona')),
    inFirm: (f: FirmId, id: NpcId) => firmMembers(f).includes(id)
  });
  Object.assign(VERBS, {
    firmRun: (f: FirmId) => {
      S.firms[f].runs = (S.firms[f].runs || 0) + 1;
    },
    // work done for a firm builds the police case on its boss, unless the boss is yours: your people keep it tight
    firmCase: (f: FirmId, n: number) => {
      if (n > 0 && firmIsYours(f)) return;
      S.firms[f].case = (S.firms[f].case || 0) + n;
    },
    loseMorning: () => {
      S.slot = Math.min(2, S.slot + 1);
      return 'You lose tomorrow morning.';
    },
    // a boss leaves for good: off the map and out of the firm
    bossGoes: (f: FirmId, why: string) => {
      const F = S.firms[f],
        b = F.boss;
      if (b && b !== 'you') {
        if (!F.gone.includes(b)) F.gone.push(b);
        setRole(b, why);
      }
    },
    // the firm passes to its next heir the ordinary way
    firmPasses: (f: FirmId, why: string) => firmSucceed(f, why),
    // a move for the firm, with your people behind it: your support against the boss's grip and their loyal muscle
    // someone leaves for good (run out, gone abroad): off the map
    goneFor: (id: NpcId, why: string) => {
      const f = firmOf(id) || 'arches';
      if (!S.firms[f].gone.includes(id)) S.firms[f].gone.push(id);
      setRole(id, why);
    },
    firmMove: (f: FirmId, flagOnWin: string, why: string) => {
      const F = S.firms[f],
        crew = keys(NPCS).filter(id => N(id).crew && present(id) && !isOut(N(id))).length;
      const yours =
        3 +
        crew +
        (S.flags.ilonaPact && f === 'novak' ? 2 : 0) +
        (S.flags.vinceSidelined ? 2 : 0) +
        (regard(npc(F.boss!)) < 0 ? 1 : 0);
      const theirs =
        F.grip + (f === 'novak' && firmMembers('novak').includes('vince') && !S.flags.vinceSidelined ? 2 : 0);
      heat(FIRMS[f].base, 3);
      const bossHere = F.boss && !F.gone.includes(npc(F.boss));
      if (yours + between(-2, 2) >= theirs) {
        if (bossHere) {
          F.gone.push(npc(F.boss!));
          setRole(npc(F.boss!), why);
        }
        S.flags[flagOnWin] = 1;
        return "It's done. The yard is yours to hand to someone.";
      }
      if (!bossHere) return 'It went wrong. ' + firmSucceed(f, '') + ' They know your face now.';
      F.grip = Math.min(10, F.grip + 1);
      remember(npc(F.boss!), 'moved-against-me', 6, 'threat', { t: -6, fe: 2 });
      return 'It went wrong. The old guard held, and now they know your face.';
    },
    install: (f: FirmId, id: NpcId) => installFrom(f, id)
  });
}
export { installFrom, firmDay, initNovaks };
