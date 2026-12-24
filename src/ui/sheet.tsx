// The sheet over the game: the night's report, a story that needs a decision, and what the decision led to.
import { render as draw } from 'preact';
import { S } from '../current.ts';
import { dateLong, money } from '../core.ts';
import { EVENTS } from '../sim/stories.ts';
import { arrestText, lineText, words } from '../tell.ts';
import { $, wordList } from './dom.ts';
import { dispatch } from './dispatch.ts';
import { T } from '../tuning.ts';
import { NPCS } from '../content/people.ts';
import { N, keys } from '../state.ts';
import { home } from '../sim/home.ts';
import { render } from './render.tsx';
import type { Report as DayReport } from '../types.ts';

// What the sheet shows, if anything. Only the screen keeps this: the game itself knows a report or story is waiting.
type View = { k: 'intro' } | { k: 'report' } | { k: 'event' } | { k: 'told'; t: string } | null;
let view: View = null;

// The night's report, as cards you swipe or step through with Next: an arrest first, then the money, what happened
// and the word on the street (a card with nothing to say is left out). A story waiting after the report is one more dot.
let at = 0; // the card showing: only the screen keeps this
// Whether a search took anything off you today.
const seized = (r: DayReport) =>
  r.lines.some((l: { f?: unknown }) => {
    const f = l.f as { k?: string; what?: { items: number; deals: number } } | undefined;
    return !!f && f.k === 'searched' && !!f.what && f.what.items + f.what.deals > 0;
  });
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
              : seized(r)
                ? // "Nothing gained, nothing lost" was said the day the police took 5 deals off you
                  'The police took what you were carrying.'
                : r.goods
                  ? // night 1 used to say "nothing gained" with £16 of goods in your pockets
                    'No cash in yet, but you’ve goods to sell.'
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
// The intro: who you are, how a day works, what to do first and what to watch for. Shown by itself the first time this
// device opens the game, and again whenever you start a new game or pick How to play from the ⋯ menu. Every claim is how the
// rules work today; the numbers come from the game.
let introAt = 0;
const INTRO_KEY = 'manor-intro';
// Who knows you so far, from the game: at the start, nobody (you're new in town).
function knownAtStart() {
  const who = keys(NPCS)
    .filter(id => N(S, id).met)
    .map(id => NPCS[id].n); // a new game has nobody here (backlog 65); a game begun before then may
  const tail = 'Everyone you meet remembers what you do, and tells other people.';
  return who.length
    ? `${who.length > 1 ? who.slice(0, -1).join(', ') + ' and ' + who[who.length - 1] : who[0]} know${who.length > 1 ? '' : 's'} you. Nobody else round here does yet. ${tail}`
    : `Nobody round here knows you yet. ${tail}`;
}
function Intro() {
  const h = home(S),
    every = T.money.rentEvery,
    cards: [string, string[]][] = [
      [
        'Kilnfield',
        [
          `You're new in Kilnfield. You've got a damp one-bed above a closed-down shop, ${S.cash ? money(S.cash) : 'no money'} to your name, and rent of ${money(h ? h.rent : 120)} due every ${every}th night.`,
          knownAtStart(),
          S.handset
            ? "You've a phone, so people can text you."
            : "You haven't got a phone, so people can only tell you things to your face. Bernie at the pawn shop sells them.",
          'There are no scores. You find out where you stand from what people say and how they treat you.'
        ]
      ],
      [
        'A day',
        [
          'Each day has a morning, an afternoon and an evening, and you can do one thing in each. The dots by End the day show what you have left.',
          "Tap a place on the map to go there: moving is free. Pick what to do from its list. Things you can't do yet are greyed, with the reason.",
          "End the day when you're done. The night report tells you what you made, what happened and what people are saying."
        ]
      ],
      [
        'Getting started',
        [
          `First you need the rent. Shoplift at the retail park or on the High Street, then sell what you get to Bernie at Lyle's Pawn & Gold.`,
          'Talk to people. The ones who come to know you pass on tips, offer work and, in time, might join you.',
          "From there it's up to you: a crew, corners, a firm of your own."
        ]
      ],
      [
        'Watch yourself',
        [
          'Do the same job in the same place and people get warier, and the police start to notice. Spread it around.',
          'Friends will warn you when the police are building a case. Lie low at home to let things cool.',
          'If you are arrested, they take half your cash and everything you carry, and you lose the next morning. A solicitor softens both.'
        ]
      ]
    ],
    n = cards.length;
  introAt = Math.min(introAt, n - 1);
  return (
    <>
      <h2 id="rTitle">Manor</h2>
      <p class="sub">How it works</p>
      <div class="rcards" id="rCards" onScroll={e => (introAt = seenAt(e, introAt))}>
        {cards.map(([t, ps]) => (
          <section class="rcard" aria-label={t}>
            <h3>{t}</h3>
            {ps.map(p => (
              <p>{p}</p>
            ))}
          </section>
        ))}
      </div>
      <div class="btns rfoot">
        <p class="dots" aria-label={`Card ${introAt + 1} of ${n}`}>
          {cards.map((_, i) => (
            <i class={i === introAt ? 'on' : ''} />
          ))}
        </p>
        <button class="go" id="closeI" onClick={nextIntro}>
          {introAt >= n - 1 ? 'Start' : 'Next'}
        </button>
      </div>
    </>
  );
}
function nextIntro() {
  const box = $('rCards');
  if (introAt >= box.children.length - 1) return closeIntro();
  introAt++;
  box.scrollTo({ left: introAt * box.clientWidth, behavior: 'smooth' });
  show(view);
}
function closeIntro() {
  localStorage.setItem(INTRO_KEY, '1');
  if (S.report) return showReport();
  if (S.event) return showEvent();
  closeSheet();
  render();
}
// Where a swipe left the cards.
function seenAt(e: Event, was: number) {
  const box = e.currentTarget as HTMLElement,
    i = Math.round(box.scrollLeft / Math.max(1, box.clientWidth));
  if (i !== was) queueMicrotask(() => show(view));
  return i;
}
function showIntro() {
  introAt = 0;
  show({ k: 'intro' });
  $('closeI').focus();
}
// The first visit on this device, to a game nobody has played yet.
const freshGame = () => S.day === 1 && S.slot === 0 && !S.today.length && !localStorage.getItem(INTRO_KEY);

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
  return v.k === 'intro' ? <Intro /> : v.k === 'report' ? <Report /> : v.k === 'event' ? <Story /> : <Told t={v.t} />;
}
function show(v: View) {
  // A report or story shows only while the game says it is waiting: once it's gone, so is the sheet.
  if (v && ((v.k === 'report' && !S.report) || (v.k === 'event' && !S.event))) v = null;
  view = v;
  draw(v ? <Sheet v={v} /> : null, $('sheet'));
  $('modal').classList.toggle('open', !!v);
  $('sheet').classList.toggle('wet', !!v && v.k === 'report'); // the night's report, on a wet night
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
export { showIntro, freshGame, showReport, showEvent, closeSheet, redrawSheet };
