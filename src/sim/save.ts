// Loading and upgrading a saved game. Old saves are migrated forward; derived state is rebuilt.
import { FAVOURS, NPCS } from '../content/people.ts';
import { CORNERS } from '../content/world.ts';
import { OPPS } from '../content/tips.ts';
import { MEMS } from '../content/memories.ts';
import { N, S, setS, short } from '../state.ts';
import { boroOfLoc, fresh, migrate } from '../core.ts';
import { locOf } from './people.ts';
import { tidyCrew } from './arches.ts';
import { setupFirms } from './firm.ts';
import { KF_IDS, targetView } from './city.ts';
import { oppDay } from './tips.ts';
import { migrateRackets } from './own.ts';
import type { GameState } from '../types.ts';

function loadState(d: GameState | null, saved: GameState | null, seed?: number) {
  const ok = (x: GameState | null): x is GameState => !!x && [1, 2, 3].includes(x.v);
  const s = ok(d) ? migrate(d) : ok(saved) ? migrate(saved) : fresh(seed);
  setS(setupFirms(s));
  if (!S.seen) S.seen = KF_IDS.slice();
  if (!S.awInit) {
    S.awInit = 1;
    const rb = S.repB || { kf: S.rep || 0 };
    Object.keys(NPCS).forEach(id => {
      if (NPCS[id].police) return;
      const x = N(id);
      x.aw = Math.max(x.aw || 0, Math.min(8, (rb[boroOfLoc(locOf(id))] || 0) * 0.4 * (x.met ? 1 : 0.5)));
    });
  }
  if (S.memv !== 2) migrateMemories();
  if (S.toBernie == null && S.npc && S.npc.bernie) {
    const x = S.npc.bernie;
    S.toBernie =
      (x.mem || []).filter(m => m.k === 'brings-me-good-stuff').length + ((x.gist || {})['brings-me-good-stuff'] || 0);
  }
  Object.entries(S.npc || {}).forEach(([id, x]) =>
    (x.mem || []).forEach(m => {
      if (m.k === 'you-helped-me-out' && !(m.a && m.a.did) && FAVOURS[id] && FAVOURS[id][3])
        m.a = Object.assign({}, m.a, { did: FAVOURS[id][3] });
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
  migrateRackets(S);
  if (S.ar) tidyCrew();
  if (S.seed0 == null) S.seed0 = S.seed; // a fixed number for rolls that mustn't use the world's dice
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
    oppDay([]);
  }
  if (!S.vb || S.vbv !== 2) {
    S.vb = targetView();
    S.vbv = 2;
  }
  return S;
}

// Saves from before memory types stored each memory as its sentence. Map them to types; keep any we can't as 'said'.
function migrateMemories() {
  const byText: Record<string, string> = {};
  Object.entries(MEMS).forEach(([k, d]) => {
    if (typeof d.t === 'string') byText[d.t] = k;
  });
  const typed = (t: string) => {
    if (byText[t]) return { k: byText[t] };
    let m = /^Saw you lean on (.+)$/.exec(t);
    const who = (n: string) => Object.keys(NPCS).find(id => short(id) === n);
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
export { loadState, migrateMemories };
