# Manor: source

The game is built from `src/` into one HTML file.

    python3 build.py        # → dist/manor.html (the game), dist/sim.js (rules only)
    node tests/run.js       # content lint, invariants, replay determinism, balance bots
    node tests/audit.js 40 4 --strict   # people's words and memories match what happened
    python3 tests/ui.py     # phone-size smoke test: no errors, no meters on screen

Design: `docs/design.md`. Open work: `docs/backlog.md`. How to work on it: `CLAUDE.md`.

## Layers

Each layer only uses the ones above it.

| Layer | Files | Holds |
| --- | --- | --- |
| Tuning | `src/tuning.js` | Every balance number, by system (`T.police.searchMax`, …) |
| Content | `src/content/*.js` | Places, people, ties, favours, intel, portraits, actions and jobs, story events, memory types, homes, tips, map art |
| Core | `src/core.js` | State, save format and migration, seeded dice, shared helpers |
| Reveal | `src/reveal.js` | Turns hidden values into words (moods, manner, street feel). Nothing else may show them |
| Vocabulary | `src/sim/verbs.js`, `src/sim/stories.js` | The conditions, effects and placeholders that actions and story events are written in |
| Rules | `src/sim/*.js` | Police, memory, people, jobs, the Arches, other firms, city reveal, tips, standing, the day, turns, loading |
| Interface | `src/ui/*.js`, `src/boot.js` | Screens, map, portraits, NPC voices, input |

The rules never touch the screen. They call `UI.changed()` and `UI.dayEnded()`,
which the interface fills in, so `dist/sim.js` runs headless in Node for tests.

## Not yet done

See `docs/backlog.md`.
