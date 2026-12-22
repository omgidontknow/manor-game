// Commands and replay (docs/foundations.md step 3).
//   1. Bots play through commands only (step), the way the screen does. What happens in the world must match the
//      same bots driving the rules directly, day by day.
//   2. Replaying a game from its seed and command log must rebuild the exact save.
//   3. The screen never writes game state itself: a scan of src/ui and src/boot.ts for assignments to it.
// Usage: node tests/commands.js (after npm run build). Also run by tests/run.js.
const fs = require('fs'),
  path = require('path');
const { world, hash } = require('./baseline.js');
const DAYS = 30,
  SEEDS = [1, 2];

// The play() loop of tests/run.js, sending commands instead of calling the rules.
function playByCommands(R, strategy, seed, days, opts, onDay) {
  const M = R.load(),
    cmds = [];
  const send = c => {
    cmds.push(c);
    return M.step(M.S, c).out;
  };
  begin(M, seed, opts);
  const r = R.rng(seed * 7 + 1);
  let guard = 0,
    day = M.S.day;
  while (M.S.day <= days && guard++ < days * 20) {
    if (M.S.event) {
      const ev = M.EVENTS[M.S.event],
        cs = ev.choices.map((c, i) => i).filter(i => !ev.choices[i].ok || ev.choices[i].ok(M.S));
      const pref = strategy.events && strategy.events[M.S.event];
      send({ type: 'choose', i: pref != null && cs.includes(pref) ? pref : cs[Math.floor(r() * cs.length)] });
      continue;
    }
    // Bots look round the map by calling visit(); a player does it by choosing places, so those become commands.
    const asPlayer = Object.create(M, { visit: { value: l => send({ type: 'go', at: l }) } });
    const plan = strategy(asPlayer, r);
    send({ type: 'go', at: plan.loc });
    // The same list play() builds: the place's actions, then each person's here.
    const opts2 = M.actsFor(plan.loc).map((a, i) => ({ a, i }));
    Object.keys(M.NPCS)
      .filter(id => M.present(id) && M.locOf(id) === plan.loc)
      .forEach(id => {
        M.S.person = id; // what play() does while listing; the commands below set it properly
        M.pacts(id).forEach((a, i) => opts2.push({ a, i, person: id }));
      });
    M.S.person = null;
    let usable = opts2.filter(o => !o.a.ok || o.a.ok(M.S));
    if (strategy.careful) {
      const fresh = usable.filter(o => !(o.a.id && M.reps(o.a.id, plan.loc) >= 2));
      if (fresh.length) usable = fresh;
    }
    const choice = usable.length ? plan.pick(usable, r) : null;
    if (choice) {
      if (choice.person) {
        send({ type: 'meet', who: choice.person });
        send({ type: 'ask', who: choice.person, i: choice.i, l: M.keyOf(choice.a.l) });
      } else send({ type: 'act', i: choice.i, l: M.keyOf(choice.a.l) });
    } else send({ type: 'endDay' }); // nothing this bot can do: it ends the day (play() does this by using up the day)
    if (M.dayOver() && !M.S.report) send({ type: 'endDay' });
    if (M.S.report) send({ type: 'dismiss' });
    if (M.S.day !== day) {
      onDay && onDay(M);
      day = M.S.day;
    }
  }
  return { M, cmds };
}
// A new game. Bots that see the whole map start with it revealed and some cash, as in play(): set by hand, before
// any command, so a replay does the same.
function begin(M, seed, opts) {
  M.step(null, { type: 'new', seed });
  if (opts && opts.revealAll) {
    M.S.seen = Object.keys(M.LOCS).filter(l => !M.LOCS[l].hidden);
    M.S.cash = 300;
  }
}

function check(R) {
  const fails = [],
    { bots } = require('./baseline.js');
  const B = bots(R);
  for (const k of Object.keys(B)) {
    const [bot, opts] = B[k];
    for (const seed of SEEDS) {
      // 1. The same world as driving the rules directly.
      const direct = [];
      let day = 1;
      R.play(
        bot,
        seed,
        DAYS,
        M => {
          if (M.S.day !== day) {
            direct.push(hash(world(M)));
            day = M.S.day;
          }
        },
        opts
      );
      const byCmd = [];
      const { M, cmds } = playByCommands(R, bot, seed, DAYS, opts, M => byCmd.push(hash(world(M))));
      const d = byCmd.findIndex((h, i) => h !== direct[i]);
      if (d >= 0 || byCmd.length !== direct.length)
        fails.push(`${k} seed ${seed}: commands give a different world from day ${d >= 0 ? d + 2 : '?'}`);
      // 2. Replay from the log rebuilds the save exactly.
      const M2 = R.load();
      begin(M2, seed, opts);
      let s = M2.S;
      for (const c of cmds) s = M2.step(s, c).state;
      if (JSON.stringify(s) !== JSON.stringify(M.S)) fails.push(`${k} seed ${seed}: replay doesn't rebuild the save`);
    }
  }
  // Loading a save changes nothing: a reload, and a replay, depend on it.
  {
    const reload = M => {
      const M2 = R.load();
      M2.loadState(null, JSON.parse(JSON.stringify(M.S)));
      return M2;
    };
    for (const k of Object.keys(B)) {
      const [bot, opts] = B[k];
      const { M } = R.play(bot, 3, DAYS, null, opts);
      if (JSON.stringify(reload(M).S) !== JSON.stringify(M.S)) fails.push(`${k}: loading its save changes the game`);
    }
    // Two fix-ups for old saves used to run on every load, and changed current games:
    const M = R.load();
    M.loadState({}, null, 8);
    // a corner taken by force (no rent) got rent on reload,
    M.S.ar.corners.north = 'you';
    M.S.ar.rent = null;
    if (reload(M).S.ar.rent) fails.push('reloading should not start rent on a corner taken by force');
    // and the dealer's phone, taken by the police after an arrest, came back on reload.
    M.S.oppLast = { corner: M.S.day };
    M.S.npc.ricky.mem.push({ k: 'did-business-with-me', d: M.S.day, w: 1 });
    M.S.line = null;
    if (reload(M).S.line) fails.push("reloading should not give back a dealer's phone the police kept");
    // A save from before the fix-ups ran still gets them, once.
    delete M.S.fixups;
    const old = reload(M);
    if (!old.S.ar.rent || !old.S.line || old.S.fixups !== 1) fails.push('an old save should still get its fix-ups');
  }
  // Sending crew isn't something the bots do: a short game of it, played and replayed.
  {
    const setup = M => {
      M.S.npc.jaz.crew = true;
      M.S.npc.jaz.met = true;
      M.S.handset = 1;
      M.S.credit = M.S.day + 10;
    };
    const play = M => {
      const cmds = [],
        send = c => (cmds.push(c), M.step(M.S, c).out);
      for (let d = 0; d < 3; d++) {
        send({ type: 'go', at: 'station' });
        const i = M.actsFor('station').findIndex(a => a.def && (!a.ok || a.ok(M.S)));
        if (i >= 0) send({ type: 'send', who: 'jaz', i, l: M.keyOf(M.actsFor('station')[i].l) });
        send({ type: 'endDay' });
        send({ type: 'dismiss' });
      }
      return cmds;
    };
    const M = R.load();
    begin(M, 5);
    setup(M);
    const cmds = play(M),
      M2 = R.load();
    begin(M2, 5);
    setup(M2);
    let s = M2.S;
    for (const c of cmds) s = M2.step(s, c).state;
    if (!cmds.some(c => c.type === 'send') || !M.S.npc.jaz.jobs.length)
      fails.push('the crew game should send Jaz on a job');
    if (JSON.stringify(s) !== JSON.stringify(M.S)) fails.push("replaying crew jobs doesn't rebuild the save");
  }
  // 3. No writes to game state from the screen.
  const files = fs
    .readdirSync(path.join(__dirname, '../src/ui'))
    .map(f => 'src/ui/' + f)
    .concat('src/boot.ts');
  const write = /\b(S|N\([^)]*\)|s)\s*(\.\w+|!?\.\w+|\[[^\]]+\])+!?\s*(=(?!=)|\+=|-=|\+\+|--)|delete\s+S\b/;
  for (const f of files) {
    const lines = fs.readFileSync(path.join(__dirname, '..', f), 'utf8').split('\n');
    lines.forEach((l, i) => {
      if (l.trim().startsWith('//')) return;
      if (write.test(l)) fails.push(`${f}:${i + 1} writes game state; send a command instead: ${l.trim()}`);
    });
  }
  // 4. The rules are given the state they work on: no rules file reads the game being played (src/current.ts).
  const src = d => fs.readdirSync(path.join(__dirname, '..', d)).map(f => `${d}/${f}`);
  const rules = src('src/sim')
    .filter(f => !/\/(index|api)\.ts$/.test(f))
    .concat(src('src/content'), ['src/core.ts', 'src/reveal.ts', 'src/state.ts', 'src/tuning.ts', 'src/types.ts']);
  for (const f of rules)
    if (/from '[./]*current\.ts'/.test(fs.readFileSync(path.join(__dirname, '..', f), 'utf8')))
      fails.push(`${f} imports the current game; a rule must be given the state instead`);
  // Every exported rule that takes the state has a form that acts on the current game, for tests (src/sim/api.ts).
  const api = fs.readFileSync(path.join(__dirname, '../src/sim/api.ts'), 'utf8');
  for (const f of rules) {
    const text = fs.readFileSync(path.join(__dirname, '..', f), 'utf8'),
      exported = (text.match(/export \{([^}]*)\}/g) || []).join(' ');
    for (const m of text.matchAll(/^(?:function (\w+)\(S: GameState|const (\w+) = \(S: GameState)/gm)) {
      const n = m[1] || m[2];
      if (new RegExp(`\\b${n}\\b`).test(exported) && !new RegExp(`const ${n} = cur\\(R\\.${n}\\)`).test(api))
        fails.push(`${f}: ${n} takes the state but has no wrapper in src/sim/api.ts`);
    }
  }
  // 5. Two games in one copy of the rules, stepped turn about, each come out as if played alone:
  // nothing in the rules holds on to a game between steps.
  {
    const logs = [
      [B.varied, 1],
      [B.ownfirm, 2],
      [B.climber, 3]
    ].map(([[bot, opts], seed]) => ({ seed, cmds: playByCommands(R, bot, seed, 20, opts).cmds }));
    const solo = logs.map(l => JSON.stringify(R.load().replay(l.seed, l.cmds)));
    const M = R.load(),
      games = logs.map(l => M.step(null, { type: 'new', seed: l.seed }).state);
    for (let i = 0; logs.some(l => i < l.cmds.length); i++)
      logs.forEach((l, g) => {
        if (i < l.cmds.length) games[g] = M.step(games[g], l.cmds[i]).state;
      });
    games.forEach((g, k) => {
      if (JSON.stringify(g) !== solo[k])
        fails.push(`game ${k + 1}, played alongside others, differs from playing it alone`);
    });
  }
  return fails;
}
module.exports = { check, playByCommands };
if (require.main === module) {
  const R = require('./run.js');
  const f = check(R);
  f.forEach(m => console.log('  FAIL ' + m));
  console.log(f.length ? `${f.length} failure(s)` : 'Commands and replay: all passed');
  process.exit(f.length ? 1 : 0);
}
