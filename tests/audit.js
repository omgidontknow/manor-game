// Audit: do the words players see match what's actually true in the game?
// Runs the test bots through many game-days and checks every line the player would see
// (night report, texts, tips, the day's log, what people say about you) and every memory
// people form, against the game's records at that moment. Prints findings grouped by rule,
// with a few examples each. Run: node tests/audit.js [days] [seeds]
const R = require('./run.js');
// Memories that give someone a reason to be cold, hostile or to say "I know what you did" (one list for every check).
const GRIEVANCE =
  /grass|refus|didnt|let-me-down|lost|used|stood-up|pushed|took|robbed|dealing-on|outstayed|sleeping-rough|nicked|searched|threat|lean|messed|wouldnt|after-what|tried-to-get/;
const DAYS = +process.argv[2] || 80,
  SEEDS = +process.argv[3] || 12,
  STRICT = process.argv.includes('--strict');

const findings = {}; // rule -> {n, ex:[...]}
const memSources = {}; // memory key -> Map(source -> count)
const flag = (rule, ex) => {
  const f = (findings[rule] = findings[rule] || { n: 0, ex: [], kinds: new Set() });
  f.n++;
  const kind = ex.replace(/^.*?day \d+: /, '');
  if (!f.kinds.has(kind) && f.ex.length < 12) {
    f.kinds.add(kind);
    f.ex.push(ex);
  }
};

function audit(strategyName, strategy, seed) {
  const M = R.load();
  let ctx = 'start';
  M.setAudit((type, d) => {
    if (type !== 'mem') return;
    const m = (memSources[d.k] = memSources[d.k] || new Map());
    const src = ctx.replace(/\b(Jaz|Ricky|Nadia|Sully|Shona|Lee|Dex|Taz|Kai|Ray)\b/g, '<who>');
    m.set(src, (m.get(src) || 0) + 1);
    if (!d.acting && /^action/.test(ctx) === false && d.k === 'saw-you-lean-on')
      flag('memory: "saw you lean on" made outside an action', `${d.id} on day ${d.day} (${ctx})`);
  });
  const S = () => M.S;
  const byName = n =>
    Object.keys(M.NPCS).find(id => M.NPCS[id].sh === n || M.NPCS[id].n.split(' ')[0] === n || M.NPCS[id].n === n);
  const r = R.rng(seed * 7 + 1);
  let guard = 0;
  M.loadState({}, null, seed);
  if (strategyName === 'everything' || strategyName === 'ownfirm') {
    S().seen = Object.keys(M.LOCS).filter(l => !M.LOCS[l].hidden);
    S().cash = 300;
  }
  const journalSeen = new Set();
  let rayAtDawn = true;
  while (S().day <= DAYS && guard++ < DAYS * 20) {
    if (S().event) {
      const ev = M.EVENTS[S().event],
        cs = ev.choices.map((c, i) => i).filter(i => !ev.choices[i].ok || ev.choices[i].ok(S()));
      const pref = strategy.events && strategy.events[S().event];
      const i = pref != null && cs.includes(pref) ? pref : (cs[Math.floor(r() * cs.length)] ?? 0);
      ctx = `event ${S().event}: ${ev.choices[i] ? ev.choices[i].l : '?'}`;
      M.chooseEvent(i);
      continue;
    }
    const plan = strategy(M, r);
    S().sel = plan.loc;
    S().person = null;
    ctx = `visit ${plan.loc}`;
    M.visit(plan.loc);
    const opts = M.actsFor(plan.loc).map(a => ({ a }));
    Object.keys(M.NPCS)
      .filter(id => M.present(id) && M.locOf(id) === plan.loc)
      .forEach(id => {
        S().person = id;
        M.pacts(id).forEach(a => opts.push({ a, person: id }));
      });
    const usable = opts.filter(o => !o.a.ok || o.a.ok(S())),
      choice = usable.length ? plan.pick(usable, r) : null;
    if (choice) {
      S().person = choice.person || null;
      ctx = `action ${plan.loc}: ${M.labelOf(choice.a)}`;
      M.takeAction(choice.a);
    } else S().slot = 3;
    if (!M.dayOver()) continue;
    ctx = 'night';
    const rayToday = rayAtDawn;
    M.endDay();
    rayAtDawn = M.present('ray');
    const rep = S().report;
    S().report = null;
    if (!rep) continue;
    const day = S().day - 1,
      where = `${strategyName} seed ${seed} day ${day}`;
    // --- What reached the player tonight ---
    const word = rep.word ? (!rep.word.length || Array.isArray(rep.word[0]) ? rep.word : [rep.word]) : [];
    word.forEach(([who, said, ch]) => {
      const t = M.words(said); // checked as the player reads it
      const id = who && byName(who);
      if (
        who &&
        !id &&
        ch !== 'line' &&
        !/^(Your landlord|The letting agent|Kostas|You|Word on the street|Word on the estate|A neighbour|The street|The Gazette|Bernie's buyer|The estate)$/.test(
          who
        )
      )
        flag("a line from someone the game can't identify", `${where}: ${who}: ${t}`);
      if (!id) return;
      const x = S().npc[id];
      if (!M.present(id) && !/gone|left|went/.test(t))
        flag('someone who has left still talks to you', `${where}: ${who} (${ch || 'word'}): ${t}`);
      if (x.out > S().day && ch === 'text') flag('a text from someone in custody', `${where}: ${who}: ${t}`);
      if (ch === 'text' && !x.met) flag("a text from someone you've never met", `${where}: ${who}: ${t}`);
      if (ch !== 'text' && ch !== 'visit' && !x.met)
        flag('word from someone who has never met you', `${where}: ${who} (${ch || 'word'}): ${t}`);
      if (ch === 'text') {
        if (M.TEXTS.crew.includes(t) || M.TEXTS.corner.includes(t)) {
          if (!x.crew) flag('a crew text from someone not on your crew', `${where}: ${who}: ${t}`);
          else if (/corner|stock/.test(t) && !M.cornerOf(id))
            flag('a crew text about a corner or stock from someone not working a corner', `${where}: ${who}: ${t}`);
        }
        if (
          /know what you did/.test(t) &&
          !x.mem
            .concat(Object.keys(x.gist || {}).map(k => ({ k, kind: (M.MEMS[k.split('{')[0]] || {}).kind })))
            .some(m => ['threat', 'harm'].includes(m.kind) || GRIEVANCE.test(m.k))
        )
          flag('"I know what you did" from someone you\'ve done nothing to', `${where}: ${who}`);
        if (M.TEXTS.hostile.includes(t) || M.TEXTS.cold.includes(t)) {
          const past = Object.keys(x.gist || {}).map(k => ({ k, kind: (M.MEMS[k.split('{')[0]] || {}).kind }));
          if (!x.mem.concat(past).some(m => ['threat', 'harm'].includes(m.kind) || GRIEVANCE.test(m.k)))
            flag(
              'a cold or hostile text with nothing in their memory to explain it',
              `${where}: ${who} (regard ${M.regard(id).toFixed(1)}): ${t}`
            );
        }
      }
      if (/asking after you at (.+)\./.test(t)) {
        const place = RegExp.$1;
        if (M.LOCS[M.locOf(id)].n !== place)
          flag('"asking after you" names the wrong place', `${where}: ${t} (they're at ${M.LOCS[M.locOf(id)].n})`);
      }
      if (
        /Ray/.test(t) &&
        !M.present('ray') &&
        !rayToday &&
        !/gone|went|left|was Ray|Ray was|since Ray|after Ray|without Ray|Ray's out|arrested|back on day|Did you hear/.test(
          t
        )
      )
        flag('talk of Ray as if he were still around', `${where}: ${who}: ${t}`);
    });
    // --- The day's log ---
    (rep.lines || []).forEach(l => {
      const t = M.lineText(l),
        f = l.f || {};
      // Checked against what happened, not the words: someone put on a corner is on it, unless they've been lifted.
      if (f.k === 'onCorner' && !M.cornerOf(f.who) && !(S().npc[f.who].out > S().day) && S().npc[f.who].crew)
        flag("log says someone is on a corner when they aren't", `${where}: ${t}`);
      if (
        /Ray/.test(t) &&
        !M.present('ray') &&
        !rayToday &&
        !/gone|went|left|was Ray|Ray was|since Ray|after Ray|without Ray|Ray's out|Give him|Day \d+\.|arrested|back on day|Did you hear/.test(
          t
        )
      )
        flag("Ray acts after he's gone", `${where}: ${t}`);
      if (/undefined|NaN|\[object/.test(t)) flag('broken text in the log', `${where}: ${t}`);
    });
    // --- What people say about you ---
    (S().journal || []).forEach(j => {
      const t = M.words(j.t), // a happening is told; plain words pass through
        k = j.d + j.w + t;
      if (journalSeen.has(k)) return;
      journalSeen.add(k);
      if (/undefined|NaN|\[object/.test(t)) flag('broken text in What people say', `${where}: ${j.w}: ${t}`);
    });
    // --- Memories as people would voice them ---
    Object.entries(S().npc).forEach(([id, x]) =>
      (x.mem || []).forEach(mm => {
        if (mm.d !== day) return;
        const txt = M.memText(id, mm) || '';
        if (/undefined|NaN|\[object/.test(txt)) flag('broken memory text', `${where}: ${id}: ${txt}`);
        (mm.wit || []).forEach(w => {
          if (!S().npc[w] || !M.present(w))
            flag(
              'memory witnessed by someone who has left (check: may have left later that day)',
              `${where}: ${id} ${mm.k} seen by ${w}`
            );
          if (w === id) flag('someone witnessed their own memory', `${where}: ${id} ${mm.k}`);
        });
        if (mm.wit && mm.wit.length && !mm.loc) flag('memory with witnesses but no place', `${where}: ${id} ${mm.k}`);
      })
    );
    // --- Standing facts that the words depend on ---
    Object.entries(S().ar.work || {}).forEach(([k, w]) => {
      if (!S().npc[w].crew) flag('corner worked by someone off your crew', `${where}: ${w} on ${k}`);
    });
  }
}

const bots = {
  random: R.anyPlace,
  planner: R.planner,
  climber: R.climber,
  varied: R.tipper,
  everything: R.anyPlace,
  novaks: R.novakBot,
  ownfirm: R.ownBot
};
for (const [name, bot] of Object.entries(bots)) for (let s = 1; s <= SEEDS; s++) audit(name, bot, s);

console.log(`Audit: ${Object.keys(bots).length} bots x ${SEEDS} seeds x ${DAYS} days\n`);
const rules = Object.entries(findings).sort((a, b) => b[1].n - a[1].n);
if (!rules.length) console.log('No mismatches found by the automatic checks.');
rules.forEach(([rule, f]) => {
  console.log(`${f.n}x  ${rule}`);
  f.ex.forEach(e => console.log('      ' + e));
});
console.log('\nWhere each memory comes from (for review by eye):');
Object.entries(memSources)
  .sort()
  .forEach(([k, m]) =>
    console.log(
      `  ${k}: ${[...m.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4)
        .map(([s, n]) => `${s} (${n})`)
        .join('; ')}`
    )
  );

// --strict (used by the build checks): fail if any rule fired, except ones marked for a human to check.
if (STRICT) {
  const real = rules.filter(([rule]) => !/\(check:/.test(rule));
  process.exit(real.length ? 1 : 0);
}
