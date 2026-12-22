import type { GameState, Words } from '../types.ts';
import type { Happened } from '../happened.ts';
// ---------- Story events: the vocabulary they're written in, and how they run ----------
// The events themselves are data in content/events.js. Choices with one-off logic call a named verb here.
import { T } from '../tuning.ts';
import { NPCS } from '../content/people.ts';
import { CORNERS } from '../content/world.ts';
import { STORIES } from '../content/events.ts';
import { N, byName, keys, npc, regard, short } from '../state.ts';
import { addFact, chance, money, pick, strength } from '../core.ts';
import { remember } from './memory.ts';
import { has } from './people.ts';
import { bossName, coup, leave, myCorners, present, quitCrew, setRole } from './arches.ts';
import { firmIsYours } from './firm.ts';
import { addRep, aw } from './standing.ts';
import { isBoss, members, resolvePlot, takeOver } from './boss.ts';
import { riseCandidate, wageOf } from './money.ts';
import { CTX, NEEDS, VERBS, WORDS, fill, fillFixed, lintAction, meets, runEffects } from './verbs.ts';
import type {
  ActionDef,
  BossId,
  Clause,
  EffectCtx,
  NpcFeel,
  NpcId,
  PlaceId,
  StoryDef,
  StoryEvent,
  StoryWho
} from '../types.ts';

const whoIs = (S: GameState, id: StoryWho) =>
  id === '@boss'
    ? S.ar.boss
    : id === '@riser'
      ? S.flags.riseWho
      : id === '@plotter'
        ? S.ar.plot && S.ar.plot.who
        : id === '@warner'
          ? S.ar.plot && S.ar.plot.by
          : id;
// A tuning number named by its path, like 'police.arrestAt'.
const tuned = (v: number | string): number =>
  typeof v === 'string' ? (v.split('.').reduce((o: object, k) => byName(o)[k], T) as unknown as number) : v;
const dayOr = (S: GameState, v: number | string) => (v === '{day}' ? S.day : v);

// Compile the story data into the events the night uses.
const EVENTS: Record<string, StoryEvent> = {};

function pickEvent(S: GameState) {
  for (const st of STORIES) {
    const id = st.id;
    if (S.flags['ev_' + id] && !st.repeats) continue;
    if (EVENTS[id].when(S)) {
      if (!st.repeats) S.flags['ev_' + id] = 1;
      return id;
    }
  }
  return null;
}
// For the content linter.
function lintStory(st: StoryDef) {
  const errs: string[] = [];
  const chk = (d: Partial<ActionDef> & { win?: string }, where: string) =>
    lintAction(d).forEach(e => errs.push(where + ': ' + e));
  chk({ needs: st.when, hint: st.text }, 'conditions');
  chk({ hint: st.title }, 'title');
  st.choices.forEach((ch: StoryDef['choices'][number]) =>
    chk({ needs: ch.needs, do: ch.do, hint: ch.say, win: ch.l }, `"${ch.l}"`)
  );
  return errs;
}

// What having a corner means, said once when you get it.
// Do you have crew to put on a corner? (What a new corner's line tells you to do next depends on it.)
const hasCrew = (S: GameState) => keys(NPCS).some(id => N(S, id).crew);
// What this module adds to the shared tables. sim/init.js runs it once all content has loaded.
function initStories() {
  Object.assign(NEEDS, {
    chance: (S: GameState, p: number) => chance(S, 'events', p),
    present: (S: GameState, id: NpcId) => present(S, whoIs(S, id)),
    met: (S: GameState, id: NpcId) => !!N(S, whoIs(S, id)).met,
    seen: (S: GameState, loc: PlaceId) => S.seen.includes(loc),
    ar: (S: GameState, k: string) => !!byName(S.ar)[k],
    bossIs: (S: GameState, id: NpcId) => S.ar.boss === id,
    backed: (S: GameState, id: NpcId) => S.ar.backed === id,
    gripBelow: (S: GameState, v: number | string) => S.ar.grip < tuned(v),
    rayCaseAtLeast: (S: GameState, v: number | string) => S.ar.webbRay! >= tuned(v),
    caseAtLeast: (S: GameState, n: number) => strength(S) >= n,
    regardAtLeast: (S: GameState, id: NpcId, v: number | string) => regard(S, whoIs(S, id)) >= tuned(v),
    regardBelow: (S: GameState, id: NpcId, v: number | string) => regard(S, whoIs(S, id)) < tuned(v),
    cashFor: (S: GameState, path: string) => S.cash >= tuned(path),
    daysAsBoss: (S: GameState, n: number) => S.day - S.ar.mine! >= n,
    daysSinceFlag: (S: GameState, k: string, n: number) => S.day - (S.flags[k] || -99) >= n,
    daysSinceTax: (S: GameState, n: number) => S.day - S.ar.taxPaid >= n,
    dealsThisWeek: (S: GameState, n: number) =>
      !!S.ar.corners && S.hist.filter(h => h.a === 'deal' && S.day - h.d < 7).length >= n,
    ashDealsThisWeek: (S: GameState, n: number) =>
      S.hist.filter(h => h.a === 'deal' && ['velvet', 'halls'].includes(h.loc) && S.day - h.d < 7).length >= n,
    dexReady: (S: GameState) => S.ar.backed === 'dex' || N(S, 'dex').r >= 5 || chance(S, 'events', 0.15),
    dexRatesYou: (S: GameState) => N(S, 'dex').r >= 3 || aw(S, 'dex') >= T.gates.dexOffer,
    ltOffer: (S: GameState) => {
      const b = S.ar.boss;
      return (
        b !== 'you' &&
        !firmIsYours(S, 'arches') &&
        present(S, b!) &&
        N(S, b!).met &&
        !S.ar.lt &&
        !S.ar.war &&
        (S.ar.runs || 0) >= T.boss.runsForOffer &&
        regard(S, b) >= T.boss.rayRegardForOffer
      );
    },
    plotWarning: (S: GameState) => {
      const p = S.ar.plot;
      if (!isBoss(S) || !p || p.warned || !present(S, p.who)) return false;
      const w = members(S).find((id: NpcId) => id !== p.who && regard(S, id) >= 5 && N(S, id).crew);
      if (w) {
        S.ar.plot!.by = w;
        return true;
      }
      return false;
    },
    plotMove: (S: GameState) => {
      const p = S.ar.plot;
      return isBoss(S) && p && present(S, p.who) && S.day - p.d >= 3 && chance(S, 'events', 0.5);
    },
    someoneWantsARise: (S: GameState) => {
      const id = riseCandidate(S);
      if (id) S.flags.riseWho = id;
      return !!id;
    }
  });
  Object.assign(WORDS, {
    bossName: (S: GameState) => bossName(S),
    day: (S: GameState) => S.day,
    peace: (S: GameState) => T.arches.peace,
    tax: (S: GameState) => T.arches.tax,
    pension: (S: GameState) => money(T.boss.pension),
    warParty: (S: GameState) => (present(S, 'lee') ? 'Lee and two lads' : 'Three lads from the Arches'),
    coupCall: (S: GameState) => (S.ar.backed === 'dex' ? ' Your phone buzzes. Dex: “Now. Arches.”' : ''),
    taxCollector: (S: GameState) => (present(S, 'lee') ? 'Lee' : short(npc(S.ar.boss))),
    plotter: (S: GameState) => (S.ar.plot ? short(S.ar.plot.who) : ''),
    warner: (S: GameState) => (S.ar.plot && S.ar.plot.by ? short(S.ar.plot.by) : ''),
    runs: (S: GameState) => S.ar.runs,
    ltIntro: (S: GameState) =>
      S.ar.boss === 'ray' && present(S, 'lee')
        ? "Lee walks you into the back of the garage. Ray doesn't get up."
        : `${bossName(S)} waves you into the back of the garage.`,
    dexWantsChair: (S: GameState) =>
      S.ar.boss === 'ray' && present(S, 'dex') && !S.ar.dexOut ? 'Dex wants my chair. Everyone knows it. ' : '',
    riser: (S: GameState) => short(S.flags.riseWho),
    riserWage: (S: GameState) => money(wageOf(S, S.flags.riseWho)),
    riseLine: (S: GameState) =>
      pick(S, 'words', [
        "I'm doing the work. I want paying for it.",
        "Forty a week? I'm worth more than forty a week.",
        'Everyone knows what I bring in for you. I want more of it.'
      ])
  });
  Object.assign(VERBS, {
    line: (S: GameState, t: string) => t,
    remember: (S: GameState, id: NpcId, k: string, w: number, kind: string, d: Partial<NpcFeel>) =>
      remember(S, whoIs(S, id), k, w, kind, d),
    rememberAll: (S: GameState, ids: NpcId[], k: string, w: number, kind: string, d: Partial<NpcFeel>) =>
      ids.forEach((id: NpcId) => remember(S, id, k, w, kind, d)),
    ifPresent: (S: GameState, c: EffectCtx, id: NpcId, list: Clause[]) => {
      if (present(S, whoIs(S, id))) runEffects(S, list, c);
    },
    flagSet: (S: GameState, k: string, v: number | string) => {
      S.flags[k] = dayOr(S, v);
    },
    ar: (S: GameState, k: string, v: number | string) => {
      byName(S.ar)[k] = dayOr(S, v);
    },
    arAdd: (S: GameState, k: string, n: number) => {
      byName(S.ar)[k] += n;
    },
    spendFor: (S: GameState, path: string) => {
      S.cash -= tuned(path);
      S.spent += tuned(path);
    },
    rep: (S: GameState, n: number, loc: PlaceId) => addRep(S, n, loc),
    setRole: (S: GameState, id: NpcId, t: string) => setRole(S, id, t),
    moveTo: (S: GameState, id: NpcId, loc: PlaceId) => {
      N(S, id).loc = loc;
    },
    leaveCrew: (S: GameState, id: NpcId) => {
      (S.outOf = S.outOf || {})[id] = 1;
    },
    cornerTo: (S: GameState, k: string, who: BossId) => {
      S.ar.corners[k] = who;
      if (who !== 'you') delete S.ar.work[k];
    },
    noteFact: (S: GameState, k: string, t: string) => addFact(S, k, false, t),
    halveCase: (S: GameState) => {
      Object.keys(S.facts).forEach(k => {
        S.facts[k].w = Math.floor(S.facts[k].w / 2);
        if (S.facts[k].w <= 0) delete S.facts[k];
      });
    },
    // Being hit in a war: you lose a morning; enough hits and it ends.
    archesHit: (S: GameState) => {
      S.slot = Math.min(2, S.slot + 1);
      S.ar.hits = (S.ar.hits || 0) + 1;
      const k = myCorners(S)[0];
      const t: Happened[] = [{ k: 'line', t: "You'll be sore for a day. You lose tomorrow morning." }];
      if (S.ar.hits >= T.arches.warHits) {
        S.ar.war = false;
        S.ar.hits = 0;
        t.push({
          k: 'line',
          t: "After that, word comes down from the Arches: they've made their point. The war's over."
        });
      }
      if (k && chance(S, 'events', 0.5)) {
        S.ar.corners[k] = 'arches';
        delete S.ar.work[k];
        t.push({ k: 'cornerTaken', corner: k });
      }
      return { k: 'all', parts: t } as Happened;
    },
    // A firm's war on you: each hit costs you a morning; enough hits and they've made their point.
    firmHit: (S: GameState, flag: string, count: string) => {
      S.slot = Math.min(2, S.slot + 1);
      S.flags[count] = (S.flags[count] || 0) + 1;
      let t = 'You lose tomorrow morning.';
      if (S.flags[count] >= 3) {
        S.flags[flag] = 0;
        S.flags[count] = 0;
        t += " Word comes back: they've made their point. It's over.";
      }
      return t;
    },
    velvetHit: (S: GameState) => {
      S.slot = Math.min(2, S.slot + 1);
      S.flags.vhits = (S.flags.vhits || 0) + 1;
      let t = 'You lose tomorrow morning.';
      if (S.flags.vhits >= T.velvet.warHits) {
        S.flags.vwar = 0;
        t += " Word from Velvet: point made. It's over.";
      }
      return t;
    },
    wharfHit: (S: GameState) => {
      S.slot = Math.min(2, S.slot + 1);
      S.flags.whits = (S.flags.whits || 0) + 1;
      const t: Happened[] = [{ k: 'line', t: 'You lose tomorrow morning.' }];
      if (S.ar.roles && S.ar.roles.muscle && present(S, S.ar.roles.muscle)) {
        t[0] = { k: 'muscleWith', who: S.ar.roles.muscle };
        S.slot = Math.max(0, S.slot - 1);
        S.ar.grip += 0.3;
      }
      if (S.flags.whits >= 3) {
        S.flags.wwar = 0;
        t.push({ k: 'line', t: "Word from Saltwharf: Connie's made her point." });
      }
      return { k: 'all', parts: t } as Happened;
    },
    dexCoup: (S: GameState, there: PlaceId) => coup(S, there),
    rentCorner: (S: GameState) => {
      S.cash -= T.arches.cornerRent;
      S.spent += T.arches.cornerRent;
      S.ar.taxPaid = S.day;
      const k = Object.keys(CORNERS).find(k => S.ar.corners[k] === 'arches');
      if (k) {
        S.ar.corners[k] = 'you';
        S.ar.rent = { k, due: S.day + 7 };
      }
      remember(S, npc(S.ar.boss), 'rents-a-corner-off-us', 2, 'favour', { t: 1, r: 1 });
      return k
        ? ({ k: 'cornerRented', boss: S.ar.boss, corner: k, crew: hasCrew(S) } as Happened)
        : "There's no corner left to give.";
    },
    rayRetires: (S: GameState) => {
      S.ar.pension = T.boss.pension;
      leave(S, 'ray', 'Retired to Spain on your money');
      remember(S, 'ray', 'took-over-and-looked-after', 4, 'favour', { t: 3 });
      return { k: 'all', parts: takeOver(S, 'retire') } as Happened;
    },
    takeLieutenant: (S: GameState) => {
      const b = npc(S.ar.boss);
      S.ar.lt = true;
      remember(S, b, 'took-the-job-when-i', 3, 'favour', { t: 2, r: 2 });
      if (b !== 'dex' && present(S, 'dex') && !S.ar.dexOut)
        remember(S, 'dex', 'got-made-lieutenant-over-me', 4, 'talk', { t: -3, r: -1 });
      if (present(S, 'lee')) remember(S, 'lee', 'ray-trusts-them', 1, 'talk', { t: 1 });
      const k = Object.keys(CORNERS).find(k => S.ar.corners[k] === 'arches');
      if (k) S.ar.corners[k] = 'you';
      return { k: 'madeLt', boss: S.ar.boss, corner: k || null, crew: hasCrew(S), ray: b === 'ray' } as Happened;
    },
    frontUpToPlotter: (S: GameState) => {
      const id = S.ar.plot!.who;
      S.ar.plot = null;
      if (N(S, id).fe >= 3 || chance(S, 'events', 0.5)) {
        remember(S, id, 'called-me-out-in-front', 4, 'threat', { fe: 4, t: -1 });
        S.ar.grip += 1;
        return { k: 'plotterBacksDown', who: id } as Happened;
      }
      leave(S, id, 'Walked out of the Arches after a row with you');
      S.ar.grip += 0.5;
      return { k: 'plotterWalks', who: id } as Happened;
    },
    buyOffPlotter: (S: GameState) => {
      const id = S.ar.plot!.who;
      S.cash -= 200;
      S.spent += 200;
      S.ar.plot = null;
      remember(S, id, 'bought-me-off', 2, 'money', { t: 3 });
      return { k: 'plotterBought', who: id } as Happened;
    },
    ignoreWarning: (S: GameState) => {
      S.ar.plot!.warned = 1;
      remember(S, S.ar.plot!.by!, 'ignored-my-warning', 1, 'talk', { t: -1 });
    },
    resolvePlot: (S: GameState) => resolvePlot(S),
    giveRise: (S: GameState) => {
      const id = S.flags.riseWho,
        x = N(S, id);
      x.wage = wageOf(S, id) + T.money.rise;
      x.asked = S.day;
      remember(S, id, 'gave-me-a-rise', 2, 'favour', { t: 2, r: 0.5 });
    },
    askAgainSoon: (S: GameState) => {
      N(S, S.flags.riseWho).asked = S.day - 7;
    },
    refuseRise: (S: GameState) => {
      const id = S.flags.riseWho,
        x = N(S, id);
      x.asked = S.day;
      remember(S, id, 'wouldnt-pay-me-what-im', 2, 'talk', { t: -2 });
      if ((has(id, 'greedy') || has(id, 'ambitious')) && chance(S, 'events', 0.35)) {
        quitCrew(S, id);
        return { k: 'riseRefused', who: id, walked: true } as Happened;
      }
      return { k: 'riseRefused', who: id, walked: false } as Happened;
    }
  });
  ['ifPresent'].forEach(v => CTX.add(v));
  STORIES.forEach(st => {
    EVENTS[st.id] = {
      id: st.id,
      repeats: !!st.repeats,
      src: st,
      when: (S: GameState) => meets(S, st.when),
      title: (S: GameState) => fill(S, st.title),
      text: (S: GameState) => fill(S, st.text),
      choices: st.choices.map(ch => ({
        l: fillFixed(ch.l),
        h: ch.h,
        src: ch,
        ok: ch.needs ? (S: GameState) => meets(S, ch.needs) : undefined,
        run: (S: GameState) => {
          const c = { lines: [] as Words[], dice: 'events' as const };
          runEffects(S, ch.do, c);
          if (ch.say) c.lines.push(fill(S, ch.say));
          return {
            k: 'all',
            parts: c.lines.filter(Boolean).map(t => (typeof t === 'string' ? { k: 'line', t } : t))
          } as Happened;
        }
      }))
    };
  });
}
export { whoIs, tuned, dayOr, EVENTS, pickEvent, lintStory, hasCrew, initStories };
