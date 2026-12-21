import type { GameState } from '../types.ts';
// Stop-and-search: mostly how hot this spot is, plus how well this borough's police know you.
import { T } from '../tuning.ts';
import { LOCS } from '../content/places.ts';
import { NPCS } from '../content/people.ts';
import { BEAT } from '../content/world.ts';
import { N, keys } from '../state.ts';
import { locOf } from './people.ts';
import { present } from './arches.ts';
import type { NpcId, PlaceId } from '../types.ts';

const fam = (S: GameState, id: NpcId) => (S.npc && S.npc[id] && S.npc[id].fam) || 0;
function knowFace(S: GameState, id: NpcId, n: number) {
  const x = N(S, id);
  x.fam = Math.min(10, (x.fam || 0) + n);
}

// Stop-and-search: how hot this spot is, and how well the officer patrolling it knows your face.
const searchChance = (S: GameState, loc: PlaceId) => {
  const cop = officerFor(S, loc);
  return Math.min(
    T.police.searchMax,
    (S.area[loc] || 0) * T.police.searchPerAttention + fam(S, cop) * T.police.searchPerFamiliarity
  );
};

// A job: chance of success, reward, attention and evidence, all worse when repeated.
// cid = a crew member doing it for you: they take a 30% cut and most of the heat.
// Which officer patrols a place: whoever is posted there, otherwise the borough's beat officer.

function officerFor(S: GameState, loc: PlaceId) {
  const here = keys(NPCS).filter(
    id => NPCS[id].police && locOf(S, id) === loc && present(S, id) && !['webb', 'nair'].includes(id)
  );
  if (here.length) return here[0];
  return BEAT[(LOCS[loc] && LOCS[loc].b) || 'kf'];
}
export { fam, knowFace, searchChance, officerFor };
