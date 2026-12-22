// The sheet over the game: the night's report, a story that needs a decision, and what the decision led to.
import { render as draw } from 'preact';
import { S } from '../current.ts';
import { dateLong, money } from '../core.ts';
import { EVENTS } from '../sim/stories.ts';
import { lineText, words } from '../tell.ts';
import { $, wordList } from './dom.ts';
import { dispatch } from './dispatch.ts';
import { render } from './render.tsx';

// What the sheet shows, if anything. Only the screen keeps this: the game itself knows a report or story is waiting.
type View = { k: 'report' } | { k: 'event' } | { k: 'told'; t: string } | null;
let view: View = null;

function Report() {
  const r = S.report;
  if (!r) return null;
  const a = r.arrest;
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
      {a ? (
        <div class="word" style={{ borderColor: 'var(--brick)' }}>
          <small>Arrested</small>
          <p>
            {`DS Webb knocked at 5am. You spent the night in a cell and were released under investigation. They seized ${money(a.seized)} in cash${a.items ? ` and ${a.items} item${a.items > 1 ? 's' : ''}` : ''}. ${a.sol ? 'Your solicitor had you out by breakfast.' : 'You lose tomorrow morning.'} Every officer in Kilnfield knows your face now.`}
          </p>
        </div>
      ) : null}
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
      <h3 style={{ fontSize: '22px' }}>What happened</h3>
      <ul>
        {r.lines.length ? r.lines.map(l => <li class={l.c}>{lineText(l)}</li>) : <li class="empty">Nothing much.</li>}
      </ul>
      <div class="word">
        <small>Word on the street</small>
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
      </div>
      <div class="btns">
        <button class="go" id="closeR" onClick={closeReport}>
          Next
        </button>
      </div>
    </>
  );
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
