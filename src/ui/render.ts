// History shows the last few days; older ones on request. Not saved: it resets to the short list each visit.
import { cmdLog } from './platform.ts';
import { T } from '../tuning.ts';
import { LOCS, SLOTS } from '../content/places.ts';
import { NPCS } from '../content/people.ts';
import { CORNERS, FIRMS } from '../content/world.ts';
import { REPEATS } from '../content/jobs.ts';
import { RACKETS } from '../content/rackets.ts';
import { N, isOut, keys, npc, short } from '../state.ts';
import { S } from '../current.ts';
import { ARREST_AT, WARN_AT, bernieRate, dateShort, factText, money, reps, strength } from '../core.ts';
import { STREET, dayName, famWord, memLine, memPattern, mood, streetLevel } from '../reveal.ts';
import { fam, searchChance } from '../sim/police.ts';
import { memTop } from '../sim/memory.ts';
import { crewFree, crewStatus, locOf, pacts } from '../sim/people.ts';
import { bossName, myCorners, present, role } from '../sim/arches.ts';
import { firmIsYours } from '../sim/firm.ts';
import { actsFor, aw } from '../sim/standing.ts';
import { closeness } from '../sim/news.ts';
import { isBoss } from '../sim/boss.ts';
import { home, homeLoad, homeLoc } from '../sim/home.ts';
import { controls, firmLabel, firmsYouControl, fit, racketsOpen, rkOf } from '../sim/own.ts';
import { carried } from '../sim/kostas.ts';
import { $, wordList } from './dom.ts';
import { toon } from './toon.ts';
import { SAMPLE, esc, outcomeHtml, renderLog } from './voice.ts';
import { drawMap } from './map.ts';
import { lineText, words } from '../tell.ts';
import type { NpcId } from '../types.ts';

const DIARY_START = 5;
let diaryShown = DIARY_START;
// What people say about you: the latest few, older ones on request (not saved: each visit starts short).
const TALK_START = 4;
let talkShown = TALK_START;
// A list where several lines share a day shows that day once, as a small heading, not on every line.
function byDay<T>(
  list: T[],
  dayOf: (x: T) => number | undefined,
  item: (x: T) => string,
  name?: (d: number) => string
) {
  const nm = name || ((d: number) => dayName(S, d));
  let last: number | undefined | null = null;
  return list
    .map(x => {
      const d = dayOf(x),
        h = d !== last ? `<li class="dayhd">${nm(d!)}</li>` : '';
      last = d;
      return h + item(x);
    })
    .join('');
}
function renderStanding() {
  const all = (S.journal || []).slice(0, 30);
  $('talkabout').innerHTML =
    byDay(
      all.slice(0, talkShown),
      j => j.d,
      j => `<li><b>${esc(j.w)}</b> “${esc(words(j.t))}”</li>`,
      d => (d === S.day - 1 ? 'Last night' : dateShort(d))
    ) || '<li class="empty">Nobody\'s talking about you yet.</li>';
  if (all.length > talkShown)
    $('talkabout').insertAdjacentHTML(
      'beforeend',
      `<li><button class="more" id="talkMore">Show older (${all.length - talkShown} more)</button></li>`
    );
  if (talkShown > TALK_START && all.length > TALK_START)
    $('talkabout').insertAdjacentHTML(
      'beforeend',
      `<li><button class="more" id="talkLess">Show only the latest ${TALK_START}</button></li>`
    );
}

function render() {
  {
    const nextRent = Math.ceil(S.day / 7) * 7,
      c = carried(S);
    $('sline').innerHTML = [
      `<b>${dateShort(S.day)}</b>`,
      `<b>${SLOTS[S.slot] || 'Night'}</b>`,
      `<b>${money(S.cash)}</b>${S.debt ? ` <span class="owe">owe ${money(S.debt)}</span>` : ''}`,
      c.items || !c.deals ? `<b>${c.items}</b> ${c.items === 1 ? 'item' : 'items'}` : '',
      c.deals ? `<b>${c.deals}</b> ${c.deals === 1 ? 'deal' : 'deals'}` : '',
      `Rent <b>${nextRent === S.day ? 'tonight' : dateShort(nextRent)}</b>`,
      burnerStat()
    ]
      .filter(Boolean)
      .map(x => `<span class="seg">${x}</span>`)
      .join(' <span class="sep">·</span> ');
  }
  drawMap();
  const l = LOCS[S.sel],
    acts = actsFor(S, S.sel),
    lvl = streetLevel(S.area[S.sel] || 0);
  const left = `<p class="who">${S.slot >= 3 ? `Your own actions are done for today, but your crew can still work. Send them from a job, or end the day.` : `${SLOTS[S.slot]}: ${3 - S.slot} action${3 - S.slot > 1 ? 's' : ''} left today.`} Moving between places is free. ${(() => {
    const c = keys(NPCS).some(id => N(S, id).crew),
      e = `every ${T.money.rentEvery}th night`;
    return home(S)
      ? `Rent of ${money(home(S).rent)}${c ? ", and your crew's wages, are" : ' is'} due ${e}.`
      : `No rent while you have nowhere to live.${c ? ` Your crew still want paying ${e}.` : ''}`;
  })()}</p>`;
  if (S.person && locOf(S, S.person) === S.sel && present(S, S.person)) {
    const id = S.person,
      d = NPCS[id],
      x = N(S, id);
    const mem = memTop(S, id, 6),
      pat = memPattern(S, id);
    $('panel').innerHTML = `<button class="end back" id="backBtn">← ${l.n}</button>
    <div class="phead">${toon(id, 96)}<div><h2>${d.n}</h2><p class="who">${role(S, id)}. ${d.tr.map(t => t[0].toUpperCase() + t.slice(1)).join(', ')}.</p></div></div>${outcomeHtml()}
    <p class="street"><b>Seems:</b> ${d.police ? (x.met ? famWord(fam(S, id)) : "You haven't crossed paths") : mood(S, id)}${x.crew ? ' · in your crew' : ''}${isOut(S, x) ? ` · in custody until ${dateShort(x.out)}` : ''}</p>
    <div><h3 style="font-size:20px;margin-bottom:4px">What ${short(id)} remembers about you</h3>
    <ul class="mem">${
      byDay(
        mem,
        m => m.d,
        m =>
          `<li class="${m.tag === 'betrayal' ? 'bad' : m.tag === 'amends' ? 'good' : ''}">${esc(memLine(S, id, m, 1))}</li>`
      ) || '<li class="empty">Nothing yet.</li>'
    }</ul>${pat ? `<p class="who" style="margin-top:6px">${pat}</p>` : ''}</div>${
      (x.said || []).length
        ? `<div><h3 style="font-size:20px;margin-bottom:4px">What ${short(id)} has said to you</h3><ul class="mem">${byDay(
            x.said!,
            (z: { t: string; d?: number }) => z.d,
            (z: { t: string; d?: number }) => `<li class="voiced">“${esc(z.t)}”</li>`
          )}</ul></div>`
        : ''
    }
    <div class="acts">${pacts(S, id)
      .map(
        (a, i) =>
          `<button class="act" data-pa="${i}" ${(a.ok && !a.ok(S)) || (S.slot >= 3 && !a.free) ? 'disabled' : ''}>${a.l}<small>${a.h}</small></button>`
      )
      .join('')}</div>
    ${/* Known bug (docs/backlog.md): this finds the page's <ul id="crew">, which has no length, so the hint never shows. */ (window as any).crew.length && !(S.burner > S.day) && acts.some(a => a.def) ? '<p class="who">Your crew can\'t take jobs without a burner phone to reach them. Bernie sells them.</p>' : ''}
  <div class="btns"><button class="end" id="endBtn">End the day</button></div>${left}`;
  } else {
    // (Someone whose page was open and who has gone: the rules close their page after each command.)
    const here = keys(NPCS).filter(id => locOf(S, id) === S.sel && present(S, id) && !isOut(S, N(S, id))); // in custody: not about
    const crew = keys(NPCS).filter(id => crewFree(S, id)),
      mine = keys(NPCS).filter(id => N(S, id).crew && present(S, id));
    const crewLine = !mine.length
      ? ''
      : `<p class="crewline"><b>Your crew:</b> ${mine
          .map(id => {
            const s = crewStatus(S, id);
            return `${short(id)} (${s.doing})`;
          })
          .join(
            ', '
          )}.${S.burner > S.day ? (crew.length && acts.some(a => a.def) ? ' Send someone free from a job below.' : '') : ' You need a burner to call them.'}</p>`;
    $('panel').innerHTML =
      `<h2>${l.n}</h2>${outcomeHtml()}${here.length ? '' : `<p class="who">${l.who}</p>`}<p class="desc">${S.sel === homeLoc(S) && S.locked ? 'The locks have been changed. Your landlord wants his money.' : isBoss(S) && l.dYou ? l.dYou : l.d}</p>
  <p class="street"><b>On the street:</b> ${STREET[lvl]}</p>${crewLine}
  ${here.length ? `<div><h3 style="font-size:20px;margin-bottom:6px">People here</h3><div class="people">${here.map(id => `<button class="pchip" data-p="${id}">${toon(id, 40)}<span>${short(id)}<small>${NPCS[id].police ? (N(S, id).met ? famWord(fam(S, id)) : 'Police') : mood(S, id)}</small></span></button>`).join('')}</div></div>` : ''}
  <div class="acts">${
    acts.length
      ? acts
          .map((a, i) => {
            const n = a.id ? reps(S, a.id, S.sel) : 0;
            const df = a.def,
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
              (typeof a.hint === 'function' ? a.hint(S) : a.h) +
              (n ? `. You've done this here ${n === 1 ? 'once' : n + ' times'} this week${now}` : '');
            const send =
              a.def && S.burner > S.day
                ? crew
                    .map(
                      c =>
                        `<button class="act crewact" data-c="${c}" data-i="${i}" ${a.ok && !a.ok(S) ? 'disabled' : ''}>Send ${short(c)}: ${a.l.toLowerCase()}<small>Doesn't use your action. They take a 30% cut and most of the heat</small></button>`
                    )
                    .join('')
                : '';
            return `<button class="act${a.opp ? ' opp' : ''}" data-i="${i}" ${(a.ok && !a.ok(S)) || (S.slot >= 3 && !a.free) ? 'disabled' : ''}>${a.l}<small>${h}</small></button>${send}`;
          })
          .join('')
      : here.length
        ? ''
        : '<p class="empty">Nothing for you here yet.</p>'
  }</div>
  <div class="btns"><button class="end" id="endBtn">End the day</button></div>${left}`;
  }
  renderLog();
  renderStanding();
  const dl = S.diary || [];
  $('diary').innerHTML =
    dl
      .slice(0, diaryShown)
      .map(
        (d, i) =>
          `<details class="day"${i === 0 ? '' : ''}><summary>${dateShort(d.day)}: ${d.arrest ? 'arrested. ' : ''}earned ${money(d.earned)}, spent ${money(d.spent)}${d.repaid ? `, paid ${money(d.repaid)} off debt` : ''}, ended with ${money(d.end)}${d.debt ? `, still owing ${money(d.debt)}` : ''}</summary><ul>${d.lines.map(l => `<li class="${l.c}${l.v ? ' voiced' : ''}">${esc(lineText(l))}</li>`).join('') || '<li class="empty">Nothing much.</li>'}${wordList(
            d.word
          )
            .map(
              w =>
                `<li class="who">${w[2] === 'line' ? esc(words(w[1])) : w[2] === 'text' ? `Text from ${esc(w[0])}: ${esc(words(w[1]))}` : `${esc(w[0])}: “${esc(words(w[1]))}”`}</li>`
            )
            .join('')}</ul></details>`
      )
      .join('') || '<p class="empty">Past days will appear here.</p>';
  if (dl.length > diaryShown)
    $('diary').insertAdjacentHTML(
      'beforeend',
      `<button class="more" id="diaryMore">Show earlier days (${dl.length - diaryShown} more)</button>`
    );
  if (diaryShown > DIARY_START && dl.length > DIARY_START)
    $('diary').insertAdjacentHTML(
      'beforeend',
      `<button class="more" id="diaryLess">Show only the last ${DIARY_START} days</button>`
    );
  $('stash').innerHTML =
    (homeLoad(S)
      ? `<li class="who">At home: ${S.hs.goods.length} item${S.hs.goods.length === 1 ? '' : 's'}, ${S.hs.supply} deal${S.hs.supply === 1 ? '' : 's'}</li>`
      : '') +
      (!home(S) ? '<li class="who">You have nowhere to live. Find somewhere: Sully, Kostas or Grant & Co</li>' : '') +
      (S.stash.goods.length || S.stash.supply
        ? `<li class="who">In your lock-up: ${S.stash.goods.length} item${S.stash.goods.length === 1 ? '' : 's'}, ${S.stash.supply} deal${S.stash.supply === 1 ? '' : 's'}</li>`
        : '') +
      (S.supply ? `<li>${S.supply} deal${S.supply > 1 ? 's' : ''} to sell on the estate</li>` : '') +
      (S.goods.map(g => `<li>${g.n}, about ${money(g.v)} at full price</li>`).join('') +
        (S.order && S.order.got
          ? `<li>${S.order.item[0].toUpperCase() + S.order.item.slice(1)} for Bernie's order</li>`
          : '')) || '<li class="empty">Nothing. Anything you carry can be found in a stop-and-search.</li>';
  $('jobs').innerHTML =
    (S.opps || [])
      .filter(o => o.exp >= S.day)
      .map(
        o =>
          `<li>★ ${short(o.who)}'s tip: ${o.l.charAt(0).toLowerCase() + o.l.slice(1)} at ${LOCS[o.loc].n}. Until ${dateShort(o.exp)}.</li>`
      )
      .join('') +
      (S.order
        ? `<li>Bernie wants a ${S.order.item} for ${money(S.order.pay)}. ${S.order.got ? 'You have it. Take it to him.' : 'Steal it at the retail park.'}</li>`
        : '') ||
    '<li class="empty">None right now. People pass on tips at the end of the day, and Bernie sometimes has orders.</li>';
  const cr = keys(NPCS).filter(id => N(S, id).crew);
  $('crew').innerHTML = cr.length
    ? cr
        .map(id => {
          const s = crewStatus(S, id);
          return `<li><b>${short(id)}</b>${s.role ? ` (your ${s.role})` : ''}: ${s.doing}. <span class="who">${mood(S, id)}</span></li>`;
        })
        .join('') +
      `<li class="who">${S.burner > S.day ? "Send anyone free on a job or a tip from that place's list. Each can do one a day." : 'You need a burner to call them. Bernie sells them.'}</li>`
    : '<li class="empty">Nobody yet. Jaz, Ricky, Nadia and Sully might be persuaded.</li>';
  const mc = myCorners(S);
  $('patch').innerHTML =
    mc
      .map(
        k =>
          `<li>${CORNERS[k]}: ${S.ar.work[k] ? `${short(S.ar.work[k])} is working it` : 'nobody working it. Put a crew member on it'}</li>`
      )
      .join('') +
      (S.ar.war ? '<li class="bad">At war with the Arches</li>' : '') +
      firmLines() +
      ownLines() || '<li class="empty">No territory yet.</li>';
  const known = Object.keys(S.facts).filter(k => S.facts[k].known);
  $('heard').innerHTML =
    known.map(k => `<li>${words(factText(S, k))}</li>`).join('') ||
    '<li class="empty">Nothing yet. Ask around at the Crown, or listen to the word on the street.</li>';
  $<HTMLInputElement>('debug').checked = !!S.debug;
  $<HTMLInputElement>('voicesChk').checked = S.voices === true;
  $<HTMLInputElement>('voicesChk').disabled = !SAMPLE;
  $('voiceState').textContent = !SAMPLE
    ? "People speak from the written phrasebank. Live voices need Claude, which isn't available on this page."
    : S.voices === true
      ? 'Live voices are on: Claude rewrites what people say. The first conversation asks for your permission.'
      : 'People speak from the written phrasebank. Tick to have Claude rewrite lines live (experimental).';
  $('replayBox').hidden = !S.debug;
  if (S.debug)
    $('replayInfo').textContent = cmdLog.whole
      ? `Replay: ${cmdLog.cmds.length} commands since this game began.`
      : `Replay: ${cmdLog.cmds.length} commands kept so far (this game can't be replayed from the start).`;
  $('dbg').innerHTML = S.debug
    ? `<p>Officers who know your face: ${
        keys(NPCS)
          .filter(id => NPCS[id].police && fam(S, id) > 0.05)
          .map(id => `${short(id)} ${fam(S, id).toFixed(1)}`)
          .join(', ') || 'none'
      }.</p><p> Case strength: <b>${strength(S)}</b> (warnings from ${WARN_AT}, arrest at ${ARREST_AT}).</p>
   <p>Area attention: ${
     keys(S.area)
       .filter(k => S.area[k]! > 0)
       .map(k => `${LOCS[k].s || LOCS[k].n} ${S.area[k]!.toFixed(1)}`)
       .join(', ') || 'none'
   }.</p>
   <p>Police facts: ${
     Object.keys(S.facts)
       .map(k => `${words(factText(S, k))} (weight ${S.facts[k].w}${S.facts[k].known ? ', known' : ''})`)
       .join('; ') || 'none'
   }.</p>
   <p>Bernie pays ${Math.round(bernieRate(S, 'phone') * 100)}% for phones, ${Math.round(bernieRate(S, 'goods') * 100)}% for goods. Stop-and-search chance here: ${Math.round(searchChance(S, S.sel) * 100)}%.</p><p>Closest to you (0–10): ${
     keys(NPCS)
       .map((id): [NpcId, number] => [id, closeness(S, id)])
       .filter(x => x[1] >= 0.5)
       .sort((a, b) => b[1] - a[1])
       .slice(0, 10)
       .map(([id, c]) => `${short(id)} ${c.toFixed(1)}`)
       .join(', ') || 'nobody yet'
   }. News waiting: ${(S.held || []).length}.</p><p>Who knows of you (0–10): ${
     keys(NPCS)
       .filter(id => aw(S, id) >= 0.5)
       .sort((a, b) => aw(S, b) - aw(S, a))
       .map(id => `${short(id)} ${aw(S, id).toFixed(1)}`)
       .join(', ') || 'nobody yet'
   } (Ray sees you from 4, Kostas from 6). Arches: boss ${bossName(S)}, grip ${S.ar.grip.toFixed(1)}, Webb's case on Ray ${S.ar.webbRay!.toFixed(1)}/12${S.ar.backed ? `, you backed ${short(S.ar.backed)}` : ''}${S.ar.war ? ', at war' : ''}.</p><p>People (trust / fear / respect): ${keys(
     NPCS
   )
     .map(id => {
       const x = N(S, id);
       return `${short(id)} ${x.t.toFixed(1)}/${x.fe.toFixed(1)}/${x.r.toFixed(1)}`;
     })
     .join(', ')}.</p>`
    : '';
}

// The burner in the status bar: when it runs out, or that you haven't got one (once it matters).
function burnerStat() {
  const last = (S.burner || 0) - 1,
    crew = keys(NPCS).some(id => N(S, id).crew);
  if (S.burner > S.day)
    return last === S.day ? 'Burner <b class="warn">dies tonight</b>' : `Burner <b>to ${dateShort(last)}</b>`;
  return S.burner || crew ? '<span class="owe">No burner</span>' : '';
}

// Firms that answer to you through someone you installed, for the Patch card.
function firmLines() {
  return keys(S.firms)
    .filter(f => f !== 'arches' && firmIsYours(S, f))
    .map(f => {
      const F = S.firms[f],
        b = npc(F.boss!), // a firm other than the Arches that answers to you has a boss who isn't you
        away = S.day - (F.seen || S.day);
      return `<li><b>${FIRMS[f].n.charAt(0).toUpperCase() + FIRMS[f].n.slice(1)}</b>: ${short(b)} runs them for you from ${LOCS[FIRMS[f].base].n}. ${away >= T.firms.neglectDays ? `You haven't been round in ${away} days.` : 'You were round recently.'} <span class="who">${mood(S, b)}</span></li>`;
    })
    .join('');
}

// Your own firm and its rackets, for the Patch card.
function ownLines() {
  const ctl = firmsYouControl(S),
    open = racketsOpen(S);
  if (!S.own && !open.some(k => rkOf(S, k))) return '';
  return (
    (S.own
      ? `<li><b>${S.own.n.charAt(0).toUpperCase() + S.own.n.slice(1)}</b>, your firm since ${dateShort(S.own.day)}${S.own.runBy ? `. ${short(S.own.runBy)} runs it for you` : ''}${S.own.tax ? `. You pay the Arches ${money(S.own.tax)} a week` : ''}</li>`
      : '') +
    (ctl.length
      ? open
          .map(k => {
            const R = RACKETS[k],
              r = rkOf(S, k);
            return `<li>${R.n.charAt(0).toUpperCase() + R.n.slice(1)} (${LOCS[R.where].n}): ${r ? `${firmLabel(S, r.firm)}, ${r.worker ? `${short(r.worker)} works it` : `${short(npc(controls(S, r.firm)!.boss))}'s people work it`}${fit(k, r.firm) > 1 ? ' (suits them)' : fit(k, r.firm) < 1 ? ' (not their kind of work)' : ''}` : 'nobody on it'}</li>`;
          })
          .join('')
      : '')
  );
}
// Other modules change these through a setter: an imported binding can't be assigned.
const setTalkShown = (v: number) => (talkShown = v);
const setDiaryShown = (v: number) => (diaryShown = v);
export {
  DIARY_START,
  diaryShown,
  TALK_START,
  talkShown,
  byDay,
  renderStanding,
  render,
  burnerStat,
  firmLines,
  ownLines,
  setTalkShown,
  setDiaryShown
};
