// The game state, and the few ways of reading a person that content needs. Content may use these
// without importing the rules.
import { NPCS } from './content/people.ts';
import type { BossId, GameState, Npc, NpcId, NpcState } from './types.ts';

let S: GameState;
const N = (id: NpcId): NpcState => S.npc[id];
// Locked up or laid up: out of play until a later day.
const isOut = (x: NpcState) => x.out > S.day;
const short = (id: NpcId) => NPCS[id].sh || NPCS[id].n.replace(/^(PC|PCSO|DS) /, '').split(' ')[0];
const regard = (id: NpcId) => {
  const x = N(id);
  return x.t + x.r * 0.5;
};
// Content names some state fields directly (a burner's day, the Arches' lt flag): read and write them by name.
const byName = (o: object) => o as Record<string, any>;
// Object.keys typed by the table: a table keyed by person gives person ids, not plain strings.
// Is this string a person's id? (Labels in news are names or ids.)
const isNpc = (x: string): x is NpcId => !!(NPCS as Record<string, Npc | undefined>)[x];
// A boss who isn't you, as a person. Only for code that has already ruled you out.
const npc = (b: BossId): NpcId => {
  if (b === 'you') throw new Error('Expected a boss who is not you');
  return b;
};
const keys = <T extends object>(o: T) => Object.keys(o) as (keyof T & string)[];
// Other modules change these through a setter: an imported binding can't be assigned.
const setS = (v: GameState) => (S = v);
export { S, N, byName, isNpc, keys, npc, isOut, short, regard, setS };
