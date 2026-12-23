// Player input → command → screen. The rules decide what happens (sim/step.ts); this only shows it.
import { S } from '../current.ts';
import { locOf, pacts } from '../sim/people.ts';
import { setTab } from './tabs.tsx';
import { actsFor } from '../sim/standing.ts';
import { setLastOut, voice } from './voice.ts';
import { showEvent, showReport } from './sheet.tsx';
import { render } from './render.tsx';
import { dispatch } from './dispatch.ts';
import { openSheet } from './psheet.ts';
import { keyOf } from '../offer.ts';
import { labelOf } from '../menu.ts';
import type { StepOut } from '../sim/step.ts';
import type { NpcId, PlaceId } from '../types.ts';

// What follows any command that may have used up the day.
function after(out: StepOut) {
  render();
  if (out.dayEnded) showReport();
  else if (S.event) showEvent(); // some actions open a decision, e.g. setting up your firm
}
// An action on someone's page.
function pact(i: number) {
  const who = S.person!, // a person's page is open
    a = pacts(S, who)[i];
  if (!a) return;
  const out = dispatch({ type: 'ask', who, i, l: keyOf(a.l) });
  if (!out.ok) return;
  noteOut(out.n0);
  voice(who, labelOf(a), out.lines);
  render();
  if (out.dayEnded) showReport();
}
// An action at the place you're at.
function act(i: number) {
  const a = actsFor(S, S.sel)[i];
  if (!a) return;
  const out = dispatch({ type: 'act', i, l: keyOf(a.l) });
  if (!out.ok) return;
  noteOut(out.n0);
  after(out);
}
// Sending a crew member to do an action here.
function send(who: NpcId, i: number) {
  const a = actsFor(S, S.sel)[i];
  if (!a) return;
  const out = dispatch({ type: 'send', who, i, l: keyOf(a.l) });
  if (S.today.length > out.n0) noteOut(out.n0);
  render();
  if (out.dayEnded) showReport();
}
function endTheDay() {
  dispatch({ type: 'endDay' });
  render();
  showReport();
}
// Choosing a place on the map. Anyone there with a tip for you tells you it straight away.
function goTo(id: PlaceId) {
  const out = dispatch({ type: 'go', at: id });
  if (S.today.length > out.n0) noteOut(out.n0);
  render();
  openSheet();
}
// Opening someone's page at the place you're at, or going back to the place (null).
function meet(who: NpcId | null) {
  dispatch({ type: 'meet', who });
  render();
  openSheet();
}
// Remember where the last action's lines start, then bring them into view once the panel is redrawn.
function noteOut(n0: number) {
  setLastOut({ loc: S.sel, person: S.person || null, from: S.actFrom || 0, day: S.day }); // lines are found by id: a sale can fold an earlier line into a new one
  setTimeout(() => {
    const o = document.getElementById('outcome'),
      p = document.getElementById('panel')!,
      top = Math.max(70, p.scrollHeight > p.clientHeight ? p.getBoundingClientRect().top : 0); // the sheet scrolls itself
    if (o && o.getBoundingClientRect().top < top) o.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, 30);
}
// From the crew list: go to where a crew member is and open their page.
function seeCrew(who: NpcId) {
  const at = locOf(S, who);
  if (!at) return;
  if (S.sel !== at) dispatch({ type: 'go', at });
  dispatch({ type: 'meet', who });
  setTab('map');
  render();
  openSheet();
}
export { pact, act, send, endTheDay, goTo, meet, noteOut, seeCrew };
