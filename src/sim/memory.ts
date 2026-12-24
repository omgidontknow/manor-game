import type { GameState } from '../types.ts';
// ---------- Episodic memory ----------
// Each NPC keeps every significant incident as a structured entry. Nothing here is stored as a sentence:
//   {id, k: memory type (content/memories.js), a: details, kind, d: day, loc, w: weight,
//    wit: [who saw it], src: who told them (hearsay),
//    rep: how many times this has now happened, after: {k,a,d} the kindness this betrayed,
//    amends: the day of the hurt this made up for, tag: 'betrayal' | 'amends' | 'repeat',
//    refs: [linked earlier entries], soft: forgiven a little, first: their first dealing with you}
// The words are built by memText and memLine in the reveal layer. Small, old entries fade into
// x.gist, a tally by type; weighty ones stay.
import { NPCS, RELS } from '../content/people.ts';
import { MEMS } from '../content/memories.ts';
import { N, keys } from '../state.ts';
import { feel, has, locOf } from './people.ts';
import { present } from './arches.ts';
import type { FirmId, Memory, MemoryArgs, MemoryOpts, NpcFeel, NpcId, NpcState } from '../types.ts';

const GOOD = ['money', 'favour', 'work', 'crew'],
  BAD = ['threat', 'harm'];
// Set only while one of the player's own actions runs. A memory made then happened where you are, in front of whoever's
// there. Memories made overnight or by the world (a succession, news, a story) have no place and no witnesses.
let ACTING = 0;
// Test hook: the audit (tests/audit.js) listens for memories as they're made. Never set in the game.
let AUDIT: ((what: string, info: object) => void) | null = null;
const setAudit = (f: typeof AUDIT) => {
  AUDIT = f;
};
const sig = (k: string, a?: MemoryArgs) => (a ? k + JSON.stringify(a) : k);
function remember(S: GameState, id: NpcId, k: string, w: number, kind: string, d: Partial<NpcFeel>, o?: MemoryOpts) {
  o = o || {};
  const x = N(S, id);
  d = Object.assign({}, d); // a copy: callers and content data must not change
  x.mc = (x.mc || 0) + 1;
  if (!MEMS[k]) throw new Error('Unknown memory type: ' + k);
  // Paid work and joining your crew are their own kinds, whatever the caller calls them: "done them a favour
  // twice" was said of Aisha's paid shifts, and Ricky's count of favours included joining you.
  kind = MEMS[k].kind === 'work' || MEMS[k].kind === 'crew' ? MEMS[k].kind : kind || MEMS[k].kind;
  if (AUDIT) AUDIT('mem', { id, k, day: S.day, acting: ACTING });
  const s = sig(k, o.a),
    prev = x.mem,
    e: Memory = {
      id: x.mc,
      k,
      kind,
      d: S.day,
      loc: o.loc !== undefined ? o.loc : (ACTING && S.sel) || null,
      w,
      refs: []
    };
  // Which of your actions made it: the voice reacting to that action mustn't treat it as history.
  if (ACTING) e.act = ACTING;
  const fx = (d.t || 0) + (d.r || 0);
  if (fx) e.sgn = Math.sign(fx); // whether it left them warmer or colder: how they'll bring it up
  if (o.a) e.a = o.a;
  if (o.src) {
    e.src = o.src;
    e.loc = null;
  }
  const same = prev.filter(m => sig(m.k, m.a) === s),
    week = same.filter(m => S.day - m.d <= 7);
  if (same.length) {
    const last = same[same.length - 1];
    e.rep = same.length + 1 + ((x.gist || {})[s] || 0);
    e.refs.push(last.id);
    e.tag = 'repeat';
    e.wk = week.length;
    if (BAD.includes(kind)) e.w += Math.min(2, week.length * 0.5);
  }
  const bad = BAD.includes(kind) || (d.t || 0) < 0;
  if (bad && !o.src && !o.chain) {
    const good = prev.filter(m => GOOD.includes(m.kind) && !m.src && S.day - m.d <= 10).pop();
    if (good && !prev.some(m => m.tag === 'betrayal' && m.refs.includes(good.id))) {
      e.refs.push(good.id);
      e.tag = 'betrayal';
      e.w += 1;
      e.after = { k: good.k, a: good.a, d: good.d };
      if (d.t) d.t *= 1.3;
    }
  }
  if (GOOD.includes(kind) && !o.src) {
    const hurt = prev.filter(m => BAD.includes(m.kind) && !m.soft && !m.src).pop();
    if (hurt) {
      e.refs.push(hurt.id);
      e.tag = 'amends';
      e.amends = hurt.d;
      e.amendsOf = { k: hurt.k, ...(hurt.a ? { a: hurt.a } : {}) };
      hurt.soft = 1;
      hurt.w = Math.max(1, hurt.w - 1);
    }
  }
  if (!prev.filter(m => !m.src).length && !o.src) e.first = 1;
  if (e.loc && !o.src && !o.chain && kind !== 'talk') {
    const wit = keys(NPCS)
      .filter(p => p !== id && locOf(S, p) === e.loc && present(S, p) && N(S, p).met !== undefined)
      .slice(0, 3);
    if (wit.length) {
      e.wit = wit;
      if (BAD.includes(kind) && has(id, 'proud')) d.t = (d.t || 0) - 1;
    }
  }
  x.mem.push(e);
  feel(S, id, kind, d);
  if (e.wit && BAD.includes(kind) && !o.chain)
    e.wit.forEach(p =>
      remember(
        S,
        p,
        'saw-you-lean-on',
        1,
        'heard',
        { t: has(p, 'scared') || has(p, 'cautious') ? -0.4 : -0.2, fe: 0.3, r: 0.2 },
        { loc: e.loc, chain: 1, a: { who: id } }
      )
    );
  trimMem(x);
}
function trimMem(x: NpcState) {
  const gist = (x.gist = x.gist || {});
  const drop = (m: Memory) => {
    const s = sig(m.k, m.a);
    gist[s] = (gist[s] || 0) + 1;
  };
  x.mem = x.mem.filter((m: Memory) => {
    if (m.w > 0.2) return true;
    drop(m);
    return false;
  });
  while (x.mem.length > 30) {
    const i = x.mem.reduce((b: number, m: Memory, j: number) => (m.w < x.mem[b].w ? j : b), 0);
    drop(x.mem[i]);
    x.mem.splice(i, 1);
  }
}
// Word travels along ties: friends of the person think better or worse of you.
function spread(S: GameState, id: NpcId, good: boolean, deed: string) {
  (RELS[id] || []).forEach(([o, sign]) => {
    const v = good ? sign : -sign;
    remember(S, o, 'heard', 1, 'heard', { t: 0.8 * v }, { src: id, a: { deed, who: id } });
  });
}
const has_mem = (S: GameState, id: NpcId, k: string) =>
  N(S, id).mem.some(m => m.k === k) || Object.keys(N(S, id).gist || {}).some(s => s === k || s.startsWith(k + '{'));
// The entries worth showing: weighty, recent, or turning points.
function memTop(S: GameState, id: NpcId, n: number, skipAct?: number) {
  const x = N(S, id),
    score = (m: Memory) => m.w + (m.tag === 'betrayal' ? 2 : 0) + (m.first ? 1 : 0) - (S.day - m.d) * 0.08;
  return x.mem
    .filter(m => m.k !== 'dealt-with' && !(skipAct && m.act === skipAct))
    .sort((a, b) => score(b) - score(a))
    .slice(0, n)
    .sort((a, b) => a.d - b.d || a.id - b.id);
}
// A tally of what you've done to them, by kind.
function memTally(S: GameState, id: NpcId, skipAct?: number) {
  const x = N(S, id),
    c: Record<string, number> = {};
  x.mem.filter(m => !m.src && !(skipAct && m.act === skipAct)).forEach(m => (c[m.kind] = (c[m.kind] || 0) + 1));
  Object.entries(x.gist || {}).forEach(([s, n]) => {
    const k = s.split('{')[0],
      kind = MEMS[k] && MEMS[k].kind;
    if (kind) c[kind] = (c[kind] || 0) + n;
  });
  return c;
}
// Other modules change these through a setter: an imported binding can't be assigned.
const setACTING = (v: number) => (ACTING = v);
export { GOOD, BAD, ACTING, AUDIT, setAudit, sig, remember, trimMem, spread, has_mem, memTop, memTally, setACTING };
