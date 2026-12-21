import type { GameState } from '../types.ts';
import { T } from '../tuning.ts';
import { LOCS } from '../content/places.ts';
import { FAVOURS, INTEL, NPCS } from '../content/people.ts';
import { CORNERS, CORNER_LOC, CREWS, FIRMS } from '../content/world.ts';
import { RACKETS } from '../content/rackets.ts';
import { N, isOut, keys, regard, short } from '../state.ts';
import { addFact, chance, dateShort, factText, heat, log, pick, tagGot } from '../core.ts';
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
import { racketOf, racketPersonActs } from './own.ts';
import { speak } from './speech.ts';
import type { Action, NpcFeel, NpcId, NpcState, PlaceId, Said } from '../types.ts';

const clamp = (v: number) => Math.max(-10, Math.min(10, v));
const has = (id: NpcId, t: string) => NPCS[id].tr.includes(t);
const crewOf = (id: NpcId) => firmOf(id);
// Does this person still belong to their crew? Running the Arches yourself, only those still working for you do.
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
    log(S, `${NPCS[id].n} looks up, then back down at the file. They wrote something.`, 'bad');
    return;
  }
  if (id === 'ray' && aw(S, 'ray') < T.gates.rayAwareness && !N(S, 'ray').met) {
    log(S, "Lee steps in front of you. “Ray doesn't see nobodies.”", 'bad', 'lee');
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
    log(S, 'Kostas serves you chips and looks straight through you.');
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
    log(S, `PC Reid: “${say(S, id)}” She's memorising your face.`);
    return;
  }
  const cb = !first && !NPCS[id].police && callbackFor(S, id);
  log(
    S,
    `${short(id)}: “${first && stillTrue(S, NPCS[id].line) ? NPCS[id].line : cb ? callbackLine(S, id, cb) : say(S, id)}”`
  );
  if (cb) S.today[S.today.length - 1].cb = memLine(S, id, cb);
}
function bung(S: GameState, id: NpcId) {
  const x = N(S, id),
    recent = x.bung && S.day - x.bung < 3;
  S.cash -= 20;
  S.spent += 20;
  x.bung = S.day;
  remember(S, id, 'you-gave-me-money', 1, 'money', { t: recent ? 0.5 : 1 });
  log(
    S,
    `You slipped ${short(id)} £20. ${short(id)}: “${speak(S, id, 'bung')}”${recent ? " They're starting to expect it." : ''}`
  );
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
function favour(S: GameState, id: NpcId) {
  const f = FAVOURS[id]!;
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
  log(S, `${f[0]}. ${short(id)}: “${speak(S, id, 'thanks')}”`, 'good');
}
function ask(S: GameState, id: NpcId) {
  const x = N(S, id),
    g = regard(S, id);
  if (g < 2 && x.fe < 5) {
    remember(S, id, 'you-came-round-asking-questions', 1, 'talk', { t: -0.3 });
    log(S, `${short(id)}: “Why would I tell you anything?”`, 'bad');
    return;
  }
  if (g < 2) remember(S, id, 'you-leaned-on-me-for', 2, 'threat', { t: -1 });
  if (id === 'jaz' && S.facts.sully) {
    S.facts.sully.known = true;
    log(S, "Jaz: “Sully's been talking to PC Reid about you. I'm sorry, mate.”", 'bad');
    return;
  }
  // They also pass on anything waiting about themselves or the people they know.
  catchUp(S, aboutTiesOf(id), short(id));
  askTip(S, id);
  const hid = Object.keys(S.facts).filter(k => !S.facts[k].known);
  if (hid.length && chance(S, 'people', 0.45)) {
    const k = pick(S, 'people', hid);
    S.facts[k].known = true;
    log(S, `${short(id)}: “Word is the police know this: ${factText(S, k).toLowerCase()}.”`, 'bad');
    return;
  }
  log(S, `${short(id)}: “${INTEL[id] && stillTrue(S, INTEL[id]) ? INTEL[id] : 'Nothing worth telling.'}”`);
}
function recruit(S: GameState, id: NpcId) {
  const x = N(S, id);
  if (id === 'jaz' && has_mem(S, 'kai', 'you-threatened-me')) {
    remember(S, 'jaz', 'asked-me-in-after-what', 2, 'talk', { t: -1 });
    log(S, 'Jaz: “After what you did to Kai? No chance.”', 'bad');
    return;
  }
  if (!home(S)) {
    remember(S, id, 'you-pushed-me-to-join', 1, 'talk', { t: -0.3 });
    log(
      S,
      `${short(id)}: “${pick(S, 'words', ["You haven't even got a roof. Ask me when you have.", 'Join you where? You sleep in stairwells.', 'Sort your own life out first.'])}”`,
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
      `${short(id)} is in. “${pick(S, 'words', ["Go on then. Don't make me regret it.", 'About time someone asked.', "What's my cut?"])}” You can send them on jobs now.`,
      'good'
    );
  } else {
    remember(S, id, 'you-pushed-me-to-join', 1, 'talk', { t: -0.5 });
    log(
      S,
      `${short(id)}: “${pick(S, 'words', ["Not yet. Prove you're going somewhere.", "I don't know you well enough for that.", "Ask me again when you've got something real."])}”`,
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
    log(S, `${short(id)} hit back. You're hurt and lose your next action.`, 'bad');
    return;
  }
  remember(S, id, 'you-threatened-me', 3, 'threat', { fe: 3, t: -2, r: 1 });
  addRep(S, 0.5);
  spread(S, id, false, 'threatened');
  log(S, `${short(id)} backs down. “${pick(S, 'words', SCARED)}” They won't forget it.`, 'bad');
}
function lookOutKai(S: GameState) {
  S.cash -= 20;
  S.spent += 20;
  remember(S, 'kai', 'you-looked-out-for-me', 2, 'favour', { t: 2 });
  remember(S, 'jaz', 'you-looked-out-for-kai', 2, 'favour', { t: 1.5 });
  remember(S, 'dex', 'messed-with-my-runner', 2, 'talk', { t: -1, r: -0.5 });
  if (N(S, 'reid').met) remember(S, 'reid', 'looked-out-for-kai-bennett', 1, 'talk', { t: 0.5 });
  log(
    S,
    'You gave Kai £20 and told him to stay off the corners. He looked at you like nobody had said that before.',
    'good'
  );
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
    log(S, `Pike pockets the money. “They've got this on you: ${factText(S, k).toLowerCase()}.”`, 'bad');
  } else log(S, 'Pike pockets the money. “Nothing on you. Yet. Come back next week.”');
}

function pacts(S: GameState, id: NpcId): Action[] {
  const x = N(S, id),
    nm = short(id),
    A: Action[] = [];
  if (id === 'webb' || id === 'nair')
    return [{ l: `Try talking to ${nm}`, h: "They'll notice you", run: () => talk(S, id) }];
  A.push({ l: `Talk to ${nm}`, h: x.met ? 'See how they are' : 'Introduce yourself', run: () => talk(S, id) });
  if (id === 'pike') {
    A.push({
      l: 'Slip Pike £100',
      h: "He hears what the station hears. He'll want more next time",
      ok: () => S.cash >= 100,
      run: bribePike
    });
    return A;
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
        remember(S, 'barlow', 'you-paid-me', 2, 'money', { t: 1.5 });
        log(S, "Barlow pockets it without looking down. “Gate's open to you this week. I never saw you.”", 'bad');
      }
    });
    return A;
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
        remember(S, 'dunn', 'you-paid-me', 2, 'money', { t: 1.5 });
        const hid = Object.keys(S.facts).filter(k => !S.facts[k].known);
        if (hid.length) {
          const k = pick(S, 'people', hid);
          S.facts[k].known = true;
          log(S, `Dunn, quietly: “They\'ve got this on you: ${factText(S, k).toLowerCase()}.”`, 'bad');
        } else log(S, 'Dunn shrugs. “Nothing on you up at Central. Yet.”');
      }
    });
    return A;
  }
  if (NPCS[id].police) return A;
  A.push({
    l: `Bung ${nm} £20`,
    h: x.met ? 'Money talks. Greedy people listen harder' : 'Meet them first',
    ok: () => S.cash >= 20 && x.met,
    run: () => bung(S, id)
  });
  if (FAVOURS[id])
    A.push({
      l: FAVOURS[id][0],
      h: !x.met
        ? 'Meet them first'
        : letsYouHelp(S, id)
          ? FAVOURS[id][1]
          : `${nm} doesn't know you well enough to take your help yet`,
      ok: () => letsYouHelp(S, id) && S.cash >= FAVOURS[id]![2],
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
    l: `Ask ${nm} what they've heard`,
    h: x.met ? 'They need to trust you, or fear you' : 'Meet them first',
    ok: () => x.met,
    run: () => ask(S, id)
  });
  if (x.crew) {
    const on = Object.keys(S.ar.work).find(k => S.ar.work[k] === id);
    if (on) A.push(takeOffCorner(S, id, on));
    else if (!racketOf(S, id))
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
          l: `Make ${nm} your ${ROLE_N[r]}`,
          h:
            S.ar.roles![r] && present(S, S.ar.roles![r])
              ? `Free. ${short(S.ar.roles![r])} won't like losing it`
              : 'Free',
          free: 1,
          run: () => setRoleFor(S, id, r)
        })
      );
  if (canRecruit(S, id) && !x.crew)
    A.push({
      l: `Ask ${nm} to join you`,
      h: x.met ? 'Works best when they trust you' : 'Meet them first',
      ok: () => x.met,
      run: () => recruit(S, id)
    });
  A.push({
    l: `Threaten ${nm}`,
    h: !x.met
      ? 'Meet them first'
      : has(id, 'violent')
        ? "They're likely to hit back"
        : 'Fear works. People remember it',
    ok: () => x.met,
    run: () => threaten(S, id)
  });
  A.unshift(...askActs(S, id));
  return A;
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
      if (x.jobs.filter(d => S.day - d < 3).length >= 3)
        remember(S, id, 'youre-working-me-into-the', 1, 'talk', { t: -1 });
      x.h = Math.max(0, x.h - 1);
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
        aboutYou(news, [short(id), `Watch yourself. Word is the police know this: ${factText(S, k).toLowerCase()}.`]);
      }
    }
    if (g <= -5 && (has(id, 'talkative') || has(id, 'greedy')) && chance(S, 'people', 0.2))
      addFact(S, `grass-${id}`, false, `${NPCS[id].n} has been talking to the police about you`);
    if (x.crew && g <= -2) {
      quitCrew(S, id);
      news.push([short(id), "I'm out. Find another mug.", { must: 1 }]);
      if (chance(S, 'people', 0.3))
        addFact(S, `grass-${id}`, false, `${NPCS[id].n} has been talking to the police about you`);
    }
  }
  if (regard(S, 'sully') < 4 && Object.keys(S.facts).length && chance(S, 'people', 0.25))
    addFact(S, 'sully', false, "An informant on the estate says you're behind the thefts");
  const pk = N(S, 'pike');
  if (pk.bribed && regard(S, 'pike') < 1 && chance(S, 'people', 0.2))
    addFact(S, 'pike', false, 'PCSO Pike gave DS Webb your name');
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
    news.push(['Jaz', "You leaned on Kai? He's fifteen. Don't come near my family.", { must: 1 }]);
  }
  return news;
}

function sendCrew(S: GameState, cid: NpcId, i: number) {
  const a = actsFor(S, S.sel)[i],
    c = N(S, cid);
  if (!a || !a.def || !crewFree(S, cid) || (a.ok && !a.ok(S))) return;
  const job = a.l.replace(/^★ /, ''),
    n0 = S.today.length,
    g0 = S.goods.length;
  S.actFrom = S.logN || 0;
  runJob(S, a.def, cid);
  tagGot(S, g0, n0);
  if (a.opp) {
    const o = (S.opps || []).find(o => o.k === a.oppK);
    if (o) tagTip(S, n0, o, 'done');
  }
  c.used = S.day;
  c.jobs.push(S.day);
  c.did = { d: S.day, l: job, loc: S.sel };
  if (a.opp) S.opps = S.opps!.filter(o => '★ ' + o.l !== a.l || o.loc !== S.sel); // a tip is one time only, whoever does it
}
// What a crew member is up to, in words, for the crew list.
function crewStatus(S: GameState, id: NpcId) {
  const x = N(S, id),
    corner = Object.keys(S.ar.work || {}).find(k => S.ar.work[k] === id),
    role = roleOf(S, id);
  const rk = racketOf(S, id),
    doing = isOut(S, x)
      ? `in custody until ${dateShort(x.out)}`
      : corner
        ? `working the ${CORNERS[corner]}`
        : rk
          ? `running the ${RACKETS[rk].n}`
          : x.used === S.day && x.did && x.did.d === S.day
            ? `${x.did.l.charAt(0).toLowerCase() + x.did.l.slice(1)} at ${LOCS[x.did.loc].n} today`
            : x.used === S.day
              ? 'done a job today'
              : 'free';
  return { role: role ? ROLE_N[role] : null, doing, free: crewFree(S, id) };
}
const crewFree = (S: GameState, cid: NpcId) => {
  const c = N(S, cid);
  return c.crew && !isOut(S, c) && c.used !== S.day && !Object.values(S.ar.work).includes(cid) && !racketOf(S, cid);
};

// Putting crew on your corners and taking them off: from a crew member's card, or at the corner's own place.
function putOnCorner(S: GameState, id: NpcId, k: string) {
  const nm = short(id),
    x = N(S, id);
  return {
    l: `Put ${nm} on the ${CORNERS[k]}`,
    h: 'Uses an action: you take them round and set them up. They sell for you every night, about £30–55, and the heat is theirs',
    ok: () => !isOut(S, x),
    run: () => {
      S.ar.work[k] = id;
      remember(S, id, 'trusted-me-with-a-corner', 1, 'favour', { t: 0.5 });
      log(S, `${nm} is working the ${CORNERS[k]} from tonight.`);
    }
  };
}
function takeOffCorner(S: GameState, id: NpcId, k: string) {
  const nm = short(id);
  return {
    l: `Take ${nm} off the ${CORNERS[k]}`,
    h: 'Uses an action: you go and pull them off',
    run: () => {
      delete S.ar.work[k];
      log(S, `${nm} is off the ${CORNERS[k]}.`);
    }
  };
}
function cornerActs(S: GameState, loc: PlaceId): Action[] {
  const A: Action[] = [],
    free = keys(NPCS).filter(id => N(S, id).crew && present(S, id) && !isOut(S, N(S, id)) && !cornerOf(S, id));
  myCorners(S)
    .filter(k => CORNER_LOC[k] === loc)
    .forEach(k => {
      const w = S.ar.work[k];
      if (w) A.push(takeOffCorner(S, w, k));
      else if (free.length) free.forEach(id => A.push(putOnCorner(S, id, k)));
      else
        A.push({
          l: `Nobody on the ${CORNERS[k]}`,
          h: keys(NPCS).some(id => N(S, id).crew)
            ? 'All your crew are busy or away'
            : 'You need crew to work it. Jaz, Ricky, Nadia and Sully might be persuaded',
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
