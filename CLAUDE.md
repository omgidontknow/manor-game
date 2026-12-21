# Working on Manor

Manor is a turn-based crime-empire game set in Thamesford, a fictional London-like city. You climb from petty
criminal to the top through the people you deal with, who remember you. It's built for phones first. The full
design is in `docs/design.md`; open work is in `docs/backlog.md`.

## Build and test

    npm ci                               # once
    npm run build                        # src/ → dist/manor.html (the game) and dist/sim.js (rules only, for Node)
    node tests/run.js                    # content lint, invariants, scenarios, balance bots, baseline (~55 s)
    node tests/modules.mjs               # the rules as real modules match the bundle (load-order mistakes)
    node tests/audit.js 40 4 --strict    # do people's words and memories match what happened?
    python3 tests/ui.py                  # phone-size smoke test (needs Playwright + Chrome or Chromium)

All five must pass before a change is done (`npm run check` runs them, plus a formatting check: `npm run format` fixes it). `tests/run.js` includes the replay baseline (`tests/baseline.js`): if a
change is meant to alter the game, rerecord it with `node tests/baseline.js --record` and say why in the commit. CI runs them on every push.

## How we work

- **Fix the rule, not the case.** When a playtest report shows something wrong ("Dex is still at the Arches"),
  find the general rule that failed, fix it for everyone it applies to, and say what the rule is.
- **Every fix gets a test** that would have failed before it. Name the test after the rule.
- **Update `docs/design.md` and `docs/backlog.md` in the same commit** as the change. The design doc describes
  the game as it is; the backlog says what's left.
- **Numbers live in `src/tuning.ts`.** Content and words in `src/content/`. Rules in `src/sim/`. The screen in
  `src/ui/`. Rules never touch the screen. See README.md for the layers and the module load-order rules.
- Keep balance honest: if a change moves the balance bots, say so and say why; don't tune a test to pass.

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
