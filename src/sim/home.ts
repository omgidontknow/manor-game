import type { GameState } from '../types.ts';
// Home: what it holds, who notices you living there, and what happens when the police find it.
// S.home: key in HOMES, or 'none' after an eviction. S.hs: what's kept at home.
// S.addr: how well the police know where you live (hidden, 0–10). Revealed only through neighbours.
import { T } from '../tuning.ts';
import { canTell } from './phone.ts';
import { NPCS } from '../content/people.ts';
import { HOMES } from '../content/homes.ts';
import { N, keys, regard, short } from '../state.ts';
import { addFact, boroOfLoc, chance, heat, log, money, pick, strength, spend } from '../core.ts';
import { aboutYou } from '../reveal.ts';
import { knowFace } from './police.ts';
import { remember } from './memory.ts';
import { present } from './arches.ts';
import { placeSaid } from './tips.ts';
import type { Action, HomeDef, NpcId, PlaceId, Said } from '../types.ts';

const home = (S: GameState) => HOMES[S.home] || null;
const homeLoc = (S: GameState) => (home(S) ? home(S).loc : null);
const homeLoad = (S: GameState) => S.hs.goods.length + S.hs.supply;
const homeRoom = (S: GameState) => (home(S) ? Math.max(0, home(S).cap - homeLoad(S)) : 0);
const roomWords = (S: GameState) => {
  const r = homeRoom(S),
    c = home(S) ? home(S).cap : 0;
  // the number, from the same count the stashing uses: "Plenty of room" was said of an empty flat with room for 3,
  // then "No room for the other 5"
  return r <= 0
    ? 'Full'
    : r >= c
      ? `Room for ${r} thing${r === 1 ? '' : 's'}`
      : `Room for ${r} more thing${r === 1 ? '' : 's'}`;
};
function stashAtHome(S: GameState) {
  let n = 0;
  while (homeRoom(S) > 0 && S.goods.length) {
    S.hs.goods.push(S.goods.shift()!);
    n++;
  }
  while (homeRoom(S) > 0 && S.supply > 0) {
    S.supply--;
    S.hs.supply++;
    n++;
  }
  const left = S.goods.length + S.supply;
  log(S, { k: 'stashed', n, left });
}
function knowAddress(S: GameState, n: number) {
  S.addr = Math.max(0, Math.min(10, (S.addr || 0) + n));
}
// Offers to move, shown at the place that offers them.
// A personal offer (Sully's flat, Kostas's room) only exists once you've actually had dealings with that person and
// they like you. Being neighbours isn't enough. A business (Ollie's agency) rents to anyone.
const offerKnown = (S: GameState, h: HomeDef) => {
  const o = h.offer!; // only asked of homes with an offer
  if (!o.personal) return true;
  const x = N(S, o.by);
  return x.met && (x.mem.length > 0 || Object.keys(x.gist || {}).length > 0) && regard(S, o.by) >= 2;
};
function homeOffers(S: GameState, loc: PlaceId): Action[] {
  return Object.entries(HOMES)
    .filter(([k, h]) => h.offer && h.offer.at === loc && S.home !== k && present(S, h.offer.by) && offerKnown(S, h))
    .map(([k, h]) => {
      const up = h.rent * 2,
        o = h.offer!; // the filter keeps homes with an offer
      return {
        l: {
          k: 'home',
          l: o.l,
          no: o.ok && !o.ok(S) ? o.no || '' : null,
          debt: !!S.debt,
          h: o.h,
          up,
          rent: h.rent
        },
        ok: s => s.cash >= up && !s.debt && (!o.ok || o.ok(s)),
        run: () => moveTo(S, k)
      };
    });
}
function moveTo(S: GameState, k: string) {
  const h = HOMES[k],
    from = home(S),
    up = h.rent * 2;
  spend(S, up);
  if (from && from.b === 'kf' && h.b !== 'kf')
    (['jaz', 'maureen', 'sully', 'kai', 'taz'] satisfies NpcId[])
      .filter(id => present(S, id) && N(S, id).met && regard(S, id) < 3)
      .forEach(id => remember(S, id, 'moved-off-the-estate', 1, 'talk', { t: -0.5 }));
  S.home = k;
  S.addr = 0;
  S.evict = 0;
  S.locked = false;
  S.arrears = 0;
  S.flags.addrWarn = {};
  if (!S.seen.includes(h.loc)) S.seen.push(h.loc);
  S.sel = h.loc;
  S.person = null;
  remember(S, h.offer!.by, 'rented-me-a-place', 1, 'money', { t: 0.5 });
  log(S, { k: 'moved', into: h.into || h.n, cash: up, brought: !!(S.hs.goods.length || S.hs.supply) }, 'good');
}
// Each night: comings and goings, neighbours' warnings, raids and evictions.
// A night with no home of your own: a hostel bed if you booked one, Jaz's sofa while he'll have you, or a stairwell.
// Returns 'hostel', 'sofa' or 'rough' (or null when you have a home). Whatever won't fit in your pockets is left behind.
function homelessNight(S: GameState, out: boolean, land: Said[]) {
  const H = T.homeless;
  if (!out) {
    S.sofaN = 0;
    return null;
  }
  if (S.goods.length > H.carry) {
    const left = S.goods.splice(H.carry);
    land.push(['You', { k: 'leftBehind', n: left.length, item: left.length === 1 ? left[0].n : null }]);
  }
  if (S.hostel === S.day) {
    land.push(['You', 'A bunk at the hostel by the station. Someone snored all night, but you slept.']);
    return 'hostel';
  }
  // A sofa needs a friend: someone you've actually met, not just someone who's heard good things about you.
  if (present(S, 'jaz') && N(S, 'jaz').met && regard(S, 'jaz') >= 3 && !(S.sofaBan! > S.day) && !N(S, 'jaz').out) {
    S.sofaN = (S.sofaN || 0) + 1;
    if (S.sofaN <= H.sofaNights) {
      land.push([
        'Jaz',
        S.sofaN === 1
          ? "Sofa's yours till you sort it. Don't make it a habit."
          : "Sofa again. Mum's started asking who you are."
      ]);
      return 'sofa';
    }
    if (S.sofaN === H.sofaNights + 1) {
      remember(S, 'jaz', 'outstayed-welcome', 1, 'talk', { t: -0.7 });
      land.push(['Jaz', { k: 'sofaNights', n: S.sofaN }]);
      return 'sofa';
    }
    remember(S, 'jaz', 'outstayed-welcome', 2, 'talk', { t: -1.2 });
    S.sofaBan = S.day + H.sofaBan;
    S.sofaN = 0;
    land.push(['Jaz', 'No. Not tonight. Find somewhere else, I mean it.']);
  }
  S.rough = (S.rough || 0) + 1;
  heat(S, 'ferndale', H.roughHeat);
  land.push(['You', "Slept in a stairwell on the estate. You'll lose tomorrow morning, and people saw you there."]);
  if ((S.goods.length || S.supply) && chance(S, 'police', H.stopChance + (S.area.ferndale || 0) * 0.01)) {
    const n = S.goods.length + S.supply;
    S.goods = [];
    S.supply = 0;
    addFact(S, 'sleepsrough');
    land.push(['You', { k: 'roughStop', n }]);
  }
  keys(NPCS)
    .filter(id => N(S, id).crew && present(S, id))
    .forEach(id => {
      if (chance(S, 'people', H.crewDoubt)) {
        remember(S, id, 'sleeping-rough', 1, 'talk', { t: -0.4, r: -0.4 });
        if (!(S.flags.roughSaid || {})[id]) {
          (S.flags.roughSaid = S.flags.roughSaid || {})[id] = 1;
          land.push([
            short(id),
            pick(S, 'words', [
              "You're kipping in stairwells and I'm meant to follow you?",
              "People are saying you've got nowhere to sleep. Doesn't look good for any of us.",
              "Get yourself a gaff. It's embarrassing."
            ])
          ]);
        }
      }
    });
  return 'rough';
}
function homeDay(S: GameState, news: Said[]) {
  const h = home(S);
  if (S.evict && S.day >= S.evict && h) {
    const lost = homeLoad(S);
    S.hs = { goods: [], supply: 0 };
    news.push([h.landlord, { k: 'evicted', lost: !!lost }, { must: 1 }]);
    S.home = 'none';
    S.evict = 0;
    S.debt = 0;
    S.arrears = 0;
    S.locked = false;
    S.addr = 0;
    return;
  }
  if (!h) return;
  const crew = keys(NPCS).filter(id => N(S, id).crew && present(S, id)).length;
  const deals = S.hist.filter(x => x.d === S.day && x.a === 'deal' && boroOfLoc(x.loc) === h.b).length;
  knowAddress(S, (crew * T.home.perCrewVisitor + deals * T.home.perDealNearby) * h.eyes - T.home.forget);
  // a neighbour who doesn't know you still says something on the stairs, but not as someone you know
  const nb = present(S, h.neighbour) && canTell(S, h.neighbour) ? short(h.neighbour) : 'A neighbour',
    w = (S.flags.addrWarn = S.flags.addrWarn || {});
  const ready = S.addr >= T.home.raidAddress && strength(S) >= T.home.raidCase;
  // a warning that's already been overtaken isn't given: if they've got as far as watching your door, nobody
  // tells you they're still asking which one it is
  if (S.addr >= 4 && !w.a2) w.a2 = 1;
  if (S.addr >= 2 && !w.a2) {
    w.a2 = 1;
    aboutYou(news, [nb, "Pike was asking which door's yours. I said I didn't know. Someone else will."], {
      home: S.home
    });
  }
  if (S.addr >= 4 && !w.a4) {
    w.a4 = 1;
    aboutYou(
      news,
      [nb, "Same car's been parked across from yours two nights running. Two blokes in it, not talking."],
      { home: S.home }
    );
  }
  if (ready && !w.a6) {
    w.a6 = 1;
    aboutYou(
      news,
      [nb, "Webb's been seen going into the magistrates. If there's anything at your place, I'd move it."],
      { home: S.home }
    );
  }
  if (ready && S.day - (S.raided || -99) >= T.home.raidGap && chance(S, 'police', T.home.raidChance)) {
    S.raided = S.day;
    const n = homeLoad(S);
    S.hs = { goods: [], supply: 0 };
    knowFace(S, 'webb', 1);
    if (n) {
      addFact(S, 'raid', true, { k: 'raidFact', n });
      if (S.facts.raid) S.facts.raid.w += Math.floor(n / 3);
    }
    news.push([
      nb,
      n
        ? { k: 'raided', n }
        : 'Police kicked your door in at six this morning. Came out empty-handed, and not happy about it.',
      { must: 1 }
    ]);
    if (n || chance(S, 'people', T.home.evictIfEmpty)) {
      S.evict = S.day + T.home.evictNotice;
      news.push([h.landlord, { k: 'evictNotice', days: T.home.evictNotice }, { must: 1 }]);
    } else
      news.push([h.landlord, "Police at my door at six in the morning. Do that again and you're out.", { must: 1 }]);
  }
}

// When someone first has a home to offer you, they say so, once.
function homeWordDay(S: GameState, news: Said[]) {
  Object.entries(HOMES).forEach(([k, h]) => {
    const o = h.offer;
    if (!o || !o.personal || S.home === k || (S.flags.homeSaid || {})[k] || !present(S, o.by) || !offerKnown(S, h))
      return;
    (S.flags.homeSaid = S.flags.homeSaid || {})[k] = 1;
    news.push([
      short(o.by),
      [o.tell, placeSaid(o.at, o.tell + ' ' + short(o.by))].filter(Boolean).join(' '),
      { direct: 1, w: 2 }
    ]);
  });
}
export {
  home,
  homeLoc,
  homeLoad,
  homeRoom,
  roomWords,
  stashAtHome,
  knowAddress,
  offerKnown,
  homeOffers,
  moveTo,
  homelessNight,
  homeDay,
  homeWordDay
};
