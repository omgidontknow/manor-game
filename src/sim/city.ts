import type { GameState } from '../types.ts';
// Gradual reveal of the city: one new place a night once your reach is big enough.
import { T } from '../tuning.ts';
import { LOCS } from '../content/places.ts';
import { keys } from '../state.ts';
import { canTell } from './phone.ts';
import type { PlaceId, Said } from '../types.ts';

const reach = (S: GameState) =>
  (S.rep || 0) * T.reach.perAwareness +
  (S.day - 1) * T.reach.perDay +
  Object.values(S.npc).filter(x => x.met).length * T.reach.perPersonMet;
function revealDay(S: GameState, news: Said[]) {
  const r = reach(S);
  // a place someone tells you about waits until they can tell you (backlog 65: only people who know you, and without
  // a phone only those you saw that day)
  const next = keys(LOCS)
    .filter(id => !S.seen.includes(id) && LOCS[id].rv != null && LOCS[id].rv! <= r)
    .filter(id => !LOCS[id].intro || canTell(S, LOCS[id].intro![0]))
    .sort((a, b) => LOCS[a].rv! - LOCS[b].rv!)[0];
  if (next) {
    S.seen.push(next);
    if (LOCS[next].intro) news.push([...LOCS[next].intro, { direct: 1, w: 2 }]);
  }
  const t = targetView(S);
  S.vb = S.vb!.map((v, i) => v + (t[i] - v) * 0.35);
  // Ollie warns you before he clears it: the night the rent runs out, and the night before he clears it (playtest:
  // the first you heard was that it was gone). He clears it a week after the rent ran out. [INVENTED]
  const held = S.stash.goods.length + S.stash.supply > 0;
  if (S.lockup && S.day === S.lockup - 1) news.push(['Ollie', { k: 'lockupDue', by: S.lockup + 7, held }, { must: 1 }]);
  else if (S.lockup && held && S.day === S.lockup + 6) news.push(['Ollie', { k: 'lockupLast' }, { must: 1 }]);
  if (S.lockup && S.lockup <= S.day - 7 && (S.stash.goods.length || S.stash.supply)) {
    S.stash = { goods: [], supply: 0 };
    news.push(['Ollie', "Your lock-up rent ran out a week ago. I've cleared it. Rules are rules.", { must: 1 }]);
  }
}
function targetView(S: GameState) {
  let x0 = 1e9,
    y0 = 1e9,
    x1 = -1e9,
    y1 = -1e9;
  S.seen.forEach(id => {
    const l = LOCS[id];
    if (!l) return;
    x0 = Math.min(x0, l.x);
    y0 = Math.min(y0, l.y);
    x1 = Math.max(x1, l.x);
    y1 = Math.max(y1, l.y);
  });
  x0 -= 80;
  x1 += 130;
  y0 -= 85;
  y1 += 75;
  let w = x1 - x0,
    h = y1 - y0;
  if (w / h < 1.25) {
    const nw = h * 1.25;
    x0 -= (nw - w) / 2;
    w = nw;
  } else {
    const nh = w / 1.25;
    y0 -= (nh - h) / 2;
    h = nh;
  }
  return [x0, y0, w, h];
}
const KF_IDS: PlaceId[] = [
  'flat',
  'ferndale',
  'arches',
  'station',
  'crown',
  'high',
  'pawn',
  'olympia',
  'bookies',
  'laundrette',
  'rec',
  'retail',
  'carwash',
  'police'
];
export { reach, revealDay, targetView, KF_IDS };
