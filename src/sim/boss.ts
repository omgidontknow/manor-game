import type { GameState } from '../types.ts';
// ---------- The next rung: taking the Arches, and running it ----------
// S.ar.boss==='you' once the player runs the firm. S.ar.grip is then the player's hold on it (hidden, 0–10),
// revealed only through what the firm's people say and do.
import { T } from '../tuning.ts';
import { NPCS } from '../content/people.ts';
import { CORNERS, CREWS } from '../content/world.ts';
import { N, keys, npc, regard, short } from '../state.ts';
import { between, chance, heat, log, money } from '../core.ts';
import { aboutYou } from '../reveal.ts';
import { remember } from './memory.ts';
import { has } from './people.ts';
import { bossName, leave, myCorners, present, quitCrew, setRole } from './arches.ts';
import { firmMembers, installBoss } from './firm.ts';
import { addRep, aw } from './standing.ts';
import { ownsFirm } from './own.ts';
import type { Action, NpcId, PlaceId, Said } from '../types.ts';

const ARCHES = CREWS.arches.roster;
const WEIGHT: Partial<Record<NpcId, number>> = { ray: 3, lee: 3, dex: 2, shona: 1.5, taz: 1, kai: 0.5 };
const isBoss = (S: GameState) => S.ar.boss === 'you';
const members = (S: GameState) => firmMembers(S, 'arches');
const backsYou = (S: GameState, id: NpcId) => regard(S, id) >= 3 || N(S, id).fe >= 5;
const standsWith = (S: GameState, id: NpcId) =>
  !backsYou(S, id) && !(id === 'lee' && S.ar.boss !== 'ray') && (regard(S, id) < 1 || id === 'lee');
const ROLE_N: Record<string, string> = { lt: 'lieutenant', money: 'money', muscle: 'muscle' };
const roleOf = (S: GameState, id: NpcId) => Object.keys(S.ar.roles || {}).find(r => S.ar.roles![r] === id);
const listNames = (ids: NpcId[]) =>
  ids.length < 2
    ? ids.map(short).join('')
    : ids.slice(0, -1).map(short).join(', ') + ' and ' + short(ids[ids.length - 1]);

// Taking over, by any route.
function takeOver(S: GameState, how: string) {
  const a = S.ar,
    lines: string[] = [],
    old = a.boss;
  a.boss = 'you';
  a.mine = S.day;
  a.visit = S.day;
  a.lt = false;
  a.war = false;
  a.hits = 0;
  a.roles = {};
  a.plot = null;
  a.flags = {};
  a.grip = { heir: 6, retire: 6, coup: 4.5, webb: 4 }[how] || 5;
  Object.keys(CORNERS).forEach(k => {
    if (a.corners[k] === 'arches') a.corners[k] = 'you';
  });
  members(S)
    .filter((id: NpcId) => id !== old)
    .forEach((id: NpcId) => {
      const x = N(S, id);
      if (how === 'coup' && standsWith(S, id)) {
        leave(S, id, `Walked out when you took the Arches`);
        (a.free = a.free || []).push(id);
        lines.push(`${short(id)} won't work for you and has walked.`);
        return;
      }
      x.crew = true;
      x.met = true;
      x.jobs = x.jobs || [];
      x.h = 0;
      setRole(S, id, 'Works for you at the Arches');
      x.loc = x.loc || NPCS[id].loc;
    });
  if (present(S, 'shona') && N(S, 'shona').crew) {
    a.roles.money = 'shona';
    setRole(S, 'shona', 'Runs your money');
  }
  if (present(S, 'lee') && N(S, 'lee').crew) {
    a.roles.muscle = 'lee';
    setRole(S, 'lee', 'Your muscle');
  }
  if (present(S, 'taz') && N(S, 'taz').crew) setRole(S, 'taz', 'Runs your corners on the estate');
  addRep(S, 3, 'arches');
  lines.unshift(
    {
      heir: 'Ray named you before they took him away. The Arches are yours.',
      retire: 'Ray hands you the keys to the garage and a list of who owes what. The Arches are yours.',
      coup: "It's done. The Arches are yours.",
      webb: "With Ray inside, the Arches needed someone. It's you."
    }[how] || 'The Arches are yours.'
  );
  if (old && old !== 'you' && old !== 'ray' && present(S, old)) {
    leave(S, old, 'Run out of Kilnfield');
    lines.push(`${short(old)} has gone.`);
  }
  // Your second firm: you already run your own, so someone has to run the Arches for you.
  if (ownsFirm(S)) {
    S.flags.archesInstall = 1;
    lines.push(`You already run ${S.own!.n}. Someone has to run the Arches for you.`);
  }
  return lines;
}
// Putting someone in charge of the Arches for you. The Arches crew work for them, not you; corners you hold stay yours.
function installArches(S: GameState, id: NpcId) {
  const a = S.ar;
  ARCHES.forEach(m => {
    if (m !== id && N(S, m).crew && present(S, m)) N(S, m).crew = false;
  });
  a.roles = {};
  a.plot = null;
  a.war = false;
  S.flags.archesInstall = 0;
  installBoss(S, 'arches', id);
  setRole(S, id, 'Runs the Arches for you');
  return `${short(id)} runs the Arches for you now.`;
}

// The player's own move on the boss.
function coupOdds(S: GameState) {
  const b = S.ar.boss,
    with_ = members(S).filter((id: NpcId) => id !== b && backsYou(S, id)),
    against = members(S).filter((id: NpcId) => id !== b && standsWith(S, id));
  const crew = keys(NPCS).filter(id => N(S, id).crew && present(S, id) && !ARCHES.includes(id)).length;
  return {
    with_,
    against,
    yours: 2 + (S.ar.lt ? 2 : 0) + with_.reduce((s, id: NpcId) => s + WEIGHT[id]!, 0) + crew * 0.5,
    theirs: S.ar.grip + 2 + against.reduce((s, id: NpcId) => s + WEIGHT[id]!, 0) * 0.8
  };
}
function coupHint(S: GameState) {
  const o = coupOdds(S),
    b = short(npc(S.ar.boss));
  return `${o.with_.length ? `${listNames(o.with_)} would back you` : 'Nobody at the Arches would back you'}. ${o.against.length ? `${listNames(o.against)} would stand with ${b}` : `Nobody's sure they'd stand with ${b}`}`;
}
function playerCoup(S: GameState) {
  const b = npc(S.ar.boss),
    o = coupOdds(S);
  heat(S, 'arches', 3);
  if (o.yours + between(S, 'firms', -2, 2) > o.theirs) {
    const l = takeOver(S, 'coup');
    if (present(S, b)) {
      leave(S, b, b === 'ray' ? 'Gone to Spain. Not by choice' : 'Run out of Kilnfield');
    }
    o.against.forEach(
      (id: NpcId) => present(S, id) && remember(S, id, 'took-the-arches-by-force', 4, 'threat', { fe: 3, t: -2 })
    );
    o.with_.forEach((id: NpcId) => remember(S, id, 'made-me-part-of-it', 3, 'favour', { t: 2, r: 2 }));
    log(S, l.join(' '), 'good');
    return;
  }
  S.ar.war = true;
  S.ar.coupFailed = S.day;
  S.slot = 2;
  Object.keys(CORNERS).forEach(k => {
    if (S.ar.corners[k] === 'you') {
      S.ar.corners[k] = 'arches';
      delete S.ar.work[k];
    }
  });
  remember(S, b, 'tried-to-take-my-firm', 6, 'threat', { t: -8, r: 1 });
  o.with_.forEach((id: NpcId) => remember(S, id, 'dragged-me-into-a-move', 2, 'talk', { t: -2 }));
  log(
    S,
    `It went wrong. ${o.against.length ? listNames(o.against) : short(b)} held the garage, and you took a beating getting out. You've lost your corners and the Arches want you finished.`,
    'bad'
  );
}

function resolvePlot(S: GameState) {
  const id = S.ar.plot!.who,
    mine = members(S).filter(m => m !== id && regard(S, m) >= 1),
    theirs = members(S).filter(m => m !== id && regard(S, m) <= -1);
  S.ar.plot = null;
  const you = mine.reduce((s, m) => s + (WEIGHT[m] || 1), 0) + S.ar.grip,
    them = (WEIGHT[id] || 1) + theirs.reduce((s, m) => s + (WEIGHT[m] || 1), 0) + 2;
  if (you + between(S, 'firms', -2, 2) >= them) {
    leave(S, id, 'Run out of Kilnfield after a move on you');
    S.ar.grip += 2;
    mine.forEach(m => remember(S, m, 'stood-with-you-when-it', 2, 'favour', { t: 1 }));
    return `${mine.length ? listNames(mine) + ' stood' : 'You stood'} with you. ${short(id)} is out of Kilnfield by nightfall.`;
  }
  // Lost: the firm is theirs.
  members(S).forEach(id => quitCrew(S, id));
  S.ar.boss = id;
  S.ar.grip = 5;
  S.ar.war = true;
  S.ar.roles = {};
  setRole(S, id, 'Boss of the Arches crew');
  N(S, id).loc = 'arches';
  Object.keys(CORNERS).forEach(k => {
    if (S.ar.corners[k] === 'you') {
      S.ar.corners[k] = 'arches';
      delete S.ar.work[k];
    }
  });
  S.ar.pension = 0;
  remember(S, id, 'took-the-arches-off-you', 3, 'threat', { r: 1 });
  S.slot = Math.min(2, S.slot + 1);
  return `It's over. ${short(id)} runs the Arches now, and you're back on the street with a black eye. ${theirs.length ? listNames(theirs) + ' went with them.' : ''}`;
}

// Each night, while the Arches are yours.
function bossDay(S: GameState, news: Said[]) {
  const a = S.ar;
  if (!isBoss(S)) return;
  const say = (id: NpcId, t: string) => {
      if (id && present(S, id)) aboutYou(news, [short(id), t]);
    },
    voice = a.roles!.lt && present(S, a.roles!.lt) ? a.roles!.lt : a.roles!.money || members(S)[0];
  const g0 = a.grip;
  // Income from the estate: a cut of everyone dealing in Kilnfield, collected by whoever runs your money.
  const m = a.roles!.money && present(S, a.roles!.money) && N(S, a.roles!.money).crew ? a.roles!.money : null;
  let cut = Math.round(T.boss.estateCut * (0.4 + a.grip / 10) * (m ? 1 : 0.6) * (regard(S, m || 'taz') < 0 ? 0.7 : 1));
  const worked = myCorners(S).filter(k => a.work[k]).length,
    supply = worked * (a.connie ? T.boss.supplyCheap : T.boss.supply);
  S.cash += cut - supply;
  S.earned += cut;
  S.spent += supply;
  log(
    S,
    `The estate's cut came in: ${money(cut)}${supply ? `, less ${money(supply)} to stock your corners` : ''}.`,
    'good'
  );
  if (!m && !a.flags!.noMoney) {
    a.flags!.noMoney = 1;
    say(voice || 'taz', "Nobody's counting the money properly. Some of it's walking.");
  }
  // Grip: absence, the boss on the street, fairness, drift.
  if (S.day - (a.visit || a.mine!) > T.boss.absentDays)
    a.grip -=
      a.roles!.lt && present(S, a.roles!.lt) && regard(S, a.roles!.lt) >= 3 ? T.boss.absentSlip / 2 : T.boss.absentSlip;
  if (a.street === S.day) {
    a.grip -= T.boss.streetSlip;
    members(S)
      .filter((id: NpcId) => N(S, id).crew)
      .forEach((id: NpcId) => remember(S, id, 'saw-the-boss-working-a', 0.5, 'talk', { r: -0.3 }));
  }
  a.grip += (5 - a.grip) * 0.02;
  a.grip = Math.max(0, Math.min(10, a.grip));
  // Grip shows through people, never as a number.
  const lines: [number, 'up' | 'down', string][] = [
    [7, 'up', "The lads would walk through walls for you right now. Don't waste it."],
    [4, 'down', 'Orders are taking longer to get done. People are checking with each other first.'],
    [2.5, 'down', 'People are talking at the Arches. Not to you.']
  ];
  lines.forEach(([t, dir, l]) => {
    const k = 'g' + t;
    if (dir === 'up' && g0 < t && a.grip >= t && !a.flags![k]) {
      a.flags![k] = 1;
      say(voice, l);
    }
    if (dir === 'down' && g0 >= t && a.grip < t) {
      say(voice, l);
    }
    if (dir === 'up' && a.grip < t - 1) a.flags![k] = 0;
  });
  // Ambition: someone may start plotting.
  if (!a.plot && a.grip < T.boss.plotGrip) {
    const p = (['dex', 'taz', 'shona'] satisfies NpcId[]).find(
      id => members(S).includes(id) && N(S, id).crew && (has(id, 'ambitious') || has(id, 'greedy')) && regard(S, id) < 2
    );
    if (p && chance(S, 'firms', 0.2)) a.plot = { who: p, d: S.day };
  }
  // Ray's pension.
  if (a.pension && S.day % T.money.rentEvery === 0) {
    if (S.cash >= a.pension) {
      S.cash -= a.pension;
      S.spent += a.pension;
    } else {
      a.grip -= 1.5;
      if (present(S, 'lee')) remember(S, 'lee', 'stopped-paying-ray', 3, 'talk', { t: -3 });
      say('lee', "Ray didn't get his money this week. People remember who looked after them.");
    }
  }
}

function archesActs(S: GameState, id: PlaceId): Action[] {
  if (id !== 'arches') return [];
  if (isBoss(S))
    return [{ l: 'Check in with the crew', h: 'Show your face. Hear how things really are', run: checkIn }];
  if (!present(S, S.ar.boss) || S.ar.war || S.day - (S.ar.coupFailed || -99) < T.boss.coupCooldown) return [];
  return [
    {
      l: `Make your move on ${bossName(S)}`,
      h: '',
      ok: () => aw(S, S.ar.boss) >= T.boss.coupAwareness,
      hint: () =>
        aw(S, S.ar.boss) < T.boss.coupAwareness
          ? `${bossName(S)} barely knows who you are. Nobody would follow you`
          : coupHint(S),
      run: () => playerCoup(S)
    }
  ];
}
function setRoleFor(S: GameState, id: NpcId, r: string) {
  const was = S.ar.roles![r];
  const had = roleOf(S, id);
  if (had) delete S.ar.roles![had];
  S.ar.roles![r] = id;
  const label: Record<string, string> = { lt: 'Your lieutenant', money: 'Runs your money', muscle: 'Your muscle' };
  setRole(S, id, label[r]);
  remember(S, id, 'made-me-your-role', 2, 'favour', { t: 1, r: 0.5 }, { a: { role: ROLE_N[r] } });
  if (was && was !== id && present(S, was)) {
    remember(S, was, 'took-role-off-me', 3, 'talk', { t: -2 }, { a: { role: ROLE_N[r] } });
    setRole(S, was, 'Works for you at the Arches');
  }
  log(
    S,
    `${short(id)} is your ${ROLE_N[r]} now.${was && was !== id && present(S, was) ? ` ${short(was)} heard about it before you could tell them.` : ''}`
  );
}

// Showing your face: steadies your hold, and people tell you how things stand, in words.
function checkIn(S: GameState) {
  const a = S.ar;
  if (S.day - (a.checked || -9) >= 2) a.grip = Math.min(10, a.grip + T.boss.checkIn);
  a.checked = S.day;
  a.visit = S.day;
  const v =
    a.roles!.lt && present(S, a.roles!.lt)
      ? a.roles!.lt
      : a.roles!.money && present(S, a.roles!.money)
        ? a.roles!.money
        : members(S).find((id: NpcId) => N(S, id).crew);
  if (!v) {
    log(S, "The garage is empty. Nobody's waiting for you.");
    return;
  }
  const g = a.grip,
    mood =
      g >= 7
        ? 'The lads are with you. Properly.'
        : g >= 5
          ? 'Things are ticking over.'
          : g >= 3.5
            ? "People are doing what they're told. Slowly."
            : "Honestly? People are wondering how long you'll last.";
  const sour = members(S)
    .filter((id: NpcId) => N(S, id).crew && id !== v)
    .sort((x, y) => regard(S, x) - regard(S, y))[0];
  const m = a.roles!.money && present(S, a.roles!.money) ? '' : " And nobody's minding the money.";
  log(
    S,
    `${short(v)}: “${mood}${sour && regard(S, sour) < 1 ? ` ${short(sour)}'s in a mood with you.` : ''}${m}”`,
    '',
    v
  );
}
export {
  ARCHES,
  WEIGHT,
  isBoss,
  members,
  backsYou,
  standsWith,
  ROLE_N,
  roleOf,
  listNames,
  takeOver,
  installArches,
  coupOdds,
  coupHint,
  playerCoup,
  resolvePlot,
  bossDay,
  archesActs,
  setRoleFor,
  checkIn
};
