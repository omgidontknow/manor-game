// The few ways of reading a person that content needs (each is given the state). Content may use these
// without importing the rules.
import { NPCS } from './content/people.ts';
import { COPHE, PRONOUN } from './content/world.ts';
import type { BossId, GameState, Npc, NpcId, NpcState } from './types.ts';

const N = (S: GameState, id: NpcId): NpcState => S.npc[id];
// Locked up or laid up: out of play until a later day.
const isOut = (S: GameState, x: NpcState) => x.out > S.day;
// A crew member you've paid to lie low: no work until then (sim/people.ts).
const lyingLow = (S: GameState, x: NpcState) => (x.low || 0) > S.day;
const short = (id: NpcId) => NPCS[id].sh || NPCS[id].n.replace(/^(PC|PCSO|DS) /, '').split(' ')[0];
const regard = (S: GameState, id: NpcId) => {
  const x = N(S, id);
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
// A person's pronoun, in its forms: from the content, never guessed ("Ask Bernie what they've heard").
type Pro = { they: string; them: string; their: string; theyve: string };
const PRO: Record<string, Pro> = {
  he: { they: 'he', them: 'him', their: 'his', theyve: "he's" },
  she: { they: 'she', them: 'her', their: 'her', theyve: "she's" },
  they: { they: 'they', them: 'them', their: 'their', theyve: "they've" }
};
const pro = (id: NpcId): Pro => PRO[PRONOUN[id] || COPHE[id] || 'they'];
export { N, byName, isNpc, keys, npc, isOut, lyingLow, short, regard, pro };
