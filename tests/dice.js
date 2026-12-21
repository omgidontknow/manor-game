// Separate dice per system (docs/foundations.md step 4).
//   1. A roll in one system never moves another system's dice. At every command of recorded games, an extra roll
//      in each system leaves every other system's dice where they were. (So each system draws the same numbers,
//      in the same order, whatever the others do.)
//   2. Words never change the world: replaying games with an extra word roll after every command gives the same
//      world at every step (all but the wording), and the same dice in every other system.
//   3. Each system's dice start from the game's seed and its own name: different systems, different numbers.
// Usage: node tests/dice.js (after npm run build). Also run by tests/run.js.
const { world, hash, bots } = require('./baseline.js');
const { playByCommands } = require('./commands.js');

function check(R) {
  const fails = [];
  const B = bots(R);
  const games = [
    [B.varied, 1],
    [B.ownfirm, 2],
    [B.novaks, 3]
  ].map(([[bot, opts], seed]) => ({ seed, cmds: playByCommands(R, bot, seed, 20, opts).cmds }));
  const M = R.load(),
    DICE = M.DICE;
  // 3.
  {
    const d = M.newDice(1);
    if (new Set(DICE.map(k => d[k])).size !== DICE.length) fails.push('two systems start with the same dice');
    if (JSON.stringify(M.newDice(2)) === JSON.stringify(d)) fails.push('different games should have different dice');
  }
  for (const g of games) {
    let S = M.step(null, { type: 'new', seed: g.seed }).state;
    let moved = 0;
    for (const c of g.cmds) {
      S = M.step(S, c).state;
      // 1. On a copy, so the game itself goes on as recorded.
      for (const x of DICE) {
        const copy = JSON.parse(JSON.stringify(S));
        M.rules.rnd(copy, x);
        if (copy.dice[x] === S.dice[x]) moved++;
        for (const y of DICE)
          if (y !== x && copy.dice[y] !== S.dice[y]) {
            fails.push(`seed ${g.seed}: a ${x} roll moved the ${y} dice`);
            return fails;
          }
      }
    }
    if (moved) fails.push(`seed ${g.seed}: a roll should move its own system's dice`);
    // 2.
    let A = M.step(null, { type: 'new', seed: g.seed }).state,
      W = M.step(null, { type: 'new', seed: g.seed }).state;
    for (let i = 0; i < g.cmds.length; i++) {
      A = M.step(A, g.cmds[i]).state;
      W = M.step(W, g.cmds[i]).state;
      M.rules.rnd(W, 'words');
      M.rules.rnd(W, 'words');
      // The world without its wording: the night report's lines and remarks are text, so they differ; what they
      // report doesn't.
      const at = S => {
        M.setS(S);
        const w = world(M);
        if (w.night) {
          delete w.night.lines;
          w.night.word = (w.night.word || []).map(x => (Array.isArray(x) ? x[0] : x)); // who, not the words
        }
        return hash(w);
      };
      const same = at(A) === at(W) && DICE.every(d => d === 'words' || A.dice[d] === W.dice[d]);
      if (!same) {
        fails.push(
          `seed ${g.seed}: extra word rolls changed the world at command ${i + 1} (${JSON.stringify(g.cmds[i])})`
        );
        break;
      }
    }
  }
  return fails;
}
module.exports = { check };
if (require.main === module) {
  const R = require('./run.js');
  const f = check(R);
  f.forEach(m => console.log('  FAIL ' + m));
  console.log(f.length ? `${f.length} failure(s)` : 'Separate dice: all passed');
  process.exit(f.length ? 1 : 0);
}
