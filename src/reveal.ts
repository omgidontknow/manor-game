import type { GameState } from './types.ts';
import { LOCS } from './content/places.ts';
import { NPCS } from './content/people.ts';
import { MEMS } from './content/memories.ts';
import { N, keys, pro, regard, short } from './state.ts';
import { dateShort, dayAgo } from './core.ts';
import { memTally } from './sim/memory.ts';
import { present } from './sim/arches.ts';
import { idOf } from './sim/news.ts';
import { members } from './sim/boss.ts';
import { speak } from './sim/speech.ts';
import type { FirmId, Memory, NewsMeta, NpcId, Said, Words } from './types.ts';

const STREET = [
  'Quiet.',
  'A patrol car has been past a couple of times.',
  'Police about. Shopkeepers are watching people.',
  'Crawling with police.'
];
const streetLevel = (a: number) => (a < 2 ? 0 : a < 4 ? 1 : a < 7 ? 2 : 3);

const famWord = (f: number) =>
  f < 1
    ? "Doesn't know your face"
    : f < 3
      ? 'Has seen you around'
      : f < 6
        ? 'Suspicious of you'
        : 'Watching you closely';

const WARM = ['Alright? Good to see you.', "Here they are. What's happening?", 'Always time for you.'];
const COLD = ['What do you want?', 'Make it quick.', 'Not you again.'];
const SCARED = ["I don't want any trouble.", 'Whatever you want. Just say.', "I didn't say nothing to no one."];

function mood(S: GameState, id: NpcId) {
  const x = N(S, id),
    g = regard(S, id);
  if (!x.met) return (x.aw || 0) >= 5 ? 'Knows who you are' : (x.aw || 0) >= 2 ? 'Heard of you' : "Doesn't know you";
  if (x.fe >= 5 && x.t < 1) return 'Scared of you';
  if (x.r <= -3 && g < 1) return 'Contemptuous';
  if (g >= 6) return x.crew ? 'Loyal' : 'Warm';
  if (g >= 3) return 'Friendly';
  if (g > -3) return 'Neutral';
  if (g > -6) return 'Wary';
  return 'Hostile';
}

// What someone says when you talk to them: the phrasebank (sim/speech.js).
function say(S: GameState, id: NpcId) {
  return speak(S, id, 'talk', { first: !N(S, id).met });
}

const MOODBG = {
  Warm: '#f3d9a4',
  Friendly: '#efe2b8',
  Loyal: '#f3d9a4',
  Neutral: '#d9d6cc',
  "Doesn't know you": '#d9d6cc',
  'Heard of you': '#ddd5c2',
  'Knows who you are': '#e3d2b4',
  Wary: '#d8cfc0',
  Contemptuous: '#e2c6b8',
  Hostile: '#e7a3a0',
  'Scared of you': '#c9d3e6'
};

const commWord = (c: { g: number; fe: number; r: number }) =>
  c.fe >= 4 && c.g < 1
    ? 'Afraid of you'
    : c.g >= 5
      ? 'With you'
      : c.g >= 2
        ? 'Warm to you'
        : c.g > -2
          ? c.r >= 3
            ? 'Respect you'
            : 'Undecided about you'
          : c.g > -5
            ? 'Wary of you'
            : 'Against you';

// No meters: standing reaches the player as things people say about them.
// What people say about you. It joins the night's news and is written to the journal when it reaches you.
function aboutYou(news: Said[], line: [string, Words], o?: NewsMeta) {
  news.push([line[0], line[1], Object.assign({ you: 1, w: 2, about: null }, o)]);
}
const COMM_SHORT: Record<string, string> = {
  'The Arches crew': 'The Arches lot',
  'Ferndale estate': 'People on the estate',
  'The Wharf firm': "Connie's people",
  'Saltwharf locals': 'The old dockers',
  Velvet: 'Velvet',
  'Ashby Green locals': 'People in Ashby',
  'The Novak yard': "Marek's people",
  'Harrowgate locals': 'People in Harrowgate',
  'The Quinlans': 'The Quinlans',
  'Hollins Park locals': 'People in Hollins Park'
};

// ---------- Memories into words ----------
const ago = (n: number) => (n <= 0 ? 'the same day' : n === 1 ? 'a day' : `${n} days`);
const ORD = ['', 'first', 'second', 'third', 'fourth', 'fifth'];
const nth = (n: number) => ORD[n] || `${n}th`;
const lc = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
function memText(m: Pick<Memory, 'k' | 'a'>) {
  const d = MEMS[m.k];
  if (!d) return m.k;
  return typeof d.t === 'function' ? d.t(m.a || {}) : d.t;
}
// How an entry relates to earlier ones, in words.
function memNote(S: GameState, m: Memory) {
  if (m.note) return m.note;
  const n: string[] = [];
  if (m.rep) n.push(m.rep === 2 ? 'the second time' : `the ${nth(m.rep)} time${(m.wk ?? 0) >= 2 ? ' this week' : ''}`);
  if (m.after) n.push(`only ${ago(m.d - m.after.d)} after ${lc(memText(m.after))}`);
  // Making up for a hurt says which one, not only when: "after what happened last Saturday: robbed my laundrette".
  if (m.amends != null)
    n.push(`after what happened ${dayAgo(S, m.amends)}${m.amendsOf ? `: ${lc(memText(m.amendsOf))}` : ''}`);
  return n.join('; ');
}
const dayName = (S: GameState, d: number) => (d === S.day ? 'Today' : d === S.day - 1 ? 'Yesterday' : dateShort(d));
// noDay: the list it goes in already shows the day as a heading.
// noDay: the list shows the day as a heading. 'spoken': when, as the person would say it ("last Monday").
function memLine(S: GameState, id: NpcId, m: Memory, noDay?: boolean | number | 'spoken') {
  const parts: string[] = [];
  if (noDay === 'spoken') parts.push(dayAgo(S, m.d));
  else if (!noDay) parts.push(dayName(S, m.d));
  if (m.loc && LOCS[m.loc]) parts.push(LOCS[m.loc].n);
  let t = parts.length ? `${parts.join(', ')}: ${memText(m)}` : memText(m);
  if (m.src) t += ` (${short(m.src)} told ${pro(id).them})`;
  if (m.wit) {
    const w = m.wit.map(short).join(' and ');
    t += (MEMS[m.k] || {}).pub ? `, in front of ${w}` : `, with ${w} there`;
  }
  const note = memNote(S, m);
  if (note) t += `. ${note.charAt(0).toUpperCase() + note.slice(1)}`;
  if (m.soft) t += '. Partly forgiven';
  return t + '.';
}
// 'money' memories run both ways (he paid you for goods, you paid him to drive), so they're business, not "paid them":
// Bernie's card said you'd paid him twice when he'd bought from you twice
const VERB: Record<string, string> = {
  threat: 'threatened them',
  money: 'done business with them',
  favour: 'done them a favour',
  // paid work isn't a favour (Aisha's paid shifts were "done them a favour twice"), and joining your crew isn't either
  work: 'worked with them'
};
function memPattern(S: GameState, id: NpcId, skipAct?: number) {
  const c = memTally(S, id, skipAct);
  const t = Object.entries(c)
    .filter(([k, n]) => VERB[k] && n > 1)
    .map(([k, n]) => `${VERB[k]} ${n === 2 ? 'twice' : n + ' times'}`);
  return t.length ? `You've ${t.join(', ')}.` : '';
}

// Talk that's still true. Gossip, intel and people's stock lines speak in the present tense, so before one is
// used, everyone it names must still be around, and anyone it names from the Arches crew must still be in it
// (Ray only while he runs it). A line that's no longer true is skipped. Memories are past tense and exempt.
const ARCHES_NAMES: Record<string, NpcId> = {
  Ray: 'ray',
  Dex: 'dex',
  Shona: 'shona',
  Lee: 'lee',
  Taz: 'taz',
  Kai: 'kai'
};
function stillTrue(S: GameState, t: string) {
  if (/\b(was|used to|back on day|gone|left)\b/.test(t)) return true;
  for (const [nm, id] of Object.entries(ARCHES_NAMES)) {
    if (!new RegExp('\\b' + nm + '\\b').test(t)) continue;
    if (!present(S, id)) return false;
    if (id === 'ray' ? S.ar.boss !== 'ray' : !(S.ar.boss === id || members(S).includes(id))) return false;
  }
  for (const id of keys(NPCS)) {
    if (ARCHES_NAMES[NPCS[id].sh ?? ''] || NPCS[id].police) continue;
    const nm = NPCS[id].sh || NPCS[id].n.split(' ')[0];
    if (new RegExp('\\b' + nm + '\\b').test(t) && !present(S, id)) return false;
  }
  return true;
}
const trueTalk = <T>(S: GameState, list: T[]): T[] =>
  list.filter(
    g => stillTrue(S, Array.isArray(g) ? g[1] : g) && (!Array.isArray(g) || !idOf(g[0]) || present(S, idOf(g[0])!))
  );
export {
  STREET,
  streetLevel,
  famWord,
  WARM,
  COLD,
  SCARED,
  mood,
  say,
  MOODBG,
  commWord,
  aboutYou,
  COMM_SHORT,
  ago,
  ORD,
  nth,
  lc,
  memText,
  memNote,
  dayName,
  memLine,
  VERB,
  memPattern,
  ARCHES_NAMES,
  stillTrue,
  trueTalk
};
