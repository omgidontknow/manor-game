// Stop-and-search: mostly how hot this spot is, plus how well this borough's police know you.
import { T } from '../tuning.ts';
import { LOCS } from '../content/places.ts';
import { NPCS } from '../content/people.ts';
import { BEAT } from '../content/world.ts';
import { N, S } from '../state.ts';
import { locOf } from './people.ts';
import { present } from './arches.ts';
import type { NpcId, PlaceId } from '../types.ts';

const fam = (id: NpcId) => (S.npc && S.npc[id] && S.npc[id].fam) || 0;
function knowFace(id: NpcId, n: number) {
  const x = N(id);
  x.fam = Math.min(10, (x.fam || 0) + n);
}

// Stop-and-search: how hot this spot is, and how well the officer patrolling it knows your face.
const searchChance = (loc: PlaceId) => {
  const cop = officerFor(loc);
  return Math.min(
    T.police.searchMax,
    (S.area[loc] || 0) * T.police.searchPerAttention + fam(cop) * T.police.searchPerFamiliarity
  );
};

// A job: chance of success, reward, attention and evidence, all worse when repeated.
// cid = a crew member doing it for you: they take a 30% cut and most of the heat.
// Which officer patrols a place: whoever is posted there, otherwise the borough's beat officer.

function officerFor(loc: PlaceId) {
  const here = Object.keys(NPCS).filter(
    id => NPCS[id].police && locOf(id) === loc && present(id) && !['webb', 'nair'].includes(id)
  );
  if (here.length) return here[0];
  return BEAT[(LOCS[loc] && LOCS[loc].b) || 'kf'];
}
export { fam, knowFace, searchChance, officerFor };
