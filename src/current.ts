// The game being played: the one the screen shows and test tools poke. The rules never import this: every rule
// is given the state it works on (docs/foundations.md step 3). tests/commands.js fails any rules file that does.
import type { GameState } from './types.ts';

let S: GameState;
// Other modules change it through a setter: an imported binding can't be assigned.
const setS = (v: GameState) => (S = v);
export { S, setS };
