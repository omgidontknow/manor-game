# Manor: backlog

Open work, copied from the Backlog sheet on 21 December 2026. From here on, this file is the backlog: update it in the same commit as the change. Finished work lives in the git history and in docs/design.md.

Priority: **Now**, **Next**, **Later**.

## Now

| Item | Area | Notes |
| --- | --- | --- |
| Foundations: modules, types, pure step, saves | Engineering | Plan in docs/foundations.md, steps 0–9 in order, no new features meanwhile. Steps 0 (baseline) and 1 (modules, esbuild) done. Step 2 (TypeScript) done: full strict mode on and required in checks, and ids are string-literal unions (a typo fails to compile). Step 3 part 1 done: every input is a command, the save keeps a command log, and games replay exactly (debug panel: show or check the replay). Part 2 done: the rules are given the state they work on, never a global; two games can run side by side. Step 4 done: each system has its own dice, so a change to one no longer reshuffles the others. Step 5 done: the night is an ordered list of systems, each declaring what it writes (checked every night). Step 6 (facts first) next. TypeScript and old saves (reset once) decided; two owner decisions left at the end of the plan. |
| Playtest balance: tips, homes, raids and boss mode | Balance | Everything so far is tuned by bots, not by play. Bots are raided in most runs and arrested 4–5 times in 60 days. |
| "Lie low" does nothing | Bug | Its hint says police attention fades faster tonight, but it only lowered a value nothing reads (found in foundations step 5). Fix: make it cool the heat where you've been seen faster. Changes the balance, so needs bot numbers before and after. Owner: fix it together with the arrest work below. |
| Work out total awareness (`rep`) live | Engineering | A stored copy refreshed only at certain moments; the city's reveal reads the stale copy. Working it out live changes when places appear (foundations step 5). |
| Check live NPC voices work end to end | Voices | Opt-in now (Playtest panel). Never seen working in testing: the sandbox can't reach Claude. |

## Next

| Item | Area | Notes |
| --- | --- | --- |
| Arrests: out of the blue, and outcomes may not match the report | Police | Playtest: arrests feel sudden, and what the night report says happened (what was seized, cash, the solicitor, the lost morning) may not be what the game actually did. Check every arrest outcome against its report line (an audit rule), and look at the warning signs before one. Goes with "Arrest pipeline and playable prison" and "Look back at big moments", and fix "Lie low" at the same time (owner). Step 6 part 1 records stop-and-searches as happenings; the arrest's own report lines become happenings in part 2, so they can be checked against what was done. |
| New places open up too fast | Pacing | Playtest: the number of new places grows too fast, too much to take in. Slow the reveal (fewer at once, spaced out, each with a reason to go), and check it against "Check founding a firm is reachable", which needs the map. |
| Look back at big moments | Interface | Arrests and story events should be easy to find and reread later. History keeps 90 nights, but an arrest shows only "arrested": what Webb said, what was seized and the solicitor are lost, and story events (what was put to you, what you chose) aren't kept at all. Keep the full account, mark these nights in History, maybe a "Big moments" list. |
| Check: a firm with nobody left to run it | Rules | When a firm's last member goes (`firmSucceed` in `sim/firm.ts`), its boss becomes nobody. Some code still assumes every firm has a boss (the Novaks' `firmMove` reads its regard), and would fail if it reached one. `firmBossName` assumes it too, but nothing calls it. Found while turning on strict types; marked with `!` for now. Check whether play can reach it. |
| Become boss of any firm | Firms | Owner's expectation: the player can end up running any firm, not just the Arches. Today only the Arches can have you as boss (`takeOver` in sim/boss.ts); the other firms can only answer to you through someone you install. The types already allow it (`BossId` on every firm). Needs a way in for each firm (coup, heir, buy-out), what changes when you run it, and the Novaks' and Quinlans' stories reworked to match. |
| Cheaper supply from Connie never happens | Rules | `sim/boss.ts` charges `T.boss.supplyCheap` when the firm's `connie` flag is set, but nothing ever sets it, so every corner pays full supply. Found while typing the firm in foundations step 2; left as it was so the step changes nothing. |
| The person screen's burner hint never shows | Interface | `ui/render.ts` tests `crew.length`, but no `crew` is defined there: it finds the page's `<ul id="crew">`, so the "crew can't take jobs without a burner" hint is never shown. Found in foundations step 1; left as it was so the step changes nothing. |
| Grow the phrasebank to ~3,500 lines | Voices | See "Growing the phrasebank" in docs/design.md: targets, rules, generate → judge → test → review, one commit per batch. |
| Own lines for every character | Voices | Step 4 of "Adding a person". ~30 characters have own lines; 36 speak only from their crowd. Good first batch. |
| Requests whose words don't match their deadline | Writing | Tips and 'tonight'/'tomorrow' asks are fixed and tested. Check the remaining asks ("this week", no time word) read true against their deadlines. |
| Balance test sensitivity | Tests | Now 32 seeds. Varied bot about +£40 over 40 days. Watch for drift. |
| Check founding a firm is reachable in normal play | Empire | Map revealed: a firm-building bot founds in 6/12 games; otherwise rarely. Consider home as a base, or fewer rackets to start. |
| When Ilona gets the yard instead of you | Empire | If Marek is lifted before you can install anyone, the Novak story stops. Give a way on. |
| Firms that need each other: supply, territory, tribute, war | Empire | Novak imports supply your corners; deals cut costs, wars cut supply. Borough owners. |
| Check LLM replies before showing them | Voices | Right speaker, no names or numbers the facts don't contain, a length limit; fall back to the phrasebank line. |
| Front business and the financial investigator | Money | Unexplainable cash draws an investigator. First front: laundrette, takeaway, pawnshop or car wash. |
| Arrest pipeline and playable prison | Police | Warning signs, raid, charge, conviction. Arrest is one step today. |
| Mobile redesign | Interface | Map with a bottom sheet for the place panel; tab bar (Map · Today · Phone · You · Crew); the burner as message threads; night report as swipeable cards; collapse unavailable actions; bigger map tap targets; sticky status bar; Playtest behind a menu. |

## Later

| Item | Area | Notes |
| --- | --- | --- |
| More people you can recruit | Crew | Only Jaz, Ricky, Nadia, Sully plus walk-outs. Consider Gaz, Cormac, Kyle, Mick, Anjali. |
| Bots never befriend Ilona | Empire | Her route is tested directly but rarely reached naturally. |
| The Quinlans: back an heir or squeeze the rackets | Empire | Siobhan vs Declan; the loser never forgets. |
| The top, and holding it | Empire | Every firm answers, pays or fights you. Decided: the game carries on; holding power is the challenge; losing a firm is possible but rare. |
| Check pacing of taking the Arches | The Arches | Heir route waits for Ray's arrest (~day 45). Climbing bot reached the top in 3/10 games. |
| The day's log as structured facts | Engineering | Your own actions are still stored as sentences. |
| Legal costs | Money | Solicitors and bail that matter more as you rise. |
| Visible spending and reactions | Money | A car, clothes, a table at Velvet: respect, envy, attention. |
| Community spending | Money | Rec ground lights, helping Maureen: goodwill that protects you. |
| Rival bidding | Money | Firms bid for the same people, businesses and leases. |
| Ashby Green mews house; safe house; status of where you live | Home | Clean money and references; a separate place for stock; respect and resentment as you move up. |
| Power struggles for Saltwharf, Velvet, the Novaks and the Quinlans | Firms | Only the Arches has succession, coups and takeovers. |
| Upper rungs | Firms | Laundering at scale, imports through the docks, tribute, Councillor Bancroft. |
| More active DS Webb and DI Nair | Police | Mostly passive beyond events and the arrest. |
| NPC schedules; movement costs | World | People stay at one place; travel is free. |
| Typed natural-language input | Voices | An LLM maps typed words to an action the game offers; the rules still decide. |
| Move remaining prices into tuning | Engineering | Some prices are still in action text. |
| Versioned save migrations with tests | Engineering | One version with ad-hoc migration today. |
| Give Kostas a tie | People | He has no friends or rivals, so news doesn't travel through him. |
| Check the police ring and street descriptions don't read as a meter | Interface | The only heat cues outside people. |
| Personal threads; secrets; being remembered; portraits with history; felt absence; overheard scenes; people grown by events | People | The character-depth list from the design doc. |
| Tag the Kostas lead in content | Rules | The lead is spotted by matching words ("Ray's gear… Thursday") in what people say. Tag the story, tip or line that carries it instead, so tip texts and home offers can become happenings too (step 6 left them as words for this). |
| Extend the audit to NPC voices | Tests | Make each line carry the fact it depends on, so it's checked when shown. |
