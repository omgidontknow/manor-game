// The sheet over the game: the night's report, a story that needs a decision, and what the decision led to.
import { render as draw } from 'preact';
import { S } from '../current.ts';
import { dateLong, money } from '../core.ts';
import { EVENTS } from '../sim/stories.ts';
import { arrestText, lineText, words } from '../tell.ts';
import { $, wordList } from './dom.ts';
import { dispatch } from './dispatch.ts';
import { render } from './render.tsx';

// What the sheet shows, if anything. Only the screen keeps this: the game itself knows a report or story is waiting.
type View = { k: 'report' } | { k: 'event' } | { k: 'told'; t: string } | null;
let view: View = null;

// The night's report, as cards you swipe or step through with Next: an arrest first, then the money, what happened
// and the word on the street (a card with nothing to say is left out). A story waiting after the report is one more dot.
let at = 0; // the card showing: only the screen keeps this
function Report() {
  const r = S.report;
  if (!r) return null;
  const a = r.arrest;
  const cards = [
    a ? (
      <section class="rcard arrest" aria-label="Arrested">
        <h3>Arrested</h3>
        {arrestText(a).map(t => (
          <p>{t}</p>
        ))}
      </section>
    ) : null,
    <section class="rcard" aria-label="The money">
      <h3>The money</h3>
      <table>
        <tbody>
          <tr>
            <td>Started with</td>
            <td>{money(r.start)}</td>
          </tr>
          <tr>
            <td>Earned</td>
            <td class="good">+{money(r.earned)}</td>
          </tr>
          <tr>
            <td>Spent{r.rent ? ' (including rent ' + money(r.rent) + ')' : ''}</td>
            <td class="bad">−{money(r.spent)}</td>
          </tr>
          {r.seized ? (
            <tr>
              <td>Seized by the police</td>
              <td class="bad">−{money(r.seized)}</td>
            </tr>
          ) : null}
          {r.repaid ? (
            <tr>
              <td>Paid off debt</td>
              <td class="bad">−{money(r.repaid)}</td>
            </tr>
          ) : null}
          <tr>
            <td>Ended with</td>
            <td>{money(r.end)}</td>
          </tr>
          {r.goods ? (
            <tr>
              <td>Unsold goods</td>
              <td>
                {r.goods}
                {r.worth != null ? `, worth about ${money(r.worth)}` : ''}
              </td>
            </tr>
          ) : null}
          {r.debt ? (
            <tr>
              <td>Owed to the landlord</td>
              <td class="bad">{money(r.debt)}</td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </section>,
    r.lines.length ? (
      <section class="rcard" aria-label="What happened">
        <h3>What happened</h3>
        <ul>
          {r.lines.map(l => (
            <li class={l.c}>{lineText(l)}</li>
          ))}
        </ul>
      </section>
    ) : null,
    wordList(r.word).length ? (
      <section class="rcard word" aria-label="Word on the street">
        <h3>Word on the street</h3>
        {wordList(r.word).map(w =>
          w[2] === 'line' ? (
            <p>{words(w[1])}</p>
          ) : (
            <p>
              <b>{w[2] === 'text' ? `Text from ${w[0]}:` : `${w[0]}:`}</b>{' '}
              {w[2] === 'text' ? words(w[1]) : `“${words(w[1])}”`}
              {w[3] ? <span class="tipwhere">★ {w[3]}</span> : null}
            </p>
          )
        )}
      </section>
    ) : null
  ].filter(Boolean);
  const n = cards.length,
    dots = n + (S.event ? 1 : 0);
  at = Math.min(at, n - 1);
  return (
    <>
      <h2 id="rTitle">End of {dateLong(r.day)}</h2>
      <p class="sub">
        {a
          ? 'A bad night.'
          : r.end > r.start
            ? 'A decent day.'
            : r.end < r.start
              ? 'Down on the day.'
              : 'Nothing gained, nothing lost.'}
      </p>
      <div class="rcards" id="rCards" onScroll={seen}>
        {cards}
      </div>
      <div class="btns rfoot">
        <p class="dots" aria-label={`Card ${at + 1} of ${dots}`}>
          {Array.from({ length: dots }, (_, i) => (
            <i class={i === at ? 'on' : i >= n ? 'story' : ''} />
          ))}
        </p>
        <button class="go" id="closeR" onClick={next}>
          Next
        </button>
      </div>
    </>
  );
}
// Next steps to the following card, and past the last one closes the report.
function next() {
  const box = $('rCards'),
    n = box.children.length;
  if (at >= n - 1) return closeReport();
  at++;
  box.scrollTo({
    left: at * box.clientWidth,
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
  });
  show(view);
}
// A swipe moves the dots with it.
function seen(e: Event) {
  const box = e.currentTarget as HTMLElement,
    i = Math.round(box.scrollLeft / Math.max(1, box.clientWidth));
  if (i !== at) {
    at = i;
    show(view);
  }
}
function closeReport() {
  dispatch({ type: 'dismiss' });
  if (S.event) return showEvent();
  closeSheet();
  render();
}

function Story() {
  const id = S.event;
  if (!id) return null;
  const e = EVENTS[id];
  return (
    <>
      <h2 id="rTitle">{typeof e.title === 'function' ? e.title(S) : e.title}</h2>
      <p>{e.text(S)}</p>
      <div class="acts">
        {e.choices.map((c, i) => (
          <button class="act" data-ev={i} disabled={!!c.ok && !c.ok(S)} onClick={() => choose(i)}>
            {c.l}
            {c.h ? <small>{c.h}</small> : null}
          </button>
        ))}
      </div>
    </>
  );
}
function choose(i: number) {
  const r = dispatch({ type: 'choose', i });
  if (!r.ok) return;
  show({ k: 'told', t: words(r.told ?? '') });
  $('closeE').focus();
}

function Told({ t }: { t: string }) {
  return (
    <>
      <h2 id="rTitle">What happened</h2>
      <p>{t}</p>
      <div class="btns">
        <button
          class="go"
          id="closeE"
          onClick={() => {
            closeSheet();
            render();
          }}
        >
          Carry on
        </button>
      </div>
    </>
  );
}

function Sheet({ v }: { v: NonNullable<View> }) {
  return v.k === 'report' ? <Report /> : v.k === 'event' ? <Story /> : <Told t={v.t} />;
}
function show(v: View) {
  // A report or story shows only while the game says it is waiting: once it's gone, so is the sheet.
  if (v && ((v.k === 'report' && !S.report) || (v.k === 'event' && !S.event))) v = null;
  view = v;
  draw(v ? <Sheet v={v} /> : null, $('sheet'));
  $('modal').classList.toggle('open', !!v);
}
function showReport() {
  if (!S.report) return;
  at = 0;
  show({ k: 'report' });
  $('closeR').focus();
}
function showEvent() {
  if (!S.event) return;
  show({ k: 'event' });
}
const closeSheet = () => show(null);
// Redraw what's open (a live voice can arrive while it is).
const redrawSheet = () => view && show(view);
export { showReport, showEvent, closeSheet, redrawSheet };
