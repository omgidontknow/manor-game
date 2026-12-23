// The screen's only way to change the game: send a command, then draw what comes back.
import { S, setS } from '../current.ts';
import { COMMANDS_V, gameText, replay, step, viewOnly } from '../sim/step.ts';
import { cmdLog, save, setLog } from './platform.ts';
import type { Command, StepOut } from '../sim/step.ts';

// opts.save false: don't write the save yet (dragging the map sends many; the end of the drag saves).
function dispatch(c: Command, opts?: { save?: boolean }): StepOut {
  const { state, out } = step(S, c);
  setS(state);
  if (c.type === 'new') setLog({ v: COMMANDS_V, seed: c.seed, whole: true, cmds: [] });
  else if (!viewOnly(c)) cmdLog.cmds.push(c);
  if (!opts || opts.save !== false) save();
  return out;
}
// A new game's seed. The screen picks it; the rules never read the clock.
const newSeed = () => Date.now() % 1000000007;
export { dispatch, newSeed };

// Replays, from the debug panel: the seed and every command so far, and a check that they rebuild this game.
// The check plays the game again on the side; the live game is untouched.
function replayText() {
  return JSON.stringify(cmdLog);
}
function checkReplay(): string {
  if (!cmdLog.whole)
    return "This game began before replays could rebuild it (older save, or older dice), so it can't be replayed from the start.";
  const got = gameText(replay(cmdLog.seed, cmdLog.cmds));
  return got === gameText(S)
    ? `The replay rebuilds this game exactly (${cmdLog.cmds.length} commands).`
    : 'The replay does NOT rebuild this game. Please send the replay text.';
}
// A bug report: the replay, and the saved game itself, so a game that can't be replayed from the start (begun on an
// older version) can still be looked into.
const bugText = () => JSON.stringify({ replay: cmdLog, save: S });
export { replayText, checkReplay, bugText };
