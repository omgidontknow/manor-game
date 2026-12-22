# Working on Manor

Manor is a turn-based crime-empire game set in Thamesford, a fictional London-like city. You climb from petty
criminal to the top through the people you deal with, who remember you. It's built for phones first. The full
design is in `docs/design.md`; open work is in `docs/backlog.md`.

## Every session

- **At the start of every session, and after the conversation is compacted, read this file, `docs/design.md`,
  `docs/backlog.md` and any plan in progress** (`docs/foundations.md`, `docs/mobile.md`, or whichever the backlog
  points to).
- If the docs disagree with each other, or with how the game actually behaves, say so. Don't quietly pick one.

## Build and test

    npm ci                               # once
    npm run build                        # src/ → dist/manor.html (the game) and dist/sim.js (rules only, for Node)
    node tests/run.js                    # content lint, invariants, scenarios, balance bots, baseline (~55 s)
    node tests/modules.mjs               # the rules as real modules match the bundle (load-order mistakes)
    node tests/audit.js 40 4 --strict    # do people's words and memories match what happened?
    python3 tests/ui.py                  # phone-size smoke test (needs Playwright + Chrome or Chromium)

All five must pass before a change is done (`npm run check` runs them, plus a formatting check: `npm run format` fixes it). `tests/run.js` includes the replay baseline (`tests/baseline.js`): if a
change is meant to alter the game, rerecord it with `node tests/baseline.js --record` and say why in the commit. CI runs them on every push.

## Git and merging

- Each session works on its own branch. Commit working changes in small steps with short, clear messages, and push
  the branch. Never commit broken code.
- **`main` must always be playable**: it is what the owner playtests (published to GitHub Pages on every push).
- **Merge to `main` automatically once every check passes**: `npm run check`, a browser smoke test (below) and CI on
  the branch. Don't ask first. Only fast-forward: if `main` has moved, bring the branch up to date and check again.
- Big experiments stay on their branch until the owner says "merge it" or "bin it".
- After a merge, report the check results and end with the live build ref and a link:
  https://omgidontknow.github.io/manor-game/
- Never pipe git commands through `tail` or anything else: a failure must stop the command.

## Polish

- **It must look fantastic.** Every visual change gets screenshots on a desktop and a phone viewport before it's done.
- **All interface text stays selectable.** A redraw must never wipe a selection or stop one starting. Only the map,
  its marks and drag handles may opt out.

## How the code is built (enforced by tests)

- **The rules are headless and deterministic.** `src/sim` never touches the page, the clock or `Math.random`. Each
  system has its own dice from the game's seed (`rnd` and `chance` in `src/core.ts`), so a change to one doesn't reshuffle the others.
- **Every input is a command** (`src/sim/step.ts`). The screen sends commands and never changes the game itself; the
  save keeps the command log, and any game replays exactly.
- **The night is an ordered list of systems** (`NIGHT` in `src/sim/day.ts`), each declaring what it writes.
- **The rules record what happened as data** (`src/happened.ts`); `src/tell.ts` and `src/menu.ts` put it into words.
  Rules never hold player-facing sentences.

## How we work

- **Fix the rule, not the case.** When a playtest report shows something wrong ("Dex is still at the Arches"),
  find the general rule that failed, fix it for everyone it applies to, and say what the rule is.
- **Every fix gets a test** that would have failed before it. Name the test after the rule.
- **Update `docs/design.md` and `docs/backlog.md` in the same commit** as the change. The design doc describes
  the game as it is; the backlog says what's left.
- **Numbers live in `src/tuning.ts`.** Content and words in `src/content/`. Rules in `src/sim/`. The screen in
  `src/ui/`. Rules never touch the screen. See README.md for the layers and the module load-order rules.
- Keep balance honest: if a change moves the balance bots, say so and say why; don't tune a test to pass.

## Realism

- Don't invent real-world facts (police powers, sentencing, how a crime is actually done): cite a source, ask the
  owner, or mark it unverified.
- Tag each mechanic REAL, SIMPLIFIED or INVENTED in `docs/design.md`.
- When the owner asks "is it realistic?", answer and wait. If a request would break realism badly, give the
  real-world version first.

## Working with the owner

- The owner reads on a phone: keep replies short and put the detail in files. After each change, say what changed
  and how to test it.
- "backlog: …" adds a numbered item to `docs/backlog.md`; "do N" builds item N.
- Say so before a change that touches lots of files or removes a feature.
- Use subagents only when asked.

## Rules of the game's world (each one is enforced by tests)

- **No meters.** The player never sees a number for how someone feels, their heat or their standing. It shows
  through people, places and what they say.
- **Nothing anyone says is untrue.** People only mention what their memories hold or what is true right now.
  A memory records what the player actually did, in the speaker's words, with witnesses only if they were there.
- **One spoken line per update.** A tip, an offer or a warning is one thing someone says, with the where and the
  when in their own words. No separate "★ note". A thing got and sold the same day is one update.
- **Dates, never day numbers.** Day 1 is Monday 3 March. Past days are said the way people say them ("last Monday",
  "back in March"); coming ones by name ("Friday", "the 22nd"). A weekday is only named where the rules back it.
- **Consequences follow from what the work is** (theft, errand, deal, squeeze): wording and effects both.
- **Help, work and orders need a relationship.** Nobody gives a stranger work, orders or lets them help.
- **People who leave a crew leave its places.** Where someone is follows from what they're doing.

## People and the phrasebank

- Every character in `NPCS` needs a `crowd` (estate, firm, trade, cool, posh, local, police) and a voice sheet in
  `src/content/voices.ts`. See "Adding a person" in the design doc.
- What people say comes from `src/content/lines.ts`, spoken through `src/sim/speech.ts`. Growing it follows
  "Growing the phrasebank" in the design doc: generate a batch, judge it in a separate pass against the rules and
  the voice sheet, run the tests, review, and commit one batch per commit.
- Crowd lines name no character, place or amount. Anything specific comes through a slot the game fills.
- Live AI voices (`src/ui/voice.ts`) are an opt-in experiment and only work inside a claude.ai artifact.

## Playtesting

Every push to `main` that passes the tests is published to GitHub Pages (`.github/workflows/pages.yml`), with the
phrasebank voices. Live AI voices only run when the built `dist/manor.html` is uploaded as a claude.ai artifact.
