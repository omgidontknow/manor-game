// ---------- Story events: the vocabulary they're written in, and how they run ----------
// The events themselves are data in content/events.js. Choices with one-off logic call a named verb here.
import { T } from '../tuning.ts';
import { NPCS } from '../content/people.ts';
import { CORNERS } from '../content/world.ts';
import { STORIES } from '../content/events.ts';
import { N, S, byName, keys, npc, regard, short } from '../state.ts';
import { addFact, chance, money, pickF, strength } from '../core.ts';
import { remember } from './memory.ts';
import { has } from './people.ts';
import { bossName, coup, leave, myCorners, present, quitCrew, setRole } from './arches.ts';
import { firmIsYours } from './firm.ts';
import { addRep, aw } from './standing.ts';
import { isBoss, members, resolvePlot, takeOver } from './boss.ts';
import { riseCandidate, wageOf } from './money.ts';
import { CTX, NEEDS, VERBS, WORDS, fill, lintAction, meets, runEffects } from './verbs.ts';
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

const whoIs = (id: StoryWho) =>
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
const dayOr = (v: number | string) => (v === '{day}' ? S.day : v);

// Compile the story data into the events the night uses.
const EVENTS: Record<string, StoryEvent> = {};

function pickEvent() {
  for (const st of STORIES) {
    const id = st.id;
    if (S.flags['ev_' + id] && !st.repeats) continue;
    if (EVENTS[id].when()) {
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
const cornerHowTo = () =>
  keys(NPCS).some(id => N(id).crew)
    ? 'Put one of your crew on it (from their person card) and it sells for you every night.'
    : "It earns nothing until someone works it: you'll need crew. Jaz, Ricky, Nadia and Sully might be persuaded.";
// What this module adds to the shared tables. sim/init.js runs it once all content has loaded.
function initStories() {
  Object.assign(NEEDS, {
    chance: (p: number) => chance(p),
    present: (id: NpcId) => present(whoIs(id)),
    met: (id: NpcId) => !!N(whoIs(id)).met,
    seen: (loc: PlaceId) => S.seen.includes(loc),
    ar: (k: string) => !!byName(S.ar)[k],
    bossIs: (id: NpcId) => S.ar.boss === id,
    backed: (id: NpcId) => S.ar.backed === id,
    gripBelow: (v: number | string) => S.ar.grip < tuned(v),
    rayCaseAtLeast: (v: number | string) => S.ar.webbRay! >= tuned(v),
    caseAtLeast: (n: number) => strength() >= n,
    regardAtLeast: (id: NpcId, v: number | string) => regard(whoIs(id)) >= tuned(v),
    regardBelow: (id: NpcId, v: number | string) => regard(whoIs(id)) < tuned(v),
    cashFor: (path: string) => S.cash >= tuned(path),
    daysAsBoss: (n: number) => S.day - S.ar.mine! >= n,
    daysSinceFlag: (k: string, n: number) => S.day - (S.flags[k] || -99) >= n,
    daysSinceTax: (n: number) => S.day - S.ar.taxPaid >= n,
    dealsThisWeek: (n: number) => !!S.ar.corners && S.hist.filter(h => h.a === 'deal' && S.day - h.d < 7).length >= n,
    ashDealsThisWeek: (n: number) =>
      S.hist.filter(h => h.a === 'deal' && ['velvet', 'halls'].includes(h.loc) && S.day - h.d < 7).length >= n,
    dexReady: () => S.ar.backed === 'dex' || N('dex').r >= 5 || chance(0.15),
    dexRatesYou: () => N('dex').r >= 3 || aw('dex') >= T.gates.dexOffer,
    ltOffer: () => {
      const b = S.ar.boss;
      return (
        b !== 'you' &&
        !firmIsYours('arches') &&
        present(b!) &&
        N(b!).met &&
        !S.ar.lt &&
        !S.ar.war &&
        (S.ar.runs || 0) >= T.boss.runsForOffer &&
        regard(b) >= T.boss.rayRegardForOffer
      );
    },
    plotWarning: () => {
      const p = S.ar.plot;
      if (!isBoss() || !p || p.warned || !present(p.who)) return false;
      const w = members().find((id: NpcId) => id !== p.who && regard(id) >= 5 && N(id).crew);
      if (w) {
        S.ar.plot!.by = w;
        return true;
      }
      return false;
    },
    plotMove: () => {
      const p = S.ar.plot;
      return isBoss() && p && present(p.who) && S.day - p.d >= 3 && chance(0.5);
    },
    someoneWantsARise: () => {
      const id = riseCandidate();
      if (id) S.flags.riseWho = id;
      return !!id;
    }
  });
  Object.assign(WORDS, {
    bossName: () => bossName(),
    day: () => S.day,
    peace: () => T.arches.peace,
    tax: () => T.arches.tax,
    pension: () => money(T.boss.pension),
    warParty: () => (present('lee') ? 'Lee and two lads' : 'Three lads from the Arches'),
    coupCall: () => (S.ar.backed === 'dex' ? ' Your phone buzzes. Dex: “Now. Arches.”' : ''),
    taxCollector: () => (present('lee') ? 'Lee' : short(npc(S.ar.boss))),
    plotter: () => (S.ar.plot ? short(S.ar.plot.who) : ''),
    warner: () => (S.ar.plot && S.ar.plot.by ? short(S.ar.plot.by) : ''),
    runs: () => S.ar.runs,
    ltIntro: () =>
      S.ar.boss === 'ray' && present('lee')
        ? "Lee walks you into the back of the garage. Ray doesn't get up."
        : `${bossName()} waves you into the back of the garage.`,
    dexWantsChair: () =>
      S.ar.boss === 'ray' && present('dex') && !S.ar.dexOut ? 'Dex wants my chair. Everyone knows it. ' : '',
    riser: () => short(S.flags.riseWho),
    riserWage: () => money(wageOf(S.flags.riseWho)),
    riseLine: () =>
      pickF([
        "I'm doing the work. I want paying for it.",
        "Forty a week? I'm worth more than forty a week.",
        'Everyone knows what I bring in for you. I want more of it.'
      ])
  });
  Object.assign(VERBS, {
    line: (t: string) => t,
    remember: (id: NpcId, k: string, w: number, kind: string, d: Partial<NpcFeel>) =>
      remember(whoIs(id), k, w, kind, d),
    rememberAll: (ids: NpcId[], k: string, w: number, kind: string, d: Partial<NpcFeel>) =>
      ids.forEach((id: NpcId) => remember(id, k, w, kind, d)),
    ifPresent: (c: EffectCtx, id: NpcId, list: Clause[]) => {
      if (present(whoIs(id))) runEffects(list, c);
    },
    flagSet: (k: string, v: number | string) => {
      S.flags[k] = dayOr(v);
    },
    ar: (k: string, v: number | string) => {
      byName(S.ar)[k] = dayOr(v);
    },
    arAdd: (k: string, n: number) => {
      byName(S.ar)[k] += n;
    },
    spendFor: (path: string) => {
      S.cash -= tuned(path);
    },
    rep: (n: number, loc: PlaceId) => addRep(n, loc),
    setRole: (id: NpcId, t: string) => setRole(id, t),
    moveTo: (id: NpcId, loc: PlaceId) => {
      N(id).loc = loc;
    },
    leaveCrew: (id: NpcId) => {
      (S.outOf = S.outOf || {})[id] = 1;
    },
    cornerTo: (k: string, who: BossId) => {
      S.ar.corners[k] = who;
      if (who !== 'you') delete S.ar.work[k];
    },
    noteFact: (k: string, t: string) => addFact(k, false, t),
    halveCase: () => {
      Object.keys(S.facts).forEach(k => {
        S.facts[k].w = Math.floor(S.facts[k].w / 2);
        if (S.facts[k].w <= 0) delete S.facts[k];
      });
    },
    // Being hit in a war: you lose a morning; enough hits and it ends.
    archesHit: () => {
      S.slot = Math.min(2, S.slot + 1);
      S.ar.hits = (S.ar.hits || 0) + 1;
      const k = myCorners()[0];
      let t = "You'll be sore for a day. You lose tomorrow morning.";
      if (S.ar.hits >= T.arches.warHits) {
        S.ar.war = false;
        S.ar.hits = 0;
        t += " After that, word comes down from the Arches: they've made their point. The war's over.";
      }
      if (k && chance(0.5)) {
        S.ar.corners[k] = 'arches';
        delete S.ar.work[k];
        t += ` They've taken back the ${CORNERS[k]}.`;
      }
      return t;
    },
    // A firm's war on you: each hit costs you a morning; enough hits and they've made their point.
    firmHit: (flag: string, count: string) => {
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
    velvetHit: () => {
      S.slot = Math.min(2, S.slot + 1);
      S.flags.vhits = (S.flags.vhits || 0) + 1;
      let t = 'You lose tomorrow morning.';
      if (S.flags.vhits >= T.velvet.warHits) {
        S.flags.vwar = 0;
        t += " Word from Velvet: point made. It's over.";
      }
      return t;
    },
    wharfHit: () => {
      S.slot = Math.min(2, S.slot + 1);
      S.flags.whits = (S.flags.whits || 0) + 1;
      let t = 'You lose tomorrow morning.';
      if (S.ar.roles && S.ar.roles.muscle && present(S.ar.roles.muscle)) {
        t = `${short(S.ar.roles.muscle)} was with you. Mick came off worse.`;
        S.slot = Math.max(0, S.slot - 1);
        S.ar.grip += 0.3;
      }
      if (S.flags.whits >= 3) {
        S.flags.wwar = 0;
        t += " Word from Saltwharf: Connie's made her point.";
      }
      return t;
    },
    dexCoup: (there: PlaceId) => coup(there),
    rentCorner: () => {
      S.cash -= T.arches.cornerRent;
      S.ar.taxPaid = S.day;
      const k = Object.keys(CORNERS).find(k => S.ar.corners[k] === 'arches');
      if (k) {
        S.ar.corners[k] = 'you';
        S.ar.rent = { k, due: S.day + 7 };
      }
      remember(npc(S.ar.boss), 'rents-a-corner-off-us', 2, 'favour', { t: 1, r: 1 });
      return k
        ? `${bossName()} thinks about it. “The ${CORNERS[k]}. £100 a week. Don't make me regret it.” ${cornerHowTo()}`
        : "There's no corner left to give.";
    },
    rayRetires: () => {
      S.ar.pension = T.boss.pension;
      leave('ray', 'Retired to Spain on your money');
      remember('ray', 'took-over-and-looked-after', 4, 'favour', { t: 3 });
      return takeOver('retire').join(' ');
    },
    takeLieutenant: () => {
      const b = npc(S.ar.boss);
      S.ar.lt = true;
      remember(b, 'took-the-job-when-i', 3, 'favour', { t: 2, r: 2 });
      if (b !== 'dex' && present('dex') && !S.ar.dexOut)
        remember('dex', 'got-made-lieutenant-over-me', 4, 'talk', { t: -3, r: -1 });
      if (present('lee')) remember('lee', 'ray-trusts-them', 1, 'talk', { t: 1 });
      const k = Object.keys(CORNERS).find(k => S.ar.corners[k] === 'arches');
      if (k) S.ar.corners[k] = 'you';
      return `${bossName()} nods once. “Good.”${k ? ` The ${CORNERS[k]} is yours to run. ${cornerHowTo()}` : ''}${b === 'ray' ? " When Ray goes, whenever that is, it's you he'll name." : " Being this close to the top, you can see exactly how it's held."}`;
    },
    frontUpToPlotter: () => {
      const id = S.ar.plot!.who;
      S.ar.plot = null;
      if (N(id).fe >= 3 || chance(0.5)) {
        remember(id, 'called-me-out-in-front', 4, 'threat', { fe: 4, t: -1 });
        S.ar.grip += 1;
        return `${short(id)} backs down in front of the whole garage. Nobody's talking now.`;
      }
      leave(id, 'Walked out of the Arches after a row with you');
      S.ar.grip += 0.5;
      return `${short(id)} walks out. They'll turn up somewhere. Probably with Connie.`;
    },
    buyOffPlotter: () => {
      const id = S.ar.plot!.who;
      S.cash -= 200;
      S.spent += 200;
      S.ar.plot = null;
      remember(id, 'bought-me-off', 2, 'money', { t: 3 });
      return `${short(id)} takes the envelope and stops talking. For now.`;
    },
    ignoreWarning: () => {
      S.ar.plot!.warned = 1;
      remember(S.ar.plot!.by!, 'ignored-my-warning', 1, 'talk', { t: -1 });
    },
    resolvePlot: () => resolvePlot(),
    giveRise: () => {
      const id = S.flags.riseWho,
        x = N(id);
      x.wage = wageOf(id) + T.money.rise;
      x.asked = S.day;
      remember(id, 'gave-me-a-rise', 2, 'favour', { t: 2, r: 0.5 });
    },
    askAgainSoon: () => {
      N(S.flags.riseWho).asked = S.day - 7;
    },
    refuseRise: () => {
      const id = S.flags.riseWho,
        x = N(id);
      x.asked = S.day;
      remember(id, 'wouldnt-pay-me-what-im', 2, 'talk', { t: -2 });
      if ((has(id, 'greedy') || has(id, 'ambitious')) && chance(0.35)) {
        quitCrew(id);
        return `${short(id)} laughs. “Then find someone else.” They've walked.`;
      }
      return `${short(id)} says nothing. Which says plenty.`;
    }
  });
  ['ifPresent'].forEach(v => CTX.add(v));
  STORIES.forEach(st => {
    EVENTS[st.id] = {
      id: st.id,
      repeats: !!st.repeats,
      src: st,
      when: () => meets(st.when),
      title: () => fill(st.title),
      text: () => fill(st.text),
      choices: st.choices.map(ch => ({
        l: fill(ch.l),
        h: ch.h,
        src: ch,
        ok: ch.needs ? () => meets(ch.needs) : undefined,
        run: () => {
          const c = { lines: [] as string[] };
          runEffects(ch.do, c);
          if (ch.say) c.lines.push(fill(ch.say));
          return c.lines.filter(Boolean).join(' ');
        }
      }))
    };
  });
}
export { whoIs, tuned, dayOr, EVENTS, pickEvent, lintStory, cornerHowTo, initStories };
