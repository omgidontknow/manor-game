# Mobile redesign: plan

Draft, 22 December 2026, for the owner to read. Nothing here is built yet. It turns the backlog item "Mobile
redesign" into a layout and a build order. Every piece builds on the step 9 components.

## What's wrong on a phone today

- **One long page.** Map, panel, then six cards stacked below. To check your crew or what people say you scroll past
  everything else, and lose the map.
- **The panel sits under the map.** After tapping a place you scroll down to act, then back up to move.
- **Every action is listed,** including the ones you can't take, so the ones you can are spread out.
- **The night report is one tall sheet.** On a busy night the word on the street is below the fold.
- **Map tap targets are small.** Place rings are about 20 px across, under the 44 px a thumb needs.
- **Playtest tools sit in the game.** They are for us, not the player.

## The layout

The screen is split into three bands. Only the middle one changes as you play.

```
┌─────────────────────────────┐
│ Thu 13 Mar · Evening · £6 ⋯ │  status bar (sticky, as now) + menu
├─────────────────────────────┤
│                             │
│        the current tab      │
│                             │
├─────────────────────────────┤
│ Map  Today  Phone  You  Crew│  tab bar (fixed, thumb height)
└─────────────────────────────┘
```

### Status bar
As now: date, time of day, cash (and what you owe), what you're carrying, rent day, burner. A **⋯ menu** at the
right end holds Playtest (voices, hidden numbers, replays) and New game.

### Map tab (the default)
- The map fills the band.
- Tapping a place opens a **bottom sheet** over the lower part of the map, showing:
  - the place's name and the outcome of your last action there;
  - who's here, as portrait chips;
  - the actions you can take now.
- Drag the sheet up for the rest: the description, the street, and the actions you can't take. Drag it down, or tap
  the map, to close it.
- Tapping a person chip turns the sheet into their page, with a back arrow to the place.
- **Unavailable actions** sink below the ones you can take, greyed, each with its reason showing (owner's choice).
  A menu averages about 3.5 actions, 2 of them unavailable, so this costs a couple of rows.
- **Bigger tap targets:** each place gets an invisible 44 px hit circle. The drawing stays the same size.
- "End the day" stays in the sheet, below the actions. (Later moved out, with the day's dots, to a day bar above the tabs: it belongs to the day, not the place.)

### Today tab
- Today's log, newest last, as now.
- History below, as now: the last five days folded to one line each.

### Phone tab (the burner)
Messages, as threads per person, like a real phone:
- texts from people (tips, warnings, news sent by text), with the tip's place and deadline under it (★);
- the dealer's phone, as its own thread ("rang 4 times, sold 6 deals");
- jobs on: open tips and Bernie's order, pinned at the top.

Without a burner, the tab says so and where to get one. Texts can't reach you then, which is already how the game
works: tips wait for you in person instead.

### You tab
- On you: what you carry, your stash, your lock-up and your home.
- What people say about you.
- What you've heard the police know.

### Crew tab
- Your crew: what each is doing and how they seem.
- Your patch: corners, firms that answer to you, your own firm and its rackets, and wars.
- Before you have crew, this tab says who might be persuaded, as the card does now.

### The night report: cards you swipe
One night, four cards, swiped left or stepped with **Next**:
1. **The money:** started, earned, spent, ended, and unsold goods with what they're worth.
2. **What happened:** the night's own lines.
3. **Word on the street:** who said what, and texts.
4. **A story,** if one is waiting: the decision, then what it led to.

An arrest comes first (as built: before the money card rather than replacing it, so the seized cash still shows). Dots under the cards show how many are left. The last card's button closes
the report.

### Desktop
- The map stays on the left at full height, as now.
- The tabs sit at the top of the right column, and the place sheet docks there too, instead of floating.
- One layout, two arrangements: the same components, placed by a CSS breakpoint.

## Rules that carry over
- All text stays selectable. Only the map, the sheet's drag handle and the card-swipe area may opt out.
- No meters and no hidden numbers outside the Playtest menu.
- Tabs and sheets are views only: switching tab sends no command and changes nothing in the game.
- The phone smoke test grows a check per tab, as each tab lands.

## Build order
Each step is small, playable on its own, and merged before the next.

1. **Tab shell and menu.** Tab bar, the five tabs holding today's cards, and Playtest behind ⋯. The map tab keeps
   today's panel under the map for now. Mostly moving things, so it's quick to test.
2. **Bottom sheet** for the place and person panel on the Map tab, with drag, close and back.
3. **Actions:** unavailable ones sink to the bottom, and 44 px hit circles on the map.
4. **Night report cards,** with swipe and Next.
5. **Phone tab** as message threads.
6. **Desktop arrangement:** tabs in the right column, docked sheet.

Steps 1 and 2 give most of the improvement.

### Progress
- **22 December 2026: step 1 done (tabs and the ⋯ menu).** On a phone, a tab bar at the bottom switches between Map
  (the map and the place panel), Today (the log and History), Phone (jobs on, for now; the Phone tab shows how many),
  You (on you, what people say, what the police know) and Crew (your crew and your patch). Playtest and New game sit
  behind ⋯ at the right of the status bar, on every screen size. On a wide screen every pane still shows at once, as
  before, until step 6. Tabs live in `src/ui/tabs.tsx`; each pane in the page names its tab (`data-pane`). The phone
  smoke test checks each tab shows its own panes and only them, that switching tabs or opening the menu changes
  nothing in the game, and that the bar is hidden on a wide screen.
- **22 December 2026: step 2 done (the place sheet).** On a phone the place or person panel is a sheet fixed above the
  tab bar. It opens just under the map (at least about two-fifths of the screen), drags up to the status bar, and
  drags down to close; a tap on its grip raises or lowers it, a tap on the map puts it away, and tapping a place brings
  it back. It scrolls on its own, so the map stays put. Inside it, the place's description, the street and who's
  usually there come after the actions. Code in `src/ui/psheet.ts`. The phone smoke test drives it: map tap, place,
  grip, and where it sits against the bars.
  - Fix found in play: when an action brought two tips, only the last was coloured as a tip. Every tip line now is.
- **22 December 2026: step 3 done (actions and taps).** On every screen size, the actions you can't take now sit
  below the rest, greyed, each still showing its reason (the dashed line between them was later dropped: the grey is
  enough); an action you can't take yourself but can still send
  crew on stays up. Each button keeps its place in the rules' list, so commands are unchanged. On the map a tap goes to
  the nearest place within 24 px, a 48 px circle round each whatever the zoom: a near miss lands, and where places are
  close the nearer one wins (it used to be whichever was drawn on top). The phone smoke test checks both, and the old
  page fails both.

- **22 December 2026: step 4 done (night report cards).** The night report is cards, on every screen size: an arrest
  first, then the money (kept, not replaced: the arrest's seized row lives there), what happened and the word on the
  street. A card with nothing to say is left out. Swipe, or Next; Next on the last card closes the report. Dots show
  where you are, and a hollow dot means a story waits after the report. Text stays selectable. The phone smoke test
  checks the order, Next, a swipe and the close, and fails on the old page.

- **22 December 2026: step 6 done (the wide screen), before step 5 (owner's order).** One screen with no page scroll:
  the map fills the left at full height; on the right the place panel is docked at the top, the tabs under it (no Map
  tab: the map is always in view, so Map shows as Today), and the tab's cards fill the rest, scrolling on their own.
  The banner is folded into a bigger status bar (the blurb is in the ⋯ menu). End the day is the main button, pinned to
  the foot of the panel with the day's three parts as dots. A section with nothing in it yet is one quiet line. The map
  has a mood (all sizes): a wash over the ground for the time of day (a pale gold morning, plain afternoon, an amber
  evening going violet), your flat has a house in its dot, and places you've never been to are faint until you go (the
  game now keeps the places you've gone to). Zoom and pan allow for the map being fitted in a box that isn't its shape.
  The smoke test checks the arrangement at 1280×800 and 1920×1000, no page scroll, one tab's cards, End the day in view,
  and that a wheel zoom keeps the place under the pointer.

- **22 December 2026: step 5 done (the Phone tab as threads).** Under Jobs on, a Messages card: a thread per sender,
  newest first, like a phone. Texts only (things said in person stay in the night report and History), and the
  dealer's phone as its own thread. A thread with something from last night is marked. Each opens on its own and
  reads oldest first, by night. Built from History (90 nights), so the game keeps nothing new; the dealer's phone
  messages became happenings so the thread can tell them apart. Without a burner the tab says so and where to get one.
  Bot games show texts are rare: a tip comes by text only from someone close to you.

- **22 December 2026: after the plan, a day bar and an intro.** End the day and the day's dots left the place panel
  (owner: they belong to the day, not the place) for the status bar on a wide screen and a slim bar above the tabs on a
  phone. A four-card intro opens the game the first time, and again on New game or How to play.

## Questions for you
Answered by the owner, 22 December 2026:
1. **Tab names:** Map · Today · Phone · You · Crew. "Phone" stays.
2. **What people say about you:** on the You tab.
3. **Night report:** Next is enough; no "skip to the end".
4. **Unavailable actions:** stay listed, greyed and sunk below the actions you can take, each with its reason (the
   reasons teach the rules). Folding them into "Not now (n)" is the fallback if the sheet feels long in play.
5. **Desktop:** yes, second priority, built last.
