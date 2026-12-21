# Manor: source

The game is built from `src/` (ES modules) into one HTML file by esbuild.

    npm ci                  # once: installs esbuild and TypeScript
    npm run build           # → dist/manor.html (the game), dist/sim.js (rules only)
    node tests/run.js       # content lint, invariants, replay determinism, balance bots, baseline
    node tests/modules.mjs  # the rules as real modules behave exactly like the bundle
    node tests/audit.js 40 4 --strict   # people's words and memories match what happened
    python3 tests/ui.py     # phone-size smoke test: no errors, no meters on screen
    npm run check           # all of the above
    npm run types           # type-check the JS (reports only, until step 2 of docs/foundations.md)

Design: `docs/design.md`. Open work: `docs/backlog.md`. How to work on it: `CLAUDE.md`.

## Layers

Each layer only uses the ones above it.

| Layer | Files | Holds |
| --- | --- | --- |
| Tuning | `src/tuning.js` | Every balance number, by system (`T.police.searchMax`, …) |
| Content | `src/content/*.js` | Places, people, ties, favours, intel, portraits, actions and jobs, story events, memory types, homes, tips, map art |
| State | `src/state.js` | The game state `S` (changed only through `setS`) and three ways of reading a person (`N`, `regard`, `short`) that content may use |
| Core | `src/core.js` | Save format and migration, seeded dice, shared helpers |
| Reveal | `src/reveal.js` | Turns hidden values into words (moods, manner, street feel). Nothing else may show them |
| Vocabulary | `src/sim/verbs.js`, `src/sim/stories.js` | The conditions, effects and placeholders that actions and story events are written in |
| Rules | `src/sim/*.js` | Police, memory, people, jobs, the Arches, other firms, city reveal, tips, standing, the day, turns, loading |
| Interface | `src/ui/*.js`, `src/boot.js` | Screens, map, portraits, NPC voices, input |

## Modules and load order

Every file is an ES module with explicit `import`s and `export`s. Entries: `src/sim/index.js` (the rules, for
`dist/sim.js`) and `src/main.js` (the game). Load order matters, because content files fill shared tables (`LOCS`,
`NPCS`, `ACTS`, `STORIES`, …) as they load:

- Content never imports the rules. It loads first, in the order `src/sim/index.js` lists it.
- A rules module that adds to shared tables does it in an `init` function, which `src/sim/init.js` runs once all
  content has loaded (`initVerbs`, `initNovaks`, `initOwn`, `initStories`, in that order).
- Nothing may read another module's value while loading unless that module has already loaded. `tests/modules.mjs`
  catches a mistake here: real modules throw, where the bundle would silently read `undefined`.
- An imported value can't be assigned. A value another module changes has a setter in its own module (`setS`,
  `setACTING`, …).

The rules never touch the screen. They call `UI.changed()` and `UI.dayEnded()`,
which the interface fills in, so `dist/sim.js` runs headless in Node for tests.

## Not yet done

See `docs/backlog.md`.
