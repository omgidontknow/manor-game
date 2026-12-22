# Manor: backlog

Open work, copied from the Backlog sheet on 21 December 2026. From here on, this file is the backlog: update it in the same commit as the change. Finished work lives in the git history and in docs/design.md.

Priority: **Now**, **Next**, **Later**. Each item keeps its number for good: "do N" builds item N, and a new item ("backlog: …") takes the next free number, 48 onwards. A finished item comes off the list; its number isn't reused.

## Now

| # | Item | Area | Notes |
| --- | --- | --- | --- |
| 1 | Foundations: modules, types, pure step, saves | Engineering | Plan in docs/foundations.md, steps 0–9 in order, no new features meanwhile. Steps 0 (baseline) and 1 (modules, esbuild) done. Step 2 (TypeScript) done: full strict mode on and required in checks, and ids are string-literal unions (a typo fails to compile). Step 3 part 1 done: every input is a command, the save keeps a command log, and games replay exactly (debug panel: show or check the replay). Part 2 done: the rules are given the state they work on, never a global; two games can run side by side. Step 4 done: each system has its own dice, so a change to one no longer reshuffles the others. Step 5 done: the night is an ordered list of systems, each declaring what it writes (checked every night). Step 6 (facts first) next. TypeScript and old saves (reset once) decided; two owner decisions left at the end of the plan. |
| 2 | Playtest balance: tips, homes, raids and boss mode | Balance | Everything so far is tuned by bots, not by play. Bots are raided in most runs and arrested 4–5 times in 60 days. |
| 3 | Work out total awareness (`rep`) live | Engineering | A stored copy refreshed only at certain moments; the city's reveal reads the stale copy. Working it out live changes when places appear (foundations step 5). |
| 4 | Check live NPC voices work end to end | Voices | Opt-in now (Playtest panel). Never seen working in testing: the sandbox can't reach Claude. |

## Next

| # | Item | Area | Notes |
| --- | --- | --- | --- |
| 45 | The map looks more alive | Interface | Owner: "still feeling a bit demo-y". Ideas to pick from: textured, varied buildings with shadows and rooftop detail; a little life on the streets (a few cars and people moving, lit windows in the evening); landmark drawings for key places (the pub sign, the station canopy, the Arches) instead of plain circles; each area with its own feel (estate tower blocks, High Street shopfronts). |
| 46 | A criminal feel across the interface | Interface | Ideas to pick from: a darker wet-night palette; grainy CCTV-style textures; stamped or redacted type for what you've heard the police know; your territory shown as tags on the map. |
| 47 | Standing shown by small changes of style | Interface | No labels, no numbers: a hidden stage (0–4) from the ladder you're on, set once per step up and faded in. Ideas: colours deepen (faded paper and red at first, richer later); thin borders turn from grey to faint brass; headings tighten and gain weight; buttons go from flat to a slight raised finish; a thin warm rim on the faces of people loyal to you; your flat and the places you hold drawn in bolder, warmer ink. Also through the world, not style: how a room reacts when you walk in, the line under each face, who comes looking for you. |
| 48 | The dealer's phone is awkward | Interface, Money | Playtest: the phone only sells deals you're carrying, but stop and search pushes you to keep them at the flat, and once your actions are used up you can't drop off or collect them (both are free). Options to weigh: let the phone sell from your stash at home, or let drop-off and pick-up at home work after your actions run out. |
| 49 | A second dealer's phone | Money | Playtest: with a phone already, Ricky offered another (“Lad from Saltwharf is getting out… £300”). Decide whether two phones add up (more customers) or the offer shouldn't come; if two can be held, it's never the same lad getting out twice. |
| 50 | A way for the case to shrink | Police | Playtest: case strength only drops on arrest, the look change, or giving Webb something, so you can get stuck. Options: old clues fade over quiet weeks (real cases do go cold), or other ways to weaken them. |
| 51 | A new look works on what the police have | Police | Playtest: a haircut should take the hoodie clue off whenever the police hold it, even if you don't know they do. Also find a better match than hoodie and haircut (a description and the change that beats it). |
| 52 | Some actions once a day | Actions | Playtest: two haircuts in one day, or the broken drier twice, makes no sense. One general rule for once-a-day actions, plus a pass through every action to find the others. |
| 53 | Rackets and firms come up in talk first | Story, Pacing | People mention rackets and firms before you can run them; later chats nudge you towards what each needs (a lock-up, a crew, meeting Gaz, Anjali or Steve). Slowly: a little at a time, never the whole picture early on. |
| 54 | Warnings say roughly when | Police, Interface | Playtest: “Word is the police know this: a flat on the Ferndale estate was burgled…” didn't ring a bell. Say vaguely how old the clue is (“back in the spring”, “a few weeks back”). The owner thinks they asked for this before; no earlier item was found. |
| 55 | Did grassing show? | Story | Playtest: after grassing (“on the Anchors”: nothing by that name in the game; Webb on Ray or the Thursday van are the only grassing), the owner couldn't tell whether people saw them differently. Today it only matters if word gets out. It was telling Webb about the Thursday van, and word got out: Ray holds a heavy grudge, Ferndale standing dropped and people there remember you as a grass, but little of it shows. Make the effect felt. |
| 56 | Heat in proportion to the crime | Police, Balance | Playtest: a £25 theft should draw far less attention than a stolen car, so risk can be weighed against reward. Today each job's attention is set by hand (0.5–2.5), loosely by kind of job, not by what was taken. Scale it with the value or seriousness, and let evidence (case clues) follow the same rule. |
| 57 | Callbacks name what happened | Story, Interface | Playtest: Bernie said “After what happened last Saturday” and the owner couldn't remember what. A line that makes up for an earlier hurt says when but not what (reveal.ts memNote, `amends`). Rule: always name the hurt briefly (“after the phone you sold him turned out to be tracked, last Saturday”). |
| 58 | Shona trusted a known grass with the count | Story | Playtest: after word got out that you'd grassed on Ray's van, Shona still asked you to help with the count. She does remember it (“grassed to the police”), but who asks favours goes by closeness, not that memory. Rule: someone who knows you grassed doesn't trust you with money or secrets (asks, offers), whatever their closeness. |
| 59 | Map labels clash when zoomed out | Map | Playtest: place names keep their size as you zoom out, so they run into each other. Scale them with the zoom, or thin them out (most important first) when they'd overlap. |
| 60 | Desktop: more room under the place panel | Interface | Playtest: on desktop the place panel (capped near 56% of the height) and the tab cards under it (Today, Phone, You, Crew) squash each other. Rethink the split: more height for whichever is in use, or move the cards beside the panel on wide screens. |
| 61 | Crew texts about nothing | Story | Playtest: “Text from Jaz: Sorted. Same again tomorrow?” meant nothing. It's a stock crew text (content/asks.ts TEXTS.crew) sent at random, not about anything that happened, so it can be untrue. Rule: a text that refers to something must be about a real happening (the job they did today, by name); stock lines stay only if they claim nothing. Check the corner texts the same way. |
| 62 | “Make your move” says the wrong thing | Story, Interface | Playtest: “Shona barely knows who you are. Nobody would follow you” while you and Shona are warm. The gate is the boss's awareness of you (≥ 5, T.boss.coupAwareness: how much they've heard of what you've done), not closeness, so the words are untrue. Say what's missing (“You're not enough of a name yet”), and consider showing progress through people (“Lee's heard of you; Dex hasn't”). Check other hints that say “knows you” for the same mix-up. |
| 5 | New places open up too fast | Pacing | Playtest: the number of new places grows too fast, too much to take in. Slow the reveal (fewer at once, spaced out, each with a reason to go), and check it against "Check founding a firm is reachable", which needs the map. |
| 6 | Look back at big moments | Interface | Arrests and story events should be easy to find and reread later. History keeps 90 nights; arrests now keep their full account (where, what was seized, what Webb put to you) and History says what was seized, but story events (what was put to you, what you chose) aren't kept at all. Keep the full account, mark these nights in History, maybe a "Big moments" list. |
| 7 | Check: a firm with nobody left to run it | Rules | When a firm's last member goes (`firmSucceed` in `sim/firm.ts`), its boss becomes nobody. Some code still assumes every firm has a boss (the Novaks' `firmMove` reads its regard), and would fail if it reached one. `firmBossName` assumes it too, but nothing calls it. Found while turning on strict types; marked with `!` for now. Check whether play can reach it. |
| 8 | Become boss of any firm | Firms | Owner's expectation: the player can end up running any firm, not just the Arches. Today only the Arches can have you as boss (`takeOver` in sim/boss.ts); the other firms can only answer to you through someone you install. The types already allow it (`BossId` on every firm). Needs a way in for each firm (coup, heir, buy-out), what changes when you run it, and the Novaks' and Quinlans' stories reworked to match. |
| 9 | Cheaper supply from Connie never happens | Rules | `sim/boss.ts` charges `T.boss.supplyCheap` when the firm's `connie` flag is set, but nothing ever sets it, so every corner pays full supply. Found while typing the firm in foundations step 2; left as it was so the step changes nothing. |
| 10 | Grow the phrasebank to ~3,500 lines | Voices | See "Growing the phrasebank" in docs/design.md: targets, rules, generate → judge → test → review, one commit per batch. |
| 11 | Own lines for every character | Voices | Step 4 of "Adding a person". ~30 characters have own lines; 36 speak only from their crowd. Good first batch. |
| 12 | Requests whose words don't match their deadline | Writing | Tips and 'tonight'/'tomorrow' asks are fixed and tested. Check the remaining asks ("this week", no time word) read true against their deadlines. |
| 13 | Balance test sensitivity | Tests | Now 32 seeds. Varied bot about +£40 over 40 days. Watch for drift. |
| 14 | Check founding a firm is reachable in normal play | Empire | Map revealed: a firm-building bot founds in 6/12 games; otherwise rarely. Consider home as a base, or fewer rackets to start. |
| 15 | When Ilona gets the yard instead of you | Empire | If Marek is lifted before you can install anyone, the Novak story stops. Give a way on. |
| 16 | Firms that need each other: supply, territory, tribute, war | Empire | Novak imports supply your corners; deals cut costs, wars cut supply. Borough owners. |
| 17 | Check LLM replies before showing them | Voices | Right speaker, no names or numbers the facts don't contain, a length limit; fall back to the phrasebank line. |
| 18 | Front business and the financial investigator | Money | Unexplainable cash draws an investigator. First front: laundrette, takeaway, pawnshop or car wash. |
| 19 | Arrest pipeline and playable prison | Police | Warning signs, raid, charge, conviction. Today: staged warnings, a day's notice, the arrest, release under investigation and 7 days before Webb can come again. |
| 20 | Realism: cash seizure and home search on arrest | Police | Half your cash is taken (a quarter with a solicitor) and everything you carry. Real practice (search on arrest, seizure of suspected criminal cash) needs a source or the owner's call before changing. |

## Later

| # | Item | Area | Notes |
| --- | --- | --- | --- |
| 22 | More people you can recruit | Crew | Only Jaz, Ricky, Nadia, Sully plus walk-outs. Consider Gaz, Cormac, Kyle, Mick, Anjali. |
| 23 | Bots never befriend Ilona | Empire | Her route is tested directly but rarely reached naturally. |
| 24 | The Quinlans: back an heir or squeeze the rackets | Empire | Siobhan vs Declan; the loser never forgets. |
| 25 | The top, and holding it | Empire | Every firm answers, pays or fights you. Decided: the game carries on; holding power is the challenge; losing a firm is possible but rare. |
| 26 | Check pacing of taking the Arches | The Arches | Heir route waits for Ray's arrest (~day 45). Climbing bot reached the top in 3/10 games. |
| 27 | The day's log as structured facts | Engineering | Your own actions are still stored as sentences. |
| 28 | Legal costs | Money | Solicitors and bail that matter more as you rise. |
| 29 | Visible spending and reactions | Money | A car, clothes, a table at Velvet: respect, envy, attention. |
| 30 | Community spending | Money | Rec ground lights, helping Maureen: goodwill that protects you. |
| 31 | Rival bidding | Money | Firms bid for the same people, businesses and leases. |
| 32 | Ashby Green mews house; safe house; status of where you live | Home | Clean money and references; a separate place for stock; respect and resentment as you move up. |
| 33 | Power struggles for Saltwharf, Velvet, the Novaks and the Quinlans | Firms | Only the Arches has succession, coups and takeovers. |
| 34 | Upper rungs | Firms | Laundering at scale, imports through the docks, tribute, Councillor Bancroft. |
| 35 | More active DS Webb and DI Nair | Police | Mostly passive beyond events and the arrest. |
| 36 | NPC schedules; movement costs | World | People stay at one place; travel is free. |
| 37 | Typed natural-language input | Voices | An LLM maps typed words to an action the game offers; the rules still decide. |
| 38 | Move remaining prices into tuning | Engineering | Some prices are still in action text. |
| 39 | Versioned save migrations with tests | Engineering | One version with ad-hoc migration today. |
| 40 | Give Kostas a tie | People | He has no friends or rivals, so news doesn't travel through him. |
| 41 | Check the police ring and street descriptions don't read as a meter | Interface | The only heat cues outside people. |
| 42 | Personal threads; secrets; being remembered; portraits with history; felt absence; overheard scenes; people grown by events | People | The character-depth list from the design doc. |
| 43 | Tag the Kostas lead in content | Rules | The lead is spotted by matching words ("Ray's gear… Thursday") in what people say. Tag the story, tip or line that carries it instead, so tip texts and home offers can become happenings too (step 6 left them as words for this). |
| 44 | Extend the audit to NPC voices | Tests | Make each line carry the fact it depends on, so it's checked when shown. |
