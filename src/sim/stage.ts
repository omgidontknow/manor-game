import type { GameState, NpcId } from '../types.ts';
// ---------- How far up the ladder you are, for the look of the screen only (backlog 47) ----------
// The five tiers of the ladder (docs/design.md, "The ladder"), as 0–4, from what you hold now:
// 0 new in town; 1 people know you; 2 a crew or a corner of your own; 3 a firm or a racket; 4 more than one firm,
// or Ray's. The screen never names it: colours, borders and type shift a little at each step.
// It moves at night, one step at a time, and never back down (a bad week doesn't undo who you've become).
import { T } from '../tuning.ts';
import { NPCS } from '../content/people.ts';
import { N, keys } from '../state.ts';
import { firmsYouControl } from './own.ts';
import { isBoss } from './boss.ts';
import { closeness } from './news.ts';

function stageNow(S: GameState): number {
  const firms = firmsYouControl(S).length,
    rackets = Object.keys(S.rk || {}).length,
    crew = keys(NPCS).some(id => N(S, id).crew),
    corner = Object.values((S.ar && S.ar.corners) || {}).includes('you'),
    known = keys(NPCS).filter(id => !NPCS[id].police && N(S, id).met).length;
  if (firms >= 2 || isBoss(S)) return 4;
  if (firms || rackets) return 3;
  if (crew || corner) return 2;
  if (known >= T.style.known) return 1;
  return 0;
}
// Tonight's step: up by one at most, towards where you stand now.
function stageDay(S: GameState) {
  const now = stageNow(S);
  if (now > (S.stage || 0)) S.stage = (S.stage || 0) + 1;
}
// Someone loyal to you: your crew, or close enough to text you. From the second step their face has a warm rim.
const loyal = (S: GameState, id: NpcId) =>
  !NPCS[id].police && (!!N(S, id).crew || (!!N(S, id).met && closeness(S, id) >= T.character.textCloseness));
export { stageNow, stageDay, loyal };
