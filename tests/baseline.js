// Baseline for the foundations port (docs/foundations.md, step 0).
//
// Replay fixtures: each bot plays fixed seeds for 60 days, and what happened is hashed day by day.
//   world   what the player can come to know: date, money, home, crew, every person's hidden values and memories
//           (as words), the night report, police facts, the firms. Must match exactly unless a step says the
//           game changed on purpose (only step 4 does).
//   state   the whole save. Expected to change when the save's shape changes; a mismatch is a warning, not a failure.
// The first day that differs is reported, so a drift can be found quickly.
//
// Usage:
//   node tests/baseline.js            check the fixtures (also run by tests/run.js)
//   node tests/baseline.js --record   rerecord fixtures, bot numbers and the audit summary into tests/baseline.json
//                                     Only when the game is meant to have changed: say why in the commit.
const fs = require('fs'),
  path = require('path'),
  crypto = require('crypto'),
  { execFileSync } = require('child_process');
const FILE = path.join(__dirname, 'baseline.json');
const DAYS = 60,
  SEEDS = [1, 2, 3];
const hash = v =>
  crypto
    .createHash('sha1')
    .update(typeof v === 'string' ? v : JSON.stringify(v))
    .digest('hex')
    .slice(0, 12);

function bots(R) {
  return {
    random: [R.anyPlace],
    grinder: [R.grinder],
    varied: [R.tipper],
    planner: [R.planner],
    climber: [R.climber],
    novaks: [R.novakBot],
    ownfirm: [R.ownBot, { revealAll: true }],
    everything: [R.anyPlace, { revealAll: true }]
  };
}

// The night's word as the player reads it: a happening is told, plain words pass through, the shape is kept.
const told = (M, w) =>
  Array.isArray(w)
    ? typeof w[0] === 'string' && w.length > 1 && !Array.isArray(w[1])
      ? [w[0], M.words(w[1]), ...w.slice(2)]
      : w.map(x => told(M, x))
    : w;
// What happened in the world by the end of a day, kept independent of how the save is laid out.
function world(M) {
  const S = M.S,
    npc = {};
  for (const id of Object.keys(S.npc).sort()) {
    const x = S.npc[id];
    npc[id] = {
      v: [x.t, x.fe, x.r, x.aw || 0, x.fam || 0].map(n => Math.round(n * 1000) / 1000),
      crew: !!x.crew,
      at: M.present(id) ? M.locOf(id) : null,
      mem: x.mem.map(m => M.memLine(id, m))
    };
  }
  const night = (S.diary || [])[0];
  return {
    day: S.day,
    cash: Math.round(S.cash),
    debt: Math.round(S.debt),
    home: S.home,
    locked: !!S.locked,
    goods: S.goods.length,
    seen: [...S.seen].sort(),
    npc,
    night: night
      ? {
          lines: night.lines.map(l => M.lineText(l)),
          word: told(M, night.word),
          arrest: night.arrest
        }
      : null,
    facts: Object.keys(S.facts)
      .sort()
      .map(k => [k, S.facts[k].w, !!S.facts[k].known]),
    firms: Object.keys(S.firms || {})
      .sort()
      .map(k => {
        const f = S.firms[k] || {};
        return [k, f.boss, f.grip, !!f.war, f.corners];
      }),
    boss: M.isBoss()
  };
}

function fixture(R, bot, opts, seed) {
  const days = [],
    states = [];
  let day = 1;
  const { M } = R.play(
    bot,
    seed,
    DAYS,
    M => {
      if (M.S.day !== day) {
        days.push(hash(world(M)));
        states.push(hash(M.S));
        day = M.S.day;
      }
    },
    opts
  );
  return { world: days, state: states, end: hash(world(M)) };
}

function fixtures(R) {
  const out = {};
  for (const [name, [bot, opts]] of Object.entries(bots(R)))
    for (const s of SEEDS) out[`${name}:${s}`] = fixture(R, bot, opts, s);
  return out;
}

// Returns [failures, warnings] as lists of messages.
function check(R) {
  if (!fs.existsSync(FILE)) return [['tests/baseline.json is missing: run node tests/baseline.js --record'], []];
  const base = JSON.parse(fs.readFileSync(FILE, 'utf8')).fixtures,
    now = fixtures(R),
    fails = [],
    warns = [];
  for (const k of Object.keys(base)) {
    const a = base[k],
      b = now[k];
    if (!b) {
      fails.push(`${k}: fixture no longer runs`);
      continue;
    }
    const wd = a.world.findIndex((h, i) => h !== b.world[i]);
    if (wd >= 0 || a.world.length !== b.world.length || a.end !== b.end)
      fails.push(
        `${k}: the world differs from the baseline from day ${wd >= 0 ? wd + 2 : Math.min(a.world.length, b.world.length) + 2}`
      );
    const sd = a.state.findIndex((h, i) => h !== b.state[i]);
    if (sd >= 0)
      warns.push(`${k}: the save's shape differs from day ${sd + 2} (expected only if the save format changed)`);
  }
  return [fails, warns];
}

// Bot numbers and the audit summary: recorded for comparison when the game changes, not checked on every run.
function botNumbers(R) {
  const out = {};
  for (const [name, [bot, opts]] of Object.entries(bots(R))) {
    let net = 0,
      arrests = 0,
      boss = 0;
    for (let s = 1; s <= 32; s++) {
      const g = R.play(bot, s, 40, null, opts);
      net += g.M.S.cash - g.M.S.debt;
      arrests += g.arrests;
      boss += g.M.isBoss() ? 1 : 0;
    }
    out[name] = { net: Math.round(net / 32), arrests: Math.round((arrests / 32) * 10) / 10, boss: `${boss}/32` };
  }
  return out;
}
function auditSummary() {
  const text = execFileSync(process.execPath, [path.join(__dirname, 'audit.js'), '40', '4'], { encoding: 'utf8' }),
    out = {};
  for (const m of text.matchAll(/^(\d+)x {2}(.*)$/gm)) out[m[2]] = +m[1];
  return out;
}

if (require.main === module) {
  const R = require('./run.js');
  if (process.argv.includes('--record')) {
    const data = {
      recorded: new Date().toISOString().slice(0, 10),
      days: DAYS,
      seeds: SEEDS,
      fixtures: fixtures(R),
      bots: botNumbers(R),
      audit: auditSummary()
    };
    fs.writeFileSync(FILE, JSON.stringify(data, null, 1) + '\n');
    console.log('Recorded tests/baseline.json');
    console.log('Bots (40 days, 32 seeds):');
    for (const [k, v] of Object.entries(data.bots))
      console.log(`  ${k}: £${v.net} net, ${v.arrests} arrests, boss ${v.boss}`);
    console.log('Audit:', Object.keys(data.audit).length ? data.audit : 'no findings');
  } else {
    const [fails, warns] = check(R);
    warns.forEach(w => console.log('  warn ' + w));
    fails.forEach(f => console.log('  FAIL ' + f));
    console.log(fails.length ? `${fails.length} fixture(s) differ` : 'Baseline matches');
    process.exit(fails.length ? 1 : 0);
  }
}
module.exports = { check, world, hash, bots };
