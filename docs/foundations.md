# Manor: foundations plan

Written 21 December 2026. This plan takes Manor from a prototype to a base that a full game can be built on. It brings
the code into line with the engineering principles in Part 4 of `docs/design.md`. Those principles stay right; the
code follows them only partly.

## Why now

The game is small: about 3,800 lines of source and 840 lines of tests, with content lint, invariants, replay
determinism, balance bots, the audit and a phone smoke test already in place. Every item in "Next" (a phrasebank of
about 3,500 lines, the arrest pipeline, front businesses, firms that need each other, the mobile redesign) would make
these changes bigger and riskier later. The tests we have are the safety net that makes a careful port possible now.

## Ground rules for the port

- **No new features while it runs.** Every step either changes no behaviour, or says exactly what it changes.
- **Step by step, not one big rewrite.** Each step is its own branch and commit series, and `main` stays playable
  after every step.
- **Prove nothing moved.** Before starting, record a baseline: replay hashes for a fixed set of seeds and action
  lists, the balance bot numbers, and the audit output. Steps that change no behaviour must match the baseline
  exactly.
- **Say it when the balance moves.** Step 4 changes the dice on purpose. Rerecord the baseline then, and write down
  the before and after bot numbers and the reason, as `CLAUDE.md` asks.

## What's in good shape

Content is data, actions and stories are declared (`a.src`, linted), tuning lives in one file, the reveal layer
exists, memories and news are facts, the sim runs headless, and CI tests every push and publishes to Pages. Keep
all of this.

## What holds the game back

| Problem | Where | Why it matters |
| --- | --- | --- |
| One shared global scope | `build.py` joins about 55 files in a fixed order; the sim export list is about 150 names, kept by hand, with duplicates | Order bugs, hidden dependencies, no editor help, and the test interface drifts |
| Code that's hard to read | 367 lines over 200 characters; dense one-line functions | Slow to review, easy to break, hard for anyone new |
| Global mutable state | `S` is read and written about 1,500 times across rules and UI | No pure step, so no true command log; the UI can reach into state |
| One dice stream for every rule | `rnd()` in `core.js` (words already have their own) | One new roll anywhere shifts every later outcome, so balance changes are noisy |
| The player's own log is sentences | `log()` in `core.js` | Blocks LLM fact packets, an evidence-based arrest pipeline and a structured history |
| Saves patched as they load | `migrate()` in `core.js`; save key `manor-phase0-v1` | Real players' saves will break silently as the content changes |
| The day's order lives in code | `sim/day.js` | New systems (prison, fronts, firm wars) mean editing old ones |
| Screens redrawn as HTML strings | `ui/render.js` and the other UI files | Fine for now; needs a deliberate pattern before the mobile redesign |

## Steps

Each step lists when it counts as done. Do them in order: later steps rely on earlier ones.

### 0. Baseline and freeze (done 21 December 2026)
- Add a test that saves replay fixtures: about 10 seeds × 60 days of bot play. Each fixture is a seed, the action
  list, and a hash of the final state and log.
- Record the bot numbers and the audit summary in `tests/baseline.json`.
- **Done when:** `node tests/run.js` checks the fixtures, and the baseline is committed.
- **Done:** `tests/baseline.js` plays 8 bots × 3 seeds × 60 days and hashes each day twice: *world* (what happened:
  money, home, crew, every person's values and memories as words, the night report, police facts, firms) must match
  exactly; *state* (the whole save) only warns, because the save's shape is meant to change in later steps. The first
  day that differs is named. A £1 change to the starting cash fails from day 2. Rerecord with
  `node tests/baseline.js --record`, only when the game is meant to change.
- Recorded bot numbers (40 days, 32 seeds), the "before" for step 4:

  | Bot | Net | Arrests | Became boss |
  | --- | --- | --- | --- |
  | random | −£424 | 1.6 | 0/32 |
  | grinder | −£544 | 13.1 | 0/32 |
  | varied | £43 | 3.3 | 0/32 |
  | planner | £117 | 2.6 | 0/32 |
  | climber | £33 | 4.0 | 1/32 |
  | novaks | −£27 | 5.0 | 0/32 |
  | ownfirm | £9 | 2.3 | 0/32 |
  | everything | −£251 | 1.5 | 0/32 |

  Audit (40 days × 4 seeds): no real findings; 2 "witnessed by someone who has left" marked for a human to check.

### 1. Modules and toolchain (no behaviour change; done 21 December 2026)
- Move to ES modules with explicit `import` and `export`. Use esbuild or Vite to build one self-contained
  `dist/manor.html`, so it still works on Pages and as a claude.ai artifact.
- Start with `allowJs` and `checkJs`, so the type checker runs over the current files without converting them yet.
- Replace the hand-kept export list: tests import the sim modules directly.
- Run a formatter (Prettier) over all the source once, in its own commit, so that later diffs are readable.
- **Done when:** the build, tests, audit and UI test pass with the same commands (through `npm`), and the replay
  hashes match the baseline.
- **Done:** every file is an ES module; `build.py` is replaced by `build.mjs` (esbuild, readable output, one
  self-contained page). The conversion was done by a script that used a scope analyser, so every import is exactly
  what a file used. Load order needed two small moves, so that content still loads in the old order before any rule:
  `S` and three helpers moved to `src/state.js`, and the four rules modules that fill shared tables do it from
  `src/sim/init.js` once content has loaded. `$` moved to `src/ui/dom.js` for the same reason. The empty
  `sim/firms.js` is gone. `tests/modules.mjs` loads the rules as real modules and checks they match the bundle.
- **Proof nothing moved:** the baseline matches with no warnings (the whole save is identical every day of every
  fixture), the audit output is identical line for line, and the phone test passes. The page was also compared with
  the old build tap by tap from the same save.
- **Tests still load a fresh copy of the rules** per scenario through `dist/sim.js` (`require(...)()`), because
  about 50 tests rely on separate games. Its export list is now generated from the modules, not kept by hand.
- **Type check:** `npm run types` runs over the JS and reports 61 errors, mostly `window.claude`, DOM event
  targets and content tables of mixed shape. It reports only; step 2 makes it pass and then required. It found the
  `crew` bug (backlog).
- **Formatting:** Prettier (120 columns, single quotes) reformatted all source and tests in its own commit: about
  5,000 lines became about 16,000; only long text strings are still over 200 characters. The weekday content lint
  read source text with a regex for single-quoted strings, which broke once Prettier chose double quotes; it now
  finds string literals with a parser (acorn). `npm run check` and CI fail on unformatted code; `npm run format`
  fixes it. Same proof as above: baseline, audit and page comparison all identical.

### 2. Types for state and content
- Convert to TypeScript, starting from the bottom layer: tuning, content, core, then the rules, then the UI.
- Type `GameState`, `Npc`, `Place`, `Action`, `Story`, `Memory`, `Fact` and `Command`. Ids are string-literal unions
  built from the content, so a mistyped `dex` fails to compile.
- Where the type checker now enforces a content lint rule, keep the lint test anyway: it also checks content data.
- **Done when:** `tsc --noEmit` is clean in strict mode, and the hashes match.
- **Progress, 21 December 2026:** every file is `.ts` (imports name `.ts`; only erasable type syntax, so Node runs
  the rules without a compile step). 17 functions were called with fewer arguments than they declare, which JS
  allows; their trailing parameters are now marked optional (220 errors). 139 errors remain, nearly all content
  tables of mixed shape and objects built up field by field.
- **Progress, 21 December 2026 (later):** `tsc` is clean (0 errors) and is now a required check in `npm run check`
  and CI. `src/types.ts` types the game state, a person's state, a memory, a fact, a firm, a place, a person, an
  action, a job, a story and the content tables. Nothing in the game changed: the baseline hashes match. Typing
  turned up one rules bug, now in the backlog: the firm's `connie` flag is read but never set.
- **Progress, 21 December 2026 (strict):** full strict mode is on, and `tsc` is clean. Layer by layer: the small
  strict checks, then null checks, then no implicit `any`. Every function parameter has a type. Content tables
  are typed: firms, boroughs, corners, buyers, speech, story events. Racket kinds are a union, and a job has two
  forms, as declared (`JobDef`) and compiled (`Job`). The baseline hashes match: nothing in the game changed.
  - State that is created lazily (the Arches' roles, your own firm, rackets, tips) is marked `!` ("present
    here") where the code already relies on it. Step 7 creates all state up front, and the marks go then.
  - Content names a few state fields directly (a burner's day, the Arches' `lt` flag). `byName()` in
    `state.ts` is the one place that reads and writes them.
  - The same `!` marks job and tip fields that only some kinds carry (a game tip's stake, a goods job's item).
    Unions by kind, as for rackets, would let the checker prove them. Follow-up.
  - Next: string-literal id unions, so a mistyped `dex` fails to compile.
- **Progress, 21 December 2026 (ids):** ids are string-literal unions, so a mistyped id fails to compile.
  `tests/ids.ts` holds deliberate typos marked `@ts-expect-error`, and `tsc` checks them. The baseline matches.
  - `NpcId` and `PlaceId` are the keys of the content tables. Each `Object.assign` that added to `NPCS` or
    `LOCS` is now a named table checked against `Npc` or `Place`. `FirmId` and `BoroughId` are written out
    in `types.ts`, because deriving them would be circular (a borough names its officer, and a person names
    their borough). The tables are typed by them, so a missing or extra entry fails to compile.
  - `BossId` is a person or `'you'`. `CornerHolder` adds `'arches'`, and `RacketFirm` adds your own firm,
    `'own'`. `npc(boss)` in `state.ts` marks code that has already ruled you out. It throws if the boss is you;
    the same calls already crashed in that case.
  - `keys()` is `Object.keys` typed by the table. Tables that list only some people or places are `Partial`.
  - The ids caught some wrong parameter types from the earlier name-based pass: an action id, a place or a name
    typed as a person (`reps`, `goTo`, `vanActs`, `catchUp`). One call relied on luck: founding a firm passed
    the borough `'kf'` as a place. No place has that id, so the word spread round Kilnfield as rumour, which
    looks like the intent. It is now an explicit `addRepBorough(2, 'kf')`, with the same effect.
  - Facts stay plain strings: some fact ids are made during play (`grass-sully`).

### 3. Commands and a pure step
- Every player input becomes a plain-data command, such as `{type:'act', at:'market', act:'lift-phone'}`,
  `{type:'endDay'}` or `{type:'choose', event:'…', i:1}`. Actions are already declared as data, so a command names
  an action by id instead of passing its function.
- One entry point: `step(state, command) → { state, facts }`. The rules stop reading a global `S`. Pass state in
  instead (mutating a draft inside `step` is fine; nothing outside it may).
- The UI only calls `dispatch(command)` and draws what comes back. Views never mutate state.
- The save holds the seed, the commands so far and a snapshot. The debug panel can export the commands as a replay.
- **Done when:** UI code has no writes to state, the game replays from its command log, and the hashes match.

- **Progress, 21 December 2026 (step 3, part 1):** commands, one `step()`, a command log and replays are in.
  Decided: step 3 is done in two parts. Part 1 is everything above except "the rules stop reading a global
  `S`": for now `step(state, command)` points `S` at the state it is given. Part 2 passes state in instead, a
  mechanical change across every rules file, on its own branch. The baseline world matches.
  - `src/sim/step.ts` has the `Command` type, `step()` and `replay()`. An action is named by its place in the
    list and its label; a command whose label no longer matches does nothing. Stable ids for every action come
    with versioned saves (step 7).
  - The screen sends commands through `dispatch()` (`src/ui/dispatch.ts`), which keeps the log and saves.
    The rules no longer call the screen (`UI.changed`, `UI.dayEnded` are gone); `step` returns what the screen
    needs. The rules never read the clock: the screen picks a new game's seed.
  - Live voices: what Claude writes comes back as a `voiced` command, so it is replayable.
  - `tests/commands.js` (run by `tests/run.js`): every bot plays through commands and must match the direct
    path day by day; replaying each log must rebuild the save exactly; crew jobs replay; loading a save must
    change nothing; and a scan fails any write to game state in `src/ui` or `src/boot.ts`.
  - Loading a save must change nothing, and two old-save fix-ups broke that. They ran on every load and changed
    current games: rent started on a corner taken by force, and the dealer's phone came back after an arrest
    had cost it. They now run once per save (`fixups`). A new game also passes through the load tidy-up, so the
    save's shape changed: the baseline's state hashes were rerecorded. The world, bot numbers and audit are
    unchanged.
  - The `#dev` page handle still lets test tools set up state directly; it is not part of play.
  - Next: part 2, the rules take state as an argument instead of the global `S`.
- **Progress, 21 December 2026 (step 3, part 2): step 3 done.** The rules no longer read a global game.
  - Every rule that reads the game takes it as its first parameter, named `S` so the bodies didn't change, and
    every call passes it on (about 240 functions). This was done by a codemod on the TypeScript syntax tree,
    not by hand, so nothing was missed; then the compiler found the rest.
  - The game being played lives in `src/current.ts`, which only the screen and test tools import.
    `loadState` returns a game rather than setting one, and `step(state, command)` acts on the state it is given.
  - Actions and story events are compiled once, at load, into shared tables, when there is no game yet. So
    everything they hold (ok, run, hint, hide, a job's win and onWin, an event's when, title and text) takes the
    state when called. A sell action's label depends on what you carry, so it is worked out when the place's
    actions are listed (`actsFor`); it used to be a getter that read the global.
  - Tests and the dev handle still say `M.visit('pawn')`: `src/sim/api.ts` wraps each rule to act on the
    current game. `src/sim/rules.ts` is the rules alone.
  - New checks in `tests/commands.js`: no rules file imports the current game; every exported rule that takes
    the state has a wrapper; and three games stepped turn about in one copy of the rules each come out exactly
    as when played alone. Both checks were shown to fail on a planted bug (a cached action list; a rules file
    reading the current game).
  - The baseline matches exactly: world and save hashes are unchanged.

### 4. Separate dice per system (changes the balance on purpose)
- Split the dice: one seeded stream for each of police, people and perception, jobs, firms, tips, events and words,
  each made from the game seed and a fixed label.
- Rerecord the baseline. Write the bot numbers before and after into this file and the commit message.
- **Done when:** adding a dice roll in one system leaves the other systems' replay fixtures unchanged. Add a test
  for exactly that.
- **Progress, 21 December 2026: step 4 done.** Seven streams (`DICE` in `src/core.ts`): police, people (and
  perception), jobs, firms, tips, events, words. Each starts from the game's seed mixed with its name and lives in
  the save as `dice`. Every one of the 109 rolls in the rules names its stream (`chance(S, 'police', p)`).
  - Decided which roll belongs where by what it decides: being searched, stopped, raided, crew lifted and evidence
    left are police; a job's success and loot are jobs; who talks, asks, warns, joins or turns on you is people;
    the firms' own moves (successions, coups, corners, rackets, tribute) are firms; tips and investments are tips;
    story conditions and choices are events. A `chance` written in content rolls the jobs' dice in an action and the
    events' dice in a story. Rolls that only choose a line of text moved to words, including a few that used the
    world's dice before (a refusal, a threat, a gazette filler, gossip).
  - The old word dice (`fseed`) are gone: words are one of the seven. `seed` no longer moves.
  - `tests/dice.js`: at every command of three recorded games, a roll in each system leaves the other six where
    they were; extra word rolls after every command leave the world the same (all but its wording); each system
    starts differently. It fails on a planted bug where a word roll moved the people dice.
  - Bot numbers, 32 games each, before → after (net £ / arrests / became boss):
    random −424 → −410 / 1.6 → 1.9 / 0 → 0; grinder −544 → −544 / 13.1 → 13.0 / 0 → 0;
    varied 43 → 26 / 3.3 → 3.8 / 0 → 0; planner 117 → 115 / 2.6 → 2.9 / 0 → 0;
    climber 33 → 27 / 4.0 → 3.8 / 1 → 1; novaks −27 → −17 / 5.0 → 5.4 / 0 → 0;
    ownfirm 9 → −6 / 2.3 → 2.4 / 0 → 0; everything −251 → −247 / 1.5 → 1.9 / 0 → 0.
    Arrests are up slightly for six of eight bots. No rule changed, only which numbers come up, so this is likely
    chance over 32 games, but it is not proven: worth watching in the arrest review. The audit's two findings
    (a memory witnessed by someone who had left) no longer occur.

### 5. The day as a pipeline
- The night runs as an ordered list of registered systems (police, perception, memory, firms, tips, gossip, wages
  and rent, news). Each system owns a slice of the state and emits facts.
- Values that can be worked out from state are worked out, not stored (the "one door" rule, by construction).
- **Done when:** adding a system means registering it in one place, with no edits to the others, and the hashes
  match.

- **Progress, 21 December 2026: step 5 done, with one part flagged.** The night is `NIGHT` in `src/sim/day.ts`:
  31 systems in a fixed order, from rent, wages and debt through arrest, people, the firms, tips, home, the news,
  the report and the diary to dawn and the next event. `endDay` just runs them. Each takes the state and tonight's
  shared notes (what people said, where you slept, any arrest). The order is unchanged, and the baseline world
  matches exactly.
  - Each system declares what it writes. Measured over 24 bot games, then checked every night by
    `tests/night.js`, which fails on a write that isn't declared (shown on a planted one). Every system may also
    roll its own dice and add to the day's log. Ownership isn't clean yet: cash is written by eleven systems,
    `npc` by most, and some reach into other systems' parts (the people system changes firms; home clears your
    debt). Step 6 (facts) is where that gets fixed; the declarations now show where.
  - Adding a system is one entry in `NIGHT`: the test adds one mid-night and checks it runs every night and
    changes nothing else.
  - Stored values that nothing reads: overall police attention (`att`) and attention per borough (`attB`) were
    written by every job and decayed every night, but nothing ever read them. Removed. The save is otherwise
    identical (checked for every bot), so the baseline's state hashes were rerecorded.
  - Flagged, not done: `rep` (how much people know of you, in total) is a stored copy of a sum that can be worked
    out, but it is refreshed only at certain moments, and the city's reveal reads that stale copy. Working it out
    live changes when places appear, so it is a balance change, left for a step that may change the game (backlog).
    `toBernie` and `soldEver` look derived but aren't: they count history that has since faded.
  - Found: "Lie low" says police attention fades faster tonight, but it only changed `att`, which nothing read.
    It has never done anything. Backlogged as a bug: fixing it changes the balance.

### 6. Facts first, everywhere
- The player's own actions produce structured facts, such as `{k:'sold', who:'bernie', item:'phone', amount:48}`.
  The telling layer turns facts into sentences. The day log stores facts, and the words are worked out when shown.
- This gives the LLM voices their fact packets, and gives the arrest pipeline its evidence.
- **Done when:** nothing in the rules writes a sentence the player sees, the audit checks words against facts
  directly, and the hashes match (or any text-only differences are listed).
- Done in two parts, like step 3: part 1 is the day's log, part 2 the night report's own lines, texts, the news and
  story text.

- **Progress, 22 December 2026: step 6 part 1 done (the day's log).** Every line in today's log, the night report
  and History is now a happening: `{k: 'sold', ...}`-style data defined in `src/happened.ts` (about 80 kinds). The
  words are worked out when shown, by `src/tell.ts`, which reads only the happening and the content tables. The
  rules never import it, and `log()` only accepts a happening, so the type checker refuses a sentence.
  - Named `Happened`, not `Fact`: the game already uses "facts" for what the police know (`S.facts`).
  - Two kinds of words still ride along, because the rules don't compose them: `said` (what a person said, as the
    phrasebank or content gave it; the live voices replace exactly this) and `t` on a `line` (a content line passed
    through as written). A test fails if the rules build a content line out of a template.
  - A live voice is kept beside the line (`vq`), not written into it, so the line still says what happened.
  - Hashes match: the baseline's world hashes (which include every night-report line) are unchanged, and a
    day-by-day comparison of old and new over 984 bot days (state plus every line as words) is identical. Kinds
    the bots rarely reach have their exact old words checked in `tests/facts.js`. State hashes were rerecorded:
    the save now stores happenings instead of sentences.
  - The audit checks "on a corner" against the happening, not by reading the sentence.
  - Rules that read words are gone from the log: the Kostas lead is noticed in what people said, and the screen,
    not the rules, picks which line a live voice speaks.
  - Left for part 2, listed in `tests/facts.js`: a takeover's lines are still built as sentences in the rules
    (`takeOver`), because they also feed the news and a story.

- **Progress, 22 December 2026: step 6 part 2 done (news, texts, remarks and story outcomes).** What people say
  overnight, texts, the dealer's phone, home and raid news, racket and firm news, takeovers and story outcomes are
  happenings too (about 60 more kinds). `Words = string | Happened` is what news, a remark, a journal entry or a
  story outcome holds; the screen tells it with `words()`.
  - What the police know (`S.facts[k].t`) is a happening when it was made in play (a named grass, a pattern of jobs,
    a raid), and the content's words otherwise.
  - Sales name the item itself (`{n, k}`), not "the phone": the words are made when told. `S.lastSold` was only
    words, so it went.
  - Rules that used to read news text now read the happening: `wordKey` (is this the same news?) and `namesIn` (who
    does it name?) in `src/happened.ts`.
  - The flag on news heard late is now `hearsay` (it was `sure`, which meant the opposite).
  - A new test fails if news or a remark is built from a template in the rules; the leftovers list is empty.
  - Words match the old ones exactly over 1,074 bot days, including 90 story outcomes, with one deliberate fix:
    what the police know used to be lower-cased whole mid-sentence ("jaz okafor", "the high street"). Now only its
    first word is, unless that's a name. All 1,147 changed lines differ only in letter case. World hashes were
    rerecorded for that.
  - Still words, on purpose: tip texts and home offers (content speech with the place and deadline added; the
    Kostas lead is spotted in them, see backlog), and menu labels and hints. Those are screen text, not records of
    what happened, so they move with step 9.

### 7. Versioned saves
- New save format `v4`, holding the command log and a snapshot. Migrations run in order, one function per version,
  each tested against a real saved file in `tests/saves/`.
- A content check: an id that disappears needs a declared replacement or a removal.
- New games create every state field up front, so the type checker can drop the `!` marks added in step 2.
- **Done when:** old prototype saves are refused once with a clear "start a new game" message (owner decision
  below), and migrations have tests from then on.

### 8. Tools for seeing inside
- A dev panel behind `?dev=1`: every hidden value, set the seed, jump forward N days, export and import a replay,
  and "why" for the last outcome (the facts and tuning entries that decided it).
- **Done when:** a playtest report can include a replay that reproduces it exactly.

### 9. UI foundation (before the mobile redesign)
- Pick one way to build screens and use it everywhere. A small view library (for example Preact or Lit) costs a few
  KB and still bundles into one file. A strict plain-DOM pattern with keyed updates also works.
- The map is a separate component that knows nothing about crime. Status bar, tab bar and bottom sheet are built as
  reusable pieces.
- Text stays selectable, and redraws only touch what changed.
- **Done when:** one existing screen is rebuilt on the new pattern, and the phone smoke test covers it. The mobile
  redesign in the backlog then builds on this.

- Done in two parts: part 1 moves every screen onto Preact, part 2 moves the menu labels and hints the rules
  still build (about 70) into the screens.
- **Progress, 22 December 2026: step 9 part 1 done (screens on Preact).** Every part of the page is a Preact component
  in JSX: the status bar (`ui/cards.tsx`), the panel (`ui/panel.tsx`), the cards (`ui/cards.tsx`), the playtest card
  (`ui/playtest.tsx`) and the sheet for the night report, stories and their outcomes (`ui/sheet.tsx`). `render()` in
  `ui/render.tsx` draws each into its place. Buttons have their own handlers; `ui/input.ts` keeps only the map's taps.
  - A redraw changes only what changed: a selection in a card survives, a History day you've opened stays open, and
    the text nodes are the same nodes. The phone smoke test checks all three (the old page fails it).
  - Views are type-checked: a screen that reads a field the game doesn't have fails the build.
  - Text is escaped by Preact, so the screens no longer build HTML strings. Portraits are drawings and go in whole.
  - The map is a drawing: it still manages its own SVG, and now sits beside the components rather than among them.
  - Checked against the old page: 364 screens (6 bots, places, person pages, the debug panel, night reports, both
    phone and desktop) read the same, word for word. The one difference is a fix: the person page's "Your crew can't
    take jobs without a burner phone" hint now shows (it never did; see the backlog).
  - Preact 11.3 adds 37 KB to the page, 9 KB compressed (the page is built readable, not minified).
- **Progress, 22 December 2026: step 9 part 2 done (menus are data). Step 9 done.** The rules no longer write menu
  words. An action's label is an offer (`src/offer.ts`): what you could do and the facts that matter to it, such as who,
  how much, until when, or why not. The screen words it in `src/menu.ts` (`labelOf`, `hintOf`), the way `src/tell.ts`
  words happenings. Content's own labels and hints, and a few fixed words, stay as words.
  - Changed to offers: everything on a person's page, corners and rackets, tips, home offers, the Thursday van and the
    move on the boss. A crew member's status (`crewStatus`) and the job they did are data too.
  - Commands now check an action by its key (`keyOf`) rather than its words, so rewording a menu no longer breaks a
    replay. Command logs carry a version; one kept by an older page loads as "can't be replayed from the start".
  - Fix: sending crew on a tip used to cross off every tip at that place worded the same. It now crosses off the one
    they did (test in `tests/run.js`; the old code fails it).
  - A lint in `tests/facts.js` stops the rules building a label or hint from a template, or importing the menu words.
  - Checked: every menu, hint, role and crew status across 296 moments of 7 bot games matches the old build word for
    word; the 364-screen comparison reads the same; the world baseline matches.

After step 9, go back to the backlog, starting with the playtest balance pass and the phrasebank.

## Decisions for the owner

1. **TypeScript:** decided 21 December 2026: yes. Step 1 turns on `checkJs` first, and step 2 converts.
2. **Where it ships:** GitHub Pages, as a claude.ai artifact, or both. Live AI voices only work in an artifact. This
   decides whether voices are part of the game or an optional extra, and whether the phrasebank must carry the game
   alone (recommended: it must, with voices on top).
3. **Old saves:** decided 21 December 2026: reset them once in step 7. Protecting saves may become a requirement
   later, so step 7's versioned saves must allow migration from then on.
4. **UI approach for step 9:** decided 22 December 2026: Preact (type-checked JSX views, about 4 KB compressed).

## Risks

- **A port that drags on and stalls features.** Each step is limited to a few sessions, and `main` stays playable
  throughout.
- **Silent behaviour drift.** The replay hashes and the audit catch it. Only step 4 is allowed to move them, and it
  says so.
- **The single-file build.** Check early in step 1 that the bundled file still runs as a claude.ai artifact.
