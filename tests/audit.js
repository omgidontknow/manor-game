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

// Truth checks (backlog 74): what the player is told, against the game. Rules named "truth:" fail --strict, except
// those in TRUTH_PENDING: reported, but not failing until the backlog item that fixes them lands.
const TRUTH_PENDING = new Set([
  'truth: greyed with no reason given' // backlog 76
]);
const PAST =
  /done this before|know how this goes|same run as last time|as last time|you know the drill|done this here/i;
const REASON =
  /need|can't|cannot|won't|wont|until|only|first|short|enough|\bno\b|\bnot\b|don't|closed|full|done for today|already|too |meet them|nobody|none|nothing|after|before|when|without|unless|if you|ask|isn't|aren't|wait|open|tomorrow|tonight|on \w+day|trust|go to|goes to|is for|are for|yet|need to|have to|got to/i;
// how long something took: "all afternoon" said of a morning's work
const TIMEWRONG = [
  /\ball (afternoon|evening|night)\b/i,
  /\ball (morning|evening|night)\b/i,
  /\ball (morning|afternoon)\b/i
];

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
  let orderSince = [null, 0],
    tipsLast = new Set();
  const tipsGone = new Set(),
    tipsOnce = new Set();
  const dayOf = str => {
    for (let d = Math.max(1, S().day - 90); d <= S().day + 90; d++) if (M.dateShort(d) === str) return d;
    return null;
  };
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
    // --- Truth: what the menu says ---
    const here = `${strategyName} seed ${seed} day ${S().day}`;
    opts.forEach(o => {
      S().person = o.person || null;
      let h = '';
      try {
        h = M.hintOf(o.a, S()) || '';
      } catch (e) {
        return;
      }
      const l = M.labelOf(o.a),
        idOf = o.a.id || (o.a.def && o.a.def.id);
      // practice words against the practice count itself (by sort of crime), and never "this" job unless you have
      if (
        o.a.skill &&
        /sort of job/.test(h) &&
        /You've done this sort|know how this sort|good at this sort|in your sleep/.test(h) !==
          !!(S().skill || {})[o.a.skill]
      )
        flag('truth: a hint claims you have done a job you never have', `${here}: ${l}: ${h}`);
      if (PAST.test(h) && idOf && !S().hist.some(x => x.a === idOf && !x.c))
        flag('truth: a hint claims you have done a job you never have', `${here}: ${l}: ${h}`);
      if (o.a.ok && !o.a.ok(S()) && !(o.a.hide && o.a.hide(S())) && !REASON.test(h))
        flag('truth: greyed with no reason given', `${here}: ${l}: ${h || '(no hint)'}`);
      const re = /\b(until|till|by|next one|on) ((Mon|Tue|Wed|Thu|Fri|Sat|Sun) \d{1,2} [A-Z][a-z]{2})\b/g;
      let m;
      while ((m = re.exec(h))) {
        const d = dayOf(m[2]);
        if (d != null && d < S().day)
          flag('truth: a date that has already passed, told as still to come', `${here}: ${l}: ${h}`);
      }
    });
    const lines0 = (S().today || []).length,
      slot0 = S().slot,
      sel0 = S().sel;
    if (choice) {
      S().person = choice.person || null;
      ctx = `action ${plan.loc}: ${M.labelOf(choice.a)}`;
      M.takeAction(choice.a);
      if (S().cash !== Math.round(S().cash)) flag('money: cash holds pennies', `${here}: ${ctx}: £${S().cash}`);
      // --- Truth: what the action said ---
      (S().today || []).slice(lines0).forEach(ln => {
        const t = M.lineText(ln),
          f = ln.f || {};
        if (slot0 < 3 && TIMEWRONG[slot0].test(t))
          flag('truth: the wrong time of day', `${here} (${M.SLOTS[slot0]}): ${t}`);
        if (f.who && S().npc[f.who] && f.said && !choice.a.cid && M.locOf(f.who) !== sel0 && !S().npc[f.who].crew)
          flag(
            'truth: someone quoted at a place they are not',
            `${here} at ${M.LOCS[sel0].n}: ${t} (${f.who} is at ${M.LOCS[M.locOf(f.who)].n})`
          );
      });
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
    if (S().cash !== Math.round(S().cash) || S().debt !== Math.round(S().debt || 0))
      flag('money: cash holds pennies', `${where}: night: £${S().cash}, owed £${S().debt}`);
    // --- Truth: standing promises ---
    (S().asks || []).forEach(k => {
      if (k.due < S().day)
        flag('truth: a request whose day has passed is still open', `${where}: ${k.id} ${k.k} (due day ${k.due})`);
    });
    if (S().order && !S().order.got) {
      const key = S().order.item + '@' + S().order.at;
      if (orderSince[0] !== key) orderSince = [key, S().day];
      else if (S().day - orderSince[1] > 14)
        flag('truth: an order that never ends', `${where}: ${key} since day ${orderSince[1]}`);
    } else orderSince = [null, 0];
    // a tip told as one time only must not come round again
    const tipsNow = new Set((S().opps || []).map(o => o.k));
    tipsNow.forEach(k => {
      if (tipsOnce.has(k) && tipsGone.has(k)) flag('truth: a one-time tip came back', `${where}: ${k}`);
    });
    (S().opps || []).forEach(o => {
      const a = (M.oppActs ? M.oppActs(o.loc) : []).find(x => x.l && x.l.k === 'tip' && x.l.l === o.l);
      if (a && /one time|one-off|only chance/i.test(M.hintOf(a, S()) || '')) tipsOnce.add(o.k);
    });
    tipsLast.forEach(k => {
      if (!tipsNow.has(k)) tipsGone.add(k);
    });
    tipsLast = tipsNow;
    Object.keys(M.NPCS).forEach(id => {
      if (!M.present(id) || !S().npc[id].met) return;
      const after = (M.ROLE_AFTER || {})[id],
        role = S().npc[id].role
          ? M.words(S().npc[id].role)
          : after && !M.present(after[0])
            ? after[1]
            : M.NPCS[id].role || '';
      Object.keys(M.NPCS).forEach(o => {
        const n = M.NPCS[o].sh || M.NPCS[o].n.split(' ')[0];
        if (o !== id && !(after && role === after[1]) && new RegExp('\\b' + n + '\\b').test(role) && !M.present(o))
          flag('truth: a role names someone who has gone', `${where}: ${M.NPCS[id].n}: ${role}`);
      });
    });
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
      if (ch === 'text' && x.met && !(x.mem || []).some(m => !m.src) && !Object.keys(x.gist || {}).length)
        flag('truth: texts you every night but remembers nothing about you', `${where}: ${who}: ${t}`);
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
  const real = rules.filter(([rule]) => !/\(check:/.test(rule) && !TRUTH_PENDING.has(rule));
  process.exit(real.length ? 1 : 0);
}
