// Manor test suite: content lint, invariants, replay determinism, balance bots.
// Usage: node tests/run.js   (after npm run build)
const path = require('path');
const sellWords = (M, k, v) =>
  M.tell({
    k: 'gotGoods',
    by: null,
    item: { n: 'it', k: 'goods' },
    buyers: M.buyersFor(k),
    worth: v,
    noBuyer: M.NO_BUYER[k] || null,
    wary: ''
  })
    .replace(/^Got it\. /, '')
    .replace(/\.$/, '');
const load = () => require(path.join(__dirname, '../dist/sim.js'))();
// A log line's words, as the player would read them (the log keeps what happened; the words are told when shown).
const TX = load().lineText;
// Words in news, a text or a journal entry: a happening is told, plain words pass through.
const WD = t => load().words(t || '');
// What a menu entry says, and its hint, as the screen words them (src/menu.ts).
const L = a => load().labelOf(a);
const H = (a, s) => load().hintOf(a, s);
let fails = 0,
  warns = 0;
const ok = (c, msg) => {
  if (!c) {
    fails++;
    console.log('  FAIL ' + msg);
  }
};
const warn = (c, msg) => {
  if (!c) {
    warns++;
    console.log('  warn ' + msg);
  }
};

// Seeded chooser for bots, separate from the game's own dice.
function rng(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The string literals in a source file, as written (quotes included). Types are blanked out first (positions kept).
function stringLiterals(code) {
  const out = [];
  code = require('node:module').stripTypeScriptTypes(code);
  require('acorn-walk').simple(require('acorn').parse(code, { ecmaVersion: 'latest', sourceType: 'module' }), {
    Literal(n) {
      if (typeof n.value === 'string') out.push(n.raw);
    }
  });
  return out;
}

// ---------- Content lint ----------
function lint() {
  console.log('Content lint');
  const M = load(),
    { NPCS, LOCS, RELS, FAVOURS, INTEL, LOOK, OPPS, COMMUNITIES, ACTS } = M;
  for (const id in NPCS) {
    const d = NPCS[id];
    ok(LOCS[d.loc], `${id}: location ${d.loc} doesn't exist`);
    ok(d.n && d.role && d.line, `${id}: needs a name, role and signature line`);
    ok(Array.isArray(d.tr) && d.tr.length >= 2, `${id}: needs two traits`);
    ok(LOOK[id], `${id}: has no portrait`);
  }
  for (const id in RELS) {
    ok(NPCS[id], `ties: ${id} doesn't exist`);
    RELS[id].forEach(([o]) => ok(NPCS[o], `ties: ${id} → ${o} doesn't exist`));
  }
  for (const t of [
    ['favour', FAVOURS],
    ['intel', INTEL],
    ['portrait', LOOK]
  ])
    for (const id in t[1]) ok(NPCS[id], `${t[0]} for unknown person ${id}`);
  OPPS.forEach(o => {
    ok(NPCS[o.who], `tip ${o.k}: giver ${o.who} doesn't exist`);
    ok(LOCS[o.loc], `tip ${o.k}: place ${o.loc} doesn't exist`);
  });
  const allActs = Object.entries(ACTS)
    .flatMap(([loc, l]) => l.map(a => [loc, a]))
    .concat(M.HOME_ACTS.map(a => ['home', a]));
  allActs.forEach(([loc, a]) => {
    ok(a.src, `${loc}: "${L(a)}" is not declared as data`);
    if (a.src) M.lintAction(a.src).forEach(e => ok(false, `${loc}: "${L(a)}": ${e}`));
  });
  M.STORIES.forEach(st => M.lintStory(st).forEach(e => ok(false, `story ${st.id}: ${e}`)));

  for (const [c, d] of Object.entries(M.CREWS)) {
    ok(M.LOCS[d.base] && M.LOCS[d.outTo], `crew ${c}: unknown base or outTo`);
    d.roster.forEach(id => {
      ok(M.NPCS[id], `crew ${c}: unknown member ${id}`);
      const o = M.NPCS[id] && M.NPCS[id].outTo;
      ok(!o || (M.LOCS[o] && o !== d.base), `${id}: bad outTo ${o}`);
    });
  }
  {
    // The same tip never comes round while it's still running, or soon after.
    const M5 = require('../dist/sim.js')();
    M5.loadState({}, null, 6);
    const S5 = M5.S;
    S5.seen = Object.keys(M5.LOCS);
    for (const id in S5.npc) S5.npc[id].met = true;
    const offered = {};
    for (let i = 0; i < 120; i++) {
      (S5.tipsHeld || []).slice().forEach(h => M5.visit(M5.locOf(h.who)));
      (S5.opps || []).forEach(o => {
        if (o.offered !== undefined) return;
        o.offered = S5.day;
        const prev = offered[o.k];
        if (prev != null)
          ok(
            S5.day - prev >= (o.open != null ? o.open : M5.T.jobs.tipOpen) + M5.T.jobs.tipGap,
            `tip ${o.k} offered on day ${prev} and again on day ${S5.day}`
          );
        offered[o.k] = S5.day;
      });
      M5.endDay();
      if (S5.event) M5.chooseEvent(0);
    }
    ok(Object.keys(offered).length > 3, 'too few tips offered to test repeats');
  }
  {
    // Sending crew on a tip crosses off that tip, not every tip worded the same (it used to match by the label).
    const M = load();
    M.loadState({}, null, 21);
    const S = M.S;
    const o = M.OPPS.find(o => !o.game && !o.stake && !o.needs);
    S.seen = Object.keys(M.LOCS);
    Object.assign(S.npc.jaz, { met: true, crew: true });
    S.opps = ['twinA', 'twinB'].map(k => ({ ...o, exp: S.day + 3, k }));
    S.sel = o.loc;
    M.sendCrew(
      'jaz',
      M.actsFor(o.loc).findIndex(a => a.oppK === 'twinA')
    );
    ok(S.opps.map(x => x.k).join() === 'twinB', 'crew on one tip leaves its twin: ' + S.opps.map(x => x.k).join());
    const doing = M.doingText(M.crewStatus('jaz').doing);
    ok(doing === `${o.l.charAt(0).toLowerCase() + o.l.slice(1)} at ${M.LOCS[o.loc].n} today`, 'what Jaz did: ' + doing);
  }
  {
    // Money you've put in: the same tip isn't offered again until it has paid out.
    const M6 = require('../dist/sim.js')();
    M6.loadState({}, null, 7);
    const S6 = M6.S;
    S6.seen = Object.keys(M6.LOCS);
    for (const id in S6.npc) S6.npc[id].met = true;
    S6.payouts = [{ d: S6.day + 30, back: 450, p: 0.8, who: 'dawn', k: 'shipment' }];
    for (let i = 0; i < 29; i++) {
      ok(
        !(S6.opps || []).some(o => o.k === 'shipment'),
        'shipment tip offered again on day ' + S6.day + ' while money is still in'
      );
      M6.endDay();
      if (S6.event) M6.chooseEvent(0);
    }
  }
  {
    // Tips come from people you know: by text if you're close and have a working phone, otherwise in person. Each says where and until when.
    const M4 = require('../dist/sim.js')();
    M4.loadState({}, null, 5);
    const S4 = M4.S;
    S4.seen = Object.keys(M4.LOCS);
    M4.T.jobs.tipsDaily = 99;
    S4.day = 10; // this test is about how tips are told, not how many
    for (const id in S4.npc) S4.npc[id].met = true;
    const tips = new Set(M4.OPPS.map(o => o.tip));
    let texts = 0,
      inPerson = 0,
      cues = 0;
    for (let i = 0; i < 60; i++) {
      if (i >= 20) {
        S4.handset = 1;
        S4.credit = 999;
        Object.keys(S4.npc).forEach(id =>
          S4.npc[id].mem.push({ k: 'did-business-with-me', w: 6, d: S4.day, kind: 'money' })
        );
      }
      [...new Set((S4.tipsHeld || []).map(h => M4.locOf(h.who)))].forEach(loc => {
        const heldWho = S4.tipsHeld.filter(h => M4.locOf(h.who) === loc).map(h => h.who),
          want = heldWho.length,
          n0 = S4.today.length;
        M4.visit(loc);
        const got = S4.today.slice(n0).filter(l => l.tip && l.part === 'heard' && heldWho.includes(l.who)); // tips from people you bump into are a separate matter
        const said = got.filter(l => /^\w+: “/.test(TX(l)));
        ok(
          said.length === want && got.length === want,
          'in-person tips at ' + loc + ': one spoken line each: ' + JSON.stringify(got)
        );
        for (const l of said) {
          const words = TX(l).split('“')[1].slice(0, -1);
          ok(
            [...tips].some(tp => words.startsWith(tp.split('{')[0])) && !/★/.test(TX(l)) && !/\{/.test(TX(l)),
            'in-person tip badly told: ' + TX(l)
          );
          inPerson++;
        }
      });
      M4.endDay();
      if (S4.event) M4.chooseEvent(0);
      const w = S4.report && S4.report.word;
      if (!w) continue;
      (Array.isArray(w[0]) ? w : [w]).forEach(x => {
        if ([...tips].some(tp => WD(x[1]).startsWith(tp.split('{')[0]))) {
          texts++;
          ok(x[2] === 'text', 'a tip reached you other than by text or in person: ' + WD(x[1]));
          ok(
            !x[3] && !/undefined/.test(WD(x[1])),
            'a texted tip should be one message with no separate note: ' + WD(x[1])
          );
        }
        if (x[2] === 'line' && /wants a word\. Find \w+ at /.test(WD(x[1]))) cues++;
      });
      const lines = (Array.isArray(w[0]) ? w : [w]).map(x => WD(x[1]));
      ok(new Set(lines).size === lines.length, 'the same line twice in one night: ' + lines.join(' / '));
    }
    ok(
      new Set((S4.tipsHeld || []).map(h => h.who)).size === (S4.tipsHeld || []).length,
      'someone is holding two tips for you'
    );
    ok(inPerson > 0 && texts > 0 && cues > 0, `tips: ${inPerson} in person, ${texts} by text, ${cues} cues`);
    // Strangers never tip you.
    const M7 = require('../dist/sim.js')();
    M7.loadState({}, null, 5);
    M7.S.seen = Object.keys(M7.LOCS);
    for (let i = 0; i < 30; i++) {
      M7.endDay();
      if (M7.S.event) M7.chooseEvent(0);
      [...(M7.S.opps || []), ...(M7.S.tipsHeld || [])].forEach(o =>
        ok(M7.S.npc[o.who].met, `tip from ${o.who}, who you've never met`)
      );
    }
  }
  {
    // After a theft, only buyers the player can find are named.
    const M3 = require('../dist/sim.js')();
    M3.loadState({}, null, 4);
    const S3 = M3.S;
    S3.seen = ['pawn'];
    ok(
      /^Bernie should pay/.test(sellWords(M3, 'scrap', 60)),
      'scrap, only the pawn shop found: ' + sellWords(M3, 'scrap', 60)
    );
    S3.seen = ['pawn', 'scrap', 'tyres'];
    ok(
      /^Bernie or Sharon should pay .*\(Fergal a bit less\)/.test(sellWords(M3, 'scrap', 60)),
      'scrap, all found: ' + sellWords(M3, 'scrap', 60)
    );
    S3.seen = ['pawn'];
    ok(
      /Nobody you know takes cars/.test(sellWords(M3, 'car', 900)),
      'car, no buyer found: ' + sellWords(M3, 'car', 900)
    );
    for (const [k, list] of Object.entries(M3.SELL_TO))
      list.forEach(([id, loc]) => ok(M3.NPCS[id] && M3.LOCS[loc], `SELL_TO ${k}: bad buyer ${id} at ${loc}`));
  }
  {
    // Only your own actions have witnesses. Anything that happens overnight or in a story has none.
    const M8 = require('../dist/sim.js')();
    M8.loadState({}, null, 11);
    const S8 = M8.S;
    S8.seen = Object.keys(M8.LOCS);
    for (const id in S8.npc) S8.npc[id].met = true;
    ['bernie', 'ricky', 'nadia', 'sully'].forEach(id => (M8.N(id).loc = 'arches'));
    const seenIds = () =>
      Object.fromEntries(Object.entries(S8.npc).map(([id, x]) => [id, new Set(x.mem.map(m => m.id))]));
    for (let i = 0; i < 60; i++) {
      S8.sel = 'arches';
      const before = seenIds();
      M8.endDay();
      if (S8.event) M8.chooseEvent(0);
      Object.entries(S8.npc).forEach(([id, x]) =>
        x.mem
          .filter(m => !before[id].has(m.id))
          .forEach(m => ok(!m.wit, `${id} remembers ${m.k} from the night with witnesses ${m.wit}`))
      );
    }
    // Shona taking over after you told her about Dex
    const M9 = require('../dist/sim.js')();
    M9.loadState({}, null, 12);
    const S9 = M9.S;
    S9.npc.shona.mem.push({ id: 99, k: 'caught-dex-for-me', kind: 'favour', d: 1, w: 5, refs: [] });
    S9.ar.backed = 'shona';
    S9.ar.dexOut = true;
    S9.sel = 'arches';
    ['bernie', 'ricky'].forEach(id => {
      M9.N(id).loc = 'arches';
      S9.npc[id].met = true;
    }); // people about who could have seen it
    S9.ar.gone.push('ray');
    const lines = M9.succession('Ray has gone.');
    const m = S9.npc.shona.mem.find(m => m.k === 'helped-me-to-the-top');
    ok(
      S9.ar.boss === 'shona' && m && !m.wit,
      'Shona should remember being told about Dex, with no witnesses: ' + JSON.stringify(m)
    );
    ok(
      lines.some(l => /told her about Dex/.test(M9.words(l))),
      'succession line should say what you did: ' + lines.map(l => M9.words(l)).join(' / ')
    );
  }
  {
    // A dealer's phone: customers buy your deals every night, drift off when you're dry, and an arrest loses the phone.
    const M = require('../dist/sim.js')();
    M.loadState({}, null, 13);
    const S = M.S;
    S.line = { c: 4, since: 1 };
    S.supply = 10;
    let sold = 0;
    for (let i = 0; i < 3; i++) {
      const before = S.supply;
      S.slot = 3;
      M.endDay();
      S.event = null;
      sold += before - S.supply;
      const w = S.report.word;
      ok(
        (Array.isArray(w[0]) ? w : [w]).some(x => /dealer's phone rang\. You sold \d+ deals? for £\d+/.test(WD(x[1]))),
        'no phone sales in the report'
      );
    }
    ok(sold >= 3, 'customers bought too little: ' + sold);
    S.supply = 0;
    const c0 = S.line.c;
    S.slot = 3;
    M.endDay();
    S.event = null;
    ok(!S.line || S.line.c === c0 - 1, 'a dry night should lose a customer');
    for (let i = 0; i < 10 && S.line; i++) {
      S.slot = 3;
      M.endDay();
      S.event = null;
    }
    ok(!S.line, 'with nothing to sell the phone should go quiet');
    const opp = M.OPPS.find(o => o.k === 'corner');
    ok(opp && opp.line > 0, "the dealer's phone tip should bring customers");
  }
  {
    // Your phone's credit: a warning the night before its last day, word when it's gone, and the top-up hint names its
    // real last day. Running a firm puts you on its phones: no credit to watch.
    const M = require('../dist/sim.js')();
    M.loadState({}, null, 3);
    const S = M.S;
    S.handset = 1;
    S.credit = S.day + 3;
    const last = S.credit - 1;
    const said = [];
    for (let i = 0; i < 4; i++) {
      S.slot = 3;
      M.endDay();
      S.event = null;
      const w = S.report.word;
      (Array.isArray(w[0]) ? w : [w])
        .filter(x => /credit/.test(WD(x[1])))
        .forEach(x => said.push([S.day - 1, WD(x[1])]));
    }
    ok(
      said.length === 2 &&
        said[0][0] === last - 1 &&
        /one more day/.test(said[0][1]) &&
        said[1][0] === last &&
        // said on the last night texts still come, so it says they stop from tomorrow, not that they've stopped
        /last of your phone's credit\. From tomorrow/.test(said[1][1]),
      'credit warnings: ' + JSON.stringify(said)
    );
    S.handset = 1;
    S.credit = S.day + 7;
    const a = M.actsFor('high').find(x => /credit/.test(L(x)));
    ok(a && H(a, S).includes('until ' + M.dateShort(S.day + 6)), 'top-up hint: ' + (a && H(a, S)));
  }
  {
    // A tip heard and followed up the same day is one line in the night report.
    const M = require('../dist/sim.js')();
    M.loadState({}, null, 21);
    const S = M.S;
    S.seen = Object.keys(M.LOCS);
    S.npc.ricky.met = true;
    S.day = 10;
    S.tipsHeld = [{ k: 'locker', who: 'ricky', by: S.day + 2 }];
    M.visit(M.locOf('ricky'));
    S.sel = 'station';
    const a = M.actsFor('station').find(x => x.opp);
    ok(a, 'the tip should be on offer at the station');
    M.takeAction(a);
    S.slot = 3;
    M.endDay();
    S.event = null;
    const L = S.report.lines.map(l => TX(l));
    ok(
      L.filter(t => /Ricky/.test(t)).length === 1 &&
        L.some(t => /^★ Ricky's tip, collect a bag from left luggage: /.test(t)),
      'tip lines not folded: ' + L.join(' / ')
    );
    // a tip you heard but didn't act on is still one line
    const M2 = require('../dist/sim.js')();
    M2.loadState({}, null, 21);
    const S2 = M2.S;
    S2.seen = Object.keys(M2.LOCS);
    S2.npc.ricky.met = true;
    S2.day = 10;
    S2.tipsHeld = [{ k: 'locker', who: 'ricky', by: S2.day + 2 }];
    M2.visit(M2.locOf('ricky'));
    S2.slot = 3;
    M2.endDay();
    S2.event = null;
    ok(
      S2.report.lines.filter(l => /^Ricky: “/.test(TX(l)) && /station lockers/.test(TX(l))).length === 1 &&
        !S2.report.lines.some(l => /^★/.test(TX(l))),
      'an untaken tip is one spoken line holding who told you and where'
    );
  }
  {
    // A rented corner: £100 a week, collected automatically; can't pay and the Arches take it back. Corner heat goes to the corner's place.
    const M = require('../dist/sim.js')();
    M.loadState({}, null, 23);
    const S = M.S;
    S.cash = 150;
    S.npc.ray.met = true;
    const msg = M.STORIES ? null : null;
    S.ar.corners.rec = 'you';
    S.ar.rent = { k: 'rec', due: S.day + 1 };
    S.slot = 3;
    M.endDay();
    S.event = null;
    S.slot = 3;
    M.endDay();
    S.event = null;
    ok(
      S.ar.rent && S.ar.rent.due > S.day && S.ar.corners.rec === 'you',
      'rent should have been paid: ' + JSON.stringify(S.ar.rent)
    );
    S.cash = 0;
    S.ar.rent.due = S.day;
    S.slot = 3;
    M.endDay();
    S.event = null;
    ok(S.ar.corners.rec === 'arches' && !S.ar.rent, 'unpaid corner should go back to the Arches');
  }
  {
    // Corners can be staffed from the corner's own place. Putting someone on or taking them off each use an action.
    const M = require('../dist/sim.js')();
    M.loadState({}, null, 3);
    const S = M.S;
    S.ar.corners.rec = 'you';
    ok(
      M.actsFor('rec').some(a => /Nobody on the Rec ground corner/.test(L(a))),
      'with no crew the Rec should say nobody can work it'
    );
    ['jaz', 'sully'].forEach(id => {
      S.npc[id].crew = true;
      S.npc[id].met = true;
    });
    const put = M.actsFor('rec').find(a => /^Put Jaz on the Rec ground corner/.test(L(a)));
    ok(put, 'Put Jaz on the corner should be offered at the Rec');
    const slot = S.slot;
    M.takeAction(put);
    ok(
      S.ar.work.rec === 'jaz' && S.slot === slot + 1 && M.locOf('jaz') === 'rec',
      'Jaz should be on the corner, at the Rec, using one action'
    );
    const s2 = S.slot;
    M.takeAction(M.actsFor('rec').find(a => /^Take Jaz off/.test(L(a))));
    ok(S.slot === s2 + 1, 'taking someone off a corner uses an action');
    S.slot = 0;
    M.takeAction(M.actsFor('rec').find(a => /^Put Jaz on/.test(L(a))));
    ok(
      !M.actsFor('ferndale').some(a => /Rec ground corner/.test(L(a))),
      'the Rec corner should not be offered at Ferndale'
    );
    S.slot = 0;
    M.takeAction(M.actsFor('rec').find(a => /^Take Jaz off/.test(L(a))));
    ok(!S.ar.work.rec, 'Jaz should be off the corner');
  }
  {
    // Tips build up: none on the first day, at most one a day for a couple of days, then gradually up to the daily most.
    const M = require('../dist/sim.js')();
    const T = M.T.jobs;
    ok(
      M.tipsAllowed(1) === 0 &&
        M.tipsAllowed(2) === 1 &&
        M.tipsAllowed(3) === 1 &&
        M.tipsAllowed(4) === 2 &&
        M.tipsAllowed(40) === T.tipsDaily,
      'tip allowance: ' + [1, 2, 3, 4, 6, 40].map(M.tipsAllowed)
    );
    // play several games as a busy, well-liked player and count tips heard each day
    for (const seed of [1, 2, 3, 4, 5]) {
      M.loadState({}, null, 200 + seed);
      const S = M.S;
      S.seen = Object.keys(M.LOCS);
      S.handset = 1;
      S.credit = 99;
      Object.keys(M.NPCS).forEach(id => {
        S.npc[id].met = true;
        S.npc[id].t = 6;
      });
      for (let d = 0; d < 12; d++) {
        const day = S.day;
        Object.keys(M.LOCS).forEach(l => M.visit(l));
        const heard = (S.tipsOn || {})[day] || 0;
        ok(
          heard <= M.tipsAllowed(day),
          `seed ${seed}, ${M.dateShort(day)}: ${heard} tips heard, allowed ${M.tipsAllowed(day)}`
        );
        S.slot = 3;
        M.endDay();
      }
    }
  }
  {
    // The phrasebank names a weekday only through {wd}, which is always today's.
    const s = require('fs')
      .readFileSync(require('path').join(__dirname, '../src/content/lines.ts'), 'utf8')
      .replace(/\/\/.*$/gm, '');
    ok(
      !/\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b/.test(s),
      'a phrasebank line names a weekday directly'
    );
  }
  {
    // Phrasebank hygiene: crowd lines name nobody, nowhere and no money; no line repeats within a band, even by punctuation.
    const M = require('../dist/sim.js')();
    const names = Object.values(M.NPCS)
      .flatMap(d => [d.sh, d.n.split(' ')[0], d.n.split(' ').slice(-1)[0], (d.n.match(/“([^”]+)”/) || [])[1]])
      .filter(w => w && w.length > 2 && /^[A-Z]/.test(w));
    const places = Object.values(M.LOCS)
      .flatMap(l => [l.n, l.s])
      .filter(Boolean)
      .filter(p => p.split(' ').some(w => /^[A-Z]/.test(w) && !['The', 'Your', 'Old'].includes(w)));
    const nameRe = new RegExp(
      '\\b(' + [...new Set(names)].map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\b'
    );
    for (const c in M.BANK)
      for (const b in M.BANK[c]) {
        const seen = new Set();
        for (const l of M.BANK[c][b]) {
          ok(!nameRe.test(l.replace(/\{\w+\}/g, '')), `${c}/${b} names a character: ${l}`);
          ok(!places.some(p => l.includes(p)), `${c}/${b} names a place: ${l}`);
          ok(!/£\d/.test(l), `${c}/${b} names an amount: ${l}`);
          const key = l
            .toLowerCase()
            .replace(/[^a-z{} ]/g, '')
            .replace(/ +/g, ' ')
            .trim();
          ok(!seen.has(key), `${c}/${b} repeats a line: ${l}`);
          seen.add(key);
        }
      }
    for (const id in M.OWN)
      for (const b in M.OWN[id])
        if (b !== 'addr') {
          const seen = new Set();
          for (const l of M.OWN[id][b]) {
            const key = l.toLowerCase().replace(/[^a-z{} ]/g, '');
            ok(!seen.has(key), `${id}/${b} repeats a line: ${l}`);
            seen.add(key);
          }
        }
  }
  {
    // The phrasebank: everyone can speak at every mood, every slot gets filled truthfully, and people vary what they say.
    const M = require('../dist/sim.js')();
    M.loadState({}, null, 71);
    const S = M.S;
    S.seen = Object.keys(M.LOCS);
    for (const id in M.NPCS)
      ok(
        M.VOICES[id] && M.VOICES[id].speech && M.VOICES[id].never && M.VOICES[id].cares,
        `${id} has no voice sheet (how they talk, what they'd never say, what they care about)`
      );
    for (const id in M.NPCS)
      ok(
        M.CROWDS.includes(M.NPCS[id].crowd),
        `${id} has no crowd on their entry (one will be guessed: ${M.inferCrowd(id)}); set it`
      );
    {
      // a brand-new character with no crowd and no lines of their own still talks, in a guessed crowd's voice
      M.NPCS.testy = {
        n: 'Testy McTest',
        role: 'Runs the chip van',
        loc: 'high',
        tr: ['greedy', 'talkative'],
        t: 0,
        r: 0
      };
      M.loadState(JSON.parse(JSON.stringify(M.S)), null);
      const x = M.N('testy');
      ok(x, 'a save made before a character existed picks them up');
      x.met = true;
      const l = M.speak('testy', 'talk');
      ok(
        M.crowdOf('testy') === 'trade' && l && !/\{/.test(l),
        'a new character speaks without any setup: ' + M.crowdOf('testy') + ' / ' + l
      );
      delete M.NPCS.testy;
    }
    for (const c in M.CROWD)
      for (const b of ['first', 'warm', 'neutral', 'cold', 'scared', 'thanks', 'bung', 'good', 'bad', 'heard'])
        ok((M.BANK[c][b] || []).length >= 2, `${c} has too few ${b} lines`);
    const lines = [];
    for (const id in M.NPCS) {
      const x = M.N(id);
      x.met = true;
      for (const t of [6, 1, -6]) {
        x.t = t;
        for (let k = 0; k < 6; k++) {
          S.slot = k % 3;
          lines.push([id, M.speak(id, 'talk')]);
        }
      }
      lines.push([id, M.speak(id, 'thanks')], [id, M.speak(id, 'bung')]);
      const m = {
        id: 900,
        k: 'you-helped-me-out',
        kind: 'favour',
        d: S.day,
        w: 3,
        refs: [],
        a: { did: 'Bought me a pint and listened to my stories' },
        sgn: 1
      };
      S.day += 9;
      lines.push([id, M.recallSaid(id, m)]);
      S.day -= 9;
    }
    for (const [id, l] of lines) {
      ok(!/\{|\}|undefined|null|  /.test(l) && l.length > 1 && l.length < 220, `${id} said a broken line: ${l}`);
      ok(!/\b[Dd]ay \d+\b/.test(l), `${id} said a day number: ${l}`);
    }
    const jaz = M.N('jaz');
    jaz.t = 6;
    jaz.lru = [];
    const said = [];
    for (let k = 0; k < 12; k++) said.push(M.speak('jaz', 'talk'));
    ok(new Set(said).size >= 10, 'twelve chats with Jaz should rarely repeat: ' + said.join(' | '));
    const bill = M.N('billy');
    const mm = {
      id: 901,
      k: 'you-helped-me-out',
      kind: 'favour',
      d: S.day,
      w: 3,
      refs: [],
      a: { did: 'Bought me a pint and listened to my stories' },
      sgn: 1
    };
    S.day += 8;
    ok(
      /you bought me a pint/i.test(M.recallSaid('billy', mm)),
      'Billy recalls the pint in his own words: ' + M.recallSaid('billy', mm)
    );
  }
  {
    // A request's words match its deadline, counted from the morning you hear it: "tonight" that day, "tomorrow" the next.
    const M = require('../dist/sim.js')();
    for (const id in M.ASKS)
      for (const a of M.ASKS[id]) {
        if (/\btonight\b/.test(a.t))
          ok(a.days === 1, `${id}/${a.k} says tonight but is due ${a.days - 1} days after you hear it`);
        if (/\btomorrow\b/.test(a.t))
          ok(a.days === 2, `${id}/${a.k} says tomorrow but is due ${a.days - 1} days after you hear it`);
      }
  }
  {
    // Days, said the way people say them: coming days by name, past ones vaguer the further back.
    const M = require('../dist/sim.js')();
    M.loadState({}, null, 65);
    const S = M.S;
    S.day = 11; // Thu 13 Mar
    ok(M.dateShort(11) === 'Thu 13 Mar', 'today is Thu 13 Mar');
    const said = [12, 13, 15, 20].map(d => M.dayAhead(d)),
      ago = [10, 8, 6, 3, -3].map(d => M.dayAgo(d));
    S.day = 40;
    ago.push(M.dayAgo(11));
    ok(JSON.stringify(said) === JSON.stringify(['tomorrow', 'Saturday', 'Monday', 'the 22nd']), 'coming days: ' + said);
    ok(
      ago[0] === 'yesterday' && ago[1] === 'on Monday' && ago[2] === 'last Saturday' && ago[5] === 'back in March',
      'past days: ' + ago
    );
    S.day = 11;
    S.sel = 'carboot';
    S.goods = [{ n: 'Drill', v: 50, k: 'goods' }];
    const boot = M.actsFor('carboot').find(a => /car boot/.test(L(a)));
    ok(
      !boot.ok(S) && /only on Sundays. Next one Sun 16 Mar/.test(boot.hint(S)),
      'car boot shut on a Thursday: ' + boot.hint(S)
    );
    S.day = 14;
    ok(
      M.actsFor('carboot')
        .find(a => /car boot/.test(L(a)))
        .ok(S),
      'car boot open on Sunday'
    );
    const party = M.OPPS.find(o => o.k === 'party');
    S.day = 11;
    ok(
      /halls (today|tomorrow|Saturday|Sunday|Monday|Tuesday|Wednesday|Thursday|Friday)\b/.test(M.tipSaid(party)) &&
        !/\{/.test(M.tipSaid(party)),
      'party tip names its real day: ' + M.tipSaid(party)
    );
  }
  {
    // Players see dates, never day numbers: day 1 is Monday 3 March, and nothing shown says "day 12".
    const M = require('../dist/sim.js')();
    M.loadState({}, null, 63);
    const S = M.S;
    ok(
      M.dateShort(1) === 'Mon 3 Mar' && M.dateLong(4) === 'Thursday 6 March' && M.dateShort(30) === 'Tue 1 Apr',
      'calendar: ' + [M.dateShort(1), M.dateLong(4), M.dateShort(30)]
    );
    for (let d = 0; d < 20; d++) {
      S.slot = 3;
      M.endDay();
    }
    const shown = JSON.stringify([
      S.today.map(TX),
      S.report && { ...S.report, lines: S.report.lines.map(TX) },
      (S.journal || []).map(j => WD(j.t)),
      Object.values(S.npc).map(x => x.said)
    ]);
    ok(
      !/\b[Dd]ay \d+\b/.test(shown),
      'a day number reached the player: ' + (shown.match(/.{40}\b[Dd]ay \d+\b.{20}/) || [''])[0]
    );
  }
  {
    // A weekday is only named where the rules back it: Ray's van (Thursdays), the car boot and the weekly envelope (Sundays), the market crush (Saturdays). Anything else says {due} or {until} and gets the real day.
    const fs = require('fs'),
      path = require('path'),
      dir = path.join(__dirname, '../src/content');
    const DAY = /\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|weekend)s?\b/;
    for (const f of fs.readdirSync(dir).filter(f => f !== 'lines.ts' && f.endsWith('.ts')))
      // Every string literal, found by a parser: comments and either quote style can't confuse it.
      for (const s of stringLiterals(fs.readFileSync(path.join(dir, f), 'utf8'))) {
        const m = s.match(DAY);
        // A bare weekday is a rule's own argument (onDay, busy).
        if (!m || /^(['"])\w+day\1$/.test(s)) continue;
        const backed = {
          Thursday: /van|Kostas|Ray\\?'s (people|gear)|Webb|Connie/,
          Sunday: /car boot|airfield|envelope/i,
          Saturday: /Saturday crush/
        }[m[1]];
        ok(backed && backed.test(s), `${f} names a day the game doesn't keep: ${s.slice(0, 90)}`);
      }
  }
  {
    // Ray's Thursday van: hearing where his gear comes from opens three uses of it, and Ray can find out about each.
    const M = require('../dist/sim.js')();
    M.loadState({}, null, 61);
    const S = M.S;
    S.seen = Object.keys(M.LOCS);
    const van = (loc, re) => M.actsFor(loc).find(a => re.test(L(a)));
    ok(!van('olympia', /Thursday van/), 'no van actions before you know about it');
    M.noticeLead("Ray's gear comes in on a van at the Olympia every Thursday. Kostas keeps the back door.");
    ok(S.flags.kostasLead, 'hearing it is remembered');
    while (M.weekday(S.day) !== 'Wednesday') S.day++;
    ok(
      van('olympia', /Buy off/) &&
        !van('olympia', /Buy off/).ok(M.S) &&
        /comes on Thursday. Today's Wednesday/.test(H(van('olympia', /Buy off/), M.S)),
      'not Thursday: told when the van comes'
    );
    S.day++;
    S.npc.kostas.met = true;
    S.npc.kostas.t = 1;
    S.cash = 200;
    S.sel = 'olympia';
    ok(
      !van('olympia', /Buy off/).ok(M.S) && /doesn't trust you/.test(H(van('olympia', /Buy off/), M.S)),
      'Kostas must trust you first'
    );
    S.npc.kostas.t = 5;
    const d0 = S.supply;
    S.slot = 0;
    M.takeAction(van('olympia', /Buy off/));
    ok(S.supply === d0 + M.T.van.buyDeals && S.cash === 200 - M.T.van.buyCost, 'buy deals off the van on a Thursday');
    S.slot = 0;
    M.takeAction(van('olympia', /Hit the/));
    ok(S.flags.vanHit === S.day && S.area.olympia > 0, 'hitting the van happens and draws heat');
    S.npc.connie.met = true;
    S.sel = 'gate';
    S.slot = 0;
    const c0 = S.cash;
    M.takeAction(van('gate', /Sell Connie/));
    ok(
      S.cash === c0 + M.T.van.connieCash &&
        S.flags.vanSold === 'connie' &&
        !van('gate', /Sell Connie/) &&
        !van('police', /Tell Webb/),
      'the lead sells once, to Connie or to Webb'
    );
  }
  {
    // The offer of Arches work says why it's coming: who put in a word for you. And it's spoken, with no separate note.
    const M = require('../dist/sim.js')();
    M.loadState({}, null, 59);
    const S = M.S;
    Object.keys(M.NPCS).forEach(id => {
      S.npc[id].met = false;
    });
    S.npc.ray.t = 5;
    S.npc.shona.met = true;
    S.npc.shona.t = 3;
    const news = [];
    M.archesWordDay(news);
    const n = news.find(x => /Packages to the estate/.test(WD(x[1])));
    ok(
      n && n[0] === 'Dex' && /^Shona says you're alright\./.test(WD(n[1])) && !(n[2] || {}).note,
      'Dex offers work because Shona vouched: ' + JSON.stringify(n)
    );
  }
  {
    // Anyone in the Arches crew who knows you can get you package runs, not just Dex; and the hint says who knows you.
    const M = require('../dist/sim.js')();
    M.loadState({}, null, 47);
    const S = M.S;
    S.seen = Object.keys(M.LOCS);
    Object.keys(M.NPCS).forEach(id => {
      S.npc[id].met = false;
    });
    S.npc.ray.t = 5;
    S.sel = 'arches';
    const pkg = () => M.actsFor('arches').find(a => a.id === 'pkg');
    ok(/Nobody at the Arches knows you/.test(pkg().hint(S)), 'a stranger is told nobody knows them');
    S.npc.shona.met = true;
    S.npc.shona.t = 2;
    ok(pkg().ok(S), 'Shona knowing you is enough for a package run: ' + pkg().hint(S));
    S.npc.shona.t = -3;
    ok(
      !pkg().ok(S) && /Shona knows you, but won't put you forward/.test(pkg().hint(S)),
      'a hostile Shona is named in the hint: ' + pkg().hint(S)
    );
  }
  {
    // With no home: you carry only so much, the hostel is a bed for a price, Jaz's sofa runs out, rough nights cost.
    const M = require('../dist/sim.js')();
    M.loadState({}, null, 43);
    const S = M.S,
      H = M.T.homeless;
    S.seen = Object.keys(M.LOCS);
    S.home = 'none';
    S.goods = Array.from({ length: 6 }, (_, i) => ({ n: 'Thing ' + i, v: 10, k: 'goods' }));
    S.supply = 0;
    let land = [];
    M.homelessNight(true, land);
    ok(S.goods.length <= H.carry, 'only ' + H.carry + ' things fit in your pockets: ' + S.goods.length);
    S.cash = 50;
    S.sel = 'station';
    S.slot = 3;
    const bed = M.actsFor('station').find(a => /hostel/.test(L(a)));
    ok(
      bed && M.takeAction(bed) && S.hostel === S.day && S.cash === 50 - H.hostel,
      'a hostel bed can be booked even once your actions are spent'
    );
    land = [];
    ok(M.homelessNight(true, land) === 'hostel', 'a booked bed is where you sleep');
    S.hostel = null;
    S.sofaN = 0;
    S.npc.jaz.t = 6;
    S.npc.jaz.met = true;
    const seen = [];
    for (let k = 0; k < H.sofaNights + 3; k++) {
      land = [];
      seen.push(M.homelessNight(true, land));
    }
    ok(
      seen.slice(0, H.sofaNights + 1).every(x => x === 'sofa') &&
        seen[H.sofaNights + 1] === 'rough' &&
        S.sofaBan > S.day,
      'Jaz has you for a few nights, then not: ' + seen
    );
    ok(
      M.N('jaz').mem.some(m => m.k === 'outstayed-welcome'),
      'Jaz remembers you outstaying your welcome'
    );
    S.npc.jaz.crew = true;
    S.npc.jaz.out = 0;
    S.flags.roughSaid = {};
    const heat = S.area.ferndale || 0;
    land = [];
    M.homelessNight(true, land);
    ok(S.area.ferndale > heat, 'a rough night on the estate draws heat there');
    const M2 = require('../dist/sim.js')();
    M2.loadState({}, null, 44);
    M2.S.home = 'none';
    const who = Object.keys(M2.NPCS).find(id => {
      M2.N(id).met = true;
      return M2.pacts(id).some(a => /to join you/.test(L(a)));
    });
    ok(who, 'someone can be asked to join');
    if (who) {
      M2.N(who).t = 9;
      M2.S.sel = M2.locOf(who);
      M2.S.slot = 0;
      M2.takeAction(M2.pacts(who).find(a => /to join you/.test(L(a))));
      ok(!M2.N(who).crew, 'nobody joins a crew whose boss sleeps in stairwells');
    }
  }
  {
    // The day doesn't end by itself while a crew member could still be sent on a job.
    const M = require('../dist/sim.js')();
    M.loadState({}, null, 45);
    const S = M.S;
    S.npc.jaz.crew = true;
    S.npc.jaz.met = true;
    S.handset = 1;
    S.credit = S.day + 5;
    S.slot = 3;
    ok(M.dayOver() && !M.dayDone(), 'with Jaz free, your spent actions do not end the day');
    S.npc.jaz.used = S.day;
    ok(M.dayDone(), 'once Jaz has worked too, the day is done');
    S.npc.jaz.used = 0;
    S.credit = 0;
    ok(M.dayDone(), 'without a working phone you cannot reach crew, so the day is done');
  }
  {
    // Word about your home only reaches you while it's still your home.
    const M = require('../dist/sim.js')();
    M.loadState({}, null, 41);
    const S = M.S;
    S.held = [
      {
        d: S.day,
        by: 'Maureen',
        t: "Same car's been parked across from yours two nights running.",
        about: null,
        w: 2,
        you: true,
        due: S.day + 1,
        home: S.home
      }
    ];
    S.home = 'none';
    S.slot = 3;
    M.endDay();
    const said = ((S.report && S.report.word) || []).map(w => WD(w.t || w[1])).join(' ');
    ok(
      !/parked across from yours/.test(said) && !S.held.some(h => /parked across/.test(h.t)),
      'a warning about the flat you lost should be dropped: ' + said.slice(0, 200)
    );
  }
  {
    // Every place's map label is its own: two places never share one (homes aside, since you only see the one you live in).
    const M = require('../dist/sim.js')();
    const seen = {};
    for (const [k, l] of Object.entries(M.LOCS)) {
      if (l.home) continue;
      const s = l.s || l.n;
      ok(!seen[s], `${k} and ${seen[s]} are both labelled "${s}" on the map`);
      seen[s] = k;
    }
  }
  {
    // Getting something and selling it the same day is one update.
    const M = require('../dist/sim.js')();
    M.loadState({}, null, 57);
    const S = M.S;
    S.seen = Object.keys(M.LOCS);
    S.npc.bernie.met = true;
    S.goods = [];
    let tries = 0;
    S.sel = 'station';
    while (!S.goods.length && tries++ < 30) {
      S.slot = 0;
      S.area.station = 0;
      M.takeAction(M.actsFor('station').find(a => a.id === 'snatch'));
    }
    ok(S.goods.length === 1, 'got a phone');
    S.sel = 'pawn';
    S.slot = 0;
    M.takeAction(M.actsFor('pawn').find(a => /^Sell the phone/.test(L(a))));
    const lines = S.today.filter(l => /phone/i.test(TX(l)) && !/empty-handed|nothing/i.test(TX(l))).map(l => TX(l));
    ok(
      lines.length === 1 && /^Got a phone\./.test(lines[0]) && /Bernie took it for £\d+/.test(lines[0]),
      'one update for getting and selling the phone: ' + JSON.stringify(lines)
    );
  }
  {
    // With one thing to sell, a buyer's "sell everything" reads as selling that one thing, and the result names it.
    const M = require('../dist/sim.js')();
    M.loadState({}, null, 55);
    const S = M.S;
    S.npc.bernie.met = true;
    for (const [loc, item] of [
      ['pawn', 'Power drill'],
      ['scrap', 'Power drill'],
      ['carboot', 'Power drill'],
      ['exchange', 'Power drill']
    ]) {
      S.goods = [{ n: item, v: 60, k: 'goods' }];
      S.sel = loc;
      S.slot = 0;
      if (loc === 'carboot') while (M.weekdayOf(S.day) !== 'Sunday') S.day++;
      const sells = M.actsFor(loc).filter(a => /^Sell/.test(L(a)));
      ok(
        sells.length >= 1 &&
          sells.every(a => !/everything|one item/.test(L(a))) &&
          sells.some(a => /the power drill/.test(L(a))),
        `${loc}: one item, one plain choice: ` + sells.map(a => L(a))
      );
      const n0 = S.today.length;
      M.takeAction(sells.find(a => /the power drill/.test(L(a))));
      const said = S.today
        .slice(n0)
        .map(l => TX(l))
        .join(' ');
      ok(/power drill/.test(said) && !/1 item/.test(said), `${loc}: the sale names what you sold: ` + said);
    }
    S.goods = [
      { n: 'Power drill', v: 60, k: 'goods' },
      { n: 'Phone', v: 30, k: 'phone' }
    ];
    ok(
      M.actsFor('pawn').some(a => L(a) === 'Sell everything') && M.actsFor('pawn').some(a => L(a) === 'Sell one item'),
      'two items: sell everything or one'
    );
  }
  {
    // A tip is said in one breath: what, where and how long, in the speaker's words. And its window matches what they say.
    const M = require('../dist/sim.js')();
    M.loadState({}, null, 53);
    const S = M.S;
    for (const o of M.OPPS) {
      const said = M.tipSaid(o),
        place = M.LOCS[o.loc].n.toLowerCase();
      ok(!/★|until day/i.test(said), `${o.k}: a tip should be spoken, not a note: ${said}`);
      if (/\b(tonight|today only|by nine)\b/i.test(o.tip))
        ok(
          o.open === 0,
          `${o.k} says "tonight" or "today only" but stays open ${o.open == null ? 'the usual time' : o.open + ' days'}`
        );
      else if (/\b(by tomorrow|today and tomorrow)\b/i.test(o.tip))
        ok(
          o.open === 1,
          `${o.k} says "by tomorrow" but stays open ${o.open == null ? 'the usual time' : o.open + ' days'}`
        );
    }
    const scooter = M.OPPS.find(o => o.k === 'scooter');
    ok(
      /on the High Street/.test(M.tipSaid(scooter)) && /three days/.test(M.tipSaid(scooter)) === false,
      'the scooter tip names the High Street: ' + M.tipSaid(scooter)
    );
  }
  {
    // People only take your help once they know you: dealings on a couple of different days, or a good name with them.
    const M = require('../dist/sim.js')();
    M.loadState({}, null, 51);
    const S = M.S;
    S.cash = 50;
    const help = () => M.pacts('billy').find(a => /pint/.test(L(a)));
    S.sel = 'anchor';
    S.slot = 0;
    M.takeAction(M.pacts('billy').find(a => /^Talk to/.test(L(a))));
    ok(
      !help().ok(M.S) && /doesn't know you well enough/.test(H(help(), M.S)),
      "just met, Billy won't take your help: " + H(help(), M.S)
    );
    S.day++;
    S.slot = 0;
    M.takeAction(M.pacts('billy').find(a => /^Talk to/.test(L(a))));
    ok(help().ok(M.S), 'after talking on two days, Billy lets you buy him a pint');
    S.npc.dawn.met = true;
    S.npc.dawn.mem = [];
    S.npc.dawn.t = 3;
    ok(
      M.pacts('dawn')
        .find(a => /Dawn/.test(L(a)) && /barrel/.test(L(a)))
        .ok(M.S),
      'someone who already thinks well of you lets you help'
    );
  }
  {
    // Bernie hands out orders only once he knows you and you've sold him a couple of things.
    const M = require('../dist/sim.js')();
    M.loadState({}, null, 49);
    const S = M.S;
    S.sel = 'pawn';
    S.slot = 0;
    const ask = () => M.actsFor('pawn').find(a => /Ask Bernie for an order/.test(L(a)));
    S.npc.bernie.met = true;
    S.toBernie = 0;
    ok(!ask().ok(S) && /Sell him a few things first/.test(ask().hint(S)), 'no orders for a stranger');
    S.goods = [
      { n: 'Shoplifted goods', v: 20, k: 'goods' },
      { n: 'Shoplifted goods', v: 20, k: 'goods' }
    ];
    M.takeAction(M.actsFor('pawn').find(a => /^Sell (everything|the)/.test(L(a))));
    S.slot = 0;
    ok(ask().ok(S), 'two things sold and Bernie will give you an order');
  }
  {
    // Bernie's orders come from all over, but only places you know, and an order is stolen where it's from, nowhere else.
    const M = require('../dist/sim.js')();
    M.loadState({}, null, 33);
    const S = M.S;
    for (const o of M.ORDERS) ok(M.LOCS[o.at], `order for a ${o.item} names an unknown place ${o.at}`);
    ok(new Set(M.ORDERS.map(o => o.at)).size >= 4, 'Bernie should want things from several places');
    S.seen = ['retail', 'pawn', 'high'];
    S.npc.bernie.met = true;
    S.toBernie = 5;
    const at = new Set();
    for (let i = 0; i < 40; i++) {
      S.order = null;
      S.sel = 'pawn';
      S.slot = 0;
      M.takeAction(M.actsFor('pawn').find(a => /Ask Bernie for an order/.test(L(a))));
      at.add(S.order.at);
    }
    ok(
      at.has('high') && at.has('retail') && [...at].every(a => S.seen.includes(a)),
      'orders come from known places only, and more than one: ' + [...at]
    );
    S.order = { item: 'smartwatch', at: 'high', pay: 100, got: false };
    ok(
      M.actsFor('high').some(a => a.id === 'order') && !M.actsFor('retail').some(a => a.id === 'order'),
      'the smartwatch order is done on the High Street, not the retail park'
    );
    S.order = { item: 'power drill', pay: 100, got: false }; // a save from before orders had a place
    ok(
      M.actsFor('retail').some(a => a.id === 'order'),
      'an old order with no place is still at the retail park'
    );
  }
  {
    // Crew can steal to order; Bernie pays on delivery and they take their cut then.
    const M = require('../dist/sim.js')();
    M.loadState({}, null, 31);
    const S = M.S;
    S.seen = Object.keys(M.LOCS);
    S.npc.jaz.crew = true;
    S.npc.jaz.met = true;
    S.order = { item: 'power drill', pay: 100, got: false };
    S.sel = 'retail';
    const a = M.actsFor('retail').find(x => x.id === 'order');
    ok(a && a.def, 'steal to order should be a job crew can be sent on');
    let tries = 0;
    while (!S.order.got && tries++ < 20) {
      S.npc.jaz.used = 0;
      S.npc.jaz.out = 0;
      S.npc.jaz.h = 0;
      S.area.retail = 0;
      M.runJob ? M.runJob(a.def, 'jaz') : null;
    }
    ok(S.order.got && S.order.by === 'jaz', 'Jaz should have got the order: ' + JSON.stringify(S.order));
    const cash = S.cash;
    S.sel = 'pawn';
    M.takeAction(M.actsFor('pawn').find(x => /Deliver the order/.test(L(x))));
    ok(
      Math.round(S.cash - cash) === Math.round(100 * M.T.jobs.crewShare) && !S.order,
      'Bernie should pay with Jaz taking his cut: got ' + (S.cash - cash)
    );
  }
  {
    // Walking out after a refused rise takes them off their corner too.
    const M = require('../dist/sim.js')();
    M.loadState({}, null, 41);
    const S = M.S;
    S.ar.corners.rec = 'you';
    S.npc.ricky.crew = true;
    S.npc.ricky.met = true;
    S.ar.work.rec = 'ricky';
    M.quitCrew('ricky');
    ok(!S.ar.work.rec && M.locOf('ricky') !== 'rec', 'Ricky left your crew but is still on the corner');
    S.npc.jaz.crew = true;
    S.ar.work.rec = 'jaz';
    S.npc.jaz.crew = false;
    M.loadState(JSON.parse(JSON.stringify(S)), null);
    ok(!M.S.ar.work.rec, 'an old save with a non-crew corner worker should be tidied');
  }
  {
    // Firms as data: every firm has the same shape; old saves move into it; heirs step up; you can install your own boss.
    const M = require('../dist/sim.js')();
    M.loadState({}, null, 51);
    const S = M.S;
    ok(
      Object.keys(M.FIRMS).every(f => S.firms[f] && S.firms[f].boss === M.FIRMS[f].boss0),
      'every firm should start with its boss'
    );
    ok(
      S.ar === S.firms.arches && !('ar' in JSON.parse(JSON.stringify(S))),
      'S.ar should be the Arches firm, saved once'
    );
    for (const [f, d] of Object.entries(M.FIRMS)) {
      ok(M.NPCS[d.boss0] && d.heirs.every(h => d.roster.includes(h)), `${f}: boss or heirs not on its roster`);
      ok(M.LOCS[d.base], `${f}: unknown base`);
    }
    const old = JSON.parse(JSON.stringify(S));
    old.ar = old.firms.arches;
    old.ar.grip = 3;
    delete old.firms;
    M.loadState(old, null);
    ok(
      M.S.ar.grip === 3 && M.S.firms.arches.grip === 3 && M.S.firms.novak.boss === 'marek',
      'an old save should move into firms'
    );
    const line = M.firmSucceed('novak', 'Marek was arrested.');
    ok(
      M.S.firms.novak.boss === 'ilona' && /Ilona runs the Novaks now/.test(M.words(line)),
      'Ilona should take over the Novaks: ' + M.words(line)
    );
    M.S.npc.jaz.crew = true;
    const l2 = M.installBoss('quinlan', 'jaz');
    ok(
      M.firmIsYours('quinlan') &&
        !M.S.npc.jaz.crew &&
        M.locOf('jaz') === 'royaloak' &&
        M.S.npc.jaz.mem.some(m => m.k === 'put-me-in-charge'),
      'installing Jaz should make the Quinlans yours: ' + l2
    );
    M.firmSucceed('quinlan', 'Jaz was lifted.');
    ok(!M.firmIsYours('quinlan'), 'when your installed boss goes, the firm stops answering to you');
  }
  {
    // Rung 1, the Novaks: trust, three ways in, installing your own boss, tribute, and losing it if they turn.
    const fresh = seed => {
      const M = require('../dist/sim.js')();
      M.loadState({}, null, seed);
      M.S.seen = Object.keys(M.LOCS);
      ['marek', 'ilona', 'vince', 'gaz'].forEach(id => (M.S.npc[id].met = true));
      return M;
    };
    const can = (M, id) => M.EVENTS[id].when(M.S);
    const choose = (M, id, label) => {
      const e = M.EVENTS[id];
      const i = e.choices.findIndex(c => c.l.startsWith(label));
      ok(i >= 0 && (!e.choices[i].ok || e.choices[i].ok(M.S)), `${id}: "${label}" not available`);
      M.S.event = id;
      return M.chooseEvent(i);
    };
    const warm = (M, id, n) => {
      for (let i = 0; i < n; i++)
        M.S.npc[id].mem.push({ id: 900 + i, k: 'drives-for-the-yard', kind: 'favour', d: M.S.day, w: 2, refs: [] });
      M.S.npc[id].t = 8;
    };
    // trust
    let M = fresh(61);
    M.S.flags.novak = 1;
    M.S.firms.novak.runs = 5;
    warm(M, 'marek', 6);
    ok(can(M, 'novakTrust'), 'Marek should offer the Hollins drop after five runs');
    choose(M, 'novakTrust', 'Take the drop');
    ok(
      M.S.flags.novakIn &&
        M.S.npc.vince.mem.some(m => m.k === 'took-my-place') &&
        M.actsFor('haulage').some(a => a.id === 'hollinsdrop'),
      'taking the drop: trust, a rival, and the bigger job'
    );
    // Ilona's route, installing Jaz
    let won = 0;
    for (let s = 70; s < 90 && !won; s++) {
      M = fresh(s);
      M.S.flags.novakIn = 1;
      warm(M, 'ilona', 6);
      M.S.npc.jaz.crew = true;
      M.S.npc.ricky.crew = true;
      M.S.npc.nadia.crew = true;
      ok(can(M, 'ilonaMove'), 'Ilona should make her approach');
      choose(M, 'ilonaMove', 'Back her');
      M.S.day += 8;
      M.S.flags.ilonaPact = 1;
      choose(M, 'ilonaCoup', 'Be there');
      won = M.S.flags.novakTaken;
    }
    ok(won, 'backing Ilona should be able to take the yard');
    ok(M.S.firms.novak.gone.includes('marek') && can(M, 'novakInstall'), 'Marek gone and the install choice offered');
    choose(M, 'novakInstall', 'Jaz');
    ok(
      M.firmIsYours('novak') && M.S.firms.novak.boss === 'jaz' && M.locOf('jaz') === 'haulage',
      'Jaz runs the yard for you, from the yard'
    );
    ok(
      M.S.outOf.ilona && M.S.npc.ilona.mem.some(m => m.k === 'passed-over') && M.S.outOf.vince && M.S.flags.vinceGrudge,
      'Ilona passed over and Vince gone with a grudge'
    );
    // tribute, weekly line
    const c0 = M.S.cash;
    let lines = [];
    for (let i = 0; i < 8; i++) {
      M.S.slot = 3;
      M.endDay();
      M.S.event = null;
      const w = M.S.report.word;
      (Array.isArray(w[0]) ? w : [w]).forEach(x => lines.push(WD(x[1])));
    }
    ok(
      M.S.cash > c0 + 200 && lines.some(l => /^Jaz sent up £\d+ from the Novaks this week\./.test(l)),
      'tribute should arrive with a weekly line: ' + lines.filter(l => /Jaz/.test(l)).join(' / ')
    );
    // turning: warnings first, then the firm stops answering
    M.S.npc.jaz.t = -10;
    M.S.npc.jaz.mem.push({ id: 990, k: 'left-me-to-it', kind: 'talk', d: M.S.day, w: 5, refs: [] });
    lines = [];
    for (let i = 0; i < 20 && M.firmIsYours('novak'); i++) {
      M.S.slot = 3;
      M.endDay();
      M.S.event = null;
      const w = M.S.report.word;
      (Array.isArray(w[0]) ? w : [w]).forEach(x => lines.push(WD(x[1])));
    }
    ok(!M.firmIsYours('novak'), 'a boss who has turned should stop answering to you');
    const iw = lines.findIndex(l => /running the Novaks like it's his own/.test(l)),
      it = lines.findIndex(l => /don't answer to you now/.test(l));
    ok(iw >= 0 && it > iw, 'warnings should come before the break: ' + lines.filter(l => /Jaz/.test(l)).join(' / '));
    // Marek lifted
    M = fresh(91);
    M.S.flags.novakIn = 1;
    M.S.firms.novak.case = 10;
    ok(can(M, 'novakFall'), 'Marek should be lifted when the case lands');
    choose(M, 'novakFall', 'Let them sort it out');
    ok(
      M.S.firms.novak.boss === 'ilona' && !M.present('marek'),
      'Ilona takes over when Marek is lifted and you stay out'
    );
  }
  {
    // Your own firm: found it from rackets you've picked up, staff the rackets, earn nightly; the Arches react.
    const M = require('../dist/sim.js')();
    M.loadState({}, null, 71);
    const S = M.S;
    S.seen = Object.keys(M.LOCS);
    const can = id => M.EVENTS[id].when(M.S),
      choose = (id, label) => {
        const e = M.EVENTS[id],
          i = e.choices.findIndex(c => c.l.startsWith(label));
        ok(i >= 0 && (!e.choices[i].ok || e.choices[i].ok(M.S)), `${id}: "${label}" not available`);
        S.event = id;
        return M.chooseEvent(i);
      };
    ok(!can('ownFirm'), 'no firm without a base, crew and rackets');
    S.lockup = S.day + 10;
    ['jaz', 'ricky'].forEach(id => {
      S.npc[id].crew = true;
      S.npc[id].met = true;
    });
    S.line = { c: 4, since: 1 };
    S.sold = 20;
    S.npc.steve.met = true;
    ok(can('ownFirm'), 'with a lock-up, two crew and two rackets you can found a firm');
    choose('ownFirm', 'Set it up properly: the Wharf Road');
    ok(M.ownsFirm() && S.own.n === 'the Wharf Road firm', 'firm founded');
    const put = M.actsFor('ferndale').find(a => /^Put Jaz on the dealing round/.test(L(a)));
    ok(put, 'the dealing round is staffed from Ferndale');
    const slot = S.slot;
    M.takeAction(put);
    ok(
      S.rk.round.worker === 'jaz' && S.rk.round.firm === 'own' && S.slot === slot + 1 && M.locOf('jaz') === 'ferndale',
      'Jaz runs the round, from Ferndale, for one action'
    );
    S.slot = 0;
    M.takeAction(M.actsFor('lockup').find(a => /^Put Ricky on the fencing/.test(L(a))));
    S.supply = 10;
    S.stash.goods = [
      { n: 'Phone', k: 'phone', v: 60 },
      { n: 'Box', k: 'goods', v: 50 }
    ];
    const c0 = S.cash;
    S.line = null;
    S.slot = 3;
    M.endDay();
    S.event = null;
    ok(
      S.supply < 10 && S.stash.goods.length < 2 && S.cash > c0,
      'the round sells deals and the fence moves stash goods overnight'
    );
    for (let i = 0; i < 7; i++) {
      S.slot = 3;
      M.endDay();
      S.event = null;
    }
    ok(
      (S.diary || []).some(d =>
        (!d.word.length || Array.isArray(d.word[0]) ? d.word : [d.word]).some(
          w => w && /^Your rackets made you £\d+ this week\./.test(WD(w[1]))
        )
      ),
      'a weekly line for the rackets'
    );
    ok(can('ownNoticed') || S.flags.ownNoticed, 'the Arches should notice');
    if (can('ownNoticed')) choose('ownNoticed', 'Refuse');
    ok(S.ar.war, 'refusing the Arches means war');
    ok(
      !M.actsFor('ferndale').some(a => /^Put Jaz/.test(L(a))) &&
        M.actsFor('ferndale').some(a => /^Take Jaz off the dealing round/.test(L(a))),
      'Jaz can be taken off'
    );
    // taking the Arches as a second firm: install someone
    M.takeOver('coup');
    ok(can('archesInstall'), 'with your own firm, taking the Arches asks who runs it');
    const ch = M.EVENTS.archesInstall.choices,
      pick = ch.findIndex(c => !c.ok || c.ok(M.S));
    ok(pick >= 0, 'someone should be available to run the Arches');
    S.event = 'archesInstall';
    M.chooseEvent(pick);
    const who = S.ar.boss;
    ok(
      M.firmIsYours('arches') && who !== 'you' && S.firms.arches.installed === who && !M.isBoss(),
      'someone you chose runs the Arches for you: ' + who
    );
    ok(!M.EVENTS.tax.when(M.S), 'your own Arches never taxes you');
    // and you can't found a second own firm
    const M2 = require('../dist/sim.js')();
    M2.loadState({}, null, 72);
    M2.takeOver('coup');
    M2.S.lockup = M2.S.day + 9;
    ['jaz', 'ricky'].forEach(id => (M2.S.npc[id].crew = true));
    M2.S.line = { c: 4 };
    M2.S.sold = 20;
    M2.S.seen = Object.keys(M2.LOCS);
    M2.S.npc.steve.met = true;
    ok(M2.EVENTS.ownFirm.when(M2.S), 'you can found a firm while running the Arches (with two crew)');
    const c2 = (id, label) => {
      const e = M2.EVENTS[id],
        i = e.choices.findIndex(c => c.l.startsWith(label));
      ok(i >= 0 && (!e.choices[i].ok || e.choices[i].ok(M2.S)), `${id}: "${label}" not available`);
      M2.S.event = id;
      return M2.chooseEvent(i);
    };
    c2('ownFirm', 'Set it up properly: the Ferndale');
    ok(M2.EVENTS.ownSplit.when(M2.S), 'founding while running the Arches asks which one gets a manager');
    c2('ownSplit', 'Keep running the Arches');
    ok(M2.EVENTS.ownInstall.when(M2.S), 'then who runs the new firm');
    c2('ownInstall', 'Ricky');
    ok(
      M2.isBoss() && M2.S.own.runBy === 'ricky' && !M2.S.npc.ricky.crew,
      'Ricky runs the new firm; you still run the Arches'
    );
    ok(
      M2.actsFor('ferndale').some(a => /^Give the dealing round to the Ferndale lot \(Ricky\)/.test(L(a))) &&
        M2.actsFor('ferndale').some(a => /^Put .* on the dealing round/.test(L(a))),
      'at Ferndale you can staff the round for the Arches or hand it to Ricky'
    );
    M2.S.supply = 10;
    const cc = M2.S.cash;
    M2.S.slot = 3;
    M2.endDay();
    M2.S.event = null;
    ok(M2.S.supply < 10 || M2.S.cash !== cc, 'the managed firm still works its rackets');
    // "Not yet" leaves a button at the lock-up
    const M3 = require('../dist/sim.js')();
    M3.loadState({}, null, 73);
    const S3 = M3.S;
    S3.seen = Object.keys(M3.LOCS);
    S3.lockup = S3.day + 9;
    S3.npc.jaz.crew = true;
    S3.line = { c: 4 };
    S3.npc.steve.met = true;
    S3.event = 'ownFirm';
    M3.chooseEvent(M3.EVENTS.ownFirm.choices.findIndex(c => c.l === 'Not yet'));
    const btn = M3.actsFor('lockup').find(a => L(a) === 'Set up your own firm');
    ok(btn, 'after "Not yet" the lock-up offers to set up the firm');
    M3.takeAction(btn);
    ok(S3.event === 'ownFirm', 'the button opens the founding choice');
  }
  {
    // Rackets belong to firms you control: hand one to a firm someone runs for you; they can turn it down for a strong reason.
    const M = require('../dist/sim.js')();
    M.loadState({}, null, 81);
    const S = M.S;
    S.seen = Object.keys(M.LOCS);
    S.flags.carDeal = 1;
    S.npc.anjali.met = true;
    S.npc.steve.met = true;
    S.line = { c: 4 };
    S.npc.jaz.crew = true;
    M.installBoss('novak', 'jaz');
    S.npc.jaz.t = 6;
    const give = (loc, re) => {
      const a = M.actsFor(loc).find(x => re.test(L(x)));
      ok(
        a,
        'no action ' +
          re +
          ' at ' +
          loc +
          ': ' +
          M.actsFor(loc)
            .map(x => L(x))
            .join(' | ')
      );
      S.slot = 0;
      M.takeAction(a);
      return TX(S.today[S.today.length - 1]);
    };
    give('superstore', /^Give the car ring to the Novaks \(Jaz\)/);
    ok((S.rk || {}).cars && S.rk.cars.firm === 'novak' && !S.rk.cars.worker, 'the Novaks take the car ring');
    ok(
      S.npc.jaz.mem.some(m => m.k === 'trusted-me-with-a-racket'),
      'Jaz remembers being trusted with it'
    );
    let c0 = S.cash;
    for (let i = 0; i < 10; i++) {
      S.slot = 3;
      M.endDay();
      S.event = null;
    }
    ok(S.cash > c0, 'the car ring earns through the Novaks');
    // refusals
    S.npc.ricky.crew = true;
    M.installBoss('quinlan', 'ricky');
    S.npc.ricky.t = 6;
    S.line = { c: 4 };
    let said = give('ferndale', /^Give the dealing round to the Quinlans/);
    ok(!S.rk.round && /drugs near the family/.test(said), 'the Quinlans turn down dealing: ' + said);
    S.npc.ricky.t = -10;
    S.npc.ricky.mem.push({ id: 999, k: 'took-the-racket-back', kind: 'talk', d: S.day, w: 6, refs: [] });
    said = give('avenues', /^Give the burglary team to the Quinlans/);
    ok(!S.rk.burglary && /treat me like this/.test(said), 'a boss who dislikes you turns it down: ' + said);
    S.npc.nadia.crew = true;
    S.firms.arches.boss = 'nadia';
    S.firms.arches.installed = 'nadia';
    S.npc.nadia.crew = false;
    S.npc.nadia.t = 6;
    said = give('avenues', /^Give the burglary team to the Arches/);
    ok(!S.rk.burglary && /don't do houses/.test(said), 'the Arches turn down burglary: ' + said);
    // taking back
    give('superstore', /^Take the car ring back from Jaz/);
    ok(!S.rk.cars && S.npc.jaz.mem.some(m => m.k === 'took-the-racket-back'), 'taking it back is remembered');
    give('superstore', /^Give the car ring to the Novaks/);
    // a firm that turns takes its rackets
    S.firms.novak.installed = null;
    M.loadState(JSON.parse(JSON.stringify(S)), null);
    S.slot = 3;
    M.endDay();
    ok(!M.S.rk.cars, 'a firm that no longer answers to you takes its rackets');
    // old saves
    const M2 = require('../dist/sim.js')();
    M2.loadState({}, null, 82);
    const old = JSON.parse(JSON.stringify(M2.S));
    old.own = { n: 'x', day: 1, rackets: { round: 'jaz' }, tax: 0 };
    old.npc.jaz.crew = true;
    M2.loadState(old, null);
    ok(
      M2.S.rk.round && M2.S.rk.round.worker === 'jaz' && M2.S.rk.round.firm === 'own' && !M2.S.own.rackets,
      'old own-firm rackets move across'
    );
  }
  {
    // The Arches only give work to people they know, give better work once they trust you, and say so through a person.
    const M = require('../dist/sim.js')();
    M.loadState({}, null, 91);
    const S = M.S;
    const run = id => M.actsFor('arches').find(a => a.id === id);
    ok(run('pkg') && !run('pkg').ok(S), "a stranger can't run packages for the Arches");
    S.npc.dex.met = true;
    S.npc.dex.t = 3;
    ok(run('pkg').ok(S), 'once Dex rates you, you can');
    const said = () => {
      S.slot = 3;
      M.endDay();
      S.event = null;
      const w = S.report.word;
      return (Array.isArray(w[0]) ? w : [w]).map(x => WD(x[1])).join(' / ');
    };
    ok(/If you want work, come to the Arches/.test(said()), "Dex tells you there's work");
    ok(!run('bigpkg').ok(S), 'the longer run needs trust');
    S.ar.runs = 4;
    S.npc.dex.t = 6;
    ok(
      run('bigpkg').ok(S) && /longer one if you want it, from the Arches over to Saltwharf/.test(said()),
      'after four runs, with Dex rating you, the longer run opens and you hear about it'
    );
  }
  {
    // Personal offers (Sully's flat) only once that person knows you, and they tell you first.
    const M = require('../dist/sim.js')();
    M.loadState({}, null, 93);
    const S = M.S;
    S.seen = Object.keys(M.LOCS);
    ok(
      !M.actsFor('ferndale').some(a => /flat Sully knows about/.test(L(a))),
      "a stranger shouldn't be offered Sully's flat"
    );
    S.npc.sully.met = true;
    S.npc.sully.t = 4;
    S.npc.sully.mem.push({ id: 1, k: 'dealt-with', kind: 'talk', d: S.day, w: 1, refs: [] });
    S.slot = 3;
    M.endDay();
    S.event = null;
    const w = S.report.word;
    ok(
      (Array.isArray(w[0]) ? w : [w]).some(x => /flat going in South Tower/.test(WD(x[1]))) &&
        M.actsFor('ferndale').some(a => /flat Sully knows about/.test(L(a))),
      "once you've dealt with Sully and he likes you, he mentions it and the offer appears"
    );
  }
  {
    // A tip is one line wherever it's listed: heard (who told you, where, until when), or done (the tip and what came of it).
    const M = require('../dist/sim.js')();
    const heard = [
      { t: 'Taz: “Get it off him.”', c: 'tip', tip: 'debt', part: 'heard', who: 'taz', what: "Collect Taz's debt" },
      {
        t: "★ Collect Taz's debt at Ferndale estate. Until day 29.",
        c: 'tip',
        tip: 'debt',
        part: 'heard',
        who: 'taz',
        what: "Collect Taz's debt"
      }
    ];
    ok(M.foldTips(heard).length === 1, 'a tip just heard is one line');
    const done = heard.concat([
      {
        t: 'Jaz did the run. You get £45 after their cut.',
        c: 'good',
        tip: 'debt',
        part: 'done',
        who: 'taz',
        what: "Collect Taz's debt"
      }
    ]);
    const f = M.foldTips(done);
    ok(
      f.length === 1 && /Jaz did the run/.test(TX(f[0])) && /Taz's tip/.test(TX(f[0])),
      'a tip heard and done the same day is one line: ' + JSON.stringify(f.map(x => TX(x)))
    );
  }
  {
    // When someone reacts to what you just did, that act isn't one of their past memories, so they can't thank you twice for it.
    const M = require('../dist/sim.js')();
    M.loadState({}, null, 97);
    const S = M.S;
    S.seen = Object.keys(M.LOCS);
    S.cash = 50;
    M.N('taz').met = true;
    M.N('taz').t = 4;
    S.sel = M.locOf('taz');
    S.slot = 0;
    M.takeAction(M.pacts('taz').find(a => /watch/i.test(L(a))));
    const all = M.memTop('taz', 8),
      past = M.memTop('taz', 8, S.actN);
    ok(
      all.some(m => m.k === 'you-helped-me-out') && !past.some(m => m.k === 'you-helped-me-out'),
      'the watch just kept is left out of what Taz recalls while reacting to it'
    );
  }
  {
    // A memory of a kindness says what the player actually did, and bystanders are only "there" unless the audience was the point.
    const M = require('../dist/sim.js')();
    for (const id in M.FAVOURS)
      ok(typeof M.FAVOURS[id][3] === 'string', `favour for ${id} has no memory wording (what they'd say you did)`);
    for (const id in M.ASKS)
      M.ASKS[id].forEach(a => ok(typeof a.mem === 'string', `ask ${id}/${a.k} has no memory wording`));
    M.loadState({}, null, 96);
    const S = M.S;
    S.seen = Object.keys(M.LOCS);
    S.cash = 50;
    M.N('billy').met = true;
    M.N('billy').t = 4;
    M.N('dawn').met = true;
    S.sel = 'anchor';
    const act = M.pacts('billy').find(a => /pint/.test(L(a)));
    ok(act, 'found the pint for Billy');
    if (act) {
      S.slot = 0;
      M.takeAction(act);
      const m = M.N('billy').mem.slice(-1)[0],
        line = M.memLine('billy', m);
      ok(
        /Bought me a pint/.test(line) && !/helped me out/i.test(line),
        'Billy remembers the pint, not a vague favour: ' + line
      );
      ok(!/in front of/.test(line), 'a pint is not done in front of people: ' + line);
    }
  }
  {
    // Every job says what sort of work it is, and repeating it reads and behaves accordingly.
    const M = require('../dist/sim.js')();
    M.loadState({}, null, 95);
    const S = M.S;
    S.seen = Object.keys(M.LOCS);
    for (const k in M.REPEATS)
      ok(
        !/\byou(r)?\b/i.test(M.REPEATS[k].say),
        `repeat line for ${k} speaks to you, but your crew may have done the job: ${M.REPEATS[k].say}`
      );
    for (const l in M.ACTS)
      (M.ACTS[l] || []).forEach(a => {
        if (!a.def) return;
        const s = a.def.sort || (a.def.deal ? 'deal' : 'theft');
        ok(M.REPEATS[s], `${a.def.id}: unknown sort of work "${s}"`);
        if (s === 'errand') ok(a.def.cash, `${a.def.id}: an errand should pay cash, not goods`);
      });
    S.npc.dex.met = true;
    S.npc.dex.t = 4;
    S.sel = 'arches';
    let last = '';
    for (let i = 0; i < 3; i++) {
      S.slot = 0;
      S.area.arches = 0;
      M.takeAction(M.actsFor('arches').find(a => a.id === 'pkg'));
      last = S.today.map(l => TX(l)).join(' ');
    }
    ok(
      !/warier/.test(last) && /noticing the routine/.test(last),
      'repeat package runs talk about the routine, not a warier place: ' + last.slice(-160)
    );
  }
  {
    // Leaving a crew, however it happens, takes you away from its base.
    const M2 = require('../dist/sim.js')();
    M2.loadState({}, null, 9);
    const S2 = M2.S;
    M2.takeOver('you');
    M2.N('shona').crew = false;
    ok(M2.locOf('shona') === 'bookies', 'Shona quit your crew but is at ' + M2.locOf('shona'));
    ok(M2.locOf('lee') === 'arches', 'Lee still works for you but is at ' + M2.locOf('lee'));
    (S2.outOf = S2.outOf || {}).vince = 1;
    ok(M2.locOf('vince') === 'caff', 'Vince left the Novaks but is at ' + M2.locOf('vince'));
    S2.outOf.frank = 1;
    ok(M2.locOf('frank') === 'parade', 'Frank left the Quinlans but is at ' + M2.locOf('frank'));
    ok(M2.locOf('royle') === 'royaloak', 'Sgt Royle is not in a crew and should stay at the Royal Oak');
  }
  COMMUNITIES.forEach(([n, ids]) => ids.forEach(id => ok(NPCS[id], `community ${n}: ${id} doesn't exist`)));
  // Part 3 checklist (warnings: design guidance, not hard rules)
  const first = {};
  for (const id in NPCS) {
    const f = NPCS[id].n.replace(/^(PC|PCSO|DS|DI|Sgt) /, '').split(' ')[0];
    warn(!first[f], `${id}: first name ${f} also used by ${first[f]}`);
    first[f] = id;
  }
  const tied = id =>
    Object.keys(RELS).some(a => a === id && RELS[a].length) || Object.values(RELS).some(l => l.some(([o]) => o === id));
  for (const id in NPCS) if (!NPCS[id].police) warn(tied(id), `${id}: has no ties`);
  for (const loc in LOCS) {
    const people = Object.keys(NPCS).filter(id => NPCS[id].loc === loc);
    warn(
      people.length || (ACTS[loc] || []).length || loc === 'lockup' || LOCS[loc].home,
      `${loc}: no people and nothing to do`
    );
  }
}

// ---------- Invariants ----------
function invariants(M, where) {
  Object.entries(M.S.ar.work || {}).forEach(([k, w]) =>
    ok(M.S.npc[w].crew && M.present(w), `${where}: ${w} works the ${k} corner but isn't on your crew`)
  );
  if (M.isBoss())
    Object.entries(M.S.ar.roles || {}).forEach(([r, w]) =>
      ok(M.S.npc[w].crew && M.present(w), `${where}: ${w} is your ${r} but isn't on your crew`)
    );

  const S = M.S,
    bad = [];
  (function walk(v, p) {
    if (typeof v === 'number' && !isFinite(v)) bad.push(p);
    else if (v && typeof v === 'object') for (const k in v) walk(v[k], p + '.' + k);
  })(S, 'S');
  ok(!bad.length, `${where}: non-numbers in state at ${bad.slice(0, 3).join(', ')}`);
  ok(S.slot >= 0 && S.slot <= 3, `${where}: slot ${S.slot}`);
  for (const id in S.npc) {
    const x = S.npc[id];
    for (const k of ['t', 'fe', 'r']) ok(x[k] >= -10 && x[k] <= 10, `${where}: ${id}.${k}=${x[k]}`);
    ok((x.aw || 0) >= 0 && (x.aw || 0) <= 10, `${where}: ${id}.aw=${x.aw}`);
    ok((x.fam || 0) >= 0 && (x.fam || 0) <= 10, `${where}: ${id}.fam=${x.fam}`);
    ok(M.LOCS[M.locOf(id)], `${where}: ${id} is at unknown place ${M.locOf(id)}`);
    const c = M.crewOf(id);
    const k = M.S.ar && M.S.ar.work && Object.keys(M.S.ar.work).find(k => M.S.ar.work[k] === id);
    if (k && M.present(id) && !(M.S.npc[id].out > M.S.day))
      ok(M.locOf(id) === M.CORNER_LOC[k], `${where}: ${id} works the ${k} corner but is at ${M.locOf(id)}`);
    if (c && M.present(id) && !M.belongs(id))
      ok(M.locOf(id) !== M.CREWS[c].base, `${where}: ${id} is out of ${c} but still at its base`);
    ok(x.mem.length <= 30, `${where}: ${id} has ${x.mem.length} memories`);
    x.mem.forEach(m => {
      ok(M.MEMS[m.k] && m.k !== 'said', `${where}: ${id} memory of unknown type ${String(m.k).slice(0, 40)}`);
      const l = M.memLine(id, m);
      ok(!/undefined|NaN|\[object/.test(l), `${where}: bad memory words: ${l}`);
    });
  }
  ok(
    S.seen.every(l => M.LOCS[l]),
    `${where}: unknown place revealed`
  );
  ok(
    (S.held || []).length <= 200 && (S.held || []).every(n => typeof n.due === 'number' && n.t),
    `${where}: news queue is malformed`
  );
  if (S.report && S.report.word)
    ok(
      S.report.word.filter(w => !/^(Your landlord|The letting agent|Kostas)$/.test(w[0])).length <= 12,
      `${where}: too much news in one night`
    );
}

// ---------- Bots ----------
// strategy(M, r) → {loc, pick(options)}; options are [{a, person}]
// game: play this copy of the rules instead of a fresh one (tests/modules.mjs passes the native modules).
function play(strategy, seed, days, check, opts, game) {
  const M = game || load();
  M.loadState({}, null, seed);
  if (opts && opts.revealAll) {
    M.S.seen = Object.keys(M.LOCS).filter(l => !M.LOCS[l].hidden);
    M.S.cash = 300;
  }
  const r = rng(seed * 7 + 1);
  let steps = 0,
    arrests = 0,
    guard = 0;
  while (M.S.day <= days && guard++ < days * 20) {
    if (M.S.event) {
      const cs = M.EVENTS[M.S.event].choices
        .map((c, i) => i)
        .filter(i => !M.EVENTS[M.S.event].choices[i].ok || M.EVENTS[M.S.event].choices[i].ok(M.S));
      const pref = strategy.events && strategy.events[M.S.event];
      M.chooseEvent(pref != null && cs.includes(pref) ? pref : cs[Math.floor(r() * cs.length)]);
      continue;
    }
    const plan = strategy(M, r);
    M.S.sel = plan.loc;
    M.S.person = null;
    M.visit(plan.loc);
    const opts = M.actsFor(plan.loc).map(a => ({ a }));
    Object.keys(M.NPCS)
      .filter(id => M.present(id) && M.locOf(id) === plan.loc)
      .forEach(id => {
        M.S.person = id;
        M.pacts(id).forEach(a => opts.push({ a, person: id }));
      });
    let usable = opts.filter(o => !o.a.ok || o.a.ok(M.S));
    // A careful player heeds "you've done this here twice this week" and the warning that comes with it.
    if (strategy.careful) {
      const fresh = usable.filter(o => !(o.a.id && M.reps(o.a.id, plan.loc) >= 2));
      if (fresh.length) usable = fresh;
    }
    const choice = usable.length ? plan.pick(usable, r) : null;
    const before = M.S.day;
    if (choice) {
      M.S.person = choice.person || null;
      M.takeAction(choice.a);
    } else M.S.slot = 3;
    if (M.dayOver()) {
      M.endDay();
      if (M.S.report && M.S.report.arrest) arrests++;
      M.S.report = null;
    }
    steps++;
    if (check) check(M, `seed ${seed} day ${M.S.day}`);
  }
  return { M, steps, arrests };
}
const anyPlace = (M, r) => ({
  loc: M.S.seen[Math.floor(r() * M.S.seen.length)],
  pick: (o, r) => o[Math.floor(r() * o.length)]
});
const grinder = (M, r) => ({ loc: 'high', pick: o => o.find(x => x.a.id === 'lift') || o[0] });
const tipper = (M, r) => {
  [...new Set((M.S.tipsHeld || []).filter(h => M.present(h.who)).map(h => M.locOf(h.who)))].forEach(l => M.visit(l));
  if (M.S.slot === 0) M.S.seen.forEach(l => M.visit(l)); // a look round the map each morning costs no time
  // A real player doesn't sleep on the street with the rent money in their pocket: locked out and able to pay, they pay.
  if (M.S.locked && M.S.cash >= M.S.debt && M.homeLoc())
    return { loc: M.homeLoc(), pick: o => o.find(x => /Pay the landlord/.test(L(x.a))) || o[0] };
  const t = (M.S.opps || []).find(o => o.exp >= M.S.day && M.S.seen.includes(o.loc));
  if (t && r() < 0.8) return { loc: t.loc, pick: o => o.find(x => x.a.opp || /★/.test(L(x.a))) || o[0] };
  // A real player gets to know people; tips only come from people who know you.
  const strangers = Object.keys(M.NPCS).filter(
      id =>
        !M.NPCS[id].police &&
        M.present(id) &&
        !M.S.npc[id].met &&
        M.S.seen.includes(M.locOf(id)) &&
        !M.LOCS[M.locOf(id)].home
    ),
    stranger = strangers[Math.floor(r() * strangers.length)];
  if (stranger && r() < 0.2)
    return { loc: M.locOf(stranger), pick: o => o.find(x => x.person === stranger && /^Talk to/.test(L(x.a))) || o[0] };
  const loc = ['high', 'station', 'retail', 'pawn', 'arches', 'laundrette', 'ferndale'][Math.floor(r() * 7)];
  return {
    loc,
    pick: (o, r) =>
      (loc === 'pawn' ? o.find(x => /^Sell (everything|the)/.test(L(x.a))) : null) ||
      o.filter(x => !x.person)[Math.floor(r() * o.filter(x => !x.person).length)] ||
      o[0]
  };
};

// A bot that uses the wider systems: crew, tips with money up front, home storage, moving when warned.
tipper.careful = true;
const planner = (M, r) => {
  const S = M.S,
    f = re => o => o.find(x => re.test(L(x.a)));
  if (S.addr >= 4 && S.cash > 500 && !S.debt) {
    const k = Object.keys(M.HOMES).find(k => k !== S.home && M.HOMES[k].offer && S.seen.includes(M.HOMES[k].offer.at));
    if (k) return { loc: M.HOMES[k].offer.at, pick: o => o.find(x => L(x.a) === M.HOMES[k].offer.l) || o[0] };
  }
  [...new Set((S.tipsHeld || []).filter(h => M.present(h.who)).map(h => M.locOf(h.who)))].forEach(l => M.visit(l)); // dropping by costs no time
  const t = (S.opps || []).find(o => o.exp >= S.day && S.seen.includes(o.loc) && (!o.stake || S.cash > o.stake + 150));
  if (t) return { loc: t.loc, pick: o => o.find(x => /★/.test(L(x.a))) || o[0] };
  if (S.goods.length >= 3)
    return {
      loc: S.seen.includes('exchange') && r() < 0.4 ? 'exchange' : 'pawn',
      pick: o => f(/^Sell (everything|the)/)(o) || o[0]
    };
  if (S.supply > 4 && M.homeLoc() && r() < 0.5) return { loc: M.homeLoc(), pick: o => f(/Leave what/)(o) || o[0] };
  const crew = Object.keys(M.NPCS).filter(id => S.npc[id].crew).length,
    rec = ['jaz', 'ricky', 'nadia', 'sully'].find(id => S.npc[id].met && !S.npc[id].crew && M.present(id));
  if (crew < 2 && rec && r() < 0.3)
    return { loc: M.locOf(rec), pick: o => o.find(x => x.person === rec && /join/.test(L(x.a))) || o[0] };
  if (S.cash > 200 && r() < 0.1) return { loc: 'arches', pick: o => o.find(x => /Run a package/.test(L(x.a))) || o[0] };
  const loc = S.seen.filter(l => !M.LOCS[l].home)[
    Math.floor(r() * S.seen.length) % S.seen.filter(l => !M.LOCS[l].home).length
  ];
  return {
    loc,
    pick: (o, r) => {
      const jobs = o.filter(x => !x.person && !/Threaten|Smash/.test(L(x.a)));
      return (jobs.length ? jobs : o)[Math.floor(r() * (jobs.length || o.length))];
    }
  };
};

// A bot that climbs: runs packages, courts Ray, then runs the Arches (roles, corners, visits).
const climber = (M, r) => {
  const S = M.S,
    f = re => o => o.find(x => re.test(L(x.a)));
  if (M.isBoss()) {
    const idle = M.members().find(id => S.npc[id].crew && !Object.values(S.ar.work).includes(id));
    if (idle && r() < 0.5)
      return {
        loc: M.locOf(idle),
        pick: o =>
          o.find(x => x.person === idle && /Put .* on the/.test(L(x.a))) ||
          o.find(x => x.person === idle && /your (lieutenant|money|muscle)/.test(L(x.a))) ||
          o[0]
      };
    return {
      loc: r() < 0.5 ? 'arches' : 'ferndale',
      pick: (o, r) =>
        o.filter(x => !/Threaten/.test(L(x.a)))[Math.floor(r() * o.filter(x => !/Threaten/.test(L(x.a))).length)] ||
        o[0]
    };
  }
  if (r() < 0.5)
    return {
      loc: 'arches',
      pick: o =>
        f(/Make your move/)(o) && r() < 0.1
          ? f(/Make your move/)(o)
          : f(/Run a package/)(o) || o.find(x => x.person === 'ray' && /Talk|Bung/.test(L(x.a))) || o[0]
    };
  return tipper(M, r);
};
climber.events = { ltOffer: 0, webbDeal: 1, rayRetire: 0, dexOffer: 1, plotWarn: 0 };

function main() {
  lint();
  console.log('Invariants (random play, 6 seeds × 40 days)');
  for (let s = 1; s <= 6; s++) {
    play(anyPlace, s, 40, invariants);
    play(planner, s, 60, invariants);
    play(climber, s, 80, invariants);
    play(anyPlace, s, 40, invariants, { revealAll: true });
  }
  console.log('Old saves: memory sentences become types');
  {
    const g = play(planner, 2, 30).M,
      S = g.S,
      before = {};
    Object.entries(S.npc).forEach(([id, x]) => {
      before[id] = x.mem.map(m => g.memLine(id, m));
      x.mem.forEach(m => {
        const t = g.memText(m);
        delete m.a;
        m.k = t;
        delete m.rep;
        delete m.after;
      });
      const gi = {};
      Object.entries(x.gist || {}).forEach(([s, n]) => {
        const k = s.split('{')[0];
        gi[typeof g.MEMS[k].t === 'string' ? g.MEMS[k].t : k] = n;
      });
      x.gist = gi;
    });
    delete S.memv;
    const old = JSON.parse(JSON.stringify(S)),
      M2 = load();
    M2.loadState(old, null);
    Object.entries(M2.S.npc).forEach(([id, x]) =>
      x.mem.forEach((m, i) => {
        ok(M2.MEMS[m.k], `migration: ${id} memory type ${m.k} unknown`);
        ok(
          M2.memText(m) === g.memText(Object.assign({}, g.S.npc[id].mem[i], { k: g.S.npc[id].mem[i].k })),
          `migration: ${id} memory ${i} words changed`
        );
      })
    );
    ok(M2.S.memv === 2, 'migration: memory version not set');
  }
  console.log('The world runs the same whatever reaches you');
  {
    const world = per => {
      const M = load();
      M.T.news.perNight = per;
      M.loadState({}, null, 9);
      const S = M.S;
      for (let i = 0; i < 50; i++) {
        S.slot = 3;
        M.endDay();
        S.report = null;
        if (S.event) M.chooseEvent(M.EVENTS[S.event].choices.findIndex(c => !c.ok || c.ok(M.S)));
      }
      const npc = {};
      Object.entries(S.npc).forEach(([id, x]) => (npc[id] = [x.t, x.fe, x.r, x.aw, x.fam, x.mem.length]));
      return JSON.stringify({ npc, ar: S.ar, cash: S.cash, day: S.day, dice: { ...S.dice, words: 0 } }); // every system's dice but the words'
    };
    ok(world(0) === world(3) && world(3) === world(20), 'what the player hears changed what happened in the world');
  }
  console.log('The night report values unsold goods as the lines did');
  {
    const M = load();
    M.loadState({}, null, 4);
    M.S.goods = [
      { n: 'Shoplifted goods', v: 31.4, k: 'goods' },
      { n: 'Shoplifted goods', v: 25.8, k: 'goods' }
    ];
    M.S.slot = 3;
    M.endDay();
    const r = M.S.report;
    ok(r.goods === M.S.goods.length, 'report: unsold goods count');
    ok(Math.abs(r.worth - M.S.goods.reduce((a, g) => a + g.v, 0)) < 1e-9, 'report: unsold goods value is their sum');
  }
  console.log('Replay determinism');
  for (let s = 1; s <= 3; s++) {
    const a = JSON.stringify(play(anyPlace, s, 25).M.S),
      b = JSON.stringify(play(anyPlace, s, 25).M.S);
    ok(a === b, `seed ${s}: two runs differ`);
  }
  console.log('Balance bots (40 days, 32 seeds: fewer and one small rule change can swing the result either way)');
  const avg = st => {
    let c = 0,
      ar = 0;
    for (let s = 1; s <= 32; s++) {
      const g = play(st, s, 40);
      c += g.M.S.cash - g.M.S.debt;
      ar += g.arrests;
    }
    return [c / 32, ar / 32];
  };
  const [gc, ga] = avg(grinder),
    [tc, ta] = avg(tipper);
  console.log(
    `  grinder: £${gc.toFixed(0)} net, ${ga.toFixed(1)} arrests   varied+tips: £${tc.toFixed(0)} net, ${ta.toFixed(1)} arrests`
  );
  ok(tc > gc, 'varied play should end better off than grinding');
  // The start is lonely on purpose (backlog 65): no friends, no phone, word only in person. The owner chose a harder
  // game over a cushion, so varied play may end a little down, but never far.
  ok(tc > -25, 'varied play should stay close to solvent');
  console.log('Someone running a racket is not offered for a corner');
  {
    // Audit, ownfirm seed 3 day 36: Ricky ran the supply run, and the corner's own place offered to put him on it
    // (his card didn't). Wherever a corner is offered, the same people are free for it.
    const M = load();
    M.loadState({}, null, 21);
    const S = M.S;
    S.npc.ricky.crew = 1;
    S.npc.ricky.met = 1;
    S.ar.corners.north = 'you';
    S.rk = { supply: { worker: 'ricky' } };
    const corners = M.myCorners();
    const at = corners.length ? M.CORNER_LOC[corners[0]] : null;
    const L = a => M.labelText(a.l);
    ok(at, 'the test needs a corner of yours: ' + JSON.stringify(corners));
    if (at) {
      ok(!M.actsFor(at).some(a => /Put Ricky on/.test(L(a))), "the corner's place shouldn't offer Ricky");
      S.person = 'ricky';
      ok(!M.pacts('ricky').some(a => /Put Ricky on/.test(L(a))), "nor should Ricky's card");
    }
  }

  console.log('Rackets and firms come up in talk, a little at a time');
  {
    // Asking a friend what they've heard: nothing about rackets in the first days; then the idea, then (days later,
    // not the same day) what a firm needs, then where rackets come from; with a dealer's phone, that it's a round.
    // Each line once.
    const M = load();
    M.loadState({}, null, 21);
    const S = M.S;
    M.T.trade.chance = 1;
    Object.assign(S.npc.jaz, { met: true, t: 3, r: 1 }); // a friend by now (nobody knows you at the start)
    for (const l of M.TRADE) M.meets(l.when); // every condition is a real one (throws if not)
    const said = () => {
      const n = S.today.length;
      M.ask('jaz');
      const l = S.today.slice(n).find(x => x.f && x.f.k === 'intel');
      return l ? l.f.said : '';
    };
    const idea = M.TRADE.find(l => l.id === 'idea').says,
      firm = M.TRADE.find(l => l.id === 'firm').says,
      where = M.TRADE.find(l => l.id === 'where').says,
      round = M.TRADE.find(l => l.id === 'round').says;
    ok(said() !== idea, 'nothing about rackets on day one');
    S.day = 6;
    ok(said() === idea, 'by day six, the idea of a racket');
    ok(said() !== firm, 'not the next line the same day');
    S.day = 9;
    ok(said() === firm, 'days later, what a firm needs');
    S.day = 12;
    ok(said() === where, 'then where rackets come from');
    S.line = { c: 10, since: S.day };
    S.day = 15;
    ok(said() === round, 'with a dealer phone, that it is a round waiting to happen');
    S.day = 40;
    const later = [];
    for (let d = 0; d < 10; d++, S.day += 4) later.push(said());
    ok(![idea, firm, where, round].some(t => later.includes(t)), 'each line is said once');
  }

  console.log('Heat in proportion to the crime');
  {
    // A shoplift draws a fraction of what a stolen car does, a failed job less than a good haul of the same, and the
    // hint says so in words at either end.
    const M = load();
    const job = (loc, id) => M.ACTS[loc].map(a => a.def).find(d => d && d.id === id);
    const drawn = (loc, id, win) => {
      M.loadState({}, null, 21);
      const S = M.S,
        j = job(loc, id),
        p = j.p;
      j.p = win ? 1 : 0; // the job comes off, or doesn't
      S.sel = loc;
      const a0 = S.area[loc] || 0;
      M.runJob(j, null);
      j.p = p;
      return (S.area[loc] || 0) - a0;
    };
    const lift = drawn('high', 'lift', true),
      car = drawn('superstore', 'car', true);
    ok(car >= 2.5 * lift, `a stolen car should draw far more than a shoplift: ${car.toFixed(2)} v ${lift.toFixed(2)}`);
    const got = drawn('avenues', 'burgle', true),
      missed = drawn('avenues', 'burgle', false);
    ok(
      missed < got * 0.75,
      `a burglary that came to nothing should draw less: ${missed.toFixed(2)} v ${got.toFixed(2)}`
    );
    M.loadState({}, null, 21);
    const H = (loc, id) => M.hintOf(M.ACTS[loc].find(a => a.def && a.def.id === id)) || '';
    ok(/nobody chases it hard/.test(H('high', 'lift')), 'a shoplift says nobody chases it hard: ' + H('high', 'lift'));
    ok(
      /police take this sort of thing seriously/.test(H('jewellers', 'smash')),
      'a smash and grab says the police care'
    );
  }

  console.log('A lonely start, and getting a phone');
  {
    // New in town: nobody knows you and you've no phone. A phone needs a handset and credit; the handset comes from
    // Bernie, from a stolen phone he clears, or with the dealer's line; running a firm keeps you in phones for good.
    const M = load();
    M.loadState({}, null, 21);
    const S = M.S;
    const met = Object.keys(S.npc).filter(id => S.npc[id].met);
    ok(!met.length, 'nobody should know you at the start: ' + met.join(', '));
    ok(!S.handset && !M.phoneOn(), 'you start without a phone');
    const act = (loc, re) => M.actsFor(loc).find(a => re.test(L(a)));
    S.cash = 200;
    S.sel = 'pawn';
    const buy = act('pawn', /^Buy a phone/);
    ok(buy && buy.ok(S), 'Bernie sells a phone');
    M.takeAction(buy);
    ok(S.handset && !M.phoneOn(), 'a new handset has no credit: ' + S.handset + ' ' + M.phoneOn());
    ok(!act('pawn', /^Buy a phone/), 'no second handset on sale once you have one');
    S.slot = 0;
    S.sel = 'high';
    M.takeAction(act('high', /^Buy phone credit/));
    ok(M.phoneOn() && S.credit === S.day + 7, 'a week of credit: ' + S.credit + ' on day ' + S.day);
    S.slot = 0;
    M.takeAction(act('high', /^Buy phone credit/));
    ok(S.credit === S.day + 14, 'topping up adds to what is left: ' + S.credit);
    // a stolen phone, cleared by Bernie, instead of a bought one
    M.loadState({}, null, 22);
    M.S.cash = 50;
    M.S.goods.push({ n: 'Phone', v: 40, k: 'phone' }, { n: 'Phone', v: 30, k: 'phone' });
    M.S.sel = 'pawn';
    const clear = act('pawn', /stolen phone/);
    ok(clear && clear.ok(M.S), 'Bernie offers to clear a stolen phone you carry');
    M.takeAction(clear);
    ok(
      M.S.handset && M.S.goods.length === 1 && M.S.goods[0].v === 30 && M.S.cash === 50 - M.T.phone.clear,
      'clearing keeps the best phone as yours and charges for it: ' + JSON.stringify(M.S.goods)
    );
    // the dealer's line comes with his phone and a week's credit
    M.loadState({}, null, 23);
    M.S.cash = 400;
    const o = M.OPPS.find(x => x.line);
    M.oppDeal(Object.assign({}, o, { exp: M.S.day + 3 })).run(M.S);
    ok(M.S.line && M.S.handset && M.phoneOn(), "the dealer's line should come with a working phone");
    // the firm's phones always work
    M.loadState({}, null, 24);
    M.S.own = { since: M.S.day };
    ok(M.firmPhone() && M.phoneOn() && !M.S.handset, 'running a firm keeps you in phones: ' + M.phoneOn());
  }
  {
    // Word on the street only from people who know you; without a phone, only from people you were with that day.
    const M = load();
    M.loadState({}, null, 31);
    const S = M.S;
    const heard = [];
    for (let i = 0; i < 40; i++) {
      S.slot = 3;
      M.endDay();
      S.event = null;
      const w = M.wordOnStreet();
      if (w) heard.push([w[0], S.day]);
    }
    const strangers = heard.filter(([who]) => who && !M.canTell(who));
    ok(!strangers.length, 'nobody you do not know should pass you word: ' + JSON.stringify(strangers.slice(0, 3)));
    ok(!M.canTell('Ricky'), 'a stranger cannot tell you anything');
    S.npc.ricky.met = true;
    S.withToday = [];
    ok(!M.canTell('Ricky'), 'without a phone, only someone you were with today');
    S.withToday = ['ricky'];
    ok(M.canTell('Ricky'), 'someone you were with today can');
    S.withToday = [];
    S.handset = 1;
    S.credit = S.day + 5;
    ok(M.canTell('Ricky'), 'with a working phone, anyone who knows you can');
    // The night report says how word reached you: a text from someone you didn't see today, in person if you did.
    const reached = () =>
      M.deliverNews([['Ricky', 'Pike was in the Crown again.', { direct: 1, must: 1, about: null }]])[0][2];
    ok(reached() === 'text', 'word from someone you did not see today comes as a text: ' + reached());
    S.withToday = ['ricky'];
    ok(reached() !== 'text', 'word from someone you saw today is said to your face: ' + reached());
  }

  console.log('A case goes cold, and Webb never knocks without warning');
  {
    // Nothing new for a week: each fact loses weight a night, twice as fast lying low. New evidence stops it.
    const M = load();
    const night = (S, low) => {
      S.low = !!low;
      S.slot = 3;
      M.endDay();
      S.event = null;
      S.report = null;
    };
    M.loadState({}, null, 7);
    let S = M.S;
    S.facts = { hoodie: { w: 3, known: true, day: S.day } };
    night(S);
    ok(S.facts.hoodie.w === 3, 'fresh evidence does not go cold: ' + S.facts.hoodie.w);
    S.facts = { hoodie: { w: 3, known: true, day: S.day - 10 } }; // only what we're watching
    S.npc.sully.met = true; // (so no informant's fact turns up tonight)
    night(S);
    delete S.facts.sully;
    const a = S.facts.hoodie.w;
    night(S, true);
    delete S.facts.sully;
    const b = S.facts.hoodie.w;
    ok(a < 3 && Math.abs(3 - a - (a - b) / 2) < 0.011, `cold, then twice as fast lying low: 3 → ${a} → ${b}`);
    S.facts.caught = { w: 2, known: true, day: S.day }; // something new
    night(S);
    ok(S.facts.hoodie.w === b, 'new evidence keeps the whole case warm: ' + S.facts.hoodie.w);
    S.facts = { hoodie: { w: 0.1, known: true, day: S.day - 30 } };
    night(S);
    ok(!S.facts.hoodie, 'a fact worn to nothing is dropped');
    // An informant only tells something new, and only if they know of you.
    M.loadState({}, null, 9);
    S = M.S;
    S.facts = { hoodie: { w: 3, known: true, day: S.day - 1 } };
    M.T.people = M.T.people || {};
    S.npc.sully.met = true;
    S.npc.sully.t = -2;
    const told = [];
    for (let i = 0; i < 12; i++) {
      night(S);
      told.push(S.facts.sully ? S.facts.sully.w : 0);
    }
    ok(told[told.length - 1] <= 3, 'with nothing new, an informant tells once: ' + told.join());
    M.loadState({}, null, 9);
    S = M.S;
    S.facts = { hoodie: { w: 3, known: true, day: S.day } };
    for (let i = 0; i < 12; i++) {
      S.facts.hoodie.last = S.day;
      night(S);
    }
    ok(!S.facts.sully, 'someone who has never heard of you cannot inform on you');
    // A case strong enough to arrest you: warnings on two nights first, then word Webb is coming, then the knock.
    M.loadState({}, null, 8);
    S = M.S;
    S.facts = { hoodie: { w: 40, known: true, day: S.day } };
    const ks = [];
    for (let i = 0; i < 4; i++) {
      S.facts.hoodie.day = S.day; // kept warm
      S.slot = 3;
      M.endDay();
      const w = S.report.word,
        list = !w.length || Array.isArray(w[0]) ? w : [w];
      ks.push(
        S.report.arrest
          ? 'arrest'
          : list.map(x => x[1] && x[1].k).find(k => k === 'caseClosing' || k === 'webbComing') || '-'
      );
      S.event = null;
      S.report = null;
    }
    ok(
      ks.join() === 'caseClosing,caseClosing,webbComing,arrest',
      'two warnings, word he is coming, the knock: ' + ks.join()
    );
  }

  console.log(
    'Working an officer: a bent one for a price, as far as his nerve goes; an honest one goes in her notebook'
  );
  {
    const M = load();
    const fresh = () => {
      M.loadState({}, null, 3);
      const S = M.S;
      S.cash = 5000;
      S.facts = {
        a: { w: 6, known: true, day: S.day - 5 },
        b: { w: 5, known: true, day: S.day - 1 },
        c: { w: 4, known: true, day: S.day - 3 }
      };
      return S;
    };
    const asks = id => M.pacts(id).filter(a => /^Ask /.test(L(a)) && !(a.hide && a.hide(M.S)));
    let S = fresh();
    ok(!asks('dunn').length, 'nothing to ask an officer you have never paid');
    Object.assign(S.npc.dunn, { met: true, bribed: true, t: 0 });
    ok(asks('dunn').length === 3 && asks('pike').length === 0, 'Dunn has the nerve for all three asks');
    ok(
      asks('dunn').every(a => !a.ok(S)),
      'none while he does not trust you'
    );
    S.npc.dunn.t = 8;
    Object.assign(S.npc.pike, { met: true, bribed: true, t: 8 });
    ok(asks('pike').length === 1, 'Pike only has the nerve to lose one thing');
    M.T.bent.exposeEach = 0;
    M.T.bent.asks.forEach(a => (a.expose = 0));
    asks('pike')[0].run(S);
    ok(!S.facts.b && S.facts.a && S.facts.c, 'losing something takes the newest fact: ' + Object.keys(S.facts));
    asks('dunn')[1].run(S);
    ok(S.facts.a.w === 3 && S.facts.c.w === 2, 'muddying halves every fact');
    S.knock = S.day;
    asks('dunn')[2].run(S);
    ok(!Object.keys(S.facts).length && S.knock == null, 'dropping the case clears it');
    // Caught: he's gone, and what he did is now on your case.
    S = fresh();
    Object.assign(S.npc.dunn, { met: true, bribed: true, t: 8 });
    M.T.bent.asks[0].expose = 1;
    asks('dunn')[0].run(S);
    ok(
      S.facts['bent-dunn'] && S.facts.b && !asks('dunn').length,
      'caught: a serious fact, nothing lost, and he is burned'
    );
    ok(S.npc.dunn.role === 'Suspended from duty', 'suspended');
    // An honest officer: refused, and it goes on your case.
    S = fresh();
    ok(!M.pacts('reid').some(a => /^Offer/.test(L(a)) && !a.hide(S)), 'nothing to offer someone you have not met');
    S.npc.reid.met = true;
    const g = M.strength();
    M.pacts('reid')
      .find(a => /^Offer/.test(L(a)))
      .run(S);
    ok(M.strength() > g && S.facts['offered-reid'], 'offering Reid money is an offence on your case');
  }

  console.log('A crew member the police are onto tells you, and can be paid to lie low');
  {
    const M = load();
    M.loadState({}, null, 3);
    const S = M.S;
    Object.assign(S.npc.jaz, { met: true, crew: 1, t: 6, r: 3, h: 9 });
    S.withToday = ['jaz'];
    const night = () => {
      S.slot = 3;
      M.endDay();
      S.event = null;
      S.withToday = ['jaz'];
      return JSON.stringify(S.report.word);
    };
    ok(/crewHot/.test(night()), 'Jaz says the police are onto her');
    S.npc.jaz.h = 9;
    ok(!/crewHot/.test(night()), 'and only once while it stays high');
    S.cash = 500;
    const low = M.pacts('jaz').find(a => /lie low/.test(L(a)));
    ok(low && low.ok(S), 'you can pay her to lie low');
    const h = S.npc.jaz.h;
    low.run(S);
    ok(!M.crewStatus('jaz').free && M.crewStatus('jaz').doing.k === 'lyingLow', 'lying low: no work from her');
    night();
    ok(S.npc.jaz.h <= h - 3, 'her heat falls faster: ' + h + ' to ' + S.npc.jaz.h);
    ok(!M.pacts('jaz').some(a => /lie low/.test(L(a))), 'not offered again while she is lying low');
  }

  console.log('Kostas turning a stranger away claims nothing you did not do');
  {
    const M = load();
    M.loadState({}, null, 3);
    const S = M.S;
    const cash = S.cash;
    M.talk('kostas');
    const t = S.today.slice(-1).map(l => TX(l))[0] || '';
    ok(
      /doesn't talk to people he doesn't know/.test(t) && !/chips|serves/.test(t) && S.cash === cash,
      'turned away: ' + t
    );
  }

  console.log('Crew expect to work: a week straight and they ask for a day off, and only then hold it against you');
  {
    const M = load();
    M.loadState({}, null, 3);
    const S = M.S;
    Object.assign(S.npc.jaz, { met: true, crew: 1, t: 6, r: 3 });
    S.handset = 1;
    S.credit = S.day + 40;
    const worn = () => S.npc.jaz.mem.filter(m => m.k === 'youre-working-me-into-the').length;
    const said = [];
    const night = work => {
      if (work) S.npc.jaz.jobs.push(S.day);
      S.slot = 3;
      M.endDay();
      said.push(JSON.stringify(S.report.word));
      S.event = null;
      S.report = null;
    };
    for (let i = 0; i < 6; i++) night(true);
    ok(!worn() && !said.some(w => /crewTired/.test(w)), 'six days straight: no complaint, no ask');
    night(true);
    ok(!worn() && /crewTired/.test(said[6]) && M.crewStatus('jaz').tired, 'the seventh: she asks for a day off');
    night(true);
    ok(worn() === 1, 'worked anyway after asking: she holds it against you');
    night(true);
    ok(worn() === 1, 'once for that stretch');
    night(false);
    ok(!M.crewStatus('jaz').tired, 'a day off and it is forgotten');
    ok(
      !said.slice(0, 9).some(w => /Shout if there's work|Here if you need me/.test(w)),
      'no "shout if there\'s work" while working every day'
    );
    // Jaz's own tip, done by Jaz: not counted as work you pushed on her.
    S.npc.jaz.jobs = [];
    S.npc.jaz.used = -1;
    const o = M.OPPS.find(o => !o.game && !o.stake && !o.needs);
    S.seen = Object.keys(M.LOCS);
    S.opps = [{ ...o, exp: S.day + 3, who: 'jaz' }];
    S.sel = o.loc;
    const i = M.actsFor(o.loc).findIndex(a => a.oppK === o.k);
    M.sendCrew('jaz', i);
    ok(S.npc.jaz.used === S.day && !S.npc.jaz.jobs.length, 'her own tip does not count');
  }

  console.log('Crew bring up rackets and firms unasked, a line at a time');
  {
    const heard = crew => {
      const M = load();
      M.loadState({}, null, 3);
      const S = M.S;
      S.day = 8;
      S.handset = 1;
      S.credit = 99;
      if (crew) Object.assign(S.npc.jaz, { met: true, crew: 1, t: 6, r: 3 });
      const got = [];
      for (let i = 0; i < 20; i++) {
        S.slot = 3;
        M.endDay();
        if (crew) S.npc.jaz.jobs = [];
        (S.report.word || []).forEach(w => /racket|firm/i.test(JSON.stringify(w[1])) && got.push([S.day, w[0]]));
        S.event = null;
        S.report = null;
      }
      return got;
    };
    const w = heard(true);
    ok(w.length >= 2 && w.every(x => x[1] === 'Jaz'), 'Jaz brings it up: ' + JSON.stringify(w));
    ok(
      w.every((x, i) => !i || x[0] - w[i - 1][0] >= 3),
      'a line every few days at most'
    );
    ok(!heard(false).length, 'with no crew, nobody volunteers it');
  }

  console.log('A failed repeat gives one reason, not two that clash');
  {
    const M = load();
    M.loadState({}, null, 3);
    const S = M.S;
    S.sel = 'halls';
    S.supply = 5;
    const j = M.ACTS.halls.find(a => a.def).def;
    const fails = new Set();
    for (let i = 0; i < 300; i++) {
      S.supply = 5;
      S.hist = [1, 2, 3].map(() => ({ a: j.id, loc: 'halls', d: S.day, c: null }));
      const n0 = S.today.length;
      M.runJob(j);
      const t = TX(S.today[S.today.length - 1]);
      if (S.today.length > n0 && !/^Sold/.test(t)) fails.add(t);
    }
    const own = typeof j.fail === 'function' ? j.fail(S) : j.fail,
      rep = M.REPEATS.deal.failSay;
    ok(![...fails].some(t => /sold to a lot/.test(t)), 'a success note on a failure');
    ok(
      ![...fails].some(t => t.includes(own) && t.includes(rep)),
      'a failure with two causes: ' + [...fails].join(' | ')
    );
    ok(fails.has(own) && fails.has(rep), 'failures seen: ' + [...fails].join(' | '));
    // the station snatch: "Pike was hanging about… You thought better of it." never gets the repeat reason tacked on
    S.sel = 'station';
    const sn = M.ACTS.station.find(a => a.def && a.def.id === 'snatch').def;
    let both = '';
    for (let i = 0; i < 200; i++) {
      S.hist = [1, 2].map(() => ({ a: sn.id, loc: 'station', d: S.day, c: null }));
      M.runJob(sn);
      const t = TX(S.today[S.today.length - 1]);
      if (/Pike/.test(t) && /since last time/.test(t)) both = t;
    }
    ok(!both, 'snatch failure with two causes: ' + both);
  }

  console.log('Every job says its words filled in, failures too');
  {
    // A failed Arches run used to show "{archesPayer} was not impressed": a fail line was never filled.
    const M = load();
    M.loadState({}, null, 3);
    const S = M.S;
    const raw = [];
    Object.keys(M.ACTS).forEach(loc =>
      M.ACTS[loc].forEach(a => {
        const d = a.def;
        if (!d) return;
        const f = typeof d.fail === 'function' ? d.fail(S) : d.fail;
        const w = typeof d.win === 'function' ? WD(d.win(S, 50)) : '';
        [f, w].forEach(t => t && /[{}]/.test(t) && raw.push(loc + ': ' + t));
      })
    );
    ok(!raw.length, 'unfilled words: ' + raw.join(' | '));
  }

  console.log("Only a friend you've met offers a sofa");
  {
    // Jaz used to put you up when he thought well of you from hearsay, without ever having met you.
    const M = load();
    M.loadState({}, null, 2);
    const S = M.S;
    S.home = null;
    S.npc.jaz.met = false;
    S.npc.jaz.t = 5; // thinks well of you, from what he's heard
    const stranger = M.homelessNight(true, []); // true: you're sleeping out tonight
    ok(stranger !== 'sofa', "a stranger's sofa: " + stranger);
    S.npc.jaz.met = true;
    S.sofaN = 0;
    ok(M.homelessNight(true, []) === 'sofa', 'a friend you know offers his sofa');
  }

  console.log('A beginner is not arrested for being met and keeping quiet');
  {
    // In a playtest the case hit 15 on day 8: Sully informed after one chat, refusing Webb added 3, and Bernie's
    // orders at the retail park alone built a pattern of 9. Each of those is fixed by a rule here.
    const M = load();
    M.loadState({}, null, 6);
    const S = M.S;
    // Sully, met but hardly aware of what you do, has no grounds to inform
    Object.assign(S.npc.sully, { met: true, aw: 1, t: 0, r: 0 });
    for (let i = 0; i < 40; i++) {
      S.facts.x = { w: 1, known: false, day: S.day, last: S.day + i + 1 }; // always something newer to tell
      M.npcDay();
    }
    ok(!S.facts.sully, 'Sully informed with nothing to tell');
    S.npc.sully.aw = 5;
    for (let i = 0; i < 40 && !S.facts.sully; i++) {
      S.facts.x = { w: 1, known: false, day: S.day, last: S.day + i + 1 }; // something newer to tell each time
      M.npcDay();
    }
    ok(S.facts.sully, 'Sully informs once he has heard what you do');
    // keeping quiet with Webb costs nothing; giving him Ray needs something to give
    const e = M.EVENTS.webbDeal;
    const give = e.choices.find(c => c.l === 'Give him Ray');
    ok(!give.ok(S), 'giving Webb Ray with nothing to tell');
    S.flags.kostasLead = S.day;
    ok(give.ok(S), 'giving Webb Ray once you know about the van');
    S.event = 'webbDeal';
    const before = M.strength();
    M.chooseEvent(e.choices.findIndex(c => c.l === 'Say nothing'));
    ok(M.strength() === before, `keeping quiet changed the case: ${before} -> ${M.strength()}`);
  }
  {
    // Linked incidents weigh by how hard the police chase that kind of job, and stop growing
    const M = load();
    M.loadState({}, null, 6);
    const S = M.S;
    const lift = M.ACTS.retail.find(a => a.def && a.def.id === 'lift').def;
    S.sel = 'retail';
    for (let i = 0; i < 12; i++) {
      S.hist = [1, 2, 3].map(() => ({ a: 'lift', loc: 'retail', d: S.day, c: null }));
      M.runJob(lift);
    }
    const p = S.facts['pat-lift-retail'];
    ok(p && p.w <= 1 + M.T.jobs.patternCap, 'a shoplifting pattern weighs ' + (p && p.w));
    ok(
      p && p.t.n === 15,
      'the pattern says how many jobs it links, all of them since the first: ' + (p && JSON.stringify(p.t))
    );
    // a petty job's evidence counts half
    S.facts = {};
    const sure = Object.assign({}, lift, { ev: 5, p: 1 });
    let k;
    for (let i = 0; i < 30 && !k; i++) {
      S.hist = [];
      M.runJob(sure);
      k = lift.facts.find(f => S.facts[f]);
    }
    ok(k && S.facts[k].w === M.FACTS[k].w * M.T.jobs.pettyEvidence, 'petty evidence weighs ' + (k && S.facts[k].w));
  }
  {
    // Bernie's orders: a gap after each delivery, and never the same place twice running
    const M = load();
    M.loadState({}, null, 6);
    const S = M.S;
    S.seen = Object.keys(M.LOCS);
    const ats = [];
    for (let i = 0; i < 8; i++) {
      M.runEffects([['newOrder']], {});
      ats.push(S.order.at);
      S.order.got = true;
      M.runEffects([['deliverOrder']], {});
      ok(!M.meets([['orderDue']]), 'Bernie has another order straight after a delivery');
      S.day += M.T.jobs.orderGap;
      ok(M.meets([['orderDue']]), 'Bernie has no order after the gap');
    }
    ok(
      ats.every((a, i) => !i || a !== ats[i - 1]),
      'orders at the same place twice running: ' + ats.join(' ')
    );
  }

  console.log('A warning tells you what you can do about it');
  {
    // Warned to change your look, you couldn't: you hadn't heard of the description they held. The hostel showed,
    // greyed with no reason, while you had a flat.
    const M = load();
    M.loadState({}, null, 8);
    const S = M.S;
    S.npc.jaz.met = true;
    S.withToday = ['jaz'];
    S.facts = { hoodie: { w: 8, known: false, day: S.day }, retailcctv: { w: 8, known: true, day: S.day } };
    S.cash = 200;
    let said = '';
    for (let i = 0; i < 3 && !said; i++) {
      S.withToday = ['jaz'];
      M.endDay();
      if (S.event) M.chooseEvent(0);
      said = ((S.report && S.report.word) || []).map(w => WD(w[1])).find(t => /nearly got enough/.test(t)) || '';
    }
    ok(/grey hoodie/.test(said) && /solicitor/.test(said), 'the warning: ' + said);
    ok(S.facts.hoodie && S.facts.hoodie.known, 'the description they hold is known once you are warned');
    const look = M.actsFor('flat').find(a => /Change your look/.test(L(a)));
    ok(look && (!look.ok || look.ok(S)), 'you can change your look after the warning: ' + (look && H(look, S)));
    const hostel = M.actsFor('station').find(a => /hostel/.test(L(a)));
    ok(!hostel, 'the hostel is offered while you have a home');
    S.home = null;
    ok(
      M.actsFor('station').some(a => /hostel/.test(L(a))),
      'the hostel is offered once you have no home'
    );
  }

  console.log('Being turned down once costs nothing');
  {
    // Asking a Friendly Jaz to join once, and hearing no, dropped him to Neutral; the no gave a random reason.
    let first = null,
      second = null;
    for (let seed = 1; seed < 80 && (first == null || second == null); seed++) {
      const M = load();
      M.loadState({}, null, seed);
      const S = M.S;
      Object.assign(S.npc.jaz, { met: true, t: 3, r: 0 });
      const r0 = M.regard('jaz');
      M.recruit('jaz');
      if (S.npc.jaz.crew) continue;
      const said1 = TX(S.today[S.today.length - 1]);
      if (first == null) first = { drop: r0 - M.regard('jaz'), said: said1 };
      const r1 = M.regard('jaz');
      S.day += 2;
      M.recruit('jaz');
      if (S.npc.jaz.crew) continue;
      second = { drop: r1 - M.regard('jaz'), said: TX(S.today[S.today.length - 1]) };
    }
    ok(first && first.drop === 0, 'a first no cost goodwill: ' + JSON.stringify(first));
    ok(first && !/something real/.test(first.said), 'a first no: ' + (first && first.said));
    ok(
      second && second.drop > 0 && /push/.test(second.said),
      'asking again within the week: ' + JSON.stringify(second)
    );
  }

  console.log('What you are told matches what has happened');
  {
    const M = load();
    M.loadState({}, null, 4);
    const S = M.S;
    // favours: a one-off is done once; a chore comes round again, and says when
    S.npc.jaz.met = S.npc.bernie.met = true;
    S.npc.jaz.t = S.npc.bernie.t = 4;
    const fav = id => M.pacts(id).find(a => a.l && a.l.k === 'favour');
    M.favour('jaz');
    ok(fav('jaz').hide && fav('jaz').hide(S), "Jaz's mum's furniture is offered again after you've shifted it");
    M.favour('bernie');
    ok(
      !(fav('bernie').ok && fav('bernie').ok(S)) && /won't need that again until/.test(H(fav('bernie'), S)),
      'minding the shop: ' + H(fav('bernie'), S)
    );
    S.day += 7;
    ok(fav('bernie').ok(S), 'Bernie needs the shop minded again a week later');
    // a card says business, not "paid them", for money both ways
    S.npc.bernie.mem.push({
      id: 9001,
      k: 'brings-me-good-stuff',
      kind: 'money',
      d: S.day,
      loc: 'pawn',
      w: 1,
      refs: []
    });
    S.npc.bernie.mem.push({
      id: 9002,
      k: 'brings-me-good-stuff',
      kind: 'money',
      d: S.day,
      loc: 'pawn',
      w: 1,
      refs: []
    });
    ok(
      !/paid them/.test(M.memPattern('bernie')),
      'selling to Bernie twice reads as paying him: ' + M.memPattern('bernie')
    );
    // Bernie's prices in words, not percentages
    const sell = M.actsFor('pawn').find(a => /Sell everything/.test(L(a)));
    S.goods = [{ n: 'Phone', k: 'phone', v: 30 }];
    ok(!/%/.test(H(sell, S).replace(/less \d+% for taking the lot/, '')), 'Bernie quotes percentages: ' + H(sell, S));
    // rent comes out of your cash: the flat says so
    S.goods = [];
    const pay = M.actsFor(M.homeLoc()).find(a => /Pay the landlord/.test(L(a)));
    ok(pay && /rent comes out of your cash/.test(H(pay, S)), 'rent: ' + (pay && H(pay, S)));
  }
  {
    // after an arrest at home, nobody warns you they're asking which door is yours, or that Webb knows your face
    let said = [];
    for (let seed = 1; seed < 40 && !said.length; seed++) {
      const M = load();
      M.loadState({}, null, seed);
      const S = M.S;
      S.npc.sully.met = true;
      S.facts = { hoodie: { w: 14, known: true, day: S.day }, retailcctv: { w: 14, known: true, day: S.day } };
      S.warns = 9;
      S.knock = S.day;
      for (let i = 0; i < 3 && !S.diary?.some(d => d.arrest); i++) {
        M.endDay();
        if (S.event) M.chooseEvent(S.event === 'webbDeal' ? 1 : 0);
      }
      const d = (S.diary || []).find(d => d.arrest);
      if (!d) continue;
      M.endDay();
      said = (S.diary || [])
        .filter(x => x.day >= d.day)
        .flatMap(x => [].concat(...[x.word].map(w => (Array.isArray(w) && Array.isArray(w[0]) ? w : [w]))))
        .filter(Boolean)
        .map(w => WD(w[1]));
      said.push('(arrested)');
    }
    ok(said.length, 'no arrest came');
    ok(
      !said.some(t => /which door|knows your face now/.test(t)),
      'stale after an arrest: ' + said.filter(t => /which door|face/.test(t))
    );
  }
  {
    // linked jobs say how many and since when, counted over the whole stretch
    const M = load();
    M.loadState({}, null, 5);
    const S = M.S;
    S.sel = 'retail';
    const j = M.actsFor('retail').find(a => a.def && a.def.noun).def;
    for (const d of [1, 2, 3, 8, 9]) {
      S.day = d;
      M.runJob(j);
    }
    const f = Object.keys(S.facts).find(k => /^pat-/.test(k));
    const t = f ? WD(S.facts[f].t) : '';
    ok(/linked 5 .* since /.test(t) && !/this week/.test(t), 'linked jobs: ' + t);
  }
  {
    // a story you answered stays in History
    const M = load();
    M.loadState({}, null, 6);
    const S = M.S;
    M.endDay();
    S.event = Object.keys(M.EVENTS || {})[0] || S.event;
    ok(S.event, 'no story to answer');
    if (S.event) {
      M.chooseEvent(0);
      ok(S.diary[0].story && S.diary[0].story.chose, 'the story and your answer are kept in History');
    }
  }

  console.log('Exactly the rent is enough');
  {
    // £119.9999 (from ×0.85 repeat pay) showed as £120, came up short on £120 rent, and left a £0 debt that
    // blocked moving and couldn't be paid off
    for (const c of [120 - 1e-9, 119.6, 120]) {
      const M = load();
      M.loadState({}, null, 3);
      const S = M.S;
      S.day = 14;
      S.cash = c;
      M.endDay();
      ok(S.debt === 0 && S.arrears === 0, `£${c} for £120 rent left a debt of ${S.debt}`);
    }
    const M = load();
    M.loadState({}, null, 3);
    M.S.debt = 1e-9;
    M.wholePounds && M.wholePounds();
    M.S.day = 15;
    M.endDay();
    ok(M.S.debt === 0, 'a fraction of a pound owed from an older save is cleared');
  }

  console.log('Everything that starts, ends');
  {
    // Jaz's "walk Kai home tonight" stayed open the day after, then counted as a let-down a night late
    let M = load();
    M.loadState({}, null, 5);
    let S = M.S;
    S.day = 10;
    S.asks = [{ id: 'jaz', k: 'kai-home', made: 9, due: 10, heard: true }];
    M.endDay();
    ok(!(S.asks || []).some(a => a.k === 'kai-home'), 'a request ends on the night of its last day');
    // Bernie's order waited for ever and blocked new orders
    M = load();
    M.loadState({}, null, 5);
    S = M.S;
    S.day = 10;
    S.order = { item: 'games console', at: 'retail', pay: 120, got: false, until: 12 };
    for (let i = 0; i < 3; i++) M.endDay();
    ok(!S.order, `an order not stolen by its day ends (order: ${JSON.stringify(S.order)})`);
    S.order = { item: 'games console', at: 'retail', pay: 120, got: false };
    M.endDay();
    ok(S.order && S.order.until > S.day, 'an order from an older save gets a last day');
    // after binning the grey hoodie, Webb still put the grey hoodie to you
    M = load();
    M.loadState({}, null, 5);
    S = M.S;
    S.facts.hoodie = { w: 2, known: true, day: 3 };
    M.verbs ? M.verbs.shakeDescription(S) : M.VERBS.shakeDescription(S);
    M.addFact('hoodie');
    ok(
      !/grey hoodie/.test(M.factText('hoodie')),
      `a description after a change of look is the new look: ${M.factText('hoodie')}`
    );
    // "Kai: runs packages for Dex" after Dex had gone
    ok(M.ROLE_AFTER.kai && M.ROLE_AFTER.kai[0] === 'dex', 'Kai has a role for after Dex has gone');
    // "£60 a week, or you stop", with no stop choice
    const tax = Object.values(M.EVENTS)
      .flat()
      .find(e => e && e.id === 'tax');
    ok(
      tax.choices.some(c => /stop/i.test(c.l)),
      'the Arches tax offers stopping'
    );
  }

  console.log('One source for each fact');
  {
    const jobAt = (M, loc, l) => M.ACTS[loc].find(a => M.labelOf(a) === l);
    // the top-up card said "good until" the old credit date: its words were written before the credit was added
    let M = load();
    M.loadState({}, null, 6);
    let S = M.S;
    S.day = 10;
    S.credit = 12;
    S.sel = 'high';
    S.handset = true;
    S.npc.reid.met = false;
    const card = jobAt(M, 'high', 'Lift a top-up card');
    for (let i = 0; i < 30 && S.credit === 12; i++) {
      S.slot = 0;
      S.area = {};
      card.run(S);
    }
    const said = S.today.map(M.lineText).find(t => /good until/.test(t));
    ok(
      said && said.includes(M.dateShort(S.credit - 1)),
      `the top-up says the new credit date: ${said} (credit to ${M.dateShort(S.credit - 1)})`
    );
    // the stash said "Plenty of room" with room for 3, then "No room for the other 5"
    ok(/\d/.test(M.roomWords()) || M.roomWords() === 'Full', `room is said as a number: ${M.roomWords()}`);
    // asking around said "Nobody's heard the police asking about you" when you'd been told what they had
    M = load();
    M.loadState({}, null, 6);
    S = M.S;
    S.facts.hoodie = { w: 2, known: true, day: 3 };
    M.VERBS.askAround(S, 'Ricky: ', "Nobody's heard the police asking about you. Yet.");
    ok(
      !/Nobody's heard the police/.test(M.lineText(S.today.at(-1))),
      'asking around never says the police have nothing when you know they do'
    );
    // paid shifts were "done them a favour twice"
    M.remember('aisha', 'works-my-stall', 1, 'favour', { t: 0.3 });
    M.remember('aisha', 'works-my-stall', 1, 'favour', { t: 0.3 });
    ok(!/favour/.test(M.memPattern('aisha')), `paid work isn't counted as favours: ${M.memPattern('aisha')}`);
    // a 5am Saturday arrest was told as Friday's
    S.day = 5;
    const t = M.arrestText({ seized: 0, items: 0, sol: false, from: 'home', morning: 6 })[0];
    ok(t.includes(M.weekdayOf ? M.weekdayOf(6) : 'on '), `an arrest names the morning it happened: ${t}`);
    // the solicitor's two weeks ran 13 days
    S.day = 5;
    M.VERBS.until(S, 'solicitor', 14);
    ok(S.solicitor - 1 === 19, `two weeks from day 5 runs to day 19 (to day ${S.solicitor - 1})`);
    // a repeat job's hint gave the full price while it paid less
    M = load();
    M.loadState({}, null, 6);
    S = M.S;
    S.sel = 'high';
    const lift = jobAt(M, 'high', 'Shoplift');
    for (let i = 0; i < 4; i++) S.hist.push({ a: lift.id, loc: 'high', d: S.day, c: null });
    const h = M.hintOf(lift, S);
    ok(!/£15–35/.test(h), `a repeat job's hint gives what it pays now: ${h}`);
  }

  console.log('A tip pays what it said');
  {
    const M = load();
    M.loadState({}, null, 6);
    const S = M.S;
    S.npc.ricky.met = true;
    for (let i = 0; i < 12; i++) M.remember('ricky', 'we-met', 2, 'talk', { t: 1 });
    const o = M.OPPS.find(x => x.k === 'locker');
    M.openTip(o);
    const said = M.tipSaid(o),
      open = S.opps.find(x => x.k === 'locker');
    ok(said.includes('£' + open.cash), `Ricky's tip says what it pays: "${said}" pays £${open.cash}`);
  }

  console.log('Tips pay what the job pays; crew value work');
  {
    // a closer friend's tip paid up to 40% more, though the tipper isn't the one paying
    let M = load();
    M.loadState({}, null, 7);
    let S = M.S;
    S.npc.ricky.met = true;
    for (let i = 0; i < 12; i++) M.remember('ricky', 'we-met', 2, 'talk', { t: 1 });
    const o = M.OPPS.find(x => x.k === 'locker');
    M.openTip(o);
    ok(S.opps.find(x => x.k === 'locker').cash === o.cash, 'a tip pays the same however close you are to the tipper');
    // crew only ever remembered the bad side of work
    M = load();
    M.loadState({}, null, 7);
    S = M.S;
    S.npc.ricky.met = true;
    S.npc.ricky.crew = true;
    S.sel = 'high';
    const lift = M.ACTS.high.find(a => M.labelOf(a) === 'Shoplift');
    for (let i = 0; i < 20 && !S.npc.ricky.mem.some(m => m.k === 'gives-me-paid-work'); i++) {
      S.area = {};
      M.runJob(lift.def, 'ricky');
    }
    ok(
      S.npc.ricky.mem.some(m => m.k === 'gives-me-paid-work'),
      'crew remember being given paid work'
    );
    S.npc.ricky.mem = S.npc.ricky.mem.filter(m => m.k !== 'gives-me-paid-work');
    S.npc.ricky.tired = S.day;
    for (let i = 0; i < 10; i++) {
      S.area = {};
      M.runJob(lift.def, 'ricky');
    }
    ok(
      !S.npc.ricky.mem.some(m => m.k === 'gives-me-paid-work'),
      "work doesn't count for you once they've asked for a day off"
    );
  }

  console.log('Crew value work, tapering to the week');
  {
    const M = load();
    M.loadState({}, null, 8);
    const S = M.S;
    S.npc.ricky.crew = true;
    S.npc.ricky.met = true;
    S.day = 20;
    const w = [];
    for (let n = 0; n < 7; n++) {
      S.npc.ricky.jobs = Array.from({ length: n }, (_, i) => 19 - i);
      w.push(M.workWorth('ricky'));
    }
    ok(
      w[0] === 1 && w[6] === 0 && w.every((v, i) => !i || v < w[i - 1]),
      `each day's work this week counts less: ${w.map(v => v.toFixed(2)).join(' ')}`
    );
  }

  console.log('Words read the game');
  {
    let M = load();
    M.loadState({}, null, 9);
    let S = M.S;
    // practice is by sort of crime: "You've done this before" on a job never done
    S.sel = 'high';
    S.skill = { shoplift: 3 };
    const card = M.ACTS.high.find(a => M.labelOf(a) === 'Shoplift');
    ok(/sort of job/.test(M.hintOf(card, S)), `practice words say it's the sort of job: ${M.hintOf(card, S)}`);
    // pronouns from the content, never "they" for someone the game calls he or she
    S.npc.bernie.met = true;
    const ask = M.labelText({ k: 'askHeard', who: 'bernie', met: true });
    ok(!/they've/.test(ask), `asking Bernie: ${ask}`);
    ok(M.pro('nell').they === 'they', 'someone the content never gives a pronoun is "they"');
    // a search where you'd been all day isn't "on your way into" it
    const t = M.lineText({ f: { k: 'searchedClean', cop: 'reid', at: 'high', there: true } });
    ok(/^At /.test(t) && !/too many eyes/.test(t), `a search where you already were: ${t}`);
    const t2 = M.lineText({
      f: { k: 'searched', cop: 'reid', at: 'high', what: { items: 1, deals: 0 }, fake: false, filed: true }
    });
    ok(!/on file now/.test(t2), `already on file isn't news: ${t2}`);
    // the favour's result isn't its own label again
    const h = M.lineText({
      f: { k: 'helped', who: 'jaz', did: "Help Jaz shift his mum's furniture", said: 'Cheers.' }
    });
    ok(!/^Help Jaz/.test(h), `a favour's result: ${h}`);
  }

  console.log('Ollie warns before clearing the lock-up');
  {
    const M = load();
    M.loadState({}, null, 10);
    const S = M.S;
    S.npc.ollie.met = true;
    S.day = 10;
    S.lockup = 12; // paid until day 11
    S.stash = { goods: [{ n: 'a drill', v: 30, k: 'goods' }], supply: 0 };
    const said = [];
    for (let i = 0; i < 12 && S.stash.goods.length; i++) {
      M.endDay();
      said.push(...(S.report.word || []).filter(w => w[0] === 'Ollie').map(w => S.day - 1 + ': ' + M.words(w[1])));
    }
    ok(
      said.some(t => /rent's up/.test(t)) &&
        said.some(t => /Last chance/.test(t)) &&
        said.some(t => /cleared it/.test(t)),
      `Ollie warns twice before clearing: ${said.join(' | ')}`
    );
  }

  console.log('Idle gossip is told once');
  {
    // Jaz, the only person who could reach you early on, used to repeat his one line every few nights.
    const M = load();
    M.loadState({}, null, 4);
    const S = M.S;
    S.npc.jaz.met = true;
    const told = {};
    for (let d = 0; d < 40; d++) {
      S.withToday = ['jaz']; // you saw him today, so he can tell you things tonight
      M.endDay();
      ((S.report && S.report.word) || []).forEach(w => {
        const t = WD(w[1]);
        if (M.GOSSIP.some(g => g[1] === t)) told[t] = (told[t] || 0) + 1;
      });
      if (S.event) M.chooseEvent(0);
      S.cash = 500;
    }
    const twice = Object.keys(told).filter(t => told[t] > 1);
    ok(Object.keys(told).length, 'no gossip heard at all in 40 nights');
    ok(!twice.length, 'gossip told more than once: ' + twice.map(t => t + ' x' + told[t]).join(' | '));
    // and going looking for it, once it's all been heard, says so rather than nothing
    S.sel = 'ferndale';
    const hang = () => {
      S.slot = 0;
      M.takeAction(M.actsFor('ferndale').find(a => M.labelOf(a) === 'Hang about'));
      return TX(S.today[S.today.length - 1]);
    };
    let last = '';
    for (let i = 0; i < 12; i++) last = hang();
    ok(/hadn't heard/.test(last), 'hanging about with nothing new: ' + last);
  }

  console.log('What the police know keeps its titles and initials mid-sentence');
  {
    // "They know this: dS Webb has a personal interest in your case": the first letter was lower-cased blindly.
    const M = load();
    const texts = Object.values(M.FACTS)
      .map(f => f.t)
      .filter(t => typeof t === 'string')
      .concat(['DS Webb has a personal interest in your case', 'CCTV of you at the station']);
    const bad = texts.map(t => M.tell({ k: 'pikeKnows', knows: t })).filter(s => /\b[a-z][A-Z]/.test(s));
    ok(!bad.length, 'broken capitals: ' + bad.join(' | '));
    ok(
      /this: a /.test(M.tell({ k: 'pikeKnows', knows: 'A regular face hanging round the High Street shops' })),
      'an ordinary fact still starts small'
    );
  }

  console.log("Your crew's evidence is on them");
  {
    // Evidence and patterns from a crew job raise that crew member's own heat; they reach your case only if they're
    // lifted and talk (a fact naming them). Your own careless job still goes straight on your case.
    const M = load();
    M.loadState({}, null, 3);
    const S = M.S;
    S.facts = {};
    Object.assign(S.npc.jaz, { met: true, crew: 1, t: 6, r: 3 });
    const j = Object.assign({}, M.ACTS.high[0].def, { ev: 0.8 });
    S.sel = 'high';
    const h0 = S.npc.jaz.h || 0;
    for (let i = 0; i < 30; i++) {
      S.npc.jaz.out = 0;
      S.npc.jaz.h = Math.min(S.npc.jaz.h, 2); // keep them on the street, to see what each job leaves
      M.runJob(j, 'jaz');
    }
    const odd = Object.keys(S.facts).filter(k => !/^named-/.test(k));
    ok(!odd.length, 'crew jobs put nothing on your case but their own naming of you: ' + odd.join(', '));
    S.npc.jaz.h = 0;
    M.runJob(Object.assign({}, j, { ev: 5 }), 'jaz');
    ok(S.npc.jaz.h > h0 || S.npc.jaz.out > S.day, 'a careless crew job raises their heat: ' + S.npc.jaz.h);
    S.facts = {};
    M.runJob(Object.assign({}, j, { ev: 5 }));
    ok(Object.keys(S.facts).length > 0, 'your own careless job goes on your case');
  }

  console.log('An arrest only takes your address if they did not have it');
  {
    // Webb knocking at your own door means he had your address; picked up off the street, they take it.
    const M = load();
    const arrested = f => {
      M.loadState({}, null, 5);
      const S = M.S;
      S.facts = { hoodie: { w: 40, known: false } };
      S.knock = S.day - 1;
      S.addr = 0;
      if (f) f(S);
      S.slot = 3;
      M.endDay();
      return S.report.arrest;
    };
    const home = arrested(),
      rough = arrested(S => (S.home = null));
    ok(
      home && home.from === 'home' && !home.addr,
      'a knock at your door: they already had it: ' + JSON.stringify(home)
    );
    ok(
      rough && rough.from === 'rough' && rough.addr,
      'picked up sleeping rough: they take it: ' + JSON.stringify(rough)
    );
    // Arrested at home, they search the flat: what you keep there is taken and goes on the case. An empty flat: nothing.
    let kept;
    const stash = arrested(S => {
      S.hs = {
        goods: [
          { n: 'Phone', v: 40, k: 'phone' },
          { n: 'Watch', v: 90 }
        ],
        supply: 1
      };
      kept = S;
    });
    ok(
      stash.flat === 3 && !kept.hs.goods.length && !kept.hs.supply && kept.facts.raid,
      'the flat searched: ' + JSON.stringify(stash)
    );
    ok(/searched the flat and took 3 things/.test(M.arrestText(stash).join(' ')), 'and the report says so');
    ok(!home.flat, 'an empty flat: nothing taken, nothing said');
  }

  console.log('A tip lasts as long as its words say');
  {
    // "Tonight" is today only, "tomorrow" a day, "this week" most of a week, "a fortnight" about two weeks.
    const M = load();
    const spans = [
      [/tonight/, 0, 0],
      [/tomorrow/, 1, 1],
      [/this week/, 4, 7],
      [/fortnight/, 10, 14]
    ];
    const wrong = [];
    for (const o of M.OPPS) {
      const days = o.open != null ? o.open : M.T.jobs.tipOpen;
      for (const [re, lo, hi] of spans)
        if (re.test(o.tip) && (days < lo || days > hi)) wrong.push(`${o.k}: says ${re.source}, lasts ${days}`);
    }
    ok(!wrong.length, 'tips whose length contradicts their words: ' + wrong.join('; '));
  }

  console.log('Standing shows in the look of the screen, one step a night');
  {
    // The ladder's tiers, from what you hold: new; known; crew or a corner; a firm or racket; several firms or Ray's.
    // A night moves at most one step, and only up.
    const M = load();
    M.loadState({}, null, 41);
    const S = M.S;
    const night = () => {
      S.slot = 3;
      M.endDay();
      S.event = null;
      S.report = null;
      return S.stage;
    };
    ok(S.stage === 0 && M.stageNow() === 0, 'new in town is the first step: ' + S.stage);
    ['jaz', 'sully', 'bernie', 'maureen'].forEach(id => (S.npc[id].met = true));
    ok(M.stageNow() === 1 && night() === 1, 'people knowing you is the next: ' + S.stage);
    S.npc.jaz.crew = 1;
    M.loadState(JSON.parse(JSON.stringify(S)), null, 41);
    ok(M.stageNow() === 2, 'a crew member is the third: ' + M.stageNow());
    M.S.own = { since: M.S.day };
    M.S.ar.boss = 'you';
    ok(M.stageNow() === 4, "your own firm and Ray's is the top: " + M.stageNow());
    M.S.ar.boss = 'ray';
    ok(M.stageNow() === 3, 'a firm of your own is the fourth: ' + M.stageNow());
    const steps = [];
    for (let i = 0; i < 4; i++) {
      M.S.slot = 3;
      M.endDay();
      M.S.event = null;
      M.S.report = null;
      steps.push(M.S.stage);
    }
    ok(steps.join() === '2,3,3,3', 'one step a night, no further than where you stand: ' + steps.join());
    M.S.own = null;
    M.S.npc.jaz.crew = 0;
    M.S.slot = 3;
    M.endDay();
    ok(M.S.stage === 3, 'losing it again does not take the look back down: ' + M.S.stage);
    ok(M.loyal('jaz') === false || M.S.npc.jaz.met, 'loyalty needs knowing you');
    M.S.npc.jaz.crew = 1;
    ok(M.loyal('jaz'), 'your crew are loyal');
    ok(!M.loyal('webb'), 'police are never loyal to you');
  }

  console.log('Practice: each sort of crime is learnt by doing it');
  {
    // Every crime teaches its own sort, and only that sort: snatching phones does nothing for your shoplifting. The
    // odds move with it (worse than the job's own the first time, better with practice), and the hint says so in words.
    const M = load();
    M.loadState({}, null, 21);
    const S = M.S,
      none = [];
    for (const loc of Object.keys(M.LOCS)) {
      S.sel = loc;
      for (const a of M.ACTS[loc] || []) if (a.job && !a.skill) none.push(loc + ':' + a.id);
    }
    ok(!none.length, 'every job should be practice at some sort of crime: ' + none.join(', '));
    // ...and says what happened when it goes wrong (a job with no words for failing crashed the night's report)
    const mute = [];
    for (const loc of Object.keys(M.LOCS))
      for (const a of M.ACTS[loc] || []) if (a.def && !a.def.fail) mute.push(loc + ':' + a.def.id);
    ok(!mute.length, 'every job should have words for when it fails: ' + mute.join(', '));
    const H = (loc, id) => M.hintOf(M.ACTS[loc].find(a => a.def && a.def.id === id)) || '';
    ok(/never done this/.test(H('high', 'lift')), 'a first shoplift says you have never done it: ' + H('high', 'lift'));
    const lift = M.ACTS.high.find(a => a.def && a.def.id === 'lift').def,
      snatch = M.ACTS.high.find(a => a.def && a.def.id === 'snatch').def;
    S.sel = 'high';
    for (let i = 0; i < 12; i++) {
      S.goods = [];
      M.runJob(snatch, null);
    }
    ok(/never done this/.test(H('high', 'lift')), 'snatching phones should teach nothing about shoplifting');
    ok(!/never done this/.test(H('high', 'snatch')), 'snatching phones should teach snatching: ' + H('high', 'snatch'));
    const rate = n => {
      let won = 0;
      for (let i = 0; i < 400; i++) {
        M.loadState({}, null, 100 + i);
        M.S.sel = 'high';
        M.S.skill = n ? { shoplifting: n } : {};
        M.S.area = {};
        M.runJob(lift, null);
        won += M.S.goods.length;
      }
      return won / 400;
    };
    const green = rate(0),
      old = rate(25);
    ok(
      green < lift.p - 0.04 && old > lift.p + 0.06,
      `practice should move the odds: never done ${green}, practised ${old}, the job's own ${lift.p}`
    );
  }

  console.log('"Make your move" says what is missing');
  {
    // The gate is how much of a name you are to the boss, not how close you are: warm with Shona or not, the hint
    // never says she barely knows you.
    const M = load();
    const h = M.MENU.coup({ k: 'coup', boss: 'shona', known: false, with_: [], against: [] }).h;
    ok(/not enough of a name/.test(h) && !/barely knows/.test(h), 'the hint should say what is missing: ' + h);
  }

  console.log('Texts only claim what happened');
  {
    // Jaz is in your crew and close. "Sorted. Same again tomorrow?" only comes on a night a job of Jaz's came off;
    // "Bit lively tonight, police about" only when the police are thick where Jaz is.
    const M = load();
    M.loadState({}, null, 21);
    const S = M.S;
    S.handset = 1;
    S.credit = S.day + 30;
    Object.assign(S.npc.jaz, { met: true, t: 3, r: 1 }); // a friend by now (nobody knows you at the start)
    S.npc.jaz.crew = 1;
    M.T.character.textChance = 1;
    M.T.character.textCloseness = -99;
    const sent = () => {
      const news = [];
      M.textDay(news);
      return news.filter(n => n[0] === M.short('jaz')).map(n => n[1]);
    };
    const quiet = [];
    for (let i = 0; i < 60; i++) quiet.push(...sent());
    ok(
      quiet.length > 0 && !quiet.some(t => /^Sorted|police about/.test(t)),
      'with nothing done and no police about, no claims: ' + [...new Set(quiet)]
    );
    S.today.push({ f: { k: 'crewRun', by: 'jaz', cash: 50, wary: '' }, c: 'good', id: 999 });
    const busy = [];
    for (let i = 0; i < 60; i++) busy.push(...sent());
    ok(
      busy.some(t => /^Sorted/.test(t)),
      'after a job of theirs came off, "Sorted" can come'
    );
  }

  console.log('Making up for something says what it was');
  {
    // You robbed Maureen's laundrette, then helped her: what she remembers says which hurt the help made up for.
    const M = load();
    M.loadState({}, null, 21);
    const S = M.S;
    S.day = 3;
    M.remember('maureen', 'robbed-my-laundrette', 2, 'threat', { t: -1 });
    S.day = 6;
    M.remember('maureen', 'you-helped-me-out', 2, 'favour', { t: 1.5 }, { a: { did: 'Fixed my broken dryer' } });
    const m = S.npc.maureen.mem.find(x => x.tag === 'amends');
    const t = m && M.memLine('maureen', m);
    ok(t && /after what happened .*: robbed my laundrette/i.test(t), 'the amends should name the hurt: ' + t);
  }

  console.log('Some things once a day');
  {
    // Every action marked once a day: done once, it's greyed with "Done for today", taking it again does nothing,
    // and it's back the next morning. Checked on every such place action and on a favour.
    const M = load();
    M.loadState({}, null, 21);
    const S = M.S,
      L = a => (typeof a.l === 'string' ? a.l : a.l.k);
    let n = 0;
    for (const loc of Object.keys(M.ACTS)) {
      for (const a0 of M.actsFor(loc).filter(a => a.once)) {
        n++;
        S.did = [];
        S.slot = 0;
        S.cash = 500;
        S.loc = S.sel = loc;
        const a = M.actsFor(loc).find(x => x.once === a0.once);
        if (a.ok && !a.ok(S)) continue; // needs something else first (a known description); the rule is the same
        M.takeAction(a);
        const b = M.actsFor(loc).find(x => x.once === a0.once);
        ok(!b.ok(S) && b.hint(S) === 'Done for today', `${loc} ${L(a)}: should be greyed, done for today`);
        S.slot = 0;
        ok(M.takeAction(b) === null, `${loc} ${L(a)}: taking it twice in a day should do nothing`);
      }
    }
    ok(n >= 5, `expected the once-a-day actions to be found, got ${n}`);
  }

  console.log('Warnings say roughly how long the police have had it');
  {
    // A clue first added on day 1 and again on day 3, told on day 17: "for a couple of weeks" (from the last time).
    const M = load();
    M.loadState({}, null, 21);
    const S = M.S;
    S.day = 1;
    M.addFact('hoodie', false);
    S.day = 3;
    M.addFact('hoodie', false);
    S.day = 17;
    const t = M.lineText({ f: { k: 'warnKnows', knows: M.factText('hoodie'), since: M.factSince('hoodie') } });
    ok(/They've had it for a couple of weeks\.$/.test(t), 'the warning should say roughly since when: ' + t);
    S.day = 4;
    ok(M.factSince('hoodie') === 'since yesterday', 'a day later: ' + M.factSince('hoodie'));
  }

  console.log('A fresh cut blurs the description, known or not');
  {
    // The police hold "someone in a grey hoodie" and you don't know. A cut at Kwame's still makes it fit you less
    // (once), and says nothing about the police; knowing, it tells you so. A whole new look removes it.
    const M = load();
    M.loadState({}, null, 21);
    const S = M.S,
      L = a => (typeof a.l === 'string' ? a.l : ''),
      cut = () => {
        S.slot = 0;
        S.did = []; // each cut on a new day (a cut is once a day)
        S.cash = 100;
        S.loc = S.sel = 'barber';
        if (!S.seen.includes('barber')) S.seen.push('barber');
        const n0 = S.today.length;
        M.takeAction(M.actsFor('barber').find(a => /fresh cut/.test(L(a))));
        return S.today
          .slice(n0)
          .map(l => M.lineText(l))
          .join(' ');
      };
    M.addFact('hoodie', false);
    S.npc.webb.fam = 4;
    const said = cut();
    ok(
      S.facts.hoodie && S.facts.hoodie.w === 1 && S.facts.hoodie.cut,
      `a cut should take 1 off the unknown description: ${JSON.stringify(S.facts.hoodie)}`
    );
    ok(!/police|description/i.test(said), `not knowing, the cut shouldn't mention the police: ${said}`);
    ok(Math.abs(S.npc.webb.fam - 4 * M.T.police.cutFace) < 1e-9, 'officers should be less sure of your face');
    cut();
    ok(S.facts.hoodie && S.facts.hoodie.w === 1, 'a second cut does nothing more to the same description');
    M.addFact('hoodie', true);
    delete S.facts.hoodie.cut;
    ok(/description the police have/.test(cut()), 'knowing, the cut tells you the description fits less');
    M.runEffects([['shakeDescription']], {});
    ok(!S.facts.hoodie, 'a whole new look removes the description');
  }

  console.log('A tip, the job and the sale are one line');
  {
    // Jaz tips you, you take the scooter, Bernie buys it the same day. The sale joins the line that got the scooter,
    // and that joined line is still the tip's, so the night report folds the lot into one: "★ Jaz's tip, …: Got the
    // scooter. Bernie took it for £102." Any line that stands in for others keeps their tip.
    const M = load();
    M.loadState({}, null, 21);
    const S = M.S;
    S.today = [];
    const heard = M.log({ k: 'line', t: 'Jaz: “A scooter left running outside the chicken shop.”' }, '');
    Object.assign(heard, { tip: 'scooter', part: 'heard', who: 'jaz', what: 'Take the scooter' });
    const got = M.log({ k: 'line', t: 'Got scooter.' }, 'good');
    Object.assign(got, { tip: 'scooter', part: 'done', who: 'jaz', what: 'Take the scooter' });
    const g = { n: 'scooter', v: 102, k: 'scooter', gotId: got.id, gotDay: S.day };
    S.goods.push(g);
    M.soldLog([g], { k: 'line', t: 'Bernie took it for £102.' }, 'good');
    const out = M.foldTips(S.today);
    ok(
      out.length === 1 && out[0].f.k === 'tipDone',
      `the tip and its sale should be one line, got ${out.length}: ${out.map(l => l.f.k)}`
    );
  }

  console.log('Arrests and the money table');
  {
    // Every night, across the bots: the money table adds up (seized cash and rent you couldn't pay included). Every
    // arrest came the night after word that Webb was coming, never within rearrestAfter days of the last, and its
    // night brings no warning about a case that has just been dealt with.
    const bots = { grinder, tipper, planner, climber, novakBot, ownBot, anyPlace };
    let nights = 0,
      arrests = 0;
    for (const [name, bot] of Object.entries(bots))
      for (const seed of [1, 2, 3]) {
        const M = load(),
          G = Object.create(M);
        let prev = null,
          last = null;
        Object.defineProperty(G, 'endDay', {
          value: () => {
            const pre = { cash: M.S.cash };
            M.endDay();
            const rp = M.S.report,
              at = `${name} seed ${seed} ${M.dateShort(rp.day)}`;
            nights++;
            const sum = rp.start + rp.earned - rp.spent - (rp.repaid || 0) - (rp.seized || 0);
            ok(Math.abs(sum - rp.end) < 0.01, `${at}: the money table doesn't add up (${sum} vs ${rp.end})`);
            const ks = (!rp.word.length || Array.isArray(rp.word[0]) ? rp.word : [rp.word])
              .filter(Boolean)
              .map(w => w[1] && w[1].k);
            if (rp.arrest) {
              arrests++;
              const pk = prev
                ? (!prev.word.length || Array.isArray(prev.word[0]) ? prev.word : [prev.word])
                    .filter(Boolean)
                    .map(w => w[1] && w[1].k)
                : [];
              ok(pk.includes('webbComing'), `${at}: arrested without word the night before that Webb was coming`);
              ok(
                last == null || rp.day - last >= M.T.police.rearrestAfter,
                `${at}: arrested ${rp.day - last} days after the last`
              );
              ok(!ks.includes('webbComing'), `${at}: word that Webb is coming on the night he came`);
              ok(rp.seized === rp.arrest.seized, `${at}: the seized row and the arrest disagree`);
              ok(rp.arrest.items === rp.arrest.goods + rp.arrest.deals, `${at}: items aren't goods plus deals`);
              last = rp.day;
            }
            prev = rp;
          }
        });
        play(bot, seed, 40, null, null, G);
      }
    ok(arrests > 20, `too few arrests to test (${arrests} in ${nights} nights)`);
  }
  {
    // Lying low: police attention fades faster that night, everywhere (it used to set a flag nothing read).
    const M = load();
    M.loadState({}, null, 4);
    const S = M.S;
    S.area = { high: 6, station: 5, ferndale: 1 };
    S.low = true;
    S.slot = 3;
    M.endDay();
    ok(S.area.high === 6 - 1 - M.T.police.lieLowCool && S.area.ferndale === 0, 'lying low: ' + JSON.stringify(S.area));
    S.area = { high: 6 };
    S.slot = 3;
    M.endDay();
    ok(S.area.high === 5, 'not lying low: attention fades by one');
  }
  {
    // The arrest as told: where they found you, what they took, what Webb put to you, what it costs you.
    const M = load();
    const t = M.arrestText({
      seized: 40,
      items: 3,
      goods: 1,
      deals: 2,
      sol: false,
      from: 'rough',
      put: ['A clear picture of you on the retail park CCTV'],
      addr: true,
      lose: 2
    }).join(' ');
    ok(/^Police picked you up in the stairwell at 5am\./.test(t), 'arrest from the street: ' + t);
    ok(
      /seized £40 in cash, 1 item and 2 deals\./.test(t) &&
        /What Webb put to you: A clear picture of you on the retail park CCTV\./.test(t),
      'arrest: what was taken and put: ' + t
    );
    ok(
      /They took your address\./.test(t) && /morning and afternoon/.test(t) && !/Every officer/.test(t),
      'arrest: address and the day lost: ' + t
    );
    const t2 = M.arrestText({ seized: 0, items: 0, sol: true }).join(' ');
    ok(
      /^DS Webb knocked at 5am/.test(t2) &&
        /found nothing on you/.test(t2) &&
        /solicitor/.test(t2) &&
        !/address/.test(t2),
      'an older arrest: ' + t2
    );
    // Money that content moves with 'add cash' counts in the day's table.
    M.loadState({}, null, 4);
    const s0 = M.S.spent;
    M.VERBS.add(M.S, 'cash', -30);
    ok(M.S.spent === s0 + 30, "money taken by a story or job doesn't show in the day's table");
  }
  console.log('Baseline for the foundations port (tests/baseline.js)');
  {
    const [f, w] = require('./baseline.js').check(module.exports);
    w.forEach(m => warn(false, m));
    f.forEach(m => ok(false, m));
  }
  console.log('Commands and replay (tests/commands.js)');
  require('./commands.js')
    .check(module.exports)
    .forEach(m => ok(false, m));
  console.log('Separate dice (tests/dice.js)');
  require('./dice.js')
    .check(module.exports)
    .forEach(m => ok(false, m));
  console.log('The night (tests/night.js)');
  require('./night.js')
    .check(module.exports)
    .forEach(m => ok(false, m));
  console.log('Facts first (tests/facts.js)');
  require('./facts.js')
    .check(module.exports)
    .forEach(m => ok(false, m));
  console.log(fails ? `\n${fails} failure(s), ${warns} warning(s)` : `\nAll passed, ${warns} warning(s)`);
  process.exit(fails ? 1 : 0);
}
// A player who goes after the Novaks once the yard is on the map: gets to know Marek and Ilona, drives for the yard,
// recruits a crew to install, and says yes to every step up. Otherwise plays like the varied player.
const novakBot = Object.assign(
  (M, r) => {
    const S = M.S,
      at = 'haulage';
    if (!S.seen.includes(at) || r() < 0.35) return tipper(M, r);
    const free = ['jaz', 'ricky', 'nadia', 'sully'].find(
      id => !S.npc[id].crew && M.present(id) && S.seen.includes(M.locOf(id))
    );
    if (free && Object.keys(M.NPCS).filter(id => S.npc[id].crew).length < 2 && r() < 0.45)
      return {
        loc: M.locOf(free),
        pick: o =>
          (M.regard(free) >= 3 && o.find(x => x.person === free && /join you/.test(L(x.a)))) ||
          o.find(x => x.person === free && /^Help|^Talk to|^Bung/.test(L(x.a))) ||
          o[0]
      };
    return {
      loc: at,
      pick: o =>
        o.find(x => x.a.id === 'hollinsdrop') ||
        o.find(x => x.a.id === 'vandrive') ||
        o.find(x => x.person === 'marek' && /paperwork|^Talk to/.test(L(x.a)) && r() < 0.6) ||
        o.find(x => x.person === 'ilona' && /audit|^Talk to/.test(L(x.a))) ||
        o[0]
    };
  },
  {
    events: {
      novakJob: 0,
      novakTrust: 0,
      ilonaMove: 0,
      ilonaCoup: 0,
      novakFall: 0,
      marekRetires: 0,
      vinceCorner: 1,
      carWarn: 0
    }
  }
);
// A player who builds their own firm: rents a lock-up, recruits two, makes the contacts rackets grow from,
// founds the firm, then keeps every racket staffed. Otherwise plays like the varied player.
const ownBot = Object.assign(
  (M, r) => {
    const S = M.S,
      crew = Object.keys(M.NPCS).filter(id => S.npc[id].crew && M.present(id));
    if (S.own) {
      const idle =
        M.RACKETS &&
        Object.keys(M.RACKETS).find(
          k => !(S.rk || {})[k] && M.actsFor(M.RACKETS[k].where).some(a => /^Put /.test(L(a)) && (!a.ok || a.ok(S)))
        );
      if (idle && r() < 0.6)
        return { loc: M.RACKETS[idle].where, pick: o => o.find(x => /^Put /.test(L(x.a))) || o[0] };
    }
    if (!(S.lockup > S.day) && S.seen.includes('agents') && S.cash > 150 && r() < 0.5)
      return { loc: 'agents', pick: o => o.find(x => /lock-up/.test(L(x.a))) || o[0] };
    const cands = ['jaz', 'ricky', 'nadia', 'sully'].filter(
        id => !S.npc[id].crew && M.present(id) && S.seen.includes(M.locOf(id))
      ),
      free = cands[Math.floor(r() * cands.length)];
    if (free && crew.length < 3 && r() < 0.6)
      return {
        loc: M.locOf(free),
        pick: o =>
          (M.regard(free) >= 3 && o.find(x => x.person === free && /join you/.test(L(x.a)))) ||
          o.find(x => x.person === free && /^Help|^Talk to|^Bung/.test(L(x.a))) ||
          o[0]
      };
    if (!S.npc.steve.met && S.seen.includes('wholesale') && r() < 0.2)
      return { loc: 'wholesale', pick: o => o.find(x => x.person === 'steve' && /^Talk to/.test(L(x.a))) || o[0] };
    if (S.supply < 3 && (S.rk || {}).round && S.cash > 150 && r() < 0.5)
      return { loc: 'ferndale', pick: o => o.find(x => /Buy a bag/.test(L(x.a))) || o[0] };
    if (S.goods.length >= 3 && (S.rk || {}).fence && S.lockup > S.day)
      return { loc: 'lockup', pick: o => o.find(x => /Stash everything/.test(L(x.a))) || o[0] };
    return tipper(M, r);
  },
  { events: { ownFirm: 0, ownNoticed: 0 } }
);
module.exports = { novakBot, ownBot, load, play, anyPlace, grinder, tipper, planner, climber, rng };
// Run last, once every bot above is defined and exported.
if (require.main === module) main();
