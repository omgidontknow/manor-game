// Where the game is kept between visits: the state, and the commands that made it (for replays).
import { S } from '../current.ts';
import { KEY } from '../core.ts';
import { COMMANDS_V, type Command } from '../sim/step.ts';

const LOG_KEY = KEY + '-commands';
// The commands since the game began (whole), or since this page started keeping them (a save from before).
export interface CommandLog {
  v?: number; // COMMANDS_V when the log was kept
  seed: number;
  whole: boolean;
  cmds: Command[];
}
let cmdLog: CommandLog = { v: COMMANDS_V, seed: 0, whole: false, cmds: [] };
const setLog = (l: CommandLog) => {
  cmdLog = l;
};
// The log kept for this game, if it belongs to it (same starting seed). One kept by an older page can't replay it.
function loadLog(seed0: number): CommandLog | null {
  try {
    const l = JSON.parse(localStorage.getItem(LOG_KEY) ?? 'null');
    if (!l || l.seed !== seed0 || !Array.isArray(l.cmds)) return null;
    return l.v === COMMANDS_V ? l : { v: COMMANDS_V, seed: seed0, whole: false, cmds: [] };
  } catch (e) {
    return null;
  }
}
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
    localStorage.setItem(LOG_KEY, JSON.stringify(cmdLog));
  } catch (e) {}
};
export { save, cmdLog, setLog, loadLog, LOG_KEY };
