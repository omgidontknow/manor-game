// The night as a pipeline (docs/foundations.md step 5).
//   1. Each night system writes only the parts of the state it declares (NIGHT in src/sim/day.ts), plus the shared
//      dice and day's log. Checked by comparing the state before and after every system, every night.
//   2. A system is added by registering it in one place: a new entry in NIGHT runs every night, in its place, and
//      changes nothing else about the world.
// Usage: node tests/night.js (after npm run build). Also run by tests/run.js.
const { world, hash, bots } = require('./baseline.js');

const DAYS = 40;
function check(R) {
  const fails = [];
  const B = bots(R);
  // 1.
  for (const [k, seed] of [
    ['varied', 1],
    ['ownfirm', 2],
    ['novaks', 3],
    ['everything', 1]
  ]) {
    const M = R.load(),
      shared = M.rules.SHARED;
    M.rules.NIGHT.forEach(sys => {
      const run = sys.run;
      sys.run = (S, n) => {
        const before = {};
        for (const key of Object.keys(S)) before[key] = JSON.stringify(S[key]);
        run(S, n);
        for (const key of new Set([...Object.keys(before), ...Object.keys(S)]))
          if (before[key] !== JSON.stringify(S[key]) && !sys.writes.includes(key) && !shared.includes(key)) {
            const m = `the ${sys.id} system writes ${key} without declaring it`;
            if (!fails.includes(m)) fails.push(m);
          }
      };
    });
    const [bot, opts] = B[k];
    R.play(bot, seed, DAYS, null, opts, M);
  }
  // 2. A system that keeps a count, added in the middle of the night.
  {
    const days = [],
      plain = [];
    const [bot] = B.varied;
    R.play(bot, 4, 20, M => plain.push(hash(world(M))));
    const M = R.load(),
      NIGHT = M.rules.NIGHT;
    NIGHT.splice(
      NIGHT.findIndex(s => s.id === 'tips'),
      0,
      {
        id: 'counter',
        writes: ['nightsCounted'],
        run: S => (S.nightsCounted = (S.nightsCounted || 0) + 1)
      }
    );
    R.play(bot, 4, 20, M => days.push(hash(world(M))), undefined, M);
    if (M.S.nightsCounted !== M.S.day - 1) fails.push(`an added system should run every night (${M.S.nightsCounted})`);
    if (JSON.stringify(days) !== JSON.stringify(plain))
      fails.push('adding a system that touches nothing else changed the world');
  }
  return fails;
}
module.exports = { check };
if (require.main === module) {
  const R = require('./run.js');
  const f = check(R);
  f.forEach(m => console.log('  FAIL ' + m));
  console.log(f.length ? `${f.length} failure(s)` : 'The night: all passed');
  process.exit(f.length ? 1 : 0);
}
