// The rules loaded as real ES modules, as Node runs them, must behave exactly like the bundle in dist/sim.js.
// Real modules throw if one reads another's value before it has loaded; the bundle would silently read undefined.
// So this catches a load-order mistake that every other test could miss.
// Usage: node tests/modules.mjs   (after npm run build)
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const R = require('./run.js');

const native = await import('../src/sim/index.js');
// Same seed, same bot, 30 days; the native modules are one shared copy, so they play once.
const play = M => {
  const days = [];
  R.play(R.tipper, 5, 30, g => days.push(JSON.stringify(g.S)), undefined, M);
  return days;
};
const a = play(native),
  b = play(R.load());
const i = a.findIndex((s, k) => s !== b[k]);
if (i >= 0 || a.length !== b.length) {
  console.log(`FAIL native modules and the bundle differ from step ${i}`);
  process.exit(1);
}
console.log(`Native modules match the bundle (${a.length} steps)`);
