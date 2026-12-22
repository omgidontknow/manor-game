// ---------- NPC voices: Claude writes what people say. The rules still decide what happens. ----------
import { NPCS } from '../content/people.ts';
import { VOICES } from '../content/voices.ts';
import { N, short } from '../state.ts';
import { S } from '../current.ts';
import { dateLong } from '../core.ts';
import { memLine, memPattern, mood } from '../reveal.ts';
import { memTop } from '../sim/memory.ts';
import { role } from '../sim/arches.ts';
import { foldTips } from '../sim/tips.ts';
import { lineText, saidIn } from '../tell.ts';
import { dispatch } from './dispatch.ts';
import { render } from './render.ts';
import type { LogLine, NpcId } from '../types.ts';

// The host's live text sampler, when the page runs as a claude.ai artifact.
let SAMPLE: ((prompt: string, opts: object) => Promise<{ text?: string } | null>) | null = null;
try {
  window.claude
    ?.use?.('sample')
    ?.then((s: NonNullable<typeof SAMPLE>) => {
      SAMPLE = s;
      if (S) render();
    })
    .catch(() => {});
} catch (e) {}
const esc = (t: unknown) =>
  String(t).replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c as '&']
  );
// The line worth voicing: the first one where someone speaks, else the last.
const toVoice = (lines: LogLine[] | undefined) =>
  lines && lines.length ? lines.find(l => saidIn(l) != null) || lines[lines.length - 1] : undefined;
async function voice(id: NpcId, action: string, lines: LogLine[] | undefined) {
  const entry = toVoice(lines);
  if (!SAMPLE || S.voices !== true || !entry) return; // live AI voices are opt-in; the phrasebank speaks otherwise
  if (entry.sp) id = entry.sp;
  const x = N(S, id),
    d = NPCS[id],
    q = lineText(entry).match(/“([^”]*)”/);
  const now = S.actN,
    mem =
      memTop(S, id, 8, now)
        .map(m => '- ' + memLine(S, id, m, 'spoken'))
        .join('\n') || 'nothing yet';
  const pat = memPattern(S, id, now);
  const prompt = `You write one line of spoken dialogue for a character in "Manor", a grounded crime game set in Thamesford, a fictional London-style city.
Character: ${d.n}, ${role(S, id)}. Traits: ${d.tr.join(', ')}.
${VOICES[id] ? `How they talk: ${VOICES[id].speech}. They would never: ${VOICES[id].never}. What they care about: ${VOICES[id].cares}.` : ''}
${(x.said || []).length ? `Lines they've said to the player before (stay consistent with these, don't repeat them): ${x.said!.map(s => '"' + s.t + '"').join(' ')}` : ''}
How they feel about the player right now: ${mood(S, id)} (trust ${x.t.toFixed(1)}, fear ${x.fe.toFixed(1)}, respect ${x.r.toFixed(1)}, each from -10 to 10).
Today is ${dateLong(S.day)}. What they remember about the player from before this moment, oldest first (what's happening now is described further down; never talk about it as an earlier occasion):
${mem}
${pat}
The player just chose: "${action}". What happened: ${lineText(entry).replace(/“[^”]*”/, '[their line]')}
${q ? `Placeholder line to replace: "${q[1]}". Keep every fact in it exactly: names, places, amounts, and anything about what the police know.` : 'Write what they say in reaction.'}
${entry.cb ? `Open by bringing up this specific memory, the way a real person would: ${entry.cb}\n` : ''}If a past incident is relevant, refer to it specifically, the way a real person brings up a grudge or a kindness, using only the details in the memory line: say where or who saw it only if the line says so, and never invent anyone being there. Mention when it happened only if it matters to what they're saying, and then in the line's own words ("last Monday", "back in March"); never give a day number or a full date. "With X there" only means X was around; don't make it sound done for X's benefit or in front of a crowd. Describe what the player did as the memory line says it, not as something bigger or different (telling someone a secret is not standing up for them in front of people). The speaker is ${d.n}. They are talking to the player, who has no name: address the player as "you" and never call them by any name. Rules: one or two short sentences in their own voice. British, plain words, the way this person would really talk. No slurs. No graphic violence. Do not invent facts, promises, prices or names. Reply with the spoken words only, without quotation marks.`;
  const line = entry.id!,
    who = id;
  dispatch({ type: 'voiceWait', line });
  renderLog();
  let said: string | null = null,
    off = false;
  try {
    const r = await SAMPLE!(prompt, { modelTier: 'quick', cache: false });
    let t = ((r && r.text) || '')
      .trim()
      .replace(/^["“'‘]+|["”'’]+$/g, '')
      .replace(/\s+/g, ' ')
      .slice(0, 260);
    if (t) said = t;
  } catch (err) {
    if (err && (err as { code?: string }).code === 'not_granted') off = true;
  } // kept: live voices still work when switched on
  dispatch({ type: 'voiced', line, who, t: said, off }); // what Claude wrote is a command too, so a replay has it
  renderLog();
}
// What your last action here just did, shown at the top of the panel so you see it without scrolling.
// Where and when your last action was, and the first log line it made.
let lastOut: { loc: string; person: string | null; from: number; day: number } | null = null;
function outcomeHtml() {
  if (!lastOut || lastOut.loc !== S.sel || lastOut.person !== (S.person || null) || lastOut.day !== S.day) return '';
  const lines = foldTips(S.today.filter(x => (x.id || 0) > lastOut!.from));
  if (!lines.length) return '';
  return `<ul class="outcome" id="outcome" aria-live="polite">${lines.map(x => `<li class="${x.c}${x.wait ? ' wait' : ''}${x.v ? ' voiced' : ''}">${esc(lineText(x))}</li>`).join('')}</ul>`;
}
function renderLog() {
  const oc = document.getElementById('outcome');
  if (oc) oc.outerHTML = outcomeHtml();
  const el = document.getElementById('log');
  if (!el || !S) return;
  el.innerHTML =
    foldTips(S.today)
      .map(x => `<li class="${x.c}${x.wait ? ' wait' : ''}${x.v ? ' voiced' : ''}">${esc(lineText(x))}</li>`)
      .join('') || '<li class="empty">Pick a place on the map and get to work.</li>';
}
// Other modules change these through a setter: an imported binding can't be assigned.
const setLastOut = (v: typeof lastOut) => (lastOut = v);
export { SAMPLE, esc, voice, lastOut, outcomeHtml, renderLog, setLastOut };
