// The panel beside the map: the place you've picked, or the person you're talking to there.
import { doingText, hintOf, labelOf, roleText } from '../menu.ts';
import { T } from '../tuning.ts';
import { LOCS, SLOTS } from '../content/places.ts';
import { NPCS } from '../content/people.ts';
import { REPEATS } from '../content/jobs.ts';
import { N, isOut, keys, short } from '../state.ts';
import { S } from '../current.ts';
import { dateShort, money, reps } from '../core.ts';
import { STREET, famWord, memLine, memPattern, mood, streetLevel } from '../reveal.ts';
import { fam } from '../sim/police.ts';
import { memTop } from '../sim/memory.ts';
import { crewFree, crewStatus, locOf, pacts } from '../sim/people.ts';
import { present, role } from '../sim/arches.ts';
import { actsFor } from '../sim/standing.ts';
import { isBoss } from '../sim/boss.ts';
import { home, homeLoc } from '../sim/home.ts';
import { foldTips } from '../sim/tips.ts';
import { Line, Toon, byDay, cap } from './bits.tsx';
import { lastOut } from './voice.ts';
import { act, endTheDay, meet, pact, send } from './controller.ts';
import type { NpcId } from '../types.ts';

// Actions you can take first, then the ones you can't yet, greyed with their reasons (docs/mobile.md: the reasons
// teach the rules, so they stay in view). Each keeps its place in the rules' list (i), which commands name. The grey
// is enough to set them apart: no dividing line (owner).
function sunk<A>(list: A[], shut: (a: A) => boolean) {
  const all = list.map((a, i) => ({ a, i, off: !!shut(a) }));
  return [...all.filter(x => !x.off), ...all.filter(x => x.off)];
}

// What your last action here just did, at the top of the panel so you see it without scrolling.
function Outcome() {
  const o = lastOut;
  if (!o || o.loc !== S.sel || o.person !== (S.person || null) || o.day !== S.day) return null;
  const lines = foldTips(S.today.filter(x => (x.id || 0) > o.from));
  if (!lines.length) return null;
  return (
    <ul class="outcome" id="outcome" aria-live="polite">
      {lines.map(x => (
        <Line x={x} />
      ))}
    </ul>
  );
}

// Actions left today, and what's due at the end of the week.
function Left() {
  const c = keys(NPCS).some(id => N(S, id).crew),
    e = `every ${T.money.rentEvery}th night`,
    h = home(S);
  const today =
    S.slot >= 3
      ? 'Your own actions are done for today, but your crew can still work. Send them from a job, or end the day.'
      : `${SLOTS[S.slot]}: ${3 - S.slot} action${3 - S.slot > 1 ? 's' : ''} left today.`;
  const rent = h
    ? `Rent of ${money(h.rent)}${c ? ", and your crew's wages, are" : ' is'} due ${e}.`
    : `No rent while you have nowhere to live.${c ? ` Your crew still want paying ${e}.` : ''}`;
  return <p class="who">{`${today} Moving between places is free. ${rent}`}</p>;
}

// The foot of the panel: the day's three parts (filled as you use them) and End the day, the main button. It stays
// in view at the bottom of the panel while the actions scroll.
const EndDay = () => (
  <div class="btns dayend">
    <Pips />
    <button class="go endday" id="endBtn" onClick={endTheDay}>
      End the day
    </button>
  </div>
);
const Pips = () => (
  <span class="pips" title={`${Math.max(0, 3 - S.slot)} of your 3 actions left today`}>
    {[0, 1, 2].map(i => (
      <i class={i < S.slot ? 'used' : ''} />
    ))}
    <span>{S.slot >= 3 ? 'Day done' : `${3 - S.slot} left`}</span>
  </span>
);
const h3 = (mb: number) => ({ fontSize: '20px', marginBottom: `${mb}px` });

function PersonPage({ id }: { id: NpcId }) {
  const l = LOCS[S.sel],
    d = NPCS[id],
    x = N(S, id),
    mem = memTop(S, id, 6),
    pat = memPattern(S, id),
    said = x.said || [];
  const crewNoBurner = keys(NPCS).some(c => N(S, c).crew) && !(S.burner > S.day) && actsFor(S, S.sel).some(a => a.def);
  return (
    <>
      <button class="end back" id="backBtn" onClick={() => meet(null)}>
        ← {l.n}
      </button>
      <div class="phead">
        <Toon id={id} size={96} />
        <div>
          <h2>{d.n}</h2>
          <p class="who">
            {roleText(id, N(S, id).role)}. {d.tr.map(cap).join(', ')}.
          </p>
        </div>
      </div>
      <Outcome />
      <p class="street">
        <b>Seems:</b> {d.police ? (x.met ? famWord(fam(S, id)) : "You haven't crossed paths") : mood(S, id)}
        {x.crew ? ' · in your crew' : ''}
        {isOut(S, x) ? ` · in custody until ${dateShort(x.out)}` : ''}
      </p>
      <div>
        <h3 style={h3(4)}>What {short(id)} remembers about you</h3>
        <ul class="mem">
          {mem.length ? (
            byDay(
              mem,
              m => m.d,
              m => (
                <li class={m.tag === 'betrayal' ? 'bad' : m.tag === 'amends' ? 'good' : ''}>{memLine(S, id, m, 1)}</li>
              )
            )
          ) : (
            <li class="empty">Nothing yet.</li>
          )}
        </ul>
        {pat ? (
          <p class="who" style={{ marginTop: '6px' }}>
            {pat}
          </p>
        ) : null}
      </div>
      {said.length ? (
        <div>
          <h3 style={h3(4)}>What {short(id)} has said to you</h3>
          <ul class="mem">
            {byDay(
              said,
              z => z.d,
              z => (
                <li class="voiced">“{z.t}”</li>
              )
            )}
          </ul>
        </div>
      ) : null}
      <div class="acts">
        {sunk(pacts(S, id), a => (a.ok && !a.ok(S)) || (S.slot >= 3 && !a.free)).map(({ a, i, off }) => (
          <>
            <button class="act" data-pa={i} disabled={off} onClick={() => pact(i)}>
              {labelOf(a)}
              <small>{hintOf(a, S)}</small>
            </button>
          </>
        ))}
      </div>
      {crewNoBurner ? (
        <p class="who">Your crew can't take jobs without a burner phone to reach them. Bernie sells them.</p>
      ) : null}
      <EndDay />
      <Left />
    </>
  );
}

function PlacePage() {
  const l = LOCS[S.sel],
    acts = actsFor(S, S.sel),
    lvl = streetLevel(S.area[S.sel] || 0);
  const here = keys(NPCS).filter(id => locOf(S, id) === S.sel && present(S, id) && !isOut(S, N(S, id))), // in custody: not about
    crew = keys(NPCS).filter(id => crewFree(S, id)),
    mine = keys(NPCS).filter(id => N(S, id).crew && present(S, id)),
    phone = S.burner > S.day;
  return (
    <>
      <h2>{l.n}</h2>
      <Outcome />
      {here.length ? null : <p class="who">{l.who}</p>}
      <p class="desc">
        {S.sel === homeLoc(S) && S.locked
          ? 'The locks have been changed. Your landlord wants his money.'
          : isBoss(S) && l.dYou
            ? l.dYou
            : l.d}
      </p>
      <p class="street">
        <b>On the street:</b> {STREET[lvl]}
      </p>
      {mine.length ? (
        <p class="crewline">
          <b>Your crew:</b>{' '}
          {`${mine.map(id => `${short(id)} (${doingText(crewStatus(S, id).doing)})`).join(', ')}.${phone ? (crew.length && acts.some(a => a.def) ? ' Send someone free from a job below.' : '') : ' You need a burner to call them.'}`}
        </p>
      ) : null}
      {here.length ? (
        <div>
          <h3 style={h3(6)}>People here</h3>
          <div class="people">
            {here.map(id => (
              <button class="pchip" data-p={id} onClick={() => meet(id)}>
                <Toon id={id} size={40} />
                <span>
                  {short(id)}
                  <small>{NPCS[id].police ? (N(S, id).met ? famWord(fam(S, id)) : 'Police') : mood(S, id)}</small>
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <div class="acts">
        {acts.length ? (
          sunk(
            acts,
            a =>
              ((a.ok && !a.ok(S)) || (S.slot >= 3 && !a.free)) &&
              !(a.def && phone && crew.length && !(a.ok && !a.ok(S))) // crew can still go
          ).map(({ a, i }) => {
            const n = a.id ? reps(S, a.id, S.sel) : 0,
              df = a.def,
              srt = df && REPEATS[df.sort || (df.deal ? 'deal' : 'theft')],
              m = srt && srt.pay ? Math.pow(T.jobs.repeatPay, Math.min(n, T.jobs.repeatPayCap)) : 1;
            const now =
              n && df
                ? df.cash
                  ? `. Pays about ${money(df.cash * m)} now`
                  : df.lo
                    ? `. Worth about ${money(df.lo * m)}–${money(df.hi! * m)} now`
                    : ''
                : '';
            const h =
              hintOf(a, S) + (n ? `. You've done this here ${n === 1 ? 'once' : n + ' times'} this week${now}` : '');
            const off = a.ok && !a.ok(S);
            return (
              <>
                <button
                  class={a.opp ? 'act opp' : 'act'}
                  data-i={i}
                  disabled={!!(a.ok && !a.ok(S)) || (S.slot >= 3 && !a.free)}
                  onClick={() => act(i)}
                >
                  {labelOf(a)}
                  <small>{h}</small>
                </button>
                {a.def && phone
                  ? crew.map(c => (
                      <button class="act crewact" data-c={c} data-i={i} disabled={off} onClick={() => send(c, i)}>
                        Send {short(c)}: {labelOf(a).toLowerCase()}
                        <small>Doesn't use your action. They take a 30% cut and most of the heat</small>
                      </button>
                    ))
                  : null}
              </>
            );
          })
        ) : here.length ? null : (
          <p class="empty">Nothing for you here yet.</p>
        )}
      </div>
      <EndDay />
      <Left />
    </>
  );
}

function Panel() {
  // (Someone whose page was open and who has gone: the rules close their page after each command.)
  const id = S.person;
  return id && locOf(S, id) === S.sel && present(S, id) ? <PersonPage id={id} /> : <PlacePage />;
}
export { Panel };
