import type { GameState, Words } from '../types.ts';
// ---------- Closeness, and how news reaches you ----------
// The world runs in full every night. What changes here is only how much of it reaches the player, and when.
//
// Closeness: how present someone is in your life (not liking: an enemy can be close). Calculated, never stored,
// from their memories of you (weight, fading with age), being in your crew or holding a role, ties to people
// you're close to, and living in the same borough as you.
import { byPhone } from './phone.ts';
import { T } from '../tuning.ts';
import { NPCS, RELS } from '../content/people.ts';
import { N, isNpc, keys, short } from '../state.ts';
import { boroOfLoc, log } from '../core.ts';
import { namesIn, wordKey } from '../happened.ts';
import { stillTrue } from '../reveal.ts';
import { locOf } from './people.ts';
import { present } from './arches.ts';
import { home } from './home.ts';
import { noticeLead } from './kostas.ts';
import type { News, NpcId, PlaceId, Said, Word } from '../types.ts';

function closenessOwn(S: GameState, id: NpcId) {
  if (!S.npc || !S.npc[id] || (NPCS[id].police && !['webb'].includes(id))) return 0;
  const x = N(S, id);
  let c = 0;
  x.mem.forEach(m => {
    if (!m.src) c += m.w * Math.pow(0.5, (S.day - m.d) / T.news.halfLife);
  });
  c *= T.news.memoryWeight;
  c += Object.values(x.gist || {}).reduce((a, n) => a + n, 0) * T.news.pastWeight;
  if (x.crew && present(S, id)) c += T.news.crew;
  if (S.ar && S.ar.roles && Object.values(S.ar.roles).includes(id)) c += T.news.role;
  if (S.ar && S.ar.boss === id) c += T.news.role;
  const h = home(S);
  if (h && boroOfLoc(locOf(S, id)) === h.b) c += T.news.neighbour;
  return c;
}
function closeness(S: GameState, id: NpcId) {
  if (!NPCS[id]) return 0;
  let c = closenessOwn(S, id);
  const ties = (RELS[id] || []).map(([o]) => closenessOwn(S, o));
  if (ties.length) c += Math.max(...ties) * T.news.viaTies;
  return Math.max(0, Math.min(10, c));
}
const idOf = (label: string) => (isNpc(label) ? label : keys(NPCS).find(id => short(id) === label) || null);

// A piece of news, stored as a fact: who said it, about whom, when it happened, how much it matters, and the words.
// news.push([speaker, words, {about, must, w}]) anywhere in the night adds one.
function newsItem(S: GameState, n: Said): News {
  const meta = n[2] || {},
    by = n[0],
    about = meta.about !== undefined ? meta.about : idOf(by);
  return {
    d: S.day,
    by,
    t: n[1],
    about,
    w: meta.w || 1,
    must: !!meta.must,
    you: !!meta.you,
    direct: !!meta.direct,
    until: meta.until,
    reveal: meta.reveal,
    ask: meta.ask,
    channel: meta.channel,
    note: meta.note,
    home: meta.home,
    once: !!meta.once
  };
}
// How long news about someone takes to reach you: none for the people closest to you, weeks for strangers.
// Big news travels faster: the delay is divided by how much it matters.
const delayFor = (S: GameState, about: NpcId | null | undefined, w: number) =>
  about ? Math.round((Math.max(0, T.news.closeEnough - closeness(S, about)) * T.news.daysPerStep) / (w || 1)) : 0;

// Idle talk you've already heard, as a flag: nobody tells you the same gossip twice.
const heardKey = (t: Words) => 'heard:' + wordKey(t);
const heardBefore = (S: GameState, t: Words) => !!S.flags[heardKey(t)];
function deliverNews(S: GameState, raw: Said[]): Word[] {
  const S_ = S,
    fresh = raw.map(n => newsItem(S, n));
  S_.held = S_.held || [];
  // Things that happen to you directly always reach you. Everything else waits its turn.
  // Nobody who has left talks to you: drop anything they'd have said that hasn't reached you yet.
  const gone = (n: News) => {
    const id = idOf(n.by);
    return (id && !present(S, id)) || (!n.must && !stillTrue(S, namesIn(n.t))) || (n.home && n.home !== S.home);
  }; // or it's about a home you've left  // or what they said is no longer true
  const must = fresh.filter((n: News) => n.must && !gone(n));
  // Said to your face (tips, introductions) arrives at once if there's room; the rest travels at the speed of closeness.
  fresh
    .filter((n: News) => !n.must)
    .forEach((n: News) => {
      n.due = n.d! + (n.you || n.direct ? 0 : delayFor(S, n.about, n.w));
      S_.held!.push(n);
    });
  S_.held = S_.held.filter(n => S.day - n.d! <= T.news.forgetAfter && !(n.until && S.day > n.until) && !gone(n));
  const due = S_.held.filter(n => n.due! <= S.day);
  const score = (n: News) =>
    n.w * 2 + (n.you ? 2 : 0) + (n.direct ? 1 : 0) + (n.about ? closeness(S, n.about) : 0) * 0.5 - (S.day - n.d) * 0.05;
  // Never the same words twice in one night: a repeat is dropped, not saved for later.
  const said = new Set(must.map((n: News) => wordKey(n.t))),
    pickd: News[] = [],
    dup: News[] = [];
  due
    .sort((a, b) => score(b) - score(a))
    .forEach(n => {
      if (said.has(wordKey(n.t))) dup.push(n);
      else if (pickd.length < T.news.perNight) {
        pickd.push(n);
        said.add(wordKey(n.t));
      }
    });
  S_.held = S_.held.filter(n => !pickd.includes(n) && !dup.includes(n));
  const shown = must.concat(pickd);
  shown.forEach(n => heard(S, n));
  shown.forEach((n: News) => typeof n.t === 'string' && noticeLead(S, n.t));
  return shown.map((n: News) => {
    const r = told(S, n);
    if (n.channel) r[2] = n.channel;
    else if (byPhone(S, r[0])) r[2] = 'text'; // someone you didn't see today: it reached you on your phone
    if (n.note) r[3] = n.note;
    return r;
  });
}
// News that arrives late comes secondhand, from someone you're close to who'd plausibly have heard.
function told(S: GameState, n: News): Word {
  if (S.day - n.d <= 1) return [n.by, n.t];
  const b = n.about ? boroOfLoc(locOf(S, n.about)) : null;
  const who = keys(NPCS)
    .filter(
      id =>
        !NPCS[id].police &&
        present(S, id) &&
        S.npc[id] &&
        S.npc[id].met &&
        id !== n.about &&
        !namesIn(n.t).includes(short(id)) &&
        (!b || boroOfLoc(locOf(S, id)) === b || (RELS[id] || []).some(([o]) => o === n.about))
    )
    .sort((x, y) => closeness(S, y) - closeness(S, x))[0];
  const teller = who ? short(who) : n.by,
    hearsay = n.about && closeness(S, n.about) < 2; // about someone the teller hardly knows
  return [teller, { k: 'retold', by: n.by, teller, said: n.t, d: n.d, day: S.day, hearsay: !!hearsay }];
}

// What hearing a piece of news changes: asks become doable, police knowledge becomes known, gossip about you is recorded.
function heard(S: GameState, n: News) {
  if (n.once) S.flags[heardKey(n.t)] = 1;
  if (n.ask) (S.asks || []).filter(a => a.id === n.ask).forEach(a => (a.heard = true));
  if (n.reveal && S.facts[n.reveal]) S.facts[n.reveal].known = true;
  if (n.you) {
    (S.journal = S.journal || []).unshift({ d: n.d, w: n.by, t: n.t });
    S.journal = S.journal.slice(0, 40);
  }
}
// Going looking for news (a pint, hanging about, asking someone) doesn't use the nightly budget: the action is the cost.
// It pulls waiting news from that place or person, sooner than it would otherwise have reached you.
function catchUp(S: GameState, match: (n: News) => unknown, teller: string) {
  const held = S.held || [];
  const score = (n: News) =>
    n.w * 2 + (n.you ? 2 : 0) + (n.about ? closeness(S, n.about) : 0) * 0.5 - (S.day - n.d) * 0.05;
  const got = held
    .filter(n => !n.channel && !n.ask && match(n))
    .sort((a, b) => score(b) - score(a))
    .slice(0, T.character.catchUp);
  S.held = held.filter(n => !got.includes(n));
  got.forEach(n => {
    heard(S, n);
    log(S, { k: 'news', teller, by: n.by, said: n.t, d: n.d, day: S.day });
  });
  return got.length;
}
const nearHere = (S: GameState, loc: PlaceId) => (n: News) => {
  const b = boroOfLoc(loc),
    by = idOf(n.by);
  return (
    (n.about && boroOfLoc(locOf(S, n.about)) === b) ||
    (by && boroOfLoc(locOf(S, by)) === b) ||
    (!n.about && !by && b === 'kf')
  );
};
const aboutTiesOf = (id: NpcId) => (n: News) =>
  n.about === id || (RELS[id] || []).some(([o]) => o === n.about) || idOf(n.by) === id;
export {
  closenessOwn,
  closeness,
  idOf,
  newsItem,
  delayFor,
  deliverNews,
  told,
  heard,
  heardBefore,
  heardKey,
  catchUp,
  nearHere,
  aboutTiesOf
};
