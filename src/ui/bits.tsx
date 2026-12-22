// Small pieces several screens share. Text goes in as text: Preact escapes it, so nothing here builds HTML.
import type { ComponentChildren, VNode } from 'preact';
import { S } from '../current.ts';
import { dayName } from '../reveal.ts';
import { lineText } from '../tell.ts';
import { toon } from './toon.ts';
import type { LogLine, NpcId } from '../types.ts';

// A portrait. It is drawn as an SVG string, so it goes in whole; it is set again only when the drawing changes.
// A loyal face gets a class: from the second step up the ladder it has a thin warm rim (backlog 47).
function Toon({ id, size, loyal }: { id: NpcId; size: number; loyal?: boolean }) {
  return <span class={loyal ? 'toonbox loyal' : 'toonbox'} dangerouslySetInnerHTML={{ __html: toon(id, size) }} />;
}

// A list where several lines share a day shows that day once, as a small heading, not on every line.
function byDay<T>(
  list: T[],
  dayOf: (x: T) => number | undefined,
  item: (x: T) => VNode,
  name?: (d: number) => string
): ComponentChildren[] {
  const nm = name || ((d: number) => dayName(S, d));
  let last: number | undefined | null = null;
  return list.map(x => {
    const d = dayOf(x),
      h = d !== last ? <li class="dayhd">{nm(d!)}</li> : null;
    last = d;
    return (
      <>
        {h}
        {item(x)}
      </>
    );
  });
}

// A line of the day's log, as the player reads it.
const lineClass = (x: LogLine) => `${x.c}${x.wait ? ' wait' : ''}${x.v ? ' voiced' : ''}`;
function Line({ x }: { x: LogLine }) {
  return <li class={lineClass(x)}>{lineText(x)}</li>;
}

// "Jaz" → "Jaz", "the arches" → "The arches": the start of a sentence or a card line.
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

// Why nobody can reach you by phone, and what to do about it (sim/phone.ts).
const phoneWhy = () =>
  S.handset
    ? "Your phone's out of credit. Top it up on the High Street"
    : "You haven't got a phone. Bernie sells them at Lyle's Pawn & Gold, or clears one you've taken";
export { Toon, byDay, Line, lineClass, cap, phoneWhy };
