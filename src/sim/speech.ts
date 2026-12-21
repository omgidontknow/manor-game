import type { GameState } from '../types.ts';
// ---------- Speaking from the phrasebank (content/lines.js) ----------
// speak(id, moment, ctx) gives what a person says, in their own register, without any AI. Variety comes from:
//  - their crowd's bank plus their own lines (preferred), chosen by how they feel about you;
//  - not repeating: each person remembers the last lines they said, and the town the last few anyone said;
//  - small additions: an opener, how they address you (warmer as they warm up), a remark about what's true around
//    you right now (who's here, police on the street, the hour, the weekday, what you're carrying);
//  - memories: when something comes back, the line carries what you did and when, in their words.
// Live AI voices (ui/voice.js) can still rewrite a line when switched on; this is what everyone gets by default.
import type { Memory, Npc, NpcId } from '../types.ts';

// Which crowd's way of talking a person has: their own entry says, or it's worked out from who they are.
// Police by their flag; violent people and firm muscle talk like the firm; people behind a counter or running a
// business talk trade; the comfortable talk posh; the kind and the old talk like locals; the cool-headed talk cool;
// anyone else talks like the estate.
import { T } from '../tuning.ts';
import { NPCS } from '../content/people.ts';
import { AROUND, BANK, CROWDS, OWN, TAGS } from '../content/lines.ts';
import { N, byName, keys, short } from '../state.ts';
import { dayAgo, rnd, weekdayOf } from '../core.ts';
import { memText, mood } from '../reveal.ts';
import { BAD } from './memory.ts';
import { locOf } from './people.ts';
import { present } from './arches.ts';

function inferCrowd(id: NpcId) {
  const d: Partial<Npc> = NPCS[id] || {},
    tr = d.tr || [],
    role = (d.role || '').toLowerCase();
  if (d.police) return 'police';
  if (
    tr.includes('kind') ||
    /pensioner|neighbour|pastor|vicar|nan\b|retired|food bank|lived in|deli|cleaner/.test(role)
  )
    return 'local';
  if (
    /head of|lieutenant|runs the .* (firm|crew)|haulage|construction|books|paperwork|daughter|water taxi|fitness/.test(
      role
    )
  )
    return 'cool';
  if (tr.includes('violent') || /enforcer|muscle|heavy|doorman|bouncer|fixer|boss\b/.test(role)) return 'firm';
  if (/councillor|trust-fund|reporter|journalist|heir|owns (?!.*shop)velvet|club|members/.test(role)) return 'posh';
  if (/\b1[0-9],|estate|dealer on|thief|runs packages|runs errands/.test(role)) return 'estate';
  if (
    /runs|owns|shop|stall|trader|yard|garage|fence|caf|takeaway|pawn|barber|agent|driver|buys|sells|fitter|mechanic|tyres|scrap|antiques/.test(
      role
    )
  )
    return 'trade';
  if (tr.includes('cool-headed')) return 'cool';
  return 'estate';
}
const crowdOf = (id: NpcId) => (NPCS[id] && CROWDS.includes(NPCS[id].crowd) && NPCS[id].crowd) || inferCrowd(id);
const CROWD = Object.fromEntries(CROWDS.map(c => [c, keys(NPCS).filter(id => crowdOf(id) === c)]));
function bandOf(S: GameState, id: NpcId) {
  const m = mood(S, id);
  if (m === 'Scared of you') return 'scared';
  if (['Hostile', 'Wary', 'Contemptuous'].includes(m)) return 'cold';
  if (['Warm', 'Friendly', 'Loyal'].includes(m)) return 'warm';
  return 'neutral';
}
// Words that keep their capital after an opener: names, "I", places.
const PROPER_WORD = (w: string) =>
  w === 'I' ||
  /^I'/.test(w) ||
  keys(NPCS).some(id => short(id) === w) ||
  [
    'Mum',
    'Kilnfield',
    'Thamesford',
    'Ferndale',
    'Saltwharf',
    'Chips',
    'Numbers',
    'Business',
    'Inside',
    'Everyone',
    'Everything',
    'Nothing',
    'Three',
    'First',
    'Bring',
    'Whatever',
    'Sit',
    'When',
    'My',
    'Yah'
  ].includes(w);
const capFirst = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
// What you did, as they'd say it to you: "Bought me a pint" -> "you bought me a pint".
function didSaid(m: Memory) {
  const t = memText(m).replace(/\.$/, '');
  return /^You\b/.test(t) ? 'you' + t.slice(3) : 'you ' + t.charAt(0).toLowerCase() + t.slice(1);
}
function addrOf(id: NpcId, band: string) {
  const o = OWN[id] && OWN[id].addr,
    i = band === 'warm' ? 2 : band === 'cold' ? 0 : 1;
  if (o) return o[i];
  const words: Record<string, string[]> = {
    estate: ['mate', 'mate', 'fam'],
    firm: ['', '', ''],
    trade: ['', 'my friend', 'my friend'],
    cool: ['', '', ''],
    posh: ['', '', 'darling'],
    local: ['', 'love', 'love'],
    police: ['', '', '']
  };
  return words[crowdOf(id)][i];
}

// Facts a line may mention, only when they're true now.
function around(S: GameState, id: NpcId) {
  const loc = locOf(S, id) || S.sel,
    here = keys(NPCS).filter(o => o !== id && present(S, o) && locOf(S, o) === loc && N(S, o).met),
    wd = weekdayOf(S.day);
  return {
    other: here.length ? short(here[Math.floor(rnd(S, 'words') * here.length)]) : null,
    heat: (S.area[loc] || 0) >= 6,
    morning: S.slot === 0,
    evening: S.slot >= 2,
    weekend: wd === 'Saturday' || wd === 'Sunday' ? wd : null,
    item: S.goods.length ? `a ${S.goods[0].n.toLowerCase()}`.replace(/^a ([aeiou])/, 'an $1') : null
  };
}

function fillLine(line: string, v: Record<string, string | null | undefined>) {
  return line.replace(/\{(\w+)\}/g, (m, k: string) => {
    const lk = k.charAt(0).toLowerCase() + k.slice(1),
      val = v[lk];
    if (val == null) return m;
    return k === lk ? val : capFirst(val);
  });
}
const fillable = (line: string, v: Record<string, string | null | undefined>) =>
  !/\{\w+\}/.test(fillLine(line, v).replace(/\{addr\}|\{Addr\}/g, ''));
function tidyAddr(s: string, addr: string) {
  if (addr) return s.replace(/\{addr\}/g, addr).replace(/\{Addr\}/g, capFirst(addr));
  return s
    .replace(/,? \{addr\}/g, '')
    .replace(/^\{Addr\}[!,.]? ?/, '')
    .replace(/\{Addr\}/g, '');
}

function speak(S: GameState, id: NpcId, moment: string, ctx?: { first?: boolean; m?: Memory }) {
  ctx = ctx || {};
  const x = N(S, id),
    crowd = crowdOf(id);
  const band = moment === 'talk' ? (ctx.first ? 'first' : bandOf(S, id)) : moment,
    own = (OWN[id] || {})[band] || [],
    bank = (BANK[crowd] || BANK.local)[band] || [];
  const v = {
    when: ctx.m ? dayAgo(S, ctx.m.d) : null,
    did: ctx.m ? didSaid(ctx.m) : null,
    didLower: ctx.m ? didSaid(ctx.m) : null,
    wd: weekdayOf(S.day)
  };
  const pool = own.concat(own, bank).filter(l => fillable(l, v));
  if (!pool.length) return moment === 'talk' ? 'Alright.' : 'Right.';
  // Freshness: skip what this person said lately, then what anyone said lately, if there's anything else.
  const mine = x.lru || [],
    town = S.lru || [];
  let fresh = pool.filter(l => !mine.includes(l) && !town.includes(l));
  if (!fresh.length) fresh = pool.filter(l => !mine.includes(l));
  if (!fresh.length) fresh = pool;
  const core = fresh[Math.floor(rnd(S, 'words') * fresh.length)];
  x.lru = [core].concat(mine).slice(0, T.speech.personMemory);
  S.lru = [core].concat(town).slice(0, T.speech.townMemory);
  const addr = addrOf(id, band),
    tags = TAGS[crowd] || { open: [], close: [] };
  let s = tidyAddr(fillLine(core, v), addr);
  // Small additions, each sometimes, never all at once.
  const soft = band === 'warm' || band === 'neutral' || crowd === 'firm' || crowd === 'police'; // openers and sign-offs don't suit a cold or scared line
  if (moment === 'talk' && band !== 'first' && rnd(S, 'words') < T.speech.aroundChance) {
    const a = around(S, id),
      kinds = Object.keys(AROUND).filter(k => byName(a)[k] && (soft || k === 'other' || k === 'heat'));
    if (kinds.length) {
      const k = kinds[Math.floor(rnd(S, 'words') * kinds.length)],
        l = AROUND[k][Math.floor(rnd(S, 'words') * AROUND[k].length)];
      s += ' ' + fillLine(l, { other: a.other, wd: a.weekend, item: a.item });
    }
  } else if (soft && tags.open.length && rnd(S, 'words') < T.speech.openChance && !/^[A-Z][a-z]+[,!]/.test(s)) {
    const o = tags.open[Math.floor(rnd(S, 'words') * tags.open.length)],
      w = s.split(/[ ,.!?]/)[0];
    s = o + ' ' + (/\.$/.test(o) || PROPER_WORD(w) ? s : s.charAt(0).toLowerCase() + s.slice(1));
  }
  if (soft && tags.close.length && rnd(S, 'words') < T.speech.closeChance && /[.]$/.test(s))
    s = s.replace(/\.$/, '.') + tags.close[Math.floor(rnd(S, 'words') * tags.close.length)];
  if (
    addr &&
    band === 'warm' &&
    !new RegExp('\\b' + addr + '\\b', 'i').test(s) &&
    rnd(S, 'words') < T.speech.addrChance
  )
    s = s.replace(/([.!?])$/, `, ${addr}$1`);
  return s.replace(/ +/g, ' ').trim();
}

// A memory brought back, in the words of the person remembering it.
function recallSaid(S: GameState, id: NpcId, m: Memory) {
  const k = m.src ? 'heard' : BAD.includes(m.kind) || m.tag === 'betrayal' || m.sgn! < 0 ? 'bad' : 'good';
  return speak(S, id, k, { m });
}
export {
  inferCrowd,
  crowdOf,
  CROWD,
  bandOf,
  PROPER_WORD,
  capFirst,
  didSaid,
  addrOf,
  around,
  fillLine,
  fillable,
  tidyAddr,
  speak,
  recallSaid
};
