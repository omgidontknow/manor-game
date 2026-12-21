// The game state, and the few ways of reading a person that content needs. Content may use these
// without importing the rules.
import { NPCS } from './content/people.ts';
import type { GameState, NpcId, NpcState } from './types.ts';

let S: GameState;
const N = (id: NpcId): NpcState => S.npc[id];
// Locked up or laid up: out of play until a later day.
const isOut = (x: NpcState) => x.out > S.day;
const short = (id: NpcId) => NPCS[id].sh || NPCS[id].n.replace(/^(PC|PCSO|DS) /, '').split(' ')[0];
const regard = (id: NpcId) => {
  const x = N(id);
  return x.t + x.r * 0.5;
};
// Other modules change these through a setter: an imported binding can't be assigned.
const setS = v => (S = v);
export { S, N, isOut, short, regard, setS };
