// The status bar and the cards under the map: what people say, today, history, what's on you, jobs, crew, patch,
// and what the police know.
import { doingText } from '../menu.ts';
import { useState } from 'preact/hooks';
import { T } from '../tuning.ts';
import { LOCS, SLOTS } from '../content/places.ts';
import { NPCS } from '../content/people.ts';
import { CORNERS, FIRMS } from '../content/world.ts';
import { RACKETS } from '../content/rackets.ts';
import { N, isOut, keys, npc, short } from '../state.ts';
import { S } from '../current.ts';
import { dateShort, factText, money } from '../core.ts';
import { mood } from '../reveal.ts';
import { crewStatus, locOf } from '../sim/people.ts';
import { present } from '../sim/arches.ts';
import { seeCrew } from './controller.ts';
import { myCorners } from '../sim/arches.ts';
import { firmIsYours } from '../sim/firm.ts';
import { home, homeLoad } from '../sim/home.ts';
import { controls, firmLabel, firmsYouControl, fit, racketsOpen, rkOf } from '../sim/own.ts';
import { carried } from '../sim/kostas.ts';
import { foldTips } from '../sim/tips.ts';
import { arrestShort, lineText, words } from '../tell.ts';
import { $, wordList } from './dom.ts';
import { render } from './render.tsx';
import { Line, byDay, cap, phoneWhy } from './bits.tsx';
import { firmPhone, phoneOn } from '../sim/phone.ts';
import type { ComponentChildren } from 'preact';
import type { Words } from '../types.ts';

// Your phone in the status bar: when its credit runs out, or that it's dead (once you've got one, or a crew to call).
function Burner() {
  if (firmPhone(S)) return null; // the firm's phones always work: nothing to watch
  const last = (S.credit || 0) - 1,
    crew = keys(NPCS).some(id => N(S, id).crew);
  if (phoneOn(S))
    return last === S.day ? (
      <>
        Credit <b class="warn">runs out tonight</b>
      </>
    ) : (
      <>
        Credit <b>to {dateShort(last)}</b>
      </>
    );
  return S.handset ? <span class="owe">No credit</span> : crew ? <span class="owe">No phone</span> : null;
}
// The quick list of what's on you, from the items count in the status bar. A view only: it shows, it changes nothing.
let carryOpen = false;
function setCarry(on: boolean) {
  carryOpen = on;
  const pop = document.getElementById('carry');
  if (pop) {
    pop.hidden = !on;
    const b = document.getElementById('carryBtn')!.getBoundingClientRect();
    pop.style.top = document.querySelector('.statbar')!.getBoundingClientRect().bottom + 'px';
    pop.style.left = Math.max(12, Math.min(b.left - 8, innerWidth - 12 - Math.min(360, innerWidth - 24))) + 'px';
  }
  render();
}
const toggleCarry = (e: Event) => {
  e.stopPropagation();
  setCarry(!carryOpen);
};
// Closes on a tap anywhere outside it (a drag to select text inside it is fine), and on Escape.
function wireCarry() {
  document.addEventListener('click', e => {
    if (carryOpen && !(e.target as Element).closest('#carry, #carryBtn')) setCarry(false);
  });
  document.addEventListener('keydown', e => {
    if (carryOpen && e.key === 'Escape') {
      setCarry(false);
      document.getElementById('carryBtn')?.focus();
    }
  });
}
function Carry() {
  return (
    <>
      <h3>On you</h3>
      <ul>
        <OnYou />
      </ul>
    </>
  );
}
function StatusLine() {
  const nextRent = Math.ceil(S.day / 7) * 7,
    c = carried(S),
    burner = Burner();
  const segs: ComponentChildren[] = [
    <b>{dateShort(S.day)}</b>,
    <b>{SLOTS[S.slot] || 'Night'}</b>,
    <>
      <b>{money(S.cash)}</b>
      {S.debt ? (
        <>
          {' '}
          <span class="owe">owe {money(S.debt)}</span>
        </>
      ) : null}
    </>,
    // What you're carrying: tap for the list.
    <button
      class="carry"
      id="carryBtn"
      aria-expanded={carryOpen}
      aria-controls="carry"
      title="What's on you"
      onClick={toggleCarry}
    >
      {c.items || !c.deals ? (
        <>
          <b>{c.items}</b> {c.items === 1 ? 'item' : 'items'}
        </>
      ) : null}
      {c.items && c.deals ? ', ' : null}
      {c.deals ? (
        <>
          <b>{c.deals}</b> {c.deals === 1 ? 'deal' : 'deals'}
        </>
      ) : null}
      <span class="caret" aria-hidden="true">
        ▾
      </span>
    </button>,
    <>
      Rent <b>{nextRent === S.day ? 'tonight' : dateShort(nextRent)}</b>
    </>,
    burner
  ];
  return (
    <>
      {segs.map((x, i) =>
        x ? (
          <>
            {i ? (
              <>
                {' '}
                <span class="sep">·</span>{' '}
              </>
            ) : null}
            <span class="seg">{x}</span>
          </>
        ) : null
      )}
    </>
  );
}

// What people say about you: the latest few, older ones on request (not saved: each visit starts short).
const TALK_START = 4;
function Talk() {
  const [shown, setShown] = useState(TALK_START);
  const all = (S.journal || []).slice(0, 30);
  return (
    <>
      {all.length ? (
        byDay(
          all.slice(0, shown),
          j => j.d,
          j => (
            <li>
              <b>{j.w}</b> “{words(j.t)}”
            </li>
          ),
          d => (d === S.day - 1 ? 'Last night' : dateShort(d))
        )
      ) : (
        <li class="empty">Nobody's talking about you yet.</li>
      )}
      {all.length > shown ? (
        <li>
          <button class="more" id="talkMore" onClick={() => setShown(shown + 6)}>
            Show older ({all.length - shown} more)
          </button>
        </li>
      ) : null}
      {shown > TALK_START && all.length > TALK_START ? (
        <li>
          <button
            class="more"
            id="talkLess"
            onClick={() => {
              setShown(TALK_START);
              $('talkabout').scrollIntoView({ block: 'start' });
            }}
          >
            Show only the latest {TALK_START}
          </button>
        </li>
      ) : null}
    </>
  );
}

function Today() {
  const lines = foldTips(S.today);
  return lines.length ? (
    <>
      {lines.map(x => (
        <Line x={x} />
      ))}
    </>
  ) : (
    <li class="empty">Pick a place on the map and get to work.</li>
  );
}

// History shows the last few days; older ones on request. Not saved: it resets to the short list each visit.
// A day you've opened stays open when the screen is redrawn.
const DIARY_START = 5;
function Diary() {
  const [shown, setShown] = useState(DIARY_START);
  const dl = S.diary || [];
  return (
    <>
      {dl.length ? (
        dl.slice(0, shown).map(d => (
          <details class="day" key={d.day}>
            <summary>
              {dateShort(d.day)}: {d.arrest ? arrestShort(d.arrest) + '. ' : ''}
              {d.story ? `${d.story.title}. ` : ''}
              {d.arrest || d.story ? 'Earned' : 'earned'} {money(d.earned)}, spent {money(d.spent)}
              {d.repaid ? `, paid ${money(d.repaid)} off debt` : ''}, ended with {money(d.end)}
              {d.debt ? `, still owing ${money(d.debt)}` : ''}
            </summary>
            <ul>
              {d.lines.length ? (
                d.lines.map(l => <li class={`${l.c}${l.v ? ' voiced' : ''}`}>{lineText(l)}</li>)
              ) : d.story ? null : (
                <li class="empty">Nothing much.</li>
              )}
              {d.story ? (
                <li class="story">
                  <b>{d.story.title}.</b> {d.story.text} You chose: {d.story.chose}. {words(d.story.out)}
                </li>
              ) : null}
              {wordList(d.word).map(w => (
                <li class="who">
                  {w[2] === 'line'
                    ? words(w[1])
                    : w[2] === 'text'
                      ? `Text from ${w[0]}: ${words(w[1])}`
                      : `${w[0]}: “${words(w[1])}”`}
                </li>
              ))}
            </ul>
          </details>
        ))
      ) : (
        <p class="empty">Past days will appear here.</p>
      )}
      {dl.length > shown ? (
        <button class="more" id="diaryMore" onClick={() => setShown(shown + 7)}>
          Show earlier days ({dl.length - shown} more)
        </button>
      ) : null}
      {shown > DIARY_START && dl.length > DIARY_START ? (
        <button
          class="more"
          id="diaryLess"
          onClick={() => {
            setShown(DIARY_START);
            $('diary').scrollIntoView({ block: 'start' });
          }}
        >
          Show only the last {DIARY_START} days
        </button>
      ) : null}
    </>
  );
}

const nItems = (n: number) => `${n} item${n === 1 ? '' : 's'}`,
  nDeals = (n: number) => `${n} deal${n === 1 ? '' : 's'}`;
function OnYou() {
  const rows = [
    S.supply ? <li>{`${S.supply} deal${S.supply > 1 ? 's' : ''} to sell on the estate`}</li> : null,
    ...S.goods.map(g => <li>{`${g.n}, about ${money(g.v)} at full price`}</li>),
    S.order && S.order.got ? <li>{cap(S.order.item)} for Bernie's order</li> : null,
    homeLoad(S) ? <li class="who">At home: {`${nItems(S.hs.goods.length)}, ${nDeals(S.hs.supply)}`}</li> : null,
    !home(S) ? <li class="who">You have nowhere to live. Find somewhere: Sully, Kostas or Grant & Co</li> : null,
    S.stash.goods.length || S.stash.supply ? (
      <li class="who">In your lock-up: {`${nItems(S.stash.goods.length)}, ${nDeals(S.stash.supply)}`}</li>
    ) : null
  ];
  return rows.some(Boolean) ? (
    <>{rows}</>
  ) : (
    <li class="empty">Nothing. Anything you carry can be found in a stop-and-search.</li>
  );
}

function Jobs() {
  const tips = (S.opps || []).filter(o => o.exp >= S.day);
  if (!tips.length && !S.order)
    return (
      <li class="empty">None right now. People pass on tips at the end of the day, and Bernie sometimes has orders.</li>
    );
  return (
    <>
      {tips.map(o => (
        <li>{`★ ${short(o.who)}'s tip: ${o.l.charAt(0).toLowerCase() + o.l.slice(1)} at ${LOCS[o.loc].n}. Until ${dateShort(o.exp)}.`}</li>
      ))}
      {S.order ? (
        <li>
          {`Bernie wants a ${S.order.item} for ${money(S.order.pay)}. ${S.order.got ? 'You have it. Take it to him.' : `Steal it at ${LOCS[S.order.at].n}${S.order.until ? `, by ${dateShort(S.order.until)}` : ''}.`}`}
        </li>
      ) : null}
    </>
  );
}

// The burner's messages, a thread per sender like a real phone: texts (tips with where they are), and the dealer's
// phone as its own thread. Read from History (the last 90 nights), so nothing new is kept. Newest thread first, and
// newest message first inside a thread (owner: the latest is what you open it for); a thread with something from
// last night is marked new. Each thread opens and closes on its own.
const DEALER = new Set(['phoneRang', 'phoneDry', 'phoneSeized']);
type Msg = { d: number; t: Words; note?: string };
function threads() {
  const by = new Map<string, Msg[]>();
  for (const day of S.diary || [])
    for (const w of wordList(day.word)) {
      const dealer = typeof w[1] === 'object' && DEALER.has(w[1].k);
      if (w[2] !== 'text' && !dealer) continue;
      const who = dealer ? "Dealer's phone" : w[0];
      if (!by.has(who)) by.set(who, []);
      by.get(who)!.unshift({ d: day.day, t: w[1], note: w[3] }); // History is newest first: read oldest first
    }
  return [...by.entries()]
    .map(([who, ms]) => ({ who, ms, last: ms[ms.length - 1] }))
    .sort((a, b) => b.last.d - a.last.d);
}
function Texts() {
  const ts = threads(),
    on = phoneOn(S);
  return (
    <>
      {on ? null : <p class="nophone">Texts can't reach you, so people tell you in person instead. {phoneWhy()}.</p>}
      {ts.length ? (
        <ul class="threads">
          {ts.map(th => (
            <li key={th.who}>
              <details class={'thread' + (th.last.d >= S.day - 1 ? ' fresh' : '')}>
                <summary>
                  <span class="tav" aria-hidden="true">
                    {th.who.charAt(0)}
                  </span>
                  <span class="tbody">
                    <b>{th.who}</b>
                    <span class="tlast">{words(th.last.t)}</span>
                  </span>
                  <time>{th.last.d >= S.day - 1 ? 'Last night' : dateShort(th.last.d)}</time>
                </summary>
                <ol class="bubbles">
                  {th.ms
                    .slice()
                    .reverse()
                    .map((m, i, ms) => (
                      <>
                        {i === 0 || ms[i - 1].d !== m.d ? (
                          <li class="bday">{m.d >= S.day - 1 ? 'Last night' : dateShort(m.d)}</li>
                        ) : null}
                        <li class="bubble">
                          {words(m.t)}
                          {m.note ? <span class="tipwhere">★ {m.note}</span> : null}
                        </li>
                      </>
                    ))}
                </ol>
              </details>
            </li>
          ))}
        </ul>
      ) : (
        <p class="empty">No messages yet.{on ? ' Texts come in at night.' : ''}</p>
      )}
    </>
  );
}

function Crew() {
  const cr = keys(NPCS).filter(id => N(S, id).crew);
  if (!cr.length) return <li class="empty">Nobody yet. Jaz, Ricky, Nadia and Sully might be persuaded.</li>;
  return (
    <>
      {cr.map(id => {
        const s = crewStatus(S, id);
        return (
          <li>
            {locOf(S, id) && present(S, id) && !isOut(S, N(S, id)) ? (
              <button class="linkbtn" data-crew={id} title="Go to them" onClick={() => seeCrew(id)}>
                {short(id)}
              </button>
            ) : (
              <b>{short(id)}</b>
            )}
            {s.role ? ` (your ${s.role})` : ''}: {doingText(s.doing)}.{s.tired ? ' Wants a day off.' : ''}{' '}
            <span class="who">{mood(S, id)}</span>
          </li>
        );
      })}
      <li class="who">
        {phoneOn(S)
          ? "Send anyone free on a job or a tip from that place's list. Each can do one a day."
          : `You can't call them. ${phoneWhy()}.`}
      </li>
    </>
  );
}

// Firms that answer to you through someone you installed.
function FirmLines() {
  return (
    <>
      {keys(S.firms)
        .filter(f => f !== 'arches' && firmIsYours(S, f))
        .map(f => {
          const F = S.firms[f],
            b = npc(F.boss!), // a firm other than the Arches that answers to you has a boss who isn't you
            away = S.day - (F.seen || S.day);
          return (
            <li>
              <b>{cap(FIRMS[f].n)}</b>
              {`: ${short(b)} runs them for you from ${LOCS[FIRMS[f].base].n}. ${away >= T.firms.neglectDays ? `You haven't been round in ${away} days.` : 'You were round recently.'}`}{' '}
              <span class="who">{mood(S, b)}</span>
            </li>
          );
        })}
    </>
  );
}
// Your own firm and its rackets.
function OwnLines() {
  const ctl = firmsYouControl(S),
    open = racketsOpen(S);
  if (!S.own && !open.some(k => rkOf(S, k))) return null;
  const own = S.own;
  return (
    <>
      {own ? (
        <li>
          <b>{cap(own.n)}</b>
          {`, your firm since ${dateShort(own.day)}${own.runBy ? `. ${short(own.runBy)} runs it for you` : ''}${own.tax ? `. You pay the Arches ${money(own.tax)} a week` : ''}`}
        </li>
      ) : null}
      {ctl.length
        ? open.map(k => {
            const R = RACKETS[k],
              r = rkOf(S, k);
            return (
              <li>
                {`${cap(R.n)} (${LOCS[R.where].n}): ${r ? `${firmLabel(S, r.firm)}, ${r.worker ? `${short(r.worker)} works it` : `${short(npc(controls(S, r.firm)!.boss))}'s people work it`}${fit(k, r.firm) > 1 ? ' (suits them)' : fit(k, r.firm) < 1 ? ' (not their kind of work)' : ''}` : 'nobody on it'}`}
              </li>
            );
          })
        : null}
    </>
  );
}
function Patch() {
  const mc = myCorners(S),
    firms = keys(S.firms).some(f => f !== 'arches' && firmIsYours(S, f)),
    own = !!S.own || (firmsYouControl(S).length > 0 && racketsOpen(S).some(k => rkOf(S, k))); // as OwnLines shows them
  if (!mc.length && !S.ar.war && !firms && !own) return <li class="empty">No territory yet.</li>;
  return (
    <>
      {mc.map(k => (
        <li>{`${CORNERS[k]}: ${S.ar.work[k] ? `${short(S.ar.work[k])} is working it` : 'nobody working it. Put a crew member on it'}`}</li>
      ))}
      {S.ar.war ? <li class="bad">At war with the Arches</li> : null}
      <FirmLines />
      <OwnLines />
    </>
  );
}

function Heard() {
  const known = Object.keys(S.facts).filter(k => S.facts[k].known);
  // set out like a leaked file: typed, with a stamp that says what it is (hearsay: what people have told you)
  return known.length ? (
    <>
      <li class="stamp" aria-hidden="true">
        Hearsay
      </li>
      {known.map(k => (
        <li>{words(factText(S, k))}</li>
      ))}
    </>
  ) : (
    <li class="empty">Nothing yet. Ask around at the Crown, or listen to the word on the street.</li>
  );
}

export { StatusLine, Carry, wireCarry, Talk, Today, Diary, OnYou, Jobs, Texts, Crew, Patch, Heard };
