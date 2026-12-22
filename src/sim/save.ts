// Loading and upgrading a saved game. Old saves are migrated forward; derived state is rebuilt.
import { newDice } from '../core.ts';
import { FAVOURS, NPCS } from '../content/people.ts';
import { CORNERS } from '../content/world.ts';
import { OPPS } from '../content/tips.ts';
import { MEMS } from '../content/memories.ts';
import { N, byName, keys, short } from '../state.ts';
import { boroOfLoc, fresh, migrate } from '../core.ts';
import { locOf } from './people.ts';
import { tidyCrew } from './arches.ts';
import { setupFirms } from './firm.ts';
import { KF_IDS, targetView } from './city.ts';
import { oppDay } from './tips.ts';
import { migrateRackets } from './own.ts';
import type { GameState } from '../types.ts';

// A saved game this version can load.
const isSave = (x: GameState | null): x is GameState => !!x && [1, 2, 3].includes(x.v);
// Returns the game to play: the save, tidied, or a new game from the seed.
function loadState(d: GameState | null, saved: GameState | null, seed?: number): GameState {
  const ok = isSave;
  if (!ok(d) && !ok(saved) && seed == null) throw new Error('A new game needs a seed');
  // A new game goes through the same tidy-up as a save, so loading it back changes nothing (a replay depends on it).
  const s = migrate(ok(d) ? d : ok(saved) ? saved : fresh(seed!));
  const S = setupFirms(s);
  if (S.seed0 == null) S.seed0 = S.seed;
  // Saves from before each system had its own dice start them from the game's seed.
  if (!S.dice) S.dice = newDice(S.seed0);
  // Attention kept but never read, gone since step 5.
  delete byName(S).att;
  delete byName(S).attB;
  delete byName(S).lastSold; // the words for the last thing sold: sales now record the thing itself
  if (!S.seen) S.seen = KF_IDS.slice();
  if (!S.awInit) {
    S.awInit = 1;
    const rb = S.repB || { kf: S.rep || 0 };
    keys(NPCS).forEach(id => {
      if (NPCS[id].police) return;
      const x = N(S, id);
      x.aw = Math.max(x.aw || 0, Math.min(8, (rb[boroOfLoc(locOf(S, id))] || 0) * 0.4 * (x.met ? 1 : 0.5)));
    });
  }
  if (S.memv !== 2) migrateMemories(S);
  // Fix-ups for saves made before a rule existed. They run once per save (and once as a new game is made, as they
  // always have), never again: run on a current game they can change it, and a reload must change nothing.
  // (Two did: rent started on a corner taken by force, and the dealer's phone came back after an arrest.)
  if (!S.fixups) {
    if (S.toBernie == null && S.npc && S.npc.bernie) {
      const x = S.npc.bernie;
      S.toBernie =
        (x.mem || []).filter(m => m.k === 'brings-me-good-stuff').length +
        ((x.gist || {})['brings-me-good-stuff'] || 0);
    }
    keys(S.npc || {}).forEach(id =>
      (S.npc[id].mem || []).forEach(m => {
        const fv = FAVOURS[id];
        if (m.k === 'you-helped-me-out' && !(m.a && m.a.did) && fv && fv[3])
          m.a = Object.assign({}, m.a, { did: fv[3] });
      })
    );
    // Older saves: a succession memory picked up witnesses from wherever you happened to be. Shona's was really about Dex.
    Object.values(S.npc || {}).forEach(x =>
      (x.mem || []).forEach(m => {
        if (m.k === 'backed-me-when-it-mattered') {
          delete m.wit;
          m.loc = null;
        }
      })
    );
    if (S.npc && S.npc.shona)
      S.npc.shona.mem.forEach(m => {
        if (m.k === 'backed-me-when-it-mattered' && S.npc.shona.mem.some(n => n.k === 'caught-dex-for-me'))
          m.k = 'helped-me-to-the-top';
      });
    // Saves from before the dealer's phone brought customers: if you bought it recently, you get them now.
    {
      const lc = (S.oppLast || {}).corner;
      if (
        lc != null &&
        !S.line &&
        S.npc &&
        S.npc.ricky &&
        S.npc.ricky.mem.some(m => m.k === 'did-business-with-me' && m.d >= lc - 5 && m.d <= lc) &&
        S.day - lc < 10
      )
        S.line = { c: 4, since: lc };
    }
    // Saves from before corner rent was collected: a corner you hold without being lieutenant or boss was rented. Rent starts now.
    if (S.ar && !S.ar.rent && S.ar.boss !== 'you' && !S.ar.lt) {
      const k = Object.keys(CORNERS).find(k => S.ar.corners[k] === 'you');
      if (k) S.ar.rent = { k, due: S.day + 7 };
    }
    if ((S.ar.runs || 0) >= 1) S.flags.archesKnowSaid = 1; // saves from before the Arches told you when work opened up
  }
  S.fixups = 1;
  migrateRackets(S);
  if (S.ar) tidyCrew(S);
  // Older saves tracked tips by 10-day window and didn't tag pending payouts with their tip.
  if (S.oppSeen) {
    S.oppLast = S.oppLast || {};
    Object.keys(S.oppSeen).forEach(key => {
      const [k, b] = key.split('@');
      S.oppLast![k] = Math.max(S.oppLast![k] || 0, Math.min(S.day, (+b + 1) * 10 - 1));
    });
    delete S.oppSeen;
  }
  (S.payouts || []).forEach(p => {
    if (!p.k) {
      const o = OPPS.find(o => o.fund && o.who === p.who && o.fund.back === p.back);
      if (o) p.k = o.k;
    }
  });
  if (!S.opps) {
    S.opps = [];
    oppDay(S, []);
  }
  if (!S.vb || S.vbv !== 2) {
    S.vb = targetView(S);
    S.vbv = 2;
  }
  return S;
}

// Saves from before memory types stored each memory as its sentence. Map them to types; keep any we can't as 'said'.
function migrateMemories(S: GameState) {
  const byText: Record<string, string> = {};
  Object.entries(MEMS).forEach(([k, d]) => {
    if (typeof d.t === 'string') byText[d.t] = k;
  });
  const typed = (t: string) => {
    if (byText[t]) return { k: byText[t] };
    let m = /^Saw you lean on (.+)$/.exec(t);
    const who = (n: string) => keys(NPCS).find(id => short(id) === n);
    if (m && who(m[1])) return { k: 'saw-you-lean-on', a: { who: who(m[1]) } };
    return { k: 'said', a: { text: t } };
  };
  Object.values(S.npc || {}).forEach(x => {
    (x.mem || []).forEach(m => {
      if (MEMS[m.k] && m.k !== 'said') return;
      const r = typed(m.k);
      m.k = r.k;
      if (r.a) m.a = r.a;
    });
    if (x.gist) {
      const g: Record<string, number> = {};
      Object.entries(x.gist).forEach(([t, n]) => {
        const r = MEMS[t] ? { k: t } : typed(t),
          s = r.a ? r.k + JSON.stringify(r.a) : r.k;
        g[s] = (g[s] || 0) + n;
      });
      x.gist = g;
    }
  });
  S.memv = 2;
}
export { loadState, migrateMemories, isSave };
