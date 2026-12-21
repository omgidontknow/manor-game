// Stop-and-search: mostly how hot this spot is, plus how well this borough's police know you.
import { T } from '../tuning.js';
import { LOCS } from '../content/places.js';
import { NPCS } from '../content/people.js';
import { BEAT } from '../content/world.js';
import { N, S } from '../state.js';
import { locOf } from './people.js';
import { present } from './arches.js';

const fam = id => (S.npc && S.npc[id] && S.npc[id].fam) || 0;
function knowFace(id, n) {
  const x = N(id);
  x.fam = Math.min(10, (x.fam || 0) + n);
}

// Stop-and-search: how hot this spot is, and how well the officer patrolling it knows your face.
const searchChance = loc => {
  const cop = officerFor(loc);
  return Math.min(
    T.police.searchMax,
    (S.area[loc] || 0) * T.police.searchPerAttention + fam(cop) * T.police.searchPerFamiliarity
  );
};

// A job: chance of success, reward, attention and evidence, all worse when repeated.
// cid = a crew member doing it for you: they take a 30% cut and most of the heat.
// Which officer patrols a place: whoever is posted there, otherwise the borough's beat officer.

function officerFor(loc) {
  const here = Object.keys(NPCS).filter(
    id => NPCS[id].police && locOf(id) === loc && present(id) && !['webb', 'nair'].includes(id)
  );
  if (here.length) return here[0];
  return BEAT[(LOCS[loc] && LOCS[loc].b) || 'kf'];
}
export { fam, knowFace, searchChance, officerFor };
