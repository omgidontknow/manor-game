// The panel beside the map: the place you've picked, or the person you're talking to there.
import { doingText, hintOf, labelOf, roleText } from '../menu.ts';
import { T } from '../tuning.ts';
import { LOCS } from '../content/places.ts';
import { NPCS } from '../content/people.ts';
import { REPEATS } from '../content/jobs.ts';
import { N, isOut, keys, pro, short } from '../state.ts';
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
import { Line, Toon, byDay, cap, phoneWhy } from './bits.tsx';
import { phoneOn } from '../sim/phone.ts';
import { loyal } from '../sim/stage.ts';
import { lastOut } from './voice.ts';
import { act, endTheDay, meet, pact, send } from './controller.ts';
import type { NpcId } from '../types.ts';

// Actions you can take first, then the ones you can't yet, greyed with their reasons (docs/mobile.md: the reasons
// teach the rules, so they stay in view). Each keeps its place in the rules' list (i), which commands name. The grey
// is enough to set them apart: no dividing line (owner).
// How much you've had to do with someone, when nothing stands out.
const dealtWords = (n: number) =>
  !n
    ? 'Nothing yet.'
    : n === 1
      ? "You've had dealings once. Nothing that stands out yet."
      : `You've had dealings ${n} times. Nothing that stands out yet.`;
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

// The day, beside the place rather than in it: its three parts as dots (filled while still yours) and End the day.
// On a wide screen it sits in the status bar; on a phone, in a slim bar above the tabs. Rent's date is in the status
// line and how a day works is in the intro, so neither is repeated here.
function DayBar() {
  // Only true if someone could actually be sent: on your crew, free today, and you can call them.
  const crew = phoneOn(S) && keys(NPCS).some(id => crewFree(S, id)),
    left = Math.max(0, 3 - S.slot);
  return (
    <>
      <span
        class="pips"
        title={
          left
            ? `${left} of your 3 actions left today. Moving between places is free.`
            : 'Your own actions are done for today.'
        }
      >
        {[0, 1, 2].map(i => (
          <i class={i < S.slot ? 'used' : ''} />
        ))}
        <span>{left ? `${left} left` : crew ? 'Your crew can still work' : 'Day done'}</span>
      </span>
      <button class={'go endday' + (left ? '' : ' due')} id="endBtn" onClick={endTheDay}>
        End the day
      </button>
    </>
  );
}
const h3 = (mb: number) => ({ fontSize: '20px', marginBottom: `${mb}px` });

function PersonPage({ id }: { id: NpcId }) {
  const l = LOCS[S.sel],
    d = NPCS[id],
    x = N(S, id),
    mem = memTop(S, id, 6),
    pat = memPattern(S, id),
    said = x.said || [];
  const crewNoBurner = keys(NPCS).some(c => N(S, c).crew) && !phoneOn(S) && actsFor(S, S.sel).some(a => a.def);
  return (
    <>
      <button class="end back" id="backBtn" onClick={() => meet(null)}>
        ← {l.n}
      </button>
      <div class="phead">
        <Toon id={id} size={96} loyal={loyal(S, id)} />
        <div>
          <h2>{d.n}</h2>
          <p class="who">
            {roleText(id, N(S, id).role, o => !present(S, o))}. {d.tr.map(cap).join(', ')}.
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
            // everyday dealings aren't listed one by one, but they're what you have in common: "Nothing yet" was
            // shown for people who texted you every night
            <li class="empty">
              {dealtWords(
                x.mem.filter(m => m.k === 'dealt-with').length +
                  Object.entries(x.gist || {})
                    .filter(([g]) => g.startsWith('dealt-with'))
                    .reduce((a, [, n]) => a + n, 0)
              )}
            </li>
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
      {crewNoBurner ? <p class="who">Your crew can't take jobs: you can't call them. {phoneWhy()}.</p> : null}
    </>
  );
}

// With nobody here, the line under a place's name doesn't name the people who usually are: the Bookies said
// "Ricky, Nadia" while Ricky was at the Crown and Nadia at the car wash. Only the crowd ("Commuters") stays.
const NPC_NAMES = new Set(keys(NPCS).flatMap(id => [NPCS[id].n.split(' ')[0], NPCS[id].sh || ''].filter(Boolean)));
function nobodyHere(who: string) {
  const left = who.split(', ').filter(w => !NPC_NAMES.has(w.split(' ').pop()!) && !NPC_NAMES.has(w.split(' ')[0]));
  return left.length ? left.join(', ') : 'Nobody you know is here right now';
}
function PlacePage() {
  const l = LOCS[S.sel],
    acts = actsFor(S, S.sel),
    lvl = streetLevel(S.area[S.sel] || 0);
  const here = keys(NPCS).filter(id => locOf(S, id) === S.sel && present(S, id) && !isOut(S, N(S, id))), // in custody: not about
    crew = keys(NPCS).filter(id => crewFree(S, id)),
    mine = keys(NPCS).filter(id => N(S, id).crew && present(S, id)),
    phone = phoneOn(S);
  return (
    <>
      <h2>{l.n}</h2>
      <Outcome />
      {here.length ? null : <p class="who">{nobodyHere(l.who || '')}</p>}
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
          {`${mine.map(id => `${short(id)} (${doingText(crewStatus(S, id).doing)})`).join(', ')}.${phone ? (crew.length && acts.some(a => a.def) ? ' Send someone free from a job below.' : '') : ` You can't call them. ${phoneWhy()}.`}`}
        </p>
      ) : null}
      {here.length ? (
        <div>
          <h3 style={h3(6)}>People here</h3>
          <div class="people">
            {here.map(id => (
              <button class="pchip" data-p={id} onClick={() => meet(id)}>
                <Toon id={id} size={40} loyal={loyal(S, id)} />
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
            // The hint already gives today's price (menu.ts hintOf scales it by the pay multiplier); this adds why.
            // Crew jobs count as repeats too, so it doesn't say "you've done this" when your crew did.
            const n = a.id ? reps(S, a.id, S.sel) : 0,
              df = a.def,
              srt = df && REPEATS[df.sort || (df.deal ? 'deal' : 'theft')],
              less = !!(srt && srt.pay),
              crewToo = !!a.id && S.hist.some(h => h.a === a.id && h.loc === S.sel && S.day - h.d < 7 && h.c),
              h =
                (hintOf(a, S) || '') +
                (n
                  ? `. Done here ${n === 1 ? 'once' : n + ' times'} this week${crewToo ? ', you and your crew' : ''}${less ? ', so it pays less' : ''}`
                  : '');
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
                  : a.def
                    ? // no phone: the crew still show, greyed, with why ("Sully: free" and no way to send him read as a bug)
                      crew.map(c => (
                        <button class="act crewact" data-c={c} data-i={i} disabled>
                          Send {short(c)}: {labelOf(a).toLowerCase()}
                          <small>
                            You can't call {pro(c).them}. {phoneWhy()}
                          </small>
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
    </>
  );
}

function Panel() {
  // (Someone whose page was open and who has gone: the rules close their page after each command.)
  const id = S.person;
  return id && locOf(S, id) === S.sel && present(S, id) ? <PersonPage id={id} /> : <PlacePage />;
}
export { Panel, DayBar };
