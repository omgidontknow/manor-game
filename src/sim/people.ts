import type { Doing } from '../offer.ts';
import type { GameState } from '../types.ts';
import { T } from '../tuning.ts';
import { onceADay } from './turn.ts';
import { LOCS } from '../content/places.ts';
import { FAVOURS, INTEL, NPCS } from '../content/people.ts';
import { TRADE } from '../content/trade.ts';
import { meets } from './verbs.ts';
import { CORNERS, CORNER_LOC, CREWS, FIRMS } from '../content/world.ts';
import { RACKETS } from '../content/rackets.ts';
import { N, isOut, keys, lyingLow, regard, short } from '../state.ts';
import { canTell } from './phone.ts';
import { addFact, chance, dateShort, factSince, factText, heat, log, pick, tagGot } from '../core.ts';
import { SCARED, aboutYou, memLine, say, stillTrue } from '../reveal.ts';
import { knowFace } from './police.ts';
import { has_mem, remember, spread, trimMem } from './memory.ts';
import { runJob } from './jobs.ts';
import { canRecruit, myCorners, present, quitCrew } from './arches.ts';
import { firmOf } from './firm.ts';
import { askTip, tagTip } from './tips.ts';
import { actsFor, addRep, aw, hear } from './standing.ts';
import { aboutTiesOf, catchUp } from './news.ts';
import { ROLE_N, isBoss, members, roleOf, setRoleFor } from './boss.ts';
import { home } from './home.ts';
import { askActs, callbackFor, callbackLine } from './character.ts';
import { bentActs, offerHonest } from './bent.ts';
import { racketOf, racketPersonActs } from './own.ts';
import { speak } from './speech.ts';
import type { Action, NpcFeel, NpcId, NpcState, PlaceId, Said, Words } from '../types.ts';

const clamp = (v: number) => Math.max(-10, Math.min(10, v));
const has = (id: NpcId, t: string) => NPCS[id].tr.includes(t);
const crewOf = (id: NpcId) => firmOf(id);
// Does this person still belong to their crew? Running the Arches yourself, only those still working for you do.
// An informant adds to your case only when there's something new to tell: evidence newer than their last tip.
// (Without this, someone who dislikes you strengthens the case night after night while you do nothing.)
function inform(S: GameState, k: string, text: Words) {
  const f = S.facts[k],
    since = f ? (f.last ?? f.day) : -Infinity,
    newer = Object.keys(S.facts).some(o => o !== k && (S.facts[o].last ?? S.facts[o].day) > since);
  if (newer) addFact(S, k, false, text);
}
function belongs(S: GameState, id: NpcId) {
  const c = crewOf(id);
  if (!c) return true;
  if ((S.outOf || {})[id]) return false;
  if (c === 'arches') {
    if (S.ar.boss === id) return true;
    if (isBoss(S)) return !!N(S, id).crew;
    return members(S).includes(id);
  }
  return true;
}
// Where someone is follows from what they're doing: working a corner puts them on it; in custody, nowhere you can visit
// (they keep their usual place); out of a crew, away from its base.
const cornerOf = (S: GameState, id: NpcId) =>
  S.ar && S.ar.work && Object.keys(S.ar.work).find(k => S.ar.work[k] === id);
const locOf = (S: GameState, id: NpcId) => {
  const k = cornerOf(S, id);
  if (k && !isOut(S, N(S, id))) return CORNER_LOC[k];
  const rk = racketOf(S, id);
  if (rk && !isOut(S, N(S, id))) return RACKETS[rk].where; // running a racket: where it's run from
  const runs = S.firms && keys(S.firms).find(f => S.firms[f].installed === id && S.firms[f].boss === id);
  if (runs) return FIRMS[runs].base; // running a firm for you: at its base
  const l = N(S, id).loc || NPCS[id].loc,
    c = crewOf(id);
  return c && l === CREWS[c].base && !belongs(S, id) ? NPCS[id].outTo || CREWS[c].outTo : l;
};
// Every person's starting state. (fromEntries can't know it gets every id, hence the cast.)
const initNpc = () =>
  Object.fromEntries(
    Object.entries(NPCS).map(([id, d]): [string, NpcState] => [
      id,
      { t: d.t, fe: 0, r: d.r, met: !!d.met, mem: [], crew: false, h: 0, jobs: [], out: 0, used: 0 }
    ])
  ) as Record<NpcId, NpcState>;

// Traits change how strongly events land.
function feel(S: GameState, id: NpcId, kind: string, d: Partial<NpcFeel>) {
  const x = N(S, id);
  let t = d.t || 0,
    fe = d.fe || 0,
    r = d.r || 0;
  if (kind === 'money' && t > 0 && (has(id, 'greedy') || has(id, 'desperate'))) t *= 2;
  if (kind === 'money' && has(id, 'honest')) t = 0;
  if (kind === 'threat') {
    fe *= has(id, 'scared') ? 2 : has(id, 'cautious') ? 1.5 : has(id, 'violent') ? 0.5 : 1;
    if (has(id, 'proud')) t *= 2;
  }
  x.t = clamp(x.t + t);
  x.fe = clamp(x.fe + fe);
  x.r = clamp(x.r + r);
}

function talk(S: GameState, id: NpcId) {
  const x = N(S, id);
  Object.values(S.firms || {}).forEach(F => {
    if (F.installed === id) F.seen = S.day;
  });
  if (S.own && S.own.runBy === id) S.own.seen = S.day; // visiting the person who runs a firm for you
  if (id === 'webb' || id === 'nair') {
    heat(S, locOf(S, id), 1);
    log(S, { k: 'copWrites', who: id }, 'bad');
    return;
  }
  if (id === 'ray' && aw(S, 'ray') < T.gates.rayAwareness && !N(S, 'ray').met) {
    log(S, { k: 'rayNobody' }, 'bad', 'lee');
    N(S, 'lee').met = true;
    remember(S, 'lee', 'tried-to-get-to-ray', 1, 'talk', { r: -0.3 });
    return;
  }
  if (
    id === 'kostas' &&
    !N(S, 'kostas').met &&
    aw(S, 'kostas') < T.gates.kostasAwareness &&
    !(aw(S, 'kostas') >= T.gates.kostasWithTrust && N(S, 'kostas').t >= 2)
  ) {
    log(S, { k: 'kostasBlank' });
    return;
  }
  const first = !x.met;
  x.met = true;
  if (first) {
    remember(S, id, 'we-met', 1, 'talk', { t: 0.5 });
    hear(S, id, 1.5);
  } else if (x.talked !== S.day) remember(S, id, 'dealt-with', T.news.talk, 'talk', { t: 0.3 }); // every conversation counts towards closeness
  x.talked = S.day;
  if (NPCS[id].police) knowFace(S, id, 0.5);
  if (id === 'reid') {
    heat(S, 'high', 0.5);
    log(S, { k: 'reidTalk', said: say(S, id) });
    return;
  }
  const cb = !first && !NPCS[id].police && callbackFor(S, id);
  log(S, {
    k: 'talk',
    who: id,
    said: first && stillTrue(S, NPCS[id].line) ? NPCS[id].line : cb ? callbackLine(S, id, cb) : say(S, id)
  });
  if (cb) S.today[S.today.length - 1].cb = memLine(S, id, cb);
}
function bung(S: GameState, id: NpcId) {
  const x = N(S, id),
    recent = x.bung && S.day - x.bung < 3;
  S.cash -= 20;
  S.spent += 20;
  x.bung = S.day;
  remember(S, id, 'you-gave-me-money', 1, 'money', { t: recent ? 0.5 : 1 });
  log(S, { k: 'bung', who: id, said: speak(S, id, 'bung'), again: !!recent });
}
// People let you help them once they know you: you've dealt with them on a couple of different days, or what they've
// heard about you is good enough that they don't need to.
const daysKnown = (S: GameState, id: NpcId) =>
  new Set(
    N(S, id)
      .mem.filter(m => !m.src)
      .map(m => m.d)
  ).size + (Object.keys(N(S, id).gist || {}).length ? 1 : 0);
const letsYouHelp = (S: GameState, id: NpcId) =>
  N(S, id).met && (daysKnown(S, id) >= T.character.helpAfterDays || regard(S, id) >= T.character.helpOnRegard);
// A favour is something they need doing, not a button: a one-off (Jaz's mum's furniture) is done once, and a chore
// (minding the shop) comes round again after some days. It used to be offered again the same evening.
const favourDone = (S: GameState, id: NpcId): number | undefined => S.flags['favour:' + id];
const favourNext = (S: GameState, id: NpcId): number | null => {
  const d = favourDone(S, id);
  if (d == null) return S.day;
  const gap = FAVOURS[id]![4];
  return gap ? d + gap : null;
};
function favour(S: GameState, id: NpcId) {
  const f = FAVOURS[id]!;
  S.flags['favour:' + id] = S.day;
  if (f[2]) {
    S.cash -= f[2];
    S.spent += f[2];
  }
  remember(S, id, 'you-helped-me-out', 2, 'favour', { t: 1.5, r: 0.5 }, { a: { did: f[3] } });
  spread(S, id, true, 'helped');
  addRep(S, 0.2);
  if (id === 'taz') {
    heat(S, 'ferndale', 1);
    addRep(S, 0.5);
  }
  log(S, { k: 'helped', who: id, did: f[0], said: speak(S, id, 'thanks') }, 'good');
}
function ask(S: GameState, id: NpcId) {
  const x = N(S, id),
    g = regard(S, id);
  if (g < 2 && x.fe < 5) {
    remember(S, id, 'you-came-round-asking-questions', 1, 'talk', { t: -0.3 });
    log(S, { k: 'noTell', who: id }, 'bad');
    return;
  }
  if (g < 2) remember(S, id, 'you-leaned-on-me-for', 2, 'threat', { t: -1 });
  if (id === 'jaz' && S.facts.sully) {
    S.facts.sully.known = true;
    log(S, { k: 'jazSully' }, 'bad');
    return;
  }
  // They also pass on anything waiting about themselves or the people they know.
  catchUp(S, aboutTiesOf(id), short(id));
  askTip(S, id);
  // The word of the trade, a little at a time (content/trade.ts): not from the police, and every few days at most.
  const tr = !NPCS[id].police ? tradeNext(S) : undefined;
  if (tr && chance(S, 'people', T.trade.chance)) {
    S.flags['trade-' + tr.id] = 1;
    S.flags.tradeLast = S.day;
    log(S, { k: 'intel', who: id, said: tr.says });
    return;
  }
  const hid = Object.keys(S.facts).filter(k => !S.facts[k].known);
  if (hid.length && chance(S, 'people', 0.45)) {
    const k = pick(S, 'people', hid);
    S.facts[k].known = true;
    log(S, { k: 'policeKnow', who: id, knows: factText(S, k), since: factSince(S, k) }, 'bad');
    return;
  }
  log(S, { k: 'intel', who: id, said: INTEL[id] && stillTrue(S, INTEL[id]) ? INTEL[id] : 'Nothing worth telling.' });
}
function recruit(S: GameState, id: NpcId) {
  const x = N(S, id);
  if (id === 'jaz' && has_mem(S, 'kai', 'you-threatened-me')) {
    remember(S, 'jaz', 'asked-me-in-after-what', 2, 'talk', { t: -1 });
    log(S, { k: 'jazNo' }, 'bad');
    return;
  }
  if (!home(S)) {
    remember(S, id, 'you-pushed-me-to-join', 1, 'talk', { t: -0.3 });
    log(
      S,
      {
        k: 'recruit',
        who: id,
        yes: false,
        said: pick(S, 'words', [
          "You haven't even got a roof. Ask me when you have.",
          'Join you where? You sleep in stairwells.',
          'Sort your own life out first.'
        ])
      },
      'bad'
    );
    return;
  }
  const p = Math.max(0.1, Math.min(0.9, 0.2 + 0.09 * regard(S, id)));
  if (chance(S, 'people', p)) {
    x.crew = true;
    x.h = 0;
    x.jobs = [];
    remember(S, id, 'you-brought-me-in', 2, 'favour', { t: 1 });
    addRep(S, 1);
    log(
      S,
      {
        k: 'recruit',
        who: id,
        yes: true,
        said: pick(S, 'words', ["Go on then. Don't make me regret it.", 'About time someone asked.', "What's my cut?"])
      },
      'good'
    );
  } else {
    // Asking once and hearing no costs nothing; asking again within the week is pushing, and that grates.
    // (It used to cost goodwill every time: a Friendly Jaz went Neutral for being asked once.)
    const asked = x.mem.some(m => /^you-(asked|pushed)-me-to-join$/.test(m.k) && S.day - m.d < T.recruit.pushDays);
    if (asked) remember(S, id, 'you-pushed-me-to-join', 1, 'talk', { t: -0.5 });
    else remember(S, id, 'you-asked-me-to-join', 1, 'talk', {});
    // the no gives the real reason: they don't know you well enough yet, or they do but you're not going anywhere
    log(
      S,
      {
        k: 'recruit',
        who: id,
        yes: false,
        said: asked
          ? "I said not yet. Don't push it."
          : regard(S, id) < T.recruit.knowWell
            ? "I don't know you well enough for that."
            : "Not yet. Prove you're going somewhere."
      },
      'bad'
    );
  }
}
function threaten(S: GameState, id: NpcId) {
  heat(S, S.sel, 1);
  if (chance(S, 'people', 0.15)) addFact(S, 'threats');
  const hit = (has(id, 'violent') ? 0.5 : has(id, 'proud') && !has(id, 'scared') ? 0.2 : 0) * (1 - (S.fit || 0) * 0.12);
  if (chance(S, 'people', hit)) {
    remember(S, id, 'stood-up-to-you', 1, 'threat', { r: -0.5, t: -1 });
    S.slot++;
    log(S, { k: 'hitBack', who: id }, 'bad');
    return;
  }
  remember(S, id, 'you-threatened-me', 3, 'threat', { fe: 3, t: -2, r: 1 });
  addRep(S, 0.5);
  spread(S, id, false, 'threatened');
  log(S, { k: 'backsDown', who: id, said: pick(S, 'words', SCARED) }, 'bad');
}
function lookOutKai(S: GameState) {
  S.cash -= 20;
  S.spent += 20;
  remember(S, 'kai', 'you-looked-out-for-me', 2, 'favour', { t: 2 });
  remember(S, 'jaz', 'you-looked-out-for-kai', 2, 'favour', { t: 1.5 });
  remember(S, 'dex', 'messed-with-my-runner', 2, 'talk', { t: -1, r: -0.5 });
  if (N(S, 'reid').met) remember(S, 'reid', 'looked-out-for-kai-bennett', 1, 'talk', { t: 0.5 });
  log(S, { k: 'kai' }, 'good');
}
function bribePike(S: GameState) {
  S.cash -= 100;
  S.spent += 100;
  const x = N(S, 'pike');
  x.met = true;
  x.bribed = true;
  remember(S, 'pike', 'you-paid-me', 2, 'money', { t: 1.5 });
  const hid = Object.keys(S.facts).filter(k => !S.facts[k].known);
  if (hid.length) {
    const k = pick(S, 'people', hid);
    S.facts[k].known = true;
    log(S, { k: 'pike', knows: factText(S, k) }, 'bad');
  } else log(S, { k: 'pike', knows: null });
}

function pacts(S: GameState, id: NpcId): Action[] {
  const x = N(S, id),
    nm = short(id),
    A: Action[] = [];
  if (id === 'webb' || id === 'nair') return [{ l: { k: 'tryTalk', who: id }, run: () => talk(S, id) }];
  A.push({ l: { k: 'talk', who: id, met: !!x.met }, run: () => talk(S, id) });
  if (id === 'pike') {
    A.push({
      l: 'Slip Pike £100',
      h: "He hears what the station hears. He'll want more next time",
      ok: () => S.cash >= 100,
      run: bribePike
    });
    return [...A, ...bentActs(S, id)];
  }
  if (id === 'barlow') {
    A.push({
      l: 'Slip Barlow £80',
      h: 'The dock gate opens for a week, and he talks',
      ok: () => S.cash >= 80,
      run: () => {
        S.cash -= 80;
        S.spent += 80;
        S.gate = S.day + 7;
        x.met = true;
        x.bribed = true;
        remember(S, 'barlow', 'you-paid-me', 2, 'money', { t: 1.5 });
        log(S, { k: 'barlowGate' }, 'bad');
      }
    });
    return [...A, ...bentActs(S, id)];
  }
  if (id === 'dunn') {
    A.push({
      l: 'Slip Dunn £60',
      h: "He'll tell you what Central are saying",
      ok: () => S.cash >= 60,
      run: () => {
        S.cash -= 60;
        S.spent += 60;
        x.met = true;
        x.bribed = true;
        remember(S, 'dunn', 'you-paid-me', 2, 'money', { t: 1.5 });
        const hid = Object.keys(S.facts).filter(k => !S.facts[k].known);
        if (hid.length) {
          const k = pick(S, 'people', hid);
          S.facts[k].known = true;
          log(S, { k: 'dunn', knows: factText(S, k) }, 'bad');
        } else log(S, { k: 'dunn', knows: null });
      }
    });
    return [...A, ...bentActs(S, id)];
  }
  if (id === 'reid' || id === 'adeyemi') A.push(offerHonest(S, id));
  if (NPCS[id].police) return A;
  A.push({
    l: { k: 'bung', who: id, cash: 20, met: !!x.met },
    ok: () => S.cash >= 20 && x.met,
    run: () => bung(S, id)
  });
  if (FAVOURS[id])
    A.push({
      l: {
        k: 'favour',
        who: id,
        met: !!x.met,
        lets: !!letsYouHelp(S, id),
        next: favourNext(S, id) ?? 0,
        wait: (favourNext(S, id) ?? 0) - S.day
      },
      hide: (s: GameState) => favourNext(s, id) == null,
      ok: () => letsYouHelp(S, id) && S.cash >= FAVOURS[id]![2] && S.day >= favourNext(S, id)!,
      run: () => favour(S, id)
    });
  if (id === 'kai')
    A.push({
      l: 'Look out for Kai',
      h: "£20 and a word: stay off the corners. Dex won't like it",
      ok: () => S.cash >= 20,
      run: lookOutKai
    });
  A.push({
    l: { k: 'askHeard', who: id, met: !!x.met },
    ok: () => x.met,
    run: () => ask(S, id)
  });
  if (x.crew && !lyingLow(S, x) && !cornerOf(S, id) && !racketOf(S, id)) {
    const pay = T.crewHeat.lowPay * T.crewHeat.lowDays;
    A.push({
      l: { k: 'crewLow', who: id, cash: pay, days: T.crewHeat.lowDays },
      ok: () => S.cash >= pay && !isOut(S, x),
      run: () => {
        S.cash -= pay;
        S.spent += pay;
        x.low = S.day + T.crewHeat.lowDays;
        log(S, { k: 'crewLow', who: id, until: x.low });
      }
    });
  }
  if (x.crew && !lyingLow(S, x)) {
    const on = Object.keys(S.ar.work).find(k => S.ar.work[k] === id);
    if (on) A.push(takeOffCorner(S, id, on));
    else if (freeForCorner(S, id))
      myCorners(S)
        .filter(k => !S.ar.work[k])
        .forEach(k => A.push(putOnCorner(S, id, k)));
    racketPersonActs(S, id).forEach(a => A.push(a));
  }
  if (isBoss(S) && x.crew && members(S).includes(id))
    Object.keys(ROLE_N)
      .filter(r => S.ar.roles![r] !== id)
      .forEach(r =>
        A.push({
          l: {
            k: 'makeRole',
            who: id,
            role: ROLE_N[r],
            holder: S.ar.roles![r] && present(S, S.ar.roles![r]) ? S.ar.roles![r] : null
          },
          free: 1,
          run: () => setRoleFor(S, id, r)
        })
      );
  if (canRecruit(S, id) && !x.crew)
    A.push({
      l: { k: 'join', who: id, met: !!x.met },
      ok: () => x.met,
      run: () => recruit(S, id)
    });
  A.push({
    l: { k: 'threaten', who: id, met: !!x.met, violent: !!has(id, 'violent') },
    ok: () => x.met,
    run: () => threaten(S, id)
  });
  A.unshift(...askActs(S, id));
  return A.map(a => onceADay(S, a));
}

// The next line of the word of the trade that's true now, if it's been long enough since the last.
const tradeNext = (S: GameState) =>
  S.day - ((S.flags.tradeLast as number) ?? -99) >= T.trade.gapDays
    ? TRADE.find(l => !S.flags['trade-' + l.id] && meets(S, l.when))
    : undefined;
// Your crew bring the word of the trade up themselves now and then, without being asked: in person, or by text.
function crewTrade(S: GameState, news: Said[]) {
  const tr = tradeNext(S);
  if (!tr) return;
  const who = keys(S.npc).find(id => N(S, id).crew && present(S, id) && !isOut(S, N(S, id)) && canTell(S, id));
  if (!who || !chance(S, 'people', T.trade.crewChance)) return;
  S.flags['trade-' + tr.id] = 1;
  S.flags.tradeLast = S.day;
  aboutYou(news, [short(who), tr.says]);
}
// Each night, people act on how they feel.
function npcDay(S: GameState): Said[] {
  const news: Said[] = [];
  for (const id of keys(S.npc)) {
    const x = S.npc[id];
    x.mem.forEach(m => {
      if (m.w < 3) m.w -= 0.15;
    });
    trimMem(x);
    if (x.crew) {
      // Crew expect to work. A week straight with no day off and they ask for one; only if you keep working them
      // after asking do they hold it against you (once for that stretch). A day off and it's forgotten. [INVENTED]
      const today = x.jobs.includes(S.day);
      let run = 0;
      while (x.jobs.includes(S.day - run)) run++;
      if (!today) x.tired = undefined;
      else if (x.tired != null && x.tired < S.day && S.day - (x.worn ?? -99) >= T.crewWork.dayOffAfter) {
        x.worn = S.day;
        remember(S, id, 'youre-working-me-into-the', 1, 'talk', { t: -1 });
      } else if (x.tired == null && run >= T.crewWork.dayOffAfter && present(S, id) && canTell(S, id)) {
        x.tired = S.day;
        aboutYou(news, [short(id), { k: 'crewTired', days: run }]);
      }
      x.h = Math.max(0, x.h - (lyingLow(S, x) ? T.crewHeat.lowCool : 1));
      // Someone the police are onto tells you, once each time it builds up, so you can stand them down.
      if (x.h < T.crewHeat.warnHeat / 2) x.hw = false;
      else if (
        x.h >= T.crewHeat.warnHeat &&
        !x.hw &&
        !isOut(S, x) &&
        !lyingLow(S, x) &&
        present(S, id) &&
        canTell(S, id)
      ) {
        x.hw = true;
        aboutYou(news, [short(id), { k: 'crewHot' }]);
      }
    }
  }
  for (const id of keys(S.npc)) {
    const x = S.npc[id];
    if (!x.met || NPCS[id].police) continue;
    const g = regard(S, id);
    if (g >= 5 && chance(S, 'people', 0.25)) {
      const hid = Object.keys(S.facts).filter(k => !S.facts[k].known);
      if (hid.length) {
        const k = pick(S, 'people', hid);
        S.facts[k].known = true;
        aboutYou(news, [short(id), { k: 'warnKnows', knows: factText(S, k), since: factSince(S, k) }]);
      }
    }
    if (g <= -5 && (has(id, 'talkative') || has(id, 'greedy')) && chance(S, 'people', 0.2))
      inform(S, `grass-${id}`, { k: 'grassFact', who: id });
    if (x.crew && g <= -2) {
      quitCrew(S, id);
      news.push([short(id), "I'm out. Find another mug.", { must: 1 }]);
      if (chance(S, 'people', 0.3)) inform(S, `grass-${id}`, { k: 'grassFact', who: id });
    }
  }
  // Sully tells the police what he's heard, if he isn't on your side. He needs something to tell: he must have heard
  // enough about what you do (awareness). Having met you once isn't grounds (it used to be: day 4, after one chat).
  const sully = N(S, 'sully');
  if ((sully.aw || 0) >= T.police.informAware && regard(S, 'sully') < 4 && chance(S, 'people', 0.25))
    inform(S, 'sully', "An informant on the estate says you're behind the thefts");
  const pk = N(S, 'pike');
  if (pk.bribed && regard(S, 'pike') < 1 && chance(S, 'people', 0.2))
    inform(S, 'pike', 'PCSO Pike gave DS Webb your name');
  pk.t = Math.max(-3, pk.t - 0.3);
  keys(NPCS)
    .filter(id => NPCS[id].police)
    .forEach(id => {
      const x = N(S, id);
      x.fam = Math.max(0, (x.fam || 0) - 0.1);
    });
  if (N(S, 'dex').r >= 4 && !S.flags.dex) {
    S.flags.dex = 1;
    news.push(['Dex', "Ray's getting soft. When the time comes, I'll remember who backed me."]);
  }
  if (N(S, 'kai').t >= 4 && !S.flags.kai) {
    S.flags.kai = 1;
    news.push(['Jaz', "Kai's been coming home before dark. Whatever you said to him, thanks."]);
  }
  if (has_mem(S, 'kai', 'you-threatened-me') && !S.flags.kaiHurt) {
    S.flags.kaiHurt = 1;
    news.push(['Jaz', "You leaned on Kai? He's fifteen. Don't come near my family.", { must: 1, channel: 'visit' }]); // she comes and finds you
  }
  crewTrade(S, news);
  return news;
}

function sendCrew(S: GameState, cid: NpcId, i: number) {
  const a = actsFor(S, S.sel)[i],
    c = N(S, cid);
  if (!a || !a.def || !crewFree(S, cid) || (a.ok && !a.ok(S))) return;
  const n0 = S.today.length,
    g0 = S.goods.length;
  S.actFrom = S.logN || 0;
  runJob(S, a.def, cid);
  tagGot(S, g0, n0);
  if (a.opp) {
    const o = (S.opps || []).find(o => o.k === a.oppK);
    if (o) tagTip(S, n0, o, 'done');
  }
  c.used = S.day;
  // A tip they brought you themselves is work they asked for: it doesn't count towards overwork.
  const own = a.opp && (S.opps || []).some(o => o.k === a.oppK && o.who === cid);
  if (!own) c.jobs.push(S.day);
  c.did = { d: S.day, l: a.l, loc: S.sel };
  if (a.opp) S.opps = S.opps!.filter(o => o.k !== a.oppK || o.loc !== S.sel); // a tip is one time only, whoever does it
}
// What a crew member is up to, for the crew list (the screen words it).
function crewStatus(S: GameState, id: NpcId) {
  const x = N(S, id),
    corner = Object.keys(S.ar.work || {}).find(k => S.ar.work[k] === id),
    role = roleOf(S, id);
  const rk = racketOf(S, id),
    doing: Doing = isOut(S, x)
      ? { k: 'custody', until: x.out }
      : lyingLow(S, x)
        ? { k: 'lyingLow', until: x.low! }
        : corner
          ? { k: 'corner', corner }
          : rk
            ? { k: 'racket', racket: rk }
            : x.used === S.day && x.did && x.did.d === S.day
              ? { k: 'did', what: x.did.l, at: x.did.loc }
              : x.used === S.day
                ? { k: 'busy' }
                : { k: 'free' };
  return { role: role ? ROLE_N[role] : null, doing, free: crewFree(S, id), tired: x.tired != null };
}
const crewFree = (S: GameState, cid: NpcId) => {
  const c = N(S, cid);
  return (
    c.crew &&
    !isOut(S, c) &&
    !lyingLow(S, c) &&
    c.used !== S.day &&
    !Object.values(S.ar.work).includes(cid) &&
    !racketOf(S, cid)
  );
};

// Who you can put on a corner, wherever it's offered (their card or the corner's place): on your crew, around, not
// in custody, and not already on a corner or running a racket.
const freeForCorner = (S: GameState, id: NpcId) =>
  N(S, id).crew &&
  present(S, id) &&
  !isOut(S, N(S, id)) &&
  !lyingLow(S, N(S, id)) &&
  !cornerOf(S, id) &&
  !racketOf(S, id);
// Putting crew on your corners and taking them off: from a crew member's card, or at the corner's own place.
function putOnCorner(S: GameState, id: NpcId, k: string): Action {
  const x = N(S, id);
  return {
    l: { k: 'cornerOn', who: id, corner: k },
    ok: () => !isOut(S, x),
    run: () => {
      S.ar.work[k] = id;
      remember(S, id, 'trusted-me-with-a-corner', 1, 'favour', { t: 0.5 });
      log(S, { k: 'onCorner', who: id, corner: k });
    }
  };
}
function takeOffCorner(S: GameState, id: NpcId, k: string): Action {
  return {
    l: { k: 'cornerOff', who: id, corner: k },
    run: () => {
      delete S.ar.work[k];
      log(S, { k: 'offCorner', who: id, corner: k });
    }
  };
}
function cornerActs(S: GameState, loc: PlaceId): Action[] {
  const A: Action[] = [],
    free = keys(NPCS).filter(id => freeForCorner(S, id));
  myCorners(S)
    .filter(k => CORNER_LOC[k] === loc)
    .forEach(k => {
      const w = S.ar.work[k];
      if (w) A.push(takeOffCorner(S, w, k));
      else if (free.length) free.forEach(id => A.push(putOnCorner(S, id, k)));
      else
        A.push({
          l: { k: 'cornerNobody', corner: k, crew: keys(NPCS).some(id => N(S, id).crew) },
          ok: () => false,
          run: () => {}
        });
    });
  return A;
}
export {
  clamp,
  has,
  crewOf,
  belongs,
  cornerOf,
  locOf,
  initNpc,
  feel,
  talk,
  bung,
  daysKnown,
  letsYouHelp,
  favour,
  ask,
  recruit,
  threaten,
  lookOutKai,
  bribePike,
  pacts,
  npcDay,
  sendCrew,
  crewStatus,
  crewFree,
  putOnCorner,
  takeOffCorner,
  cornerActs
};
