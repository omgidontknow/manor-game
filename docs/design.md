# Manor: design

**Working title:** *Manor*, London slang for your patch (“my manor”). Set in Thamesford, a fictional city modelled on London.

Manor is a turn-based crime game about climbing from petty criminal to the power behind a city’s underworld, where every NPC remembers you and nothing about your standing is shown as a number. This doc runs from vision to detail: **Part 1** says what the game is and why, **Part 2** specifies how the prototype works today, **Part 3** explains how to create new NPCs, **Part 4** sets out engineering principles for a from-scratch build, and **Part 5** lists what’s next. The playable prototype is built from this repository (see README.md).

# Part 1: Vision

## Vision and pillars

A top-down, open-world crime game set in a gritty UK city. The player rises from petty criminal to the power behind a regional criminal network. The story isn’t scripted: it comes from NPCs who remember you, hold positions in a hierarchy and scheme for themselves.

- **NPCs are the game.** Nemesis-style criminals and police with memory, relationships, ambition and rank. This is the core focus.
- **Status through people, not meters.** There are no bars or scores for heat, reputation or standing. The player learns where they stand from what people say, how they’re treated, which doors open and who comes looking for them.
- **Heat over grind.** Repetition is punished by a world that notices patterns. Progress means going bigger, subtler and more delegated, not doing more of the same.
- **Criminal to the end.** The ladder tops out in criminal power, not legitimacy. Legitimate businesses exist only as tools: fronts, laundering, cover.
- **People talk back.** The player chooses what to do from menus (typed input may come later); every NPC answers in their own voice, written by an LLM from their memories and mood.
- **Systems over spectacle.** No 3D. A readable city map, a living hierarchy and consequences the player can trace back to their choices.

## Setting, tone and protagonist

**Setting.** Thamesford, a fictional city modelled on modern London: grounded and recognisable, not parody. It has invented boroughs, estates, high streets, markets, railway arches, a river, and a working port for tier 5 imports. Every place, firm, business, official and person is fictional, so each district can be designed around gameplay.

**Tone.** Gritty and grounded. Real-world crime like county lines can appear where it hits hardest, through the people involved rather than through graphic content. The game shows consequences without preaching. Exploited NPCs (runners, kids, addicts) are full NPCs with memory, so harm comes back as people, not just numbers.

**Violence.** The emphasis is on criminality, not violence. The player can’t die, only be injured. An injury puts you out of action for a while, and your crew carry on without you watching. Violence is a costly last resort: it brings far more heat and evidence than other approaches, and the people involved remember it.

**Protagonist.** A fixed origin (who they are, where they’re from, why they start) and a personality shaped by play. How you treat people, which crimes you choose and what lines you cross change how NPCs read you and how the protagonist talks. The LLM voices them using an evolving character profile.

## The ladder

The player climbs five tiers, from doing crime personally to controlling the supply other criminals depend on. Each tier moves the player one step further from the street and opens a new kind of threat.

| Tier | What you do | Main threat | Your personal heat |
| --- | --- | --- | --- |
| 1. Street | Petty jobs and running for others. Building a name | Local police, bigger fish | High: you do everything yourself |
| 2. Crew | Hold a corner or patch, recruit loyalists, first rival | Rival crew, CID | High, starting to spread to crew |
| 3. Operations | Run several rackets. Take over businesses as fronts and launder through them | Rival firms, informants | Falling: crew carry the risk |
| 4. Territory | Control districts, tax other operators, bribe police and council | Organised crime unit, coups from below | Low but persistent: the case file grows |
| 5. Network | Control supply: imports through the port, wholesale to other firms. A corruption web reaching institutions | National agency, overseas suppliers, your own lieutenants | Indirect: they need people to flip on you |

**The top is criminal power.** At tier 5 you aren’t a businessman. You’re the firm other firms buy from, insulated by layers of people. Legitimate businesses run through every tier, but only as fronts, laundering routes and cover. They never become the goal.

**How the climb works.** The rungs are the shape of the journey, not a meter. Underneath, standing is local and personal: each person forms their own view of the player and passes it on to the people they’re tied to, each community’s opinion is the sum of its members’ views, and each police officer knows their face to a different degree, sharing it with colleagues (most closely within their own borough). Moving up means those measures rising in the right places, plus the right people in place (a fence, a supplier, a bent officer, a port contact) and the means to handle money at that scale. Petty money alone never gets the player to the next rung.

The player never sees a rung number. They know they’ve climbed because the world tells them: gossip that “people on the estate know your name”, a boss who will now see them, a firm that offers work instead of a warning, an officer who has started asking who they run with.

## Heat, evidence and anti-grind

Repeating the same crime should become self-defeating. The world adapts to it, so there’s no need for an artificial cap. Players are pushed towards bigger, subtler and more delegated crime.

**Two kinds of heat**

- **Attention:** short-term police presence in an area and on you. It fades over days if you lie low.
- **Evidence:** discrete facts in the police case file (“drives a blue Astra”, “known associate: Dex”). It never fades. It only goes away through action: dumping the car, leaning on a witness, a bent officer losing an exhibit, giving them a fall guy.

**What stops grinding**

- **Patterns get linked.** Repeating the same crime type, area or time of day lets police connect incidents into one case. Varying your method slows the case file down.
- **Markets saturate.** Fences pay less for goods they keep seeing. Flooding a patch lowers the price.
- **Targets harden.** Shops you keep hitting fit shutters and CCTV, and locals stop carrying cash.
- **Dirty cash is a liability.** Cash is stored physically, can be stolen or seized, and spending it visibly raises attention. Spending it properly needs fronts and laundering.
- **Reputation caps out.** Repeat petty crime stops earning respect after the first few times. Bigger opportunities need reputation.
- **Heat per pound falls as you scale.** Bigger jobs bring more heat overall but far less per pound. Delegating moves heat onto crew, and crew under pressure can turn informant.

**Feedback comes through people.** There’s no heat meter. The fence complains, a lieutenant mentions plain-clothes officers asking around, a shopkeeper recognises you.

## NPC system

Every significant NPC has a rank, a personality, a memory and a relationship with you. Their behaviour comes from those things, not from a script. This is the heart of the game.

**Hierarchy**

- Each faction (rival crews, the player’s own firm, the police) is a tree of ranks, e.g. runner → dealer → lieutenant → boss.
- When someone falls (arrested, killed, disgraced, retired), the people below compete to replace them. Their traits and relationships decide who wins.
- NPCs scheme without you. They make alliances, betray each other, poach crew and hold grudges. The tree keeps changing even when you aren’t touching it.

**Personality**

- A handful of traits, e.g. proud, greedy, cautious, violent, loyal, ambitious, talkative.
- Traits control how strongly events affect them. A proud NPC takes humiliation hard, a greedy one forgives for cash, a talkative one spreads rumours.

**Relationship with the player** (the main focus)

- **Feelings:** trust, fear, respect, and what you owe each other.
- **Memory log:** events with a weight, e.g. “paid me late”, “saved my brother”, “embarrassed me in front of my crew”. Each incident is stored separately, with the day, the place, who saw it, and who told them if it’s hearsay. New entries link to older ones: repeats (“the second time this week”), betrayals (“only two days after you helped me”, which hurt more) and amends (“after what happened on day 12”, which soften an old grudge). Only things the player does in person have a place and witnesses; what happens overnight or in a story (a takeover, news, a decision made elsewhere) has neither. Witnesses form their own memories. Minor entries fade into a running tally; weighty ones stay.
- **Behaviour thresholds:** small favours → warnings and tips → refusals → quietly working against you → betrayal. Players should feel a relationship sour before it breaks.
- **Memories come out in conversation.** The strongest memories feed every conversation, so NPCs bring up the past unprompted.

**Relationships between NPCs and how information spreads**

- NPCs have feelings about each other too, using the same model at lower detail.
- Knowledge travels as discrete facts through relationships: gossip, snitching, bragging. Every fact has a source and can be wrong.
- The police case file uses the same system, which ties criminal NPCs and police into one information network.

## People talk back: the LLM architecture

The simulation owns every decision. The LLM does two jobs: understanding what the player says, and voicing what NPCs say back. That keeps outcomes fair, saveable and impossible to talk your way around. In the prototype the player chooses from menus, so only the voicing step is live; typed input is the long-term plan.

*Diagram: The simulation decides; the LLM only understands and speaks (conversation pipeline · understand, decide, voice)*

Player types · “Pay up, or your boss hears · you’ve been skimming.”\
1\. Understand (LLM) · Turns text into an intent: · threaten Dex, leverage = · the skimming fact\
2\. Decide (simulation) · Checks traits, fear, trust · and whether the fact is real. · Outcome: Dex pays, resents.\
3\. Voice (LLM) · Writes Dex’s reply from his · persona, memories and the · decided outcome\
NPC replies · “Fine. But this isn’t over.”\
World state · NPC memories, relationships, ranks, known facts, police case file\
outcome\
reads and writes\
memories

With typed input, each line goes through three steps. Every outcome comes from the simulation’s rules; the LLM only interprets and puts things into words.

- **Understand (later):** the LLM maps free text to a structured intent (threaten, bribe, recruit, ask about, lie, promise) with targets and the facts used as leverage. Unclear input falls back to the NPC asking for clarification, or to menus.
- **Decide:** rules weigh the NPC’s traits, feelings and known facts. A bluff about something the NPC knows is false fails.
- **Voice (live now):** the LLM gets the speaker’s persona, their memories of the player as a dated timeline and the decided outcome, and writes the reply. It can’t change the outcome or invent facts.
- **Menus alongside:** routine actions stay as menus even once typing arrives.

## Police and the arrest pipeline

The police are a hierarchy of NPCs with memory, just like the criminals. Heat isn’t a bar. It’s people hunting you.

**Police ranks**

Beat officers and PCSOs → a CID detective sergeant → an organised crime unit DI → a national agency. Who handles your case depends on your tier. A detective who remembers you can get promoted off your case, take it with them or be replaced by someone sharper. Any of them can be bribed, turned or discredited.

**The case file is discovered, not displayed**

- The file is a set of facts held by specific police NPCs.
- You learn about it through people: a bent PC leaks one fact, a solicitor hears another, your crew picks up a rumour. Some of it is wrong.
- Your view of what they know is your own patchy reconstruction, never a meter.

**Arrest pipeline:** every stage is a chance to step in.

1. **Warning signs:** contacts notice surveillance, questions being asked, associates pulled in.
2. **Pre-empt:** destroy evidence, silence or discredit witnesses, offer a fall guy.
3. **Raid:** escapable, but at a cost: seized stashes, arrested crew, burned safehouses.
4. **Charge:** a legal phase with solicitors, witness pressure, bribes, lost exhibits and informants changing their story.
5. **Conviction:** prison, which is a playable phase (see below).

## Prison and the endless game

The game is an endless sandbox with no win state. A fall like prison or a coup is part of the cycle, not the end.

**Prison is a playable phase**

- **A new map with its own hierarchy:** inmate crews, faction leaders, bent prison officers. The same NPC system runs here.
- **Your empire runs without you.** Lieutenants hold it, skim it or take it, depending on loyalty, ambition and what they think you can still do to them.
- **Running things from inside** through visits, smuggled phones and messengers is slower and riskier, and your information is out of date.
- **People you meet inside stay with you.** Cellmates become crew, suppliers or enemies after release, and they remember you.
- **Sentence length depends on the charges.** You can shorten it through appeals, witnesses changing their story, good behaviour or a deal with the police.
- **Release is a comeback:** you claw back what’s left, settle scores with whoever took over, and the detective who put you away is still watching.

**The city never runs out of threats**

- New ambitious NPCs keep rising, new detectives take on old cases, and rival firms move in from outside.
- Pressure grows with your size, so the top is never safe and staying there is the game.

# Part 2: How the prototype works

This part specifies the prototype as built on 19 December 2026: its rules, numbers, data and formulas. All numbers are first-pass tuning values. Every value described here is hidden from the player; it reaches them only through what people say and do.

## Core loop

The game is turn-based: one turn is one day, and each day has three action slots (morning, afternoon, evening). The player picks a place on the map, then a job or a person to deal with there. Every job and interaction uses a slot. Moving between places is free. Some actions are free (assigning crew to a corner), and an injury costs the next slot.

A new game starts on day 1 with nothing (£0; a tuning value), at the player’s flat in Kilnfield.

**When the third slot is used, or the player ends the day, the night resolves in this order:**

1. Rent and crew wages (every 7th night), then any debt is paid down and the landlord reacts.
2. Arrest check: warnings as the case builds; at full strength Webb decides to come, and knocks the next night if the case still holds.
3. People act: memories fade, allies warn, enemies inform, unhappy crew quit, story flags fire.
4. The Arches world moves: Ray’s grip slips, Webb’s case on Ray grows, corners pay out.
5. The city may reveal one new place.
6. New tips arrive.
7. Local reputation drifts down slightly. Milestones, community opinion and police interest may surface as gossip.
8. The end-of-day report is a set of cards, swiped or stepped with its one button, **Next**: an arrest first if there was one, then money in and out with unsold goods and what they're worth (the same values the "should pay about" lines gave), what happened, and up to four lines of word on the street. A card with nothing to say is left out; dots show how many are left, a hollow one for a story waiting. Next on the last card closes it (or goes on to the night’s story event).
9. Attention fades on the player and on every place.
10. If a story event’s conditions are met, it’s shown after the report as a choice.

Each day’s report is kept in a History list (the last 90 days), with any story put to you that night: what was asked, what you chose, and what came of it. The night's headline counts goods you've yet to sell (“No cash in yet, but you’ve goods to sell”). Gossip about the player is also kept in “What people say about you”. Idle gossip (the fixed lines about other people) is told once: a line you've heard, at night or by going looking, isn't said again, and going looking when there's nothing new says so.

## World and map

Five boroughs are playable, with 53 places, plus homes you can move to. The streets beyond them continue the city’s roads and buildings but have no locations yet.

| Borough | Character | Locations |
| --- | --- | --- |
| Kilnfield (start) | Run-down inner borough, the Arches crew’s turf | Your flat, Ferndale estate, the Arches, Station, the Crown, High Street, Lyle’s Pawn & Gold, Olympia takeaway, Bookies, Laundrette, Rec ground, Retail park, Car wash, Police station, Your lock-up (once rented) |
| Saltwharf (across the river) | Docks, the Wharf firm’s turf | Ferry pier, the Anchor, Saltwharf market, Byrne’s scrapyard, Old docks warehouse, Salt Creek moorings, Dock gate, Container yard |
| Ashby Green (north-east) | Money and nightlife, Velvet’s turf | Bean There café, Kwame’s barbers, Shah Fitness, Grant & Co, The Vine, University halls, Velvet nightclub, Thamesford Central police |

**Two more boroughs** open from mid-game, each introduced by someone you already know:

| Borough | Character | Firm | Crime it brings |
| --- | --- | --- | --- |
| Harrowgate (west) | Rough: haulage yards, a wholesale market, Harrow Towers, a Sunday car boot | The Novak yard, an import crew: Marek, his daughter Ilona, enforcer Vince, Gaz at the chop shop, 17-year-old Tommy | Car theft to order, catalytic converters, a chop shop, stock off lorries |
| Hollins Park (north) | Well-off: the Parade, the Avenues, a golf club, a building site | The Quinlans, an old family firm: Pat, Siobhan, Declan, fixer Frank, nephew Cormac | Burglary (casing, alarm codes, on spec), protection collection, prestige cars |

All five boroughs live in one registry (name, map label, beat officer, the local who passes on what people say about you, gossip pool, milestones), so a new borough is data only.

**Organic reveal.** Kilnfield is visible from the start. Every other place has a reveal threshold, from 2 (Ferry pier) to 9 (Thamesford Central). Each night the player’s reach is compared with those thresholds, and at most one new place is revealed, introduced by an NPC in the word on the street.

Reach = total of what everyone knows of the player × 0.08 + (day − 1) × 0.12 + people met × 0.15.

The map’s full view is the box around every revealed place plus a margin. It eases 35% of the way towards that box each night, so the city widens gradually.

**Map controls.** Pinch or scroll to zoom (down to a view about 200 map units wide); drag to pan when zoomed in. At the full view, a one-finger drag scrolls the page. Each place has a tap target about 2.5 times its dot.

**Place names on the map.** Every place in view always shows its name, at one size for the whole map at that zoom. Names are placed most useful first (where you are, home, places with a tip waiting, places you’ve been, then the rest), each trying eight spots around its dot and taking the first that overlaps nothing. If any name would still overlap, the whole map steps down a size (two steps at most) and keeps the clearest layout. Fully zoomed out, the centre of Kilnfield is crowded enough that a few names still touch; zooming in clears them. Zoomed out, borough names show too, and place names keep clear of them.

No two places share a map label (Kilnfield station and Ashby Rise station, not two “Station”s); a test enforces it. Homes are the one exception, since the map only ever shows the home you live in.

**The city grows from the centre.** Kilnfield is in the middle; Saltwharf, Ashby Green, Harrowgate and Hollins Park sit close around it, so the whole city fits a phone screen without names vanishing. Within each borough, the places nearest Kilnfield are revealed first; a firm’s headquarters (the Novak yard, the Quinlan site) comes last.

**Looks.** Three map styles exist: day, night (lit windows, streetlight glow, rain) and the crew’s hand-marked paper map. There’s no switcher; new games use day.

**Map marks.** The selected place, your flat (a house in its dot), places you've never been to (faint until you go), and a dashed red ring around places where the police are about. The day map also has the light of the time of day washed over the ground: a pale gold morning, a plain afternoon, an amber evening. The ring is the one visual heat cue, standing in for what the player would notice walking past.

**The day map as a place** (`src/ui/mapdeco.ts`). Every building casts a shadow and has a roof, in three tones; tower blocks on the estates are darker with rows of windows; shops near the High Street, the parade and the market have coloured awnings. Each place's dot holds a small drawing of what it is (a pint for a pub, a train, a lock-up, a pawn sign). Cars drive the main roads both ways and a few people walk near the shops (hidden zoomed right out and for anyone who asks for less motion). Windows light up as the evening comes in, fading like the light. All of it follows from the drawing: no dice, the same every game. Street names stay on top.

**The criminal feel.** Places you hold (corners, your lock-up, where your rackets run, the bases of firms you run) carry a sprayed tag above their dot, on every map look, and the key explains it once there is one. The night's report comes on a wet night: dark, streetlight from above, rain on the glass, whatever the theme. An arrest card looks like it came off a camera, with grain and scan lines. What you've heard the police know is set out like a leaked file: typed on ruled paper and stamped "Hearsay", which is what it is. No redaction: a blacked-out line would hint at police knowledge you haven't heard, which is a meter by the back door. Motion stops for anyone who asks for less.

## Economy

Money comes in as cash (packages, dealing, tips) or as stolen goods that must be sold to a fence. Everything the player holds is carried on them and can be seized.

**Fences**

| Fence | Where | Pays | Notes |
| --- | --- | --- | --- |
| Bernie Lyle | Lyle’s Pawn & Gold | Item value × market rate × bulk discount × relationship | Market rate per goods type = max(40%, 100% − 12% per item of that type sold in the last 7 days). Bulk discount = 5% per extra item, floor 75%. Relationship adds or removes up to 10%. “Sell one item” avoids the bulk discount but uses an action. |
| Fergal Byrne | Byrne’s scrapyard | 80% of item value, flat | No saturation and no bulk discount. |

Bernie voices both effects (“More phones? I can’t shift them fast enough”), and the sell button states his current rates in words.

**Deals.** Bought from Taz on the Ferndale estate: £100 for five. Sold one or two at a time: £30–40 each on the estate, £35–45 at the university halls, £50–70 in the Velvet queue. A failed deal loses one.

**Repetition.** Repeating the same job at the same place within 7 days multiplies pay by 0.85 per repeat (up to 5), attention by 1.35 per repeat (up to 3), lowers the success chance by 8 points per repeat, and adds 10 points per repeat to the evidence chance. A third repeat creates a “linked incidents” fact for the police. It weighs what the police think of that kind of job (the job's attention, rounded, 1 to 3: shoplifting 1, a burglary 3), each further linked job adds 0.5, and it stops 2 above where it started; its words say how many jobs are linked and since when (“Police have linked 5 shoplifting jobs at Retail park since Mon 3 Mar”), never “this week” about jobs spread over a fortnight. [INVENTED] Evidence and patterns from a job the menu calls “small enough that nobody chases it hard” count half. [INVENTED] Job buttons show the reduced pay and say “The place is warier since last time”. A failure gives one cause: if the roll would have won without the repeats, it says the repeats were why (“They've been watching for you since last time”) in place of the job's usual failure; otherwise it gives the usual failure alone.

**Practice.** Each sort of crime is a skill you learn by doing it yourself: shoplifting, phones, pickpocketing, cars, metal, burglary, lorries, robbery, dealing, running parcels, collecting (`SKILL` in `src/content/jobs.ts`). Snatching phones teaches you nothing about cars. Every attempt counts, whatever comes of it; your crew's work doesn't teach you. The first time is harder than the job's own odds (−10 points); after 1, 4, 10 and 20 attempts you're at the job's own odds, then +4, +8 and +12. The job's hint says where you are, in words: "You've never done this", "You've done this before", "You know how this goes", "You're good at this", "You could do this in your sleep". It pulls against repetition: the same sort of crime in different places gets easier, the same place gets warier. [INVENTED: the numbers; the idea, that people get better at what they practise, is plain]

**Regular costs.** Rent is £120 every 7th night. Each crew member wants £40 the same night; an unpaid crew member remembers it (trust −2). There are no daily living costs.

**Debt and the landlord.** Any shortfall becomes debt to the landlord, repaid automatically from cash each night or by paying at the flat. Night 1 in arrears: a warning. Night 4: a final warning. Night 7: the locks are changed. While locked out the player can’t lie low at the flat; they sleep on Jaz’s sofa if they've met him and his regard is 3 or more, otherwise they sleep rough and lose the next morning. Paying in full restores access.

**Lock-up.** Rented from Ollie at Grant & Co for £80 a week. Goods and deals stored there can’t be found in a stop-and-search or seized on arrest. If the rent lapses for a week, Ollie clears it.

**Other costs.** A phone: £20 for a handset, £10 a week for credit (needed to run crew and to be texted), driver £50 a day, solicitor £150 for 14 days, fake ID £200 for 14 days, gym £10, haircut £15, change of look £30, bribes £60–100.

**Buyers.** Each buyer takes only some kinds of goods. Bernie, Fergal and the Quayside Exchange won’t touch a stolen car; only Gaz at Pell’s Motors will. Sharon at Tilley Tyres pays full value for metal and converters, Gideon in Hollins Park pays over the odds for jewellery and silver, and the car boot takes anything at 60% with nobody you know hearing. Goods can be promised to a buyer (a tip like Bernie’s trainers or Gaz’s Range Rover): they’re worth the agreed price to that buyer until the deadline, and selling them elsewhere or missing it is remembered.

**Where to sell.** After a theft, the game names only buyers whose place the player has found, best price first, with cheaper ones mentioned after (“Bernie or Sharon should pay about £62 (Fergal a bit less)”). If nobody the player knows takes that kind of goods, it says so and points them where to look (“Nobody you know takes cars yet. Someone in Harrowgate must.”). Bernie takes scrap metal at full value, so there is always somewhere to sell a converter.

**Money pressures.** Tips that need money up front (goods to sell on, bulk deals, investments that pay back later if they land), crew who ask for rises, rent per home, and, once you run the Arches, wages, supply for your corners and Ray’s pension if he stepped back.

## Homes

You live somewhere, and it limits you. Each home has weekly rent, room for a number of things you can leave there for free (only what you carry can be searched), and how many eyes see who comes and goes.

| Home | Rent | Room | Who notices |
| --- | --- | --- | --- |
| Ferndale flat (start) | £120 | 6 | The whole estate |
| Flat in South Tower (via Sully) | £130 | 6 | The whole estate, new door |
| Room above the Olympia (via Kostas, if he trusts you) | £90 | 3 | Only Kostas |
| Wharfside flat (via Ollie) | £220 | 15 | Fewer eyes, Connie’s side of the river |

Police slowly learn where you live (hidden): from crew visiting, dealing nearby, an officer who knows you well, a crew member who names you, and arrests. Neighbours warn in stages: someone asking which door is yours, a car parked outside, Webb seen at the magistrates. With your address known and a strong enough case, the police may raid: what’s at home is seized and adds to the case, and the landlord may give you five days to get out. Evicted, you sleep rough and lose your mornings unless Jaz lets you crash. Moving costs two weeks’ rent, resets your address but not your face, and moving off the estate cools some of the Ferndale crowd.

## Jobs, actions and tips

A job is a crime at a specific place with a success chance, a reward, the attention it adds and a chance of leaving evidence. The reward is either cash or goods (valued at what the fence will pay). A success adds 0.3 to the player’s name in that borough unless stated.

**Attention in proportion to the crime.** A job’s attention is what a typical haul of it draws. For a job that takes goods, part comes from the attempt (the offence: a shop, a person, a house, a car) and the rest from what was actually taken, a point per £120 (at most 3). So a failed or small job draws less and a big haul more. A job that draws less than usual leaves less evidence too, but a big haul leaves no more (bots, 64 games of 40 days: varied play £45 and 3.0 arrests before, £40 and 3.0 after; with evidence rising for big hauls too it was 3.5). Shoplifting draws least (0.6). A job’s hint says so at either end: “Small enough that nobody chases it hard”, or “The police take this sort of thing seriously”. SIMPLIFIED: real forces prioritise by harm, risk and the victim; the £120 a point is INVENTED.

| Job | Where | Reward | Success | Attention | Evidence |
| --- | --- | --- | --- | --- | --- |
| Shoplift | High Street | Goods £15–35 | 75% | 1 | 10% |
| Shoplift | Retail park | Goods £15–40 | 70% | 1 | 15% |
| Snatch a phone | High Street | Goods £25–55 | 65% | 2 | 20% |
| Snatch a phone | Station | Goods £25–55 | 70% | 2 | 20% |
| Steal to order | Retail park (needs Bernie’s order) | £70–130 on delivery | 60% | 2 | 15% |
| Run a package | The Arches | £50 (+0.7 name) | 85% | 1 | 10% |
| Deal | Ferndale estate | 1–2 deals at £30–40 | 80% | 2 | 15% |
| Rob the laundrette | Laundrette | £25 | 90% | 1 | 15% |
| Run a parcel across the river | Ferry pier | £60 | 85% | 1 | 12% |
| Pickpocket | Saltwharf market | £35 | 70% | 1.5 | 15% |
| Sell knock-offs for Aisha | Saltwharf market | £30 | 95% | 0.5 | 5% |
| Steal copper cable | Old docks warehouse | Goods £40–80 | 70% | 2 | 20% |
| Lift from a container | Container yard (needs gate access) | Goods £60–140 | 65% | 2.5 | 25% |
| Do a job for Connie | Container yard (after her offer) | £150 (+1 name) | 85% | 2 | 15% |
| Lift phones | The Vine | Goods £35–70 | 60% | 2.5 | 25% |
| Sell to students | University halls | 1–2 deals at £35–45 | 80% | 1.5 | 15% |
| Sell in the queue | Velvet nightclub | 1–2 deals at £50–70 | 65% | 2.5 | 20% |

**Crew jobs.** With a working phone, each crew member can do one job a day at the selected place without using the player’s action. They take a 30% cut, add only 30% of the attention to the player (the rest is theirs) and halve the evidence chance on the player. A crew member’s own heat sets their arrest chance. Arrested crew are out for 3 days and, if their regard for the player is under 3, have a 60% chance of naming them.

**What crew can do.** Any job or tip at a place (stealing, dealing, a tipped job), one a day each. Buying, selling and anything with another person still needs you. Every place shows a “Your crew” line saying who’s free, who’s on which corner, who did what where today and who’s in custody; the crew list adds their roles and how to send them. When you run the Arches, corners are stocked from the estate’s cut, so crew working a corner never use your own deals.

**Stealing to order.** Bernie’s orders are a job like any other (70%, same searches and repeat rules), so crew can do them. When you deliver, Bernie pays £90–150; if a crew member got it, they take their 30% cut then. After a delivery he needs 3 days to find his next buyer (the menu says when to ask again), and he never names the same place twice running. [INVENTED] (A playtest found orders paid five times what shoplifting does, and kept sending you back to the retail park until that pattern alone neared an arrest.)

**Your own corners.** You can get a corner by renting one from the Arches (£100 a week, collected automatically each week with a line in the night report; if you can’t pay, they take it back) or as the boss’s lieutenant (free). A corner earns nothing until a crew member works it; then it brings in £30–55 a night, and the heat falls on that worker and on the corner’s own place. The moment you get one, the game says what to do next.

You can put crew on a corner, or take them off, either from their person card or at the corner’s own place (Ferndale estate for the Tower corners, the Rec for the Rec ground corner). Each uses one of your actions: you take them round and set them up, or go and pull them off. At the place you choose from any free crew member, and if nobody’s available it says so.

**A dealer’s phone.** Ricky’s tip sells you a Saltwharf lad’s phone, his four regular customers and four deals for £300. Every night you’re carrying deals, the customers buy some (each has an even chance, £40–50 a deal). A good night can bring a new number, up to eight customers; a night with nothing to sell loses one; an arrest loses the phone. The night report says what the phone brought in.

**Other things to do.** Buy deals (Taz), sell goods (Bernie, Fergal), take and deliver Bernie’s orders, buy a phone and credit, hire Nadia to drive (+15 points success and no stop-and-search that day), retain a solicitor, buy a fake ID (Lena), rent a lock-up (Ollie), train at the gym (fitness up to 5; each point cuts the chance of being hit back by 12%), get a haircut (each part of the description the police hold gets less sure, once, whether you know they have it or not; faces blur a little) or change your look (wipes the description), read the Gazette (35% chance of revealing a police fact), have a pint or ask around (£15, reveals a fact), have a flutter, eat at the Olympia (Kostas warms to regulars), lie low (attention fades faster), take a corner by force.

**Once a day.** Things that make no sense twice in a day (a haircut, a change of look, the paper, asking around about the police, the gym, the food bank) are greyed with “Done for today” once done, until morning. An action declares it (`once`); the rule is one place (sim/turn.ts).

**Words that say what and when.** A warning about what the police know says roughly how long they've had it (“They've had it since last Tuesday”). Someone remembering that you made up for something says what it was (“after what happened last Saturday: robbed my laundrette”). A crew text that says something happened (“Sorted. Same again tomorrow?”, “police about”, “need more stock”) is only sent when it did. “Make your move” says what's missing: you're not enough of a name to the boss yet.

**Tips.** One-off opportunities passed on by people the player knows, announced in the word on the street. Each is a fresh job, so repetition never applies. A tip lasts two days, pays more than routine jobs, adds 0.6 to the player’s name locally and builds trust with whoever gave it. One to three are active at once: one base, one more when total reputation is 3+, and a 50% chance of another once the player has met 8 people. A tip only appears if its place is revealed and its giver is still around, and each can recur at most once per 10 days.

| Tip | Given by | Where | Reward |
| --- | --- | --- | --- |
| Unlocked delivery van | Ricky | Retail park | Goods £80–160 |
| Empty flat in North Tower | Sully | Ferndale estate | £90 |
| Collect Taz’s debt | Taz | Ferndale estate | £60 (+1 name) |
| Bag from left luggage | Ricky | Station | £80 |
| Back-room card game | Ricky | The Crown | £50 stake, 50% to win £130 |
| Box of trainers for Bernie’s buyer | Bernie | Retail park | £150 |
| Running delivery scooter | Jaz | High Street | Goods £90–140 |
| Catalytic converters | Fergal | Saltwharf market car park | Goods £110–170 |
| Drunk lad’s Rolex | Freddie | The Vine | Goods £150–250 |
| Cigarette lorry | Dawn | Dock gate | Goods £120–220 |
| Halls party (uses 3 deals) | Theo | University halls | £180 |
| Night crossing | Yusuf | Ferry pier | £120 |

**Actions are data.** Every action and job at every place, and every story event, is written as conditions, effects and words in a fixed vocabulary; one-off logic (a coup, a war, a plot) is a named effect in that vocabulary. A content check fails the build if anything uses a word outside it.

**Crimes added with the new boroughs:**

- **Cars.** Steal from the Big Save car park (worth £150–300) or the golf club (£350–700, much harder); only Gaz buys. Steal two in a week and Vince tells you to sell through Gaz, or face the yard.
- **Catalytic converters.** Cut one off a car (£40–90) and sell the metal to Bernie, Sharon, Gaz or Fergal.
- **Burglary.** Case a house for a much safer burglary in the next three days, buy an alarm code from Lucy Penrose for a cleaner one, or try a house on spec at high risk. Burgle twice in a week and the Quinlans want their share.
- **Protection.** Once Pat trusts you, collect envelopes from the Parade shops.
- **Driving for the Novaks.** Once Marek trusts you, sealed van runs for £120.

## Heat and police

The risk of being stopped is local and personal: it depends on how hot a spot is and how well the officer patrolling it knows the player’s face. A new place with officers who have never seen the player starts at 0%.

**Two kinds of attention**

| Kind | Scope | Rises by | Fades by (per night) | How the player learns of it |
| --- | --- | --- | --- | --- |
| Place attention | Each location, 0–20 | The job’s attention (scaled up by repeats) | 1 | The street description at the place; a dashed ring on the map at 4+; gossip when a place is crawling with police |
| Officer familiarity | Each officer, 0–10 | Search that finds something +3; search that finds nothing +1.5; a job on their patch that leaves evidence +1; talking to them +0.5; arrest +3 for Reid and Webb; shared each night by colleagues (see Standing) | 0.1. Halved for every officer when the player changes their look or gets a cut that shakes off a known description | How the officer regards the player, shown only once they’ve crossed paths; gossip when the officer starts asking about the player (3) and when they have it in for them (6) |

Street descriptions: under 2 “Quiet”, under 4 “A patrol car has been past”, under 7 “Police about”, 7+ “Crawling with police”. Officer descriptions: under 1 “Doesn’t know your face”, under 3 “Has seen you around”, under 6 “Suspicious of you”, 6+ “Watching you closely”.

**Who patrols where.** The officer posted at a place (PCSO Pike at the station, Sgt Barlow at the dock gate, PC Adeyemi at the pier, PC Dunn at Thamesford Central), otherwise the borough’s beat officer: PC Reid (Kilnfield), PC Adeyemi (Saltwharf), PC Dunn (Ashby Green).

**Stop-and-search.** Checked as the player arrives to do a job (not for crew jobs, and never on a day Nadia is driving).

Chance = the lower of 30% and (2% × place attention + 3.5% × that officer’s familiarity).

If it fires, the job is off. If the player is carrying goods or deals, all of it is seized, the officer remembers it, and the case gains “caught with stolen goods” (weight 4) plus “caught carrying deals” (weight 5) if there were deals, unless a fake ID is valid. If they carry nothing, they’re let go after a good look. Sgt Barlow waves the player through in a week they’ve paid him.

**The case file.** The police hold facts about the player, each with a weight, for example “someone in a grey hoodie” (2), “linked incidents” (3+), “named in a police interview” (4). A job’s evidence chance adds a fact or strengthens one already held. Case strength is the sum of the weights. From strength 8 the first signs reach the player now and then (Pike asking who you knock about with, the same unmarked car), from 10 a friend warns most nights, each on its own line of the night report. At 15 Webb decides to come for you, and a friend tells you that night (“They're coming for you. Tomorrow, I reckon.”); he knocks the next night if the case still holds, so one good night of covering your tracks can still save you. After a release under investigation he needs 7 days to build a new file before he can come again. [INVENTED: the thresholds and the day's notice]

The file is never shown. The player learns facts through Sully’s gossip, friends who warn them, bribing Pike, Dunn or Barlow, asking around in the Crown or the Anchor, and the Gazette. Known facts are listed under “What you’ve heard the police know”. Only a known description can be shaken off.

**Arrest (placeholder for the full pipeline).** Half the cash in hand is seized (a quarter with a solicitor), plus all goods and deals carried; the lock-up is safe. Every fact’s weight halves and all of them become known to the player. The player loses the next morning unless they have a solicitor (a night sleeping rough on top loses the afternoon too). The police learn the address. DS Webb and PC Reid know your face. From then on nobody warns you they're asking which door is yours, or that Webb knows your face. The night report says where they found you (home, Jaz’s sofa, the hostel, the stairwell), what was seized, what Webb put to you that you didn’t know he had, whether they took your address, and the time lost; the money table has a “Seized by the police” row, and History keeps the arrest with what was seized. [SIMPLIFIED: the cash seizure and home search need checking against real practice: owner to decide]

**Lying low** at home makes police attention fade 2 points faster everywhere that night (3 instead of 1), and doubles how fast a cold case fades. [INVENTED]

**Heat and the case do different jobs** (backlog 66). Place heat (attention on a spot, and the repeat penalties on a job done again) stops you farming one place: odds and pay fall, stop-and-search rises, and it fades in days. The case is the slow threat, and it can shrink:

- **Cases go cold.** Once you've given the police nothing new for a week (no fact added or strengthened), every fact loses 0.15 a night, 0.3 lying low; one worn to nothing is dropped. Lying low cools the streets but doesn't undo evidence, and its menu hint says so. The station's hostel bed is offered only when you've no home. [INVENTED: the rates. REAL: an investigation without fresh evidence loses priority, memories fade, footage is overwritten]
- **Webb never knocks without warning.** Until you've been warned about the case on two nights, a case strong enough for an arrest brings a warning instead, saying what you can do, and only what applies: keep your head down; change your look, naming the description the police hold (which you now know, so you can); get a solicitor, if you haven't one; keep nothing at the flat. Then word that he's coming, then the knock. [INVENTED]
- **Arrested at home, your flat is searched.** Everything you keep there is taken and goes on the case as a raid fact, so keeping nothing at the flat is a real way to blunt an arrest. [REAL, to verify: PACE s.32 and s.18 allow a search of premises after an arrest. SIMPLIFIED: always, and only at home.] A retained solicitor still only shortens custody and cuts the cash seized: the game has no charge step yet, so “a solicitor makes a charge less likely” waits for the arrest pipeline.
- **Your crew's evidence is on them.** Evidence and repeat patterns from a crew member's job raise their own heat (so they're likelier to be lifted) instead of going on your case. It reaches you the real way: they're lifted, and if they don't think enough of you, they name you. So the higher you climb and the more your crew do, the slower your own case grows. [SIMPLIFIED]
- **Crew bring up the trade.** The word of the trade (content/trade.ts: rackets, firms, what you still need) used to come only when you asked someone what they'd heard. Now a crew member brings up the next true line unasked too, a 35% chance a night, in person or by text, still at most one line every three days. [INVENTED]
- **Crew expect to work.** Working a crew member every day is normal. After a week straight with no day off, they ask for one (in person or by text), and the Crew tab says they want a day off. Only if you keep working them after asking do they hold it against you, once for that stretch; a day off and it's forgotten. A tip they brought you and then did is work they asked for, so it doesn't count. "Shout if there's work" is only sent by someone who hasn't worked today or yesterday. [INVENTED]
- **A crew member the police are onto tells you.** When a crew member's heat builds up enough to put them at real risk of being lifted, they tell you (in person, or by text if you have a phone), once each time it builds up. You can then pay them (£20 a day, three days) to lie low: no jobs, corners or rackets from them, and their heat falls three times as fast. [INVENTED]
- **Working an officer.** Once you've paid a greedy officer (Pike, Barlow, Dunn), you can ask him to do something about the case: lose the newest thing on your file, muddy all of it (every fact halved), or make the case go away. Each has a price, which is higher for officers further up, and each needs him to trust you: paying him, and anything else that makes him think well of you, builds it. Each officer only goes as far as his nerve: Pike will lose one thing, Barlow will also muddy the evidence, and only Dunn will close the file. Every ask risks Professional Standards catching him, and the risk grows with each ask. If he's caught, the money's gone, he's suspended, and what he did for you becomes a serious fact on your case. Offering money to an honest officer (Reid, Adeyemi) is always refused and goes on your case as an offence, so knowing who's who matters. [REAL: police corruption happens and is investigated by Professional Standards; offering a bribe is an offence under the Bribery Act 2010 s.1. INVENTED: the asks, the prices, each officer's nerve, the odds.]
- **An informant only tells something new.** Sully (or anyone grassing) adds to your case only when there's evidence newer than their last tip, and only if they've heard enough about what you do (awareness 3+): having met you isn't grounds. (A playtest had Sully inform on day 4, after one chat.) Before this, a neighbour who'd never met you added weight on a quarter of all nights while you did nothing.

**The day's money table always adds up:** start + earned − spent − repaid − seized = end. Rent you couldn't pay isn't counted as spent: it becomes debt. Money a story or job moves counts as earned or spent. Checked every night in the tests across all the bots.

## People

There are 40 named NPCs: 16 in Kilnfield, 12 in Saltwharf and 12 in Ashby Green, including seven police officers (Part 3 explains how they’re made). Each has an original cartoon portrait whose expression and background follow their mood towards the player.

**What each NPC holds**

- Trust, fear and respect towards the player, each from −10 to 10.
- Fixed traits (proud, greedy, cautious, violent, talkative, scared, loyal, honest, ambitious, desperate, and so on).
- Whether they’ve met the player, whether they’re crew, where they are and their role (both can change after a takeover).
- Which crew they belong to, if any, and where they go if they’re ever out of it. Crews list their members and their base (the Arches, Novak Haulage, the Royal Oak). Anyone who no longer belongs, however that happened (thrown out, quit, walked off), is never found at the base: they go to their own chosen place, or else the crew’s default (the Crown, Dev’s Caff, the Parade). This is worked out from who belongs, not stored, so it covers every way of leaving, including ones added later.
- Where they are follows from what they’re doing, worked out rather than stored. Working a corner puts them at that corner’s place (North and South Tower corners: Ferndale estate; Rec ground corner: the Rec). Out of a crew keeps them away from its base. In custody, they aren’t found anywhere.
- An episodic memory (next section) and their last five LLM-written lines.
- How much they know of the player, which spreads to the people they’re tied to. For police: familiarity with the player’s face, shared with colleagues.

**Opinion and mood.** Regard = trust + respect × 0.5. Mood: not met → “Doesn’t know you”; fear 5+ and trust under 1 → “Scared of you”; respect −3 or lower and regard under 1 → “Contemptuous”; regard 6+ → “Warm” (“Loyal” for crew); 3+ → “Friendly”; above −3 → “Neutral”; above −6 → “Wary”; otherwise “Hostile”. Mood is how the person comes across face to face, like reading their body language. Police show how they regard the player only once they’ve crossed paths.

**How traits change outcomes**

- Greedy and desperate people value money twice as much; honest people aren’t moved by it.
- Threats raise fear twice as much in scared people, 1.5 times in cautious people and half as much in violent people. Proud people lose twice the trust, and a further 1 if others saw it.
- Violent people hit back half the time and proud ones a fifth of the time, costing the player an action. Each point of gym fitness cuts that by 12%.
- Talkative or greedy people who turn hostile may inform to the police.

**Interactions** (each uses an action unless noted)

| Action | Effect |
| --- | --- |
| Talk | First meeting: +0.5 trust and they’re met. After that +0.3 trust, once a day. |
| Bung £20 | +1 trust (half if they were paid in the last 3 days). |
| Favour | Per person (help Jaz move furniture, mind Aisha’s stall…): +1.5 trust, +0.5 respect, and their friends hear about it. |
| Ask what they’ve heard | Needs regard 2+ or fear 5+. 45% chance of revealing a police fact, otherwise a piece of intelligence about other people. Asking someone who only fears the player costs trust. |
| Ask to join | Jaz, Ricky, Nadia, Sully, Deano, Theo and Mira, plus anyone freed by a takeover. Chance 20% + 9% × regard, between 10% and 90%. |
| Threaten | +3 fear, −2 trust, +1 respect (all scaled by traits), attention +1, 15% chance of a “threatening people” fact. Witnesses remember it. |
| Specials | Look out for Kai (£20; Kai and Jaz warm to the player, Dex doesn’t). Pay Pike £100, Barlow £80 (opens the dock gate for a week) or Dunn £60 for police information. |
| Put on or take off a corner | Crew only. Free. |

**Access gates.** Lee blocks the way to Ray until the player’s name in Kilnfield reaches 5. Kostas just serves chips until it reaches 8, or 4 if the player has become a regular at the Olympia.

**News travels.** A network of friends and rivals passes on what the player does: a friend of someone helped warms by 0.8, a rival cools by 0.8, and the reverse for harm. These are stored as hearsay with their source.

**Every night**

- People with regard 5+ have a 25% chance of warning the player about a police fact.
- Hostile (regard −5 or lower) talkative or greedy people have a 20% chance of informing, adding a fact.
- Crew with regard −2 or lower walk out, with a 30% chance of informing.
- Crew given three jobs in three days lose 1 trust.
- Sully informs (25% a night) while his regard is under 4.
- Once bribed, Pike sells the player’s name (20% a night) if his regard falls under 1. His trust slips 0.3 a night, so he needs paying regularly.

**Crew.** Crew members do jobs for the player (see Jobs), can work a corner for nightly income, want £40 every 7th night and need you to have a working phone to be reached.

## Episodic memory

Every NPC keeps each significant incident with the player as its own entry, so they remember the time the player threatened them in front of Jaz, not just “you threatened me”. The memory is structured data; the LLM only reads it.

**An entry holds:** what happened, from their point of view (“You threatened me”); its kind (threat, money, favour, talk, hearsay); the day; the place; its weight; who saw it; who told them (for hearsay); links to earlier entries; a note on how it relates to them; and a tag.

**Stored as facts.** Each memory is a type from one catalogue (“robbed my laundrette”, “made me your lieutenant”) plus its details, never a sentence. Repeats, betrayals and amends are links to the earlier memory. The words are built when shown, on a person’s page or for the LLM. Every conversation also leaves a small hidden “spent time with you” memory, which counts towards closeness. Remembering something never changes the data passed to it, so shared content can’t drift.

**How entries relate over time**

| Relation | When | Effect |
| --- | --- | --- |
| Repeat | The same thing happened before | Noted as “the second time, 3 days after the first” or “the third time this week”. Repeated harm within a week gains extra weight (up to +2). |
| Betrayal | Harm within 10 days of a kindness from the player | Noted as “only 2 days after you helped me out”. Weight +1, trust loss ×1.3. Only the first harm after a given kindness counts. Shown in red on their profile. |
| Amends | A kindness after an unforgiven harm | Noted as “after what happened on day 12”. The old entry is marked partly forgiven and loses 1 weight. Shown in green. |
| First meeting | Their first entry about the player | Marked as a turning point. |
| Witnessed | Others were at the place | The entry records them, and each witness of a threat gets their own “saw you lean on Taz” memory. |
| Hearsay | Heard from a friend or rival | Records the source. Never treated as a betrayal or amends. |

**Fading.** Entries under weight 3 lose 0.15 a night; weight 3+ never fade. A faded entry is added to a running tally by kind, so it still counts towards patterns. Each NPC keeps at most 30 detailed entries; beyond that the lightest are folded into the tally.

**What the player sees.** Each profile shows up to six entries in the person’s words, chosen by weight, recency and turning points, oldest first, with a pattern line such as “You’ve threatened them twice, paid them 4 times”. This is what the person would bring up if asked, not a score.

## Standing

**How far up the ladder you are shows in the look of the screen** (backlog 47; `src/sim/stage.ts`, styles in `src/shell.html`). A hidden step, 0–4, from what you hold: new in town; known (four or more people have met you); a crew or a corner of your own; a firm or a racket; more than one firm, or Ray's. It moves at night, one step at a time and never back down, and shows only once the night's report is closed, fading in over four seconds. No labels, no numbers. At each step: the reds go from faded brick to a deeper oxblood; borders turn from grey to faint brass (step 3 up); headings gain weight (step 2) and tighten (step 4); buttons get a slight raised finish (step 3 up); loyal faces (your crew, or anyone close enough to text you) get a warm rim (step 2 up); your flat and the places you hold are drawn in bolder, warmer ink on the map. [INVENTED: the steps and their thresholds]

The ladder’s rungs are carried by hidden, continuous measures that belong to people, not places. Each person forms their own view of the player, and that view travels through their relationships. Geography only shapes who talks to whom. None of it is shown as a number or a bar; each measure surfaces through people.

| Measure | Kept as | Revealed through |
| --- | --- | --- |
| What each person knows of you | Awareness per person, 0–10 | How unmet people come across (“Heard of you”, “Knows who you are”); milestone gossip when enough people in a borough know of the player (“Saltwharf knows your name. Connie Hale has noticed.”); doors that open (Ray, Kostas, corners); more tips |
| What a community thinks of you | Never stored; read live from the people met in it | A member’s remark in the word on the street when the community’s view changes (“The Arches lot are wary of you. Watch yourself.”); how each person reacts face to face |
| How each officer knows you | Familiarity per officer, 0–10 | Their manner once they’ve crossed paths with the player; gossip from a local (Sully, Billy or Kwame) when they start asking questions and when they have it in for the player |

Everything said about the player is collected in “What people say about you”, newest first.

**What people know of you.** People learn firsthand. Everyone at the place sees what the player does there (1.5 × the act’s weight); the person the player deals with learns most (2 ×); a crime with no one around reaches the borough’s people only as faint rumour (0.3 ×). Act weights: 0.3 per successful job, 0.7 per package run, 0.6 per tip, 1 for Connie’s jobs and recruiting, 0.5 per threat that lands, 0.2 per favour, and 1.5 for meeting someone.

Each night what people know travels along their ties. Someone can learn up to 70% of what a contact knows, at a rate set by the strength of the tie:

| Tie | Strength |
| --- | --- |
| Friends or rivals | 0.25 |
| Same spot (for example both at the Arches) | 0.2 |
| Same borough | 0.05 |
| Across the city | 0.01 |
| Police, same borough | 0.25 |
| Police, across boroughs | 0.04 |
| DS Webb or DI Nair with any officer | 0.1 |

Police only share with police, and criminals and locals only with each other; the two worlds connect through informants and facts. An officer can learn up to 60% of a colleague’s familiarity with the player’s face. Awareness fades by 1% a night. Borough milestones fire when enough of a borough’s people know of the player (for example 2 people at 3+, then 4 at 5+).

**Community opinion.** The average of trust × 0.6 + respect × 0.4 over the people the player has met, plus average fear. It maps to Afraid of you, With you (5+), Warm to you (2+), Respect you or Undecided (around 0), Wary of you (down to −5) and Against you. A remark comes at most every 4 days per community (35% chance a night), and only when the view has changed since the last one.

| Community | Members |
| --- | --- |
| The Arches crew | Ray, Dex, Shona, Lee, Taz, Kai |
| Ferndale estate | Jaz, Maureen, Sully, Kai, Taz |
| The Wharf firm | Connie, Mick, Tuan, Deano, Sgt Barlow |
| Saltwharf locals | Dawn, Billy, Aisha, Yusuf, Lena, Fergal |
| Velvet | Julian, Saskia, Rocco |
| Ashby Green locals | Kwame, Mira, Theo, Freddie, Ollie, Hugo, Nell |

**What standing unlocks today.** Gates depend on what the relevant person knows of the player: Ray will see them once he’s heard enough (4), Kostas once he knows them (6, or 3 as a regular), and taking or renting a corner depends on the Arches boss (4 and 5). Dex’s offer comes when he knows of the player (4) or respects them (3+).

## Closeness and what reaches you

The world runs in full every night. What’s limited is how much of it reaches the player, and when.

**Who can tell you.** Only someone who has met you passes you word, a tip, a warning or a remark, and without a working phone only someone you were with that day (`canTell`, sim/phone.ts). Word that waits on a person waits until they can tell you: a new place someone would mention, a borough milestone, a remark about what a community or a police officer thinks of you. Police warnings come from someone on the estate who can tell you, else as the estate's rumour (“Word on the estate”); a neighbour who doesn't know you is “A neighbour”. People who come and find you (Ray's people with a threat, Jaz about Kai, Dex with an offer of work) need no earlier meeting. The night report says how each line reached you: “Text from Jaz” when you didn't see them that day, their words in quotes when you did. The audit fails on any word from someone who has never met you.

**A tip lasts as long as its words say.** Three days unless it names a time: “tonight” is that night, “tomorrow” one day, “this week” six days, “a fortnight” thirteen (the family has just left). A test checks every tip that names a time.

**Closeness** is how present someone is in your life, not how much they like you: an enemy can be close. It’s calculated whenever needed, never stored, from their memories of you (fading with age), being in your crew or holding a role, ties to people you’re close to, and living in your borough.

**News is stored as facts:** who said it, who it’s about, when it happened, how much it matters, and the words.

- What happens to you directly always reaches you: rent, raids, money paying back, crew quitting.
- Tips and introductions arrive at once if there’s room, and expire with the tip.
- Everything else waits: soon for people close to you, up to a couple of weeks for strangers, faster for big news. Three pieces reach you a night.
- Late news is retold by someone close to you who’d plausibly know, dated, and hedged (“or so I heard”) if it’s about a stranger. News older than 60 days is forgotten.
- Anything it tells you, such as what the police know, only counts once you’ve heard it.
- **Going looking doesn’t use the allowance:** a pint, hanging about, or asking someone pulls waiting news from that place or person sooner. The action is the cost.

The world comes out identical whatever reaches you; a test checks this. Words-only choices (which line someone says) use their own dice, so showing text never changes what happens.

## Character moments

All of these share the news allowance, except callbacks, which only happen when you choose to talk to someone.

- **Callbacks.** Talking to someone can bring up one weighty memory, at most every few days per person, never the same one twice.
- **Asks.** People close enough to ask, who like you, make small personal requests with a deadline (walk Kai home, mind the laundrette, lend Sully a tenner). At most two open at once. Doing one is remembered and can please others too; missing one only counts against you if it reached you.
- **Texts.** With a working phone, people close to you text overnight in their mood: warm, crew updates, cold or hostile.

## Factions, story events and territory

Five firms run the playable boroughs: the Arches crew (Ray Coyle, Kilnfield), the Wharf firm (Connie Hale, Saltwharf), Velvet (Julian Pryce, Ashby Green), the Novak yard (Marek Novak, Harrowgate) and the Quinlans (Pat Quinlan, Hollins Park). Only the Arches has a full power struggle so far.

**The Arches world, every night.** Ray’s grip starts at 7 and falls 0.15 a night. DS Webb’s case on Ray starts at 3 and grows 0.2 a night; at 12 Ray is arrested and the crew needs a new boss.

**Takeovers.** Dex can move on Ray. Dex’s strength = 3, +2 if the player backed him, +2 if the player is there on the night, +1 if Shona dislikes the player. Ray’s strength = his grip, +2 if Lee is around, +1 for Shona unless the player backed Dex. A random swing of ±2 decides close calls. Being there adds attention and a 40% chance of injury.

**Succession.** When the boss falls, the lieutenant the player backed takes over; otherwise Dex 60%, Shona 40%. The loser may walk away and become recruitable. When Ray goes, Lee loses his job and becomes recruitable. Taz is promoted to lieutenant, and Kai is pushed into dealing unless the player has looked out for him. If the new boss is the one the player backed, they hand over the North Tower corner; if the new boss dislikes the player (regard −3 or lower), the Arches go to war with them.

**Story events** (shown after the end-of-day report; most happen once)

| Event | Triggers when | Choices |
| --- | --- | --- |
| Dex wants a word | Ray is boss, Dex is met, and the player’s Kilnfield name is 4+ or Dex’s respect is 3+ | Back Dex / warn Ray (Dex is pushed out and hates the player) / stay out |
| Shona has a job for you | Ray is boss, Shona’s regard is 1+ | Watch Dex for her / refuse |
| You saw something | Two days after agreeing to watch Dex | Tell Shona (Dex thrown out, 50% he finds out) / use it on Dex (he hands over the South Tower corner) / keep quiet |
| Dex makes his move | Ray’s grip under 4, and the player backed Dex, Dex’s respect is 5+, or a 15% chance | Be there (only if backing Dex) / keep your head down |
| The Arches want their cut | 3+ deals on the estate in 7 days, not paid in the last week, not at war, boss’s regard under 5. Repeats weekly | Pay £60 / rent a corner for £100 a week (Kilnfield name 5+) / refuse and go to war |
| DS Webb buys you a coffee | Case strength 8+ while Ray is boss | Give him Ray, only if you know about the Thursday van (the player’s facts halve; Ray’s case +6; risk of being known as a grass) / say nothing (costs your case nothing) |
| Word gets out | The player gave Ray to Webb (20% a night) | Kilnfield name −3; seven people lose trust and respect |
| The Arches come for you | At war (25% a night) | Take it (lose a morning, 50% chance of losing a corner; the war ends after three attacks) / pay £150 for peace |
| Connie Hale has work | Connie met, her regard 2+, the container yard revealed | Take the work (unlocks £150 dock jobs; Velvet cools) / refuse |
| Velvet sends a message | 2+ deals at Velvet or the halls in 7 days. Repeats weekly | Pay £80 / refuse and go to war |
| Velvet’s doormen find you | At war with Velvet (25% a night) | Take it (lose a morning; ends after three) / pay £200 |

**Corners.** Three corners on the Ferndale estate: North Tower, South Tower and the Rec ground. The player gets them by backing the winner, by using Dex’s secret, by renting one through the tax event, or by force (Kilnfield name 4+, starts a war). A crew member working a corner brings in £30–55 a night and gains heat. They’re arrested with a chance of up to 25% a night, based on estate attention and their own heat, and may name the player.

**Working for the Arches.** The Arches only give work to people they know. Packages (£50) open once Dex rates you (or Taz does, or the boss), or once you’ve run for them before; until then the action says Dex hands out the runs and you’ll need to get to know him. After four clean runs, with the boss or Dex rating you, the longer run opens: a parcel to Saltwharf for £90, which also counts towards the lieutenant’s offer. Each step is announced once, through a person (Dex, or Taz or Shona if he’s gone), with a ★ line saying where.

Package runs open once anyone at the Arches will put you forward: the boss or any of the crew who has met you and likes you well enough, not Dex alone. If some of them know you but won’t vouch, the hint names them. The longer Saltwharf runs need a record of runs and either the boss’s trust or strong trust from someone in the crew. Whoever now hands out the runs is the one named in the results.

**Ray’s Thursday van.** Ray’s gear comes in on a van at the Olympia every Thursday (the game now has weekdays, shown in the status bar). Ricky, Kostas and others let it slip. Once you’ve heard it, the lead can be used three ways, and Ray may find out about each:

- **Buy off the van:** if Kostas trusts you, £60 for five deals on a Thursday, cheaper than Taz. A small chance Ray hears and resents it.
- **Hit the van:** twelve deals’ worth if it goes right, a lot of police attention, and a good chance Ray learns who did it, which means war with the Arches. Higher still if Kostas saw you.
- **Sell the lead, once:** to Webb at the police station (your case eases and his case on Ray grows, but word may get out that you’re a grass), or to Connie at the dock gate for £180 (Ray’s grip slips, and he may work out who told her).

None of this applies once the Arches are yours; then it’s your own van.

Bernie gives orders only to people he has done business with: you need to have sold him a couple of things first (T.jobs.ordersAfter).

**Help has to be welcome.** Someone you’ve just met won’t let you help them. Favours open once you’ve dealt with them on two different days, or once they already think well of you, for instance from what they’ve heard. Until then the favour reads “Billy doesn’t know you well enough to take your help yet”. (T.character.helpAfterDays, helpOnRegard.)

**A favour is something they need doing.** A one-off (Jaz's mum's furniture, Maureen's dryer, Shona's count) is done once and then leaves the menu. A chore comes round again: Sully's food after 3 days; Ricky's tab, Nadia's car washing, Taz's lookout and minding Bernie's shop after 7. Meanwhile the favour reads “Bernie won't need that again until Mon 10 Mar”. [INVENTED: the gaps] Two favours take someone from Neutral to Friendly.

Selling reads as what you’re actually doing. With only one thing a buyer would take, “Sell everything” becomes “Sell the power drill” (“to Fergal”, “at the car boot”), the redundant “Sell one item” disappears, and the result names it. This holds for every fence. Selling something you got the same day joins the line that reported getting it, so the day reads “Got a phone. Bernie took it for £48.” as one update, not two.

**Offers come from people who know you.** A personal offer, like Sully’s flat in South Tower or Kostas’s room above the Olympia, only appears once you’ve actually had dealings with that person and they like you; being neighbours isn’t enough. They mention it once, in the night report, with a ★ line saying where. A business (Ollie’s agency) rents to anyone.

**No home is worse than a cheap one.** Without a home, or locked out of it, you sleep in one of three places. A hostel bed by Kilnfield station costs £15 a night, booked without spending an action. Jaz’s sofa is free for four nights while he likes you (only once you've met him); on the fifth he tells you to sort yourself out and thinks less of you, and on the sixth he turns you away for a fortnight. Otherwise it’s a stairwell. A rough night loses you the next morning, draws police attention on the estate, and may end with officers turning out your pockets. Each of your crew may lose faith (“You’re kipping in stairwells and I’m meant to follow you?”), and nobody new will join someone with no roof. Wherever you sleep, you can only carry three things; the rest gets left behind. Neighbours’ warnings about a home stop once it isn’t yours.

**You end the day.** The day never ends by itself: once your three actions (and any crew you can reach) are spent, you still see how the last one went, the day bar says “Day done” and the End the day button stands out. You end it when you're ready. (Replays from before this change no longer rebuild: command log version 3.)

**Taking the Arches.** Run enough packages and get the boss to rate you, and they offer you the lieutenant’s job; if Ray is arrested while you’re his lieutenant, he names you. Ray may step back for £100 a week if he trusts you. Giving Ray to Webb while you’re his lieutenant makes you boss with a grass’s risk. Or make your own move: the action names who’d back you and who’d stand with the boss.

**Running the Arches.** Members become your crew with roles (lieutenant, money, muscle) and corners to work. Money comes nightly from the estate’s cut and your corners, less supply. Your grip (hidden) slips when you stay away or work the street yourself, and you hear about it from your people; checking in with the crew gets an honest read. Ambitious members plot when your grip is weak; a loyal one may warn you, and you can lose the firm. A few days in, Connie tests you: give her a corner, buy her supply, or refuse and face Saltwharf.

**Firms beyond the Arches.** The Wharf and Velvet demand a cut if you work their patch, and go to war if you refuse. The Novak yard offers van work once Marek trusts you and warns you off selling cars elsewhere. The Quinlans offer protection collection once Pat trusts you and want a share of burglaries in Hollins Park. Each war ends after three hits or a payment. Only the Arches has succession and takeovers so far.

## NPC voices

The voice step from Part 1, as built. Every interaction with a person produces a written line first; Claude then rewrites it in that person’s voice. Claude is called from the page through the artifact platform, with no server of our own, and calls use the player’s Claude usage.

**Flow**

1. The player picks an action. The game resolves it and logs a line, often with a written placeholder quote.
2. The line records who is speaking. This is usually the person the player approached, but not always: Lee answers when the player asks for Ray.
3. Claude is sent the speaker’s name, role and traits; their mood with trust, fear and respect; their eight most important memories as a dated timeline with places and witnesses; the pattern line; the action the player chose; what happened; and the placeholder.
4. Claude replies with one or two sentences in that person’s voice. The reply replaces the placeholder in the log, is marked ✦ and is kept as one of that person’s last five lines.

**Constraints given to Claude**

- Keep every fact in the placeholder exactly: names, places, amounts, anything about the police.
- Don’t invent facts, promises, prices or names.
- Refer to a specific past incident when relevant (when, where, who saw it).
- The player has no name: address them as “you”.
- British, plain spoken, no slurs, no graphic violence.

It uses the fast model tier with no caching. If Claude is unavailable, refused or switched off in the Playtest card, the written lines stand.

**Voice sheets.** All 66 people have one: how they talk, what they’d never say, what they care about. The LLM gets it with every line, along with lines that person has said before and, for a callback, the memory to open with.

## Interface

The page is phone-first and works on desktop. From top to bottom:

- **Intro.** Four cards (Kilnfield, A day, Getting started, Watch yourself) with Next and Start. Shown by itself the first time a device opens the game, and again on New game or How to play in the ⋯ menu. Every claim is how the rules work, with the numbers taken from the game.
- **Status strip.** Pinned to the top: “Manor”, day, time of day, cash (with an “owe” tag for debt), items carried (goods plus deals), the next rent day and your phone credit's last day. These are things the player would know. The ⋯ menu holds How to play, the description, Playtest and New game.
- **What's on you.** The items count in the status strip is a button: it opens a quick list of what you carry, with what each is worth, then what's at home and in the lock-up. A tap elsewhere or Escape closes it. The You tab has the same list.
- **The light.** On the day map, morning, evening and dusk washes cross-fade over a few seconds as the day moves on (none in the afternoon).
- **Day bar.** The day's three parts as dots (filled while still yours, with how many are left, or that your crew can still work) and End the day. In the status strip on a wide screen; a slim bar above the tabs on a phone. It belongs to the day, not to the place, so it isn't in the place panel.
- **Map.** Edge to edge on phones, with the key under it. Place names keep clear of each other and of the dots: when one has no clear spot it's left off (the place you've picked and your home always show; the dot stays, and picking it shows the name), and zoomed right out the labels shrink a little and street names give way. District names show zoomed out, except where the picked place's name or home's already is. Names are measured in their real fonts, and the map is drawn again once the fonts arrive. On a desktop 1200px or wider, the map, the place panel (full height) and the tabs with their cards sit in three columns; narrower, the panel and the cards share the right-hand column.
- **Place panel.** Name, who is there (portrait chips with how they come across), description, the street description, then actions. Tips are highlighted with ★. Crew “send” options sit under each job. Jobs show current pay after repeats. Disabled actions say why.
- **Person view.** Portrait, role and traits, how they come across, what they remember about the player, the last things they said, then actions.
- **What people say about you.** Gossip about the player, newest first.
- **Today and History.** Today’s log, then past days as collapsible one-line summaries (earned, spent, debt paid, cash, owing).
- **Map taps.** A tap goes by what's drawn, not by which element is on top: an icon first; then a name, anywhere in its box, gaps between letters included (where names overlap, the one whose icon is nearer); then the nearest place within 24px, whatever the zoom. A name never covers half of another place's icon: with no clear spot it's left off, like a name that would run into another. A click with no position (keyboard or screen reader) goes to the place it was sent to. Checked in the UI smoke test, zoomed right out: every icon and name opens its own place. (Playtest 2: names sat over neighbours' icons, and each place's invisible tap circle covered the next: "Bookies" opened the police station.)
- **Lock-up rent.** Ollie texts the night the rent runs out ("Pay me again by … or I clear it out") and, if anything's still in it, the night before he clears it, a week later [INVENTED]. (Playtest: the first you heard was that it had gone.)
- **Texts, newest first.** On the Phone tab, threads are newest first, and so are the messages inside an open thread, each day under its date.
- **Crew without a phone.** With no phone or no credit, each free crew member still shows on every job, greyed, saying why: "Send Sully: shoplift. You can't call him. Your phone's out of credit. Top it up on the High Street." (Playtest: Sully showed as free and simply wasn't offered.)
- **Words read the game.** Practice counts by sort of crime, so the hint says "You've done this sort of job before", never "this" job when you haven't (the strict audit now checks practice words against the count). A repeat says "Done here twice this week, you and your crew", not "You've done this" when your crew did; a job stopped by a search doesn't count as a run. A search says "At the High Street" when you'd been there, not "On your way into", and "They already had your details" when they did; it calls off that job, not the whole place. Each person has a pronoun taken from how the content already writes them; anyone it never says is "they", never guessed from a name ("Ask Bernie what he's heard"). Webb's coffee is coffee, and not at a café you've never been to. "Done for today" shows only when the action would be open again; otherwise its own reason shows. A favour's result no longer repeats its button. "X wants a word" replaces "was asking after you" the night you met.
- **One source for each fact.** What the player is told reads the same value the rules use. A job's price in its hint is scaled by the same multiplier that pays it (a busy day, repeats paying less), so "Bernie pays £15–35" becomes "£9–21" on a fourth go. A tip pays what the job pays, however close you are to whoever passed it on: they aren't the one paying (it used to pay up to 40% more from a close friend, so Ricky's "£80" paid £86). Closeness still decides who thinks of you, how many tips reach you, and whether they text you or wait to see you in person. The top-up card gives the new credit date. The stash gives its room as a number ("Room for 3 things"). Asking around never says the police have nothing when you've been told what they have. Paid work and joining your crew aren't counted as favours. A 5am arrest names the morning it happened on. "For two weeks" runs to the same weekday two weeks on (it was a day short), and so do other "for N days" deals. The day's headline says when the police took what you carried, instead of "Nothing gained, nothing lost". Someone with no stand-out memories of you shows how often you've had dealings, instead of "Nothing yet".
- **Crew value paid work.** Each job a crew member pulls off for you adds to "Gives me paid work" and to how close you are, tapering as their week fills [INVENTED]: in full with no other days worked in the last week, then less each day, and nothing on the seventh straight day. Once they've asked for a day off (after a week straight), more work counts against you instead ("You're working me into the ground").
- **Whole pounds.** Every pound in or out goes through one pair of rules (earn and spend in src/core.ts), which round to whole pounds as the money moves, so your cash is always what the screen shows. (Pay worked out as a share, such as ×0.85 for a repeat or a crew cut, used to leave hidden pennies: £119.9999 showed as £120 and fell short of £120 rent.) Rent still rounds any pennies held by older saves. The audit fails if cash or debt ever holds pennies.
- **Everything that starts, ends.** A request ends on the night of its last day ("walk Kai home tonight" no longer stays open the day after, then counts as a let-down a night late). Bernie's buyer waits a week for an order you haven't stolen yet [INVENTED: the week]; then Bernie texts that he's found it elsewhere, and you can ask for another. The order's hint and the Jobs list say its last day and its own place (it used to say "the retail park" whatever the order). Tips can come round again weeks later, like real buyers, so they no longer say "one time only". Changing your look moves the police description on to your new look [INVENTED: the list of looks]: Webb and Sully no longer cite the grey hoodie you binned. A role that names someone says so once they've gone ("ran packages for Dex till he went"). The Arches' "£60 a week, or you stop" offers stopping: free, but deal on their patch again and they come back, and the boss remembers you backed down.
- **The truth checker** (tests/audit.js, strict). Besides the rules, the bots check what the player is told: a request past its day still open; an order that never ends; a tip shown as one-time that comes back; a role naming someone gone; "all afternoon" said in the morning; a date said as still to come that has passed; someone quoted at a place they aren't; a person texting you nightly who remembers nothing about you; a hint saying you've done a job you never have; a greyed action whose hint gives no reason. Each fails the build, except the last two, which are reported but don't fail yet (870 and 2,427 cases across the bots) until backlog 71 and 76 fix them. Limits: it finds only the mistakes there's a check for, in situations the bots reach. Of playtest 2's 26 findings it could plausibly have caught about half. Three of the checks (past dates, presence, texts) found nothing on their first run, so they're not yet proven to catch anything.
- **Words over figures.** Bernie's prices read “the going rate”, “a bit over the odds” and so on, not percentages. A repeated job's hint gives today's (lower) price alone. With nobody you know at a place, the line under its name keeps only the crowd (“Commuters”), or says nobody you know is here; it used to name regulars who were elsewhere. Money memories on a card read “done business with them”, since they run both ways.
- **On you.** Goods, deals and lock-up contents; then Jobs on (tips and Bernie’s orders); then Your crew; then Your patch (corners and war).
- **What you’ve heard the police know.**
- **Playtest.** Voices on or off, a toggle that reveals every hidden number for tuning (attention, familiarity, case strength, facts, rates, every NPC’s feelings, reputation per borough, the Arches state), and New game (tap twice). This card is for development and isn’t part of the game.

**How screens are built.** Every part of the page is a Preact component (`src/ui/*.tsx`), drawn from the game by `render()`. A redraw changes only what changed, so text stays selectable, opened History days stay open, and focus and scroll stay put. Screens send commands; they never change the game themselves. On a phone the page is split into tabs (Map, Today, Phone, You, Crew) with Playtest behind ⋯ (`docs/mobile.md`); tabs are views and change nothing in the game. Menus work like the night's news: the rules offer an action as data (`src/offer.ts`), and the screen words it (`src/menu.ts`).

**Seeing what happened.** After an action, its outcome appears in a highlighted box at the top of that place’s or person’s panel, and the page scrolls to it if it’s off screen, so on a phone you never have to scroll to find out how a job went. NPC voices fill in the box as they arrive. The full day’s record stays in Today.

**History.** Below Today, History shows the last five days, each folded to a one-line summary you can open. “Show earlier days” adds a week at a time and “Show only the last 5 days” folds it back, so the page doesn’t keep growing. Up to 90 days are kept.

In any list where several lines share a day (what someone remembers, what they’ve said to you, what people say about you), the day appears once as a small heading over its lines, never on every line.

**Dates, not day numbers.** The game starts on Monday 3 March and the player only ever sees dates: “Thu 13 Mar” in the status bar, history and deadlines, “End of Thursday 13 March” on the night report, “Until Sun 16 Mar” on a tip. Weekdays are real because of this, and any weekday a line names must be backed by the rules (so far only Ray’s Thursday van); tests check that no day number reaches the screen and no unbacked weekday is written.

**Weekdays are real.** Ray’s van comes on Thursdays. The car boot is only on Sundays (“The car boot’s only on Sundays. Next one Sun 16 Mar”). The Saltwharf market is busiest on Saturdays, when pickpocketing goes better and pays more. Money is whole pounds, as shown: cash and debt are rounded to the pound when rent is taken, so exactly the rent is enough (playtest 2: £119.9999 from a ×0.85 repeat showed as £120, came up short, and left a £0 debt that blocked moving). Weekly money (the rackets’ envelope, your firms’ takings) lands on Sundays, as does rent: it comes out of your cash that night, and the flat's “Pay the landlord” says so when you owe nothing. When someone asks a favour or gives a tip, the day they name is worked out from the real deadline (“Lend us a tenner till Saturday?”, “Massive party in halls Friday”), counted from when you actually hear it; overnight texts count from the morning.

**People remember days the way people do.** When a memory comes up they say when only if it matters, and vaguer the further back it is: “yesterday”, “on Monday”, “last Saturday”, “a couple of weeks back”, “earlier this month”, “back in March”. Never a day number or a full date. Lists the player reads (history, what someone remembers) use dates.

**Voices come from a phrasebank.** What people say is built in the game, with no AI needed, so it works for every player, offline and free. Each person belongs to a crowd with its own register (estate, firm, trade, cool, posh, local, police) and may have lines of their own, which come first. A line is chosen by how they feel about you and the moment (meeting, chatting, thanks, a bung, a memory coming back), then sometimes given an opener, how they’d address you (warmer as they warm to you), or a remark about what’s true right now: who else is here, the police on the street, the hour, the weekend, what you’re carrying. Memories come back in their words with what you did and when (“I still think about when you bought me a pint”). People don’t repeat their last dozen lines, and the town avoids its last thirty. Live AI voices remain as an experimental switch in the playtest panel, off by default.

### Adding a person

Every new character speaks from the moment they’re added. What their entry needs:

1. **Required:** name, role, where they’re based, traits, and a **crowd**: estate, firm, trade, cool, posh, local or police. The crowd decides the register they speak in.
2. **If the crowd is left out,** the game works one out from who they are: police by their flag; the kind, the old and the community-minded as local; people who run firms, books or paperwork as cool; the violent, the muscle and the bosses as firm; the comfortable and the professional classes as posh; kids, dealers and errand-runners as estate; anyone behind a counter or running a trade as trade; anyone left over as estate. The guess matches the hand-set crowd for 58 of the 66 current characters. The tests flag any character relying on a guess, so it gets checked and set.
3. **Required: a voice sheet:** how they talk, what they’d never say, what they care about. The tests fail without one. It guides the generated lines below and the live AI voices.
4. **Generated, then reviewed:** their own signature lines for each mood and how they address you as they warm up (for example “bro” to “fam”). Claude writes these from the voice sheet while the game is being built, never during play. They are saved into the phrasebank and must pass the same tests as every line: every slot fills truthfully, no day numbers, no weekdays except through {wd}, nothing they couldn’t know. Without them the person still speaks, from their crowd’s lines.
5. **Optional:** a line for when you first meet, favours they’ll let you do, requests they might make, tips they might pass on.

A save made before a character existed picks them up when it’s loaded.

### Growing the phrasebank

The phrasebank (content/lines.ts, spoken through sim/speech.ts) is to grow from about 350 lines to about 3,500. Size isn’t a concern: 3,500 lines add roughly 160 KB to a 475 KB game. Quality is.

**Targets**

- Every character’s own lines: 15 to 20 each across their moods, plus how they address you as they warm up. About 1,200 lines.
- Each crowd’s shared lines: about 30 per mood band (first, warm, neutral, cold, scared) and 10 to 15 per moment (thanks, bung, good, bad, heard). About 1,500 lines.
- New moments, which still use fixed text today: asking a favour of you, refusing you, warning you, passing on gossip, reacting to an arrest, to your heat, to what you’re carrying, to a new home, to you running a firm. About 800 lines. Each new moment is a key in BANK and OWN and a call to speak() where the rules already decide the outcome.

**Rules every line must follow**

1. A line claims nothing that isn’t true. Anything specific (a person, a place, an amount, an event, a weekday) comes through a slot the game fills ({other}, {did}, {when}, {item}, {wd}, and any new ones), or the line carries a condition the game checks. Crowd lines name no character or place at all. A character’s own lines may name the people in their own life (Jaz’s mum, Kai) as fixed background.
2. In character. Each batch is checked against the speaker’s voice sheet: how they talk, what they’d never say, what they care about.
3. Variety of shape, not just words: lengths from two words to two sentences; questions, statements, asides; no more than a few lines in a band built on the same frame (“Good to see you, X”).
4. Grounded: London slang where it fits, never caricature, never slurs. Swearing only where the voice sheet allows it, and mild.
5. No day numbers, dates or weekday names except through {wd}. No meters or numbers about how someone feels.

**How a batch is made**

1. Generate: Claude writes one batch at a time (one character, or one crowd’s band or moment) from the voice sheets, the rules above and the existing lines, which it must not repeat.
2. Judge: a second, separate Claude pass reads the batch against the same rules and voice sheets and rejects lines that break them, with a reason. It doesn’t rewrite.
3. Test: the automated checks run (below). Failing lines are dropped or regenerated.
4. Review: the main cast’s lines, and a sample of the rest, are read by a person before merging.
5. Merge as one commit per batch, so any batch can be reverted.

**Automated checks** (tests/run.js), on every line in the bank:

- every slot fills; no broken or empty lines; length under 220 characters;
- no day number, date or weekday name except {wd};
- crowd lines contain no character’s name, no place name and no amount of money;
- no line repeated within a band, and no two lines in a band that differ only in punctuation;
- every character has a crowd and a voice sheet, and can speak at every mood;
- twelve conversations in a row with one person give at least ten different lines.

**Tips build up.** None on your first day, at most one a day for the next couple of days, then one more every couple of days up to three a day, however they reach you (T.jobs.tipsDaily, tipRampDays).

**A tip is said in one breath.** Whoever gives it, in person or by text, says everything you need in their own words: what it is, where (“It’s on the High Street”, added only if they haven’t already named the place), and how long you’ve got (“You’ve got two days”, left out when their words already say when). There is no separate note. A tip’s window matches what’s said: “tonight” or “today only” tips close today, “by tomorrow” ones tomorrow, and a test enforces it. In the end-of-day report and today’s list, a tip that’s been done reads as the tip and what came of it, on one line. Home offers work the same way: the place is in what they say.

**Stealing to order** follows the thing ordered. Bernie asks for an item from a named place (trainers from the retail park, sunglasses off the High Street, a telly from Big Save, perfume from the wholesale market, golf clubs from the club), only ever from places you know, and not the same item twice running. The job appears at that place alone and carries that place’s police evidence.

**What people say about you.** Shows the latest four things said about you; “Show older” adds six at a time and “Show only the latest 4” folds it back. Like History, it starts short each visit.

**One line per tip.** In the night report and History, a tip you heard and followed up the same day becomes a single line: “★ Ricky’s tip, collect a bag from left luggage: It came off. £84.” A tip you didn’t act on keeps its own lines, so you can still see where and until when.

**Your phone** (`src/sim/phone.ts`, backlog 65). You start new in town: nobody knows you, Jaz and Sully included, and you've no phone. Without one, people can only tell you things to your face: the night's word on the street comes only from someone who knows you and was with you that day (and with a phone, from anyone who knows you). That also settles backlog 63: no stranger passes you inside knowledge. A phone is a handset plus credit. The handset: £20 from Bernie; or a phone you stole, which Bernie clears for you for £10 instead of you selling it [SIMPLIFIED: a phone reported stolen is blocked by the networks; Bernie unblocking it stands in for that trade]; or the dealer's own phone, which comes with his line and a week's credit. Credit: £10 a week on the High Street, added to whatever's left, or lift a top-up card there (practice at shoplifting) [INVENTED: credit by the week; real pay-as-you-go credit usually lasts. SIMPLIFIED: physical top-up cards are rarer now than printed vouchers]. Running a firm puts you on the firm's phones, which always work. The status bar shows when the credit runs out (“Credit to day 12”), highlights “runs out tonight”, and shows “No credit” or “No phone” once it matters. The night report warns the night before its last day, and on its last night says texts stop from tomorrow (that night's still arrive). The balance check allows varied play to end a little down (above −£25 over 40 days) because the lonely start is harder on purpose. On phones the status bar wraps to a second line rather than hiding anything off the edge.

**How tips reach you.** Tips never come out of the blue: only people who know you pass them on, and always through a channel that makes sense.

- **By text**, if your phone works and the tipper is close to you. The text shows in the night report.
- **In person** otherwise. The night report says only that someone was asking after you, and where (“Freddie was asking after you at The Vine”). When you next go there, they pull you aside and tell you. If you don’t come within a couple of days, the chance passes.
- Each person holds only one tip for you at a time, and a night’s news never repeats the same words: a duplicate is dropped, not saved for later.
- **When you ask** someone what they’ve heard, they may have a tip for you there and then.

* **When you bump into them.** Someone who knows you and doesn’t dislike you may have something for you when you turn up where they are. Each person decides once a day, and at most four tips are on the go at once, so tapping round the map can’t farm them.

The better people know you, the more often they think of you, and the better the jobs they put you onto (up to 40% more pay). Wherever a tip comes from, it’s followed by a line saying what to do, where (with the borough if it’s outside Kilnfield) and until which day. It stays good for three days from when you hear it, and the same tip can’t come round again for eight days after that: “★ Buy the watches off Hugo’s nephew at The Vine, Ashby Green. Until day 6.”

**Tips don’t repeat.** A tip can’t come round again while its offer is open or while money you put in hasn’t come back, and then not for another 10 days (a tuning value). The same character may well have the same kind of chance again later, but never on top of the last one.

**Phone layout.** On phones the header, headings, buttons and spacing are tighter, and the tagline is hidden, so more of the story fits on one screen. Desktop is unchanged.

The end-of-day report and story events open as a sheet over the page.

## Save data model

The whole game is one JSON object saved in the player’s browser after every action. Older saves are converted on load, once: the fix-ups for saves made before a rule existed run a single time per save (marked `fixups`), so reloading never changes a game. The simulation is deterministic from a stored random seed.

**Commands and replays.** Every player input is a command, plain data such as `{type:'go', at:'pawn'}` or `{type:'act', i:2, l:'Sell the phone'}`. They are kept beside the save with the game’s starting seed, so the game can be played again from the start and must come out the same. Screen settings (debug, zoom, pan, voices) are commands too, but aren’t kept: a replay ignores them. What Claude writes for a live voice is a command, so a replay has the same words. The debug panel shows the replay and checks it. The ⋯ menu's “Copy this game for a bug report” puts the replay on the clipboard in one tap, to paste into a chat so a bug can be traced move by move.

| Area | Fields |
| --- | --- |
| Time | day, slot (0–2) |
| Money | cash, debt, arrears (nights in arrears), locked (out of the flat), repaid, earned and spent today |
| Carried and stored | goods (each with name, value and type), supply (deals), stash (lock-up goods and deals), order (Bernie’s), opps (active tips) |
| Time-limited services | phone credit, driver, solicitor, fakeId, gate, lockup (the day each runs out) |
| Heat | area (per place), facts (police facts: weight, whether known, day, custom text) |
| Reputation | rep (total of what people know; per-person awareness is under People) |
| People | npc: per person trust, fear, respect, met, crew, loc, role, mem (episodic entries), gist (faded tally), said (last lines), aw (what they know of the player), fam (police familiarity), custody day, jobs done |
| World | seen (revealed places), vb (map view), zoom, pan, ar (Arches state: boss, grip, Webb’s case on Ray, backed, war, corners, who works them, who has left), flags (one-off events, milestones, last community remarks) |
| History | today (log, as happenings: the words are told when shown), report (last night), diary (last 90 days), journal (what people say about you), hist (jobs in the last 7 days), sales (for fence saturation) |
| Settings | mapStyle, voices, debug |

**Added since:** home (which home, what’s kept there, how well police know the address, raids and evictions), crew wages and rises, investments waiting to pay back, the Arches under the player (roles, grip, plots, pension), news waiting to reach you, open asks, words-only dice, and memories as typed facts (old saves are converted on load).

# Part 3: Creating NPCs

This part is the recipe for creating people, whether the game is rebuilt from scratch or a new borough is added. The current 66 characters live in the game’s data and follow these rules; they’re quoted below only as examples. Harrowgate and Hollins Park were cast with this recipe.

## What every NPC needs

Every NPC is a data record. Nothing about them is improvised at runtime except their dialogue, which the LLM writes from these fields.

| Field | What it is | Rules |
| --- | --- | --- |
| Name and short name | Full name plus what people call them | Short name is used in lists and gossip (“Dex”, “Sully”). Police use rank and surname (“Barlow”). |
| Role | One line: job, place in a firm, or position in the community | Says what they do and where they stand. It can change through play (promotion, prison, leaving). |
| Location | The one place they’re usually found | Every NPC belongs to exactly one place; that place decides who witnesses what and who they talk to. |
| Traits | Two tags from the trait list | One shapes how they respond to money or threats; the other shapes how they behave (see next sections). |
| Starting trust and respect | Where they stand before meeting the player, −10 to 10 | Usually 0. Allies of the player start at 1–3; rivals and proud gatekeepers at −1 to −3. Fear always starts at 0. |
| Met at start | Whether they already know the player | Only for the player’s own history (an old friend, a local hanger-on). One or two per game. |
| Signature line | What they say when the player first meets them | Sets their voice for the LLM. |
| Intel | One thing they’ll tell the player if asked and they trust them | Must point at someone else’s secret, tension or weakness, so asking around opens the world. |
| Favour | A small, specific thing the player can do for them, with an optional cost | Grounded and personal (“mind Aisha’s stall”), never a crime. |
| Ties | Friends and rivals among other NPCs | Gossip and perception travel along these. See “Making them feel alive”. |
| Recruitable | Whether they can join the player’s crew | Roughly one in five non-police NPCs; more at the street level. |
| Police | Whether they’re an officer | Officers use familiarity instead of mood and share it with colleagues. |
| Look | Portrait parameters | See “Look and voice”. |
| Optional | Tips they can give, story events they trigger, a reveal threshold and intro line for their place | Anyone with a tip or event must also have ties that make it plausible they’d know. |

## Casting a borough

A borough needs 12–16 people, cast by role rather than one at a time. Kilnfield, Saltwharf and Ashby Green each follow this template.

| Group | How many | Roles to fill | What they’re for |
| --- | --- | --- | --- |
| The firm | 4–6 | A boss; one or two lieutenants who could succeed them; an enforcer; one or two at street level (dealer, runner, thief) | The power struggle. Someone to work for, rise through, betray or replace. |
| Trade | 2–3 | A buyer of stolen goods or a specialist buyer; a supplier, transport or document-maker; a service that costs money (storage, training, a driver) | Turning crime into money, and giving money somewhere to go. |
| Locals | 3–4 | A gossip hub (landlord, barber, trader); a long memory (an old-timer); a community anchor the player shouldn’t harm; a hanger-on who’ll do anything and tells anyone | Word on the street, tips, and a community whose opinion matters. |
| Police | 2–3 | An honest, observant beat officer; a lazy or greedy officer who can be bought; for every two or three boroughs, a detective tied to all officers | The heat network. Corruption as an option, not a given. |
| Wildcards | 0–2 | Someone outside the street: a reporter, a councillor, a property agent, someone from another firm | Hooks to the upper rungs (planning, fronts, exposure) and cross-borough intrigue. |

**Built-in tension.** Every firm needs a succession fight (two people who want the top job), a member with a secret that can be leveraged (Dex skimming, Deano stealing from Connie), and a vulnerable member whose treatment is a moral choice (Kai).

**Recruits.** Two or three per borough, spread across roles, each bringing a skill and a risk (Nadia drives but is loyal to whoever pays most; Sully will do anything but informs).

**Placing people.** Every location should have at least one person or a clear reason to visit. Hubs (the firm’s base, the pub) hold two to four. Police are posted where they’d really be (station, dock gate, headquarters), with a beat officer covering the rest of the borough.

**Introducing the borough.** Each new place has a reveal threshold and an intro line from someone in an already-revealed borough who’d plausibly know it, so discovery comes through people.

## Making them feel alive

**Traits.** Pick two that pull in interesting directions. One should change the mechanics; the other can be mostly flavour for the voice.

| Trait | Mechanical effect | Good for |
| --- | --- | --- |
| Greedy | Money counts double; may inform when hostile | Fences, bent officers, traders |
| Desperate | Money counts double | Hangers-on, people in debt, recruits |
| Honest | Not moved by money | Honest police, reporters |
| Scared | Threats land twice as hard | The vulnerable, the young |
| Cautious | Threats land 1.5 times as hard | Bosses, money people, specialists |
| Violent | Threats land half as hard; hits back half the time | Enforcers, doormen |
| Proud | Loses twice the trust when threatened, more if seen; hits back a fifth of the time | Bosses, lieutenants, gatekeepers |
| Talkative | Leaks what they know; may inform when hostile | Gossip hubs, hangers-on |
| Loyal, ambitious, cool-headed, observant, patient, kind, lazy | Flavour for the voice now; candidates for future rules | Anyone |

**Ties.** Each NPC has one to three ties, marked friend or rival.

- Firms get a rivalry at the top (the succession fight) and loyalty from the enforcer to the boss.
- Locals get friendships, so harming one costs the player with the others (Maureen → Jaz, Sully, Kai).
- At least one tie per borough should cross into another group or borough, so news and perception can travel.
- Police tie only to police; the criminal and police worlds meet through informants and facts, never through gossip.
- Nobody should be isolated: everyone should be reachable from the firm within three steps.

**Hooks.** Every NPC needs a reason to help the player and a reason to turn on them. Write both down before anything else. Their intel line should point at someone else’s secret or weakness, so asking around builds a web rather than a list. Their favour should be personal and small. Starting values should follow the hook: a proud gatekeeper starts below zero, an old friend above it.

**A path to change.** Each NPC should be able to move: promotion, demotion, leaving, prison, or switching sides. If someone can’t change whatever the player does, they’re scenery and should be a place description instead.

## Look and voice

**Portraits** are drawn from parameters, never from images, so every face is original.

| Parameter | Options |
| --- | --- |
| Skin tone | Any natural tone |
| Hair style | Short, buzz, fade, bald, balding, bun, curly, ponytail, perm, messy, side parting |
| Hair colour | Any natural colour, including grey |
| Clothing colour | One colour for the top |
| Extras (0–3) | Glasses, shades, beard, stubble, moustache, scar, earrings, chain, tattoo, cap (any colour), hood, collar, tie, zip, apron, hi-vis, police cap, heavy build, young |

Expression and background tint are never set by hand; they follow the NPC’s mood towards the player. Give each person one extra that says what they do (apron for the takeaway, hi-vis for the crane driver), keep police in uniform, and vary ages, builds and skin tones the way a London-style city would.

**Signature line.** One sentence that shows a trait and how they speak (Fergal: “Copper, lead, catalytic converters. I don’t want to know where from.”). It’s the anchor the LLM builds their voice from. Convey dialect through word choice and rhythm, never phonetic spelling or caricature.

**Names.** Fictional, plausible for modern London, and varied in background. No real public figures, brands or real local businesses. No two NPCs share a first name. Street-level people often get a nickname (“Taz”, “Deano”); police are known by rank and surname.

## Content rules and checklist

**Content rules.**

- Crime, not cruelty. NPCs can be injured but never killed, and violence is never the only route through anyone.
- Vulnerable characters (the young, the desperate) exist to create moral weight. Exploiting them should cost the player with the people who care about them, never be glamorised, and never be sexual.
- No real people, brands, businesses or police forces. Gangs are fictional firms, not real groups.
- Communities are mixed and nobody’s crime or virtue is tied to their background.
- The LLM voices only what the record says. It never invents facts, promises, prices or events the simulation hasn’t produced.

**Checklist before an NPC ships.**

1. Has a role, one location and two traits, one of them mechanical.
2. Has a reason to help the player and a reason to turn on them.
3. Has one to three ties, and can be reached from the firm within three steps.
4. Has intel that points at someone else, and a small personal favour.
5. Can change position through play.
6. Has a signature line that shows their voice, and a portrait with one extra that says what they do.
7. Doesn’t share a first name, look or job with anyone else in the borough.
8. If they give tips or trigger events, their ties explain how they’d know.
9. Meets the content rules.

# Part 4: Engineering principles

**One door for each state change.** When one fact implies others (leaving your crew means off any corner and out of any role), there is exactly one function that changes it, and everything goes through it. Better still, work the dependent facts out rather than store them. Playtesting found this several times: Dex thrown out but still at the Arches, Ricky walking out but still on his corner. Each time, a test now checks the rule on every simulated day.

**Words must match the world.** Anything a character says in the present tense (gossip, intel, their stock line, a crew text) is checked when it’s used: everyone it names must still be around, and anyone it names as part of a crew must still be in it. A line that’s no longer true is skipped; held news from someone who has left, or that’s stopped being true, is dropped. Memories are past tense and exempt. An audit (tests/audit.js) plays thousands of game-days and checks every visible line and every new memory against the records; it runs as a build check and lists where each kind of memory comes from, for review by eye.

**Consequences follow from what the work is.** Every job declares its sort, and what happens when it’s repeated (and how that’s described) comes from the sort, never from a one-size line. A *theft* has a victim who learns: the place gets warier, so odds and takings drop. An *errand* for a firm (packages, parcels, van runs, river runs, Aisha’s stall) has no victim: odds and pay hold, but the routine draws police attention. A *deal* wears out the customers: prices drop. A *squeeze* (protection collections) builds resentment, without lowering the take. Attention rises with every repeat whatever the sort. The repeat line describes the place and its people, never “you”, because a crew member may have done the job, and it has to read right whether the job succeeded or failed. Tests fail if a job names an unknown sort, an errand pays in goods, or a repeat line speaks to the player.

**A memory says what you actually did.** People remember the act itself, in their own words (“Bought me a pint and listened to my stories”, “Took me to the hospital and sat with me when I asked”), never a vague label like “helped me out” that the voice could blow up into something bigger. Every favour and every ask carries this wording, and a test fails if one doesn’t. Bystanders are noted as “with Dawn there”; “in front of” is kept for memories where the audience is the point, such as calling someone out or standing with them when it counted.

**Now isn’t history.** When someone reacts to what you’ve just done, the memory that act created is left out of what they recall, and out of the tally of how often you’ve done it, so they react to it once rather than also citing it as an earlier occasion. Every memory records which of your actions made it, which is what lets the voice tell the two apart.

The prototype was built fast as one file, which was right for finding the game. If Manor were built from scratch, these principles would keep it easy to maintain, test and extend. They matter more here than in most games, because the design depends on hidden values, many interacting systems, and an LLM that must never contradict the simulation.

## 1. Layers that only talk one way

Split the game into five layers. Each one depends only on the layers above it, never below.

| Layer | Holds | Never does |
| --- | --- | --- |
| Content | Places, people, jobs, events, tips, traits, text | Contains logic or numbers that tune balance |
| Tuning | Every number that shapes balance | Contains content or logic |
| Simulation | The rules: state + action → new state + facts | Touches the screen, the network, the clock or the save file |
| Telling | Turns hidden values and facts into words: gossip, manner, journal, LLM voices | Changes state |
| Interface and platform | Screens, map, input, saving, the LLM call | Decides outcomes |

The test: you should be able to run a whole game with no screen, play it from a script, and get the same result every time.

## 2. Content is data

Everything a designer would add lives in data files with a schema, not in code: places, NPCs, ties, jobs, story events, tips, traits, intel, favours and portraits. A new borough should be a content pack that needs no code changes.

- **Jobs and events are declared, not written as functions.** Each one lists its conditions (who must be present, what the player must hold, who must know you), its risks, and its effects, using a small fixed set of effect verbs: pay, add goods, change trust, add a memory, raise attention, start an event. The simulation interprets them. New verbs are code; new jobs are data.
- **Stable ids everywhere.** People, places and events are referenced by fixed ids (`dex`, `arches`), never by name or position in a list, so text can change without breaking saves.
- **Validate on load.** A content linter checks the schema and the Part 3 checklist automatically: every id it refers to exists, every NPC has ties and can be reached from the firm, no first names repeat, every place has a reason to visit, and every tip-giver has a tie that explains how they’d know. Broken content fails the build, not the player’s game.

## 3. Tuning is separate from content

Every number that affects balance sits in one tuning file with a name, a unit and a note on what it does: search chance per point of attention, how far hearsay travels along each kind of tie, decay rates, pay, the awareness a corner needs. No number in the rules code except 0 and 1.

- Content can reference tuning by name (“pay: courier.small”) so balancing doesn’t mean editing every job.
- Tuning can be swapped as a whole, so you can run two settings side by side in bot tests and compare them.

## 4. The simulation is pure and deterministic

- A step is a function: given the state, an action and a seeded random source, it returns the new state and a list of facts. It never reads the clock or global variables (`step(state, command)` in `src/sim/step.ts`; the game on screen lives in `src/current.ts`, which no rule imports). Deterministic doesn’t mean predictable: chances still apply, and each game starts from its own seed, so to the player every game plays out differently. The guarantee is only that the same seed and the same actions give the same result. Because the random state is saved, reloading doesn’t reroll bad luck, which suits a game built on consequences. If rerolls are ever wanted, add them on purpose.
- The random source is passed in and split by system (police, people, jobs, firms, tips, events, words: `DICE` in `src/core.ts`), so adding a dice roll in one system doesn’t change every outcome in another (`tests/dice.js`).
- The day is a pipeline of systems run in a fixed, declared order: actions, police, perception, memory, factions, tips, gossip, wages and rent. Each system owns its own part of the state and is added by registering it, not by editing the others.
- Derived values (how many people know of you, a community’s view) are calculated from state, not stored alongside it, so they can’t drift.
- Scale with ties, not with headcount: spreading perception should walk each NPC’s tie list rather than compare every pair of people, which matters once the city has hundreds of NPCs.

## 5. Facts first, words later

The simulation’s output is a stream of structured facts, for example “witnessed: Kai saw you rob the laundrette, day 12” or “stopped: Reid searched you at the pier, found 3 deals”. Everything the player reads is built from these facts by the telling layer:

- the event log and history
- NPC memories, which store fact ids rather than sentences
- gossip, community remarks and police manner
- the facts given to the LLM

This keeps the record of what happened in one place, and lets you rewrite how things are said without changing what happened.

## 6. One place turns numbers into words

No meters is a design rule, so it should be an architectural one too. The interface never receives hidden values. It receives words from a single “reveal” module: mood words, manner words, what people say about you, how hot a street feels. Every threshold behind those words is in tuning. That makes “no meters” enforceable: a test fails if any hidden number reaches the screen. The debug panel is the only exception, and it doesn’t ship.

## 7. The LLM sits behind a strict boundary

- **In:** a packet of facts the simulation produced: the speaker’s record, relevant memories, the situation, and what was decided. **Out:** text only.
- The LLM never decides outcomes, prices or events, and its reply never changes state.
- Replies are checked before display: right speaker, no names the player doesn’t have, no numbers or promises the facts don’t contain, a length limit. A failed check falls back to the written line.
- Every line has a written fallback, so the game is complete and testable with the LLM switched off.
- Prompts are versioned content, and replies are cached by packet, so the same moment reads the same way when replayed.
- When typed input arrives, the LLM’s job is to understand it and map it to one of the actions the game offers; the simulation still decides what happens.

## 8. The interface is a view

- Screens are drawn from the state and the reveal layer, and send actions back. They never change state directly or contain rules.
- Layout is built phone-first and responsive, with the map as its own component (rendering, zoom and pan) that knows nothing about crime.
- Visual styles (day, night, crew) are themes: data the map reads, not separate drawing code.
- Text lives in string tables with placeholders, even while the game is English only, so wording changes don’t touch code.

## 9. Saves are versioned

- The save is plain data only: no functions, nothing derived.
- It carries a version number. Each change to the save format comes with a small migration from the previous version, run in order, and each migration has a test with a real old save.
- Content changes are checked against old saves: an id that disappears needs a declared replacement or removal.

## 10. Tests at every layer

| Test | What it covers | Example |
| --- | --- | --- |
| Unit | One rule in isolation | A proud NPC threatened in front of others loses twice the trust |
| Invariants | Things that must always hold, checked after every step in every run | Money is a number, nobody is in two places, awareness stays within 0–10, no NPC dies |
| Scenarios | Short scripted situations with expected results | Rob the laundrette in front of Kai; next day Maureen’s friends are cooler and Jaz mentions it |
| Replays | A seed and a list of actions must always reach the same state | Recorded playthroughs; a mismatch flags an unintended change |
| Balance bots | Bots with different strategies over long runs | The grinder must fail; the varied player must stay solvent and climb; nobody’s familiarity piles up for every officer |
| Content lint | Every content pack, on every build | The Part 3 checklist |
| Voice | The LLM boundary, using recorded replies | Right speaker, nothing invented, fallback on failure |
| Interface | Smoke tests at phone and desktop sizes | Edge locations tappable, one-line status strip, pinch zoom |

The prototype already used random runs, a grinding bot and a tips bot. From scratch, they’d run automatically on every change.

## 11. Tools for seeing inside

Because the player sees no numbers, developers need to see all of them. Build these early:

- a debug panel showing every hidden value
- a way to jump forward in days and set the seed
- export of the current save and the action list as a replay
- a “why” view that traces a result back to its facts and tuning, for example why Reid stopped you

## 12. Built to extend

- New borough: a content pack (places, people, jobs, events, tips) plus tuning entries, with no code changes.
- New system, such as prison or the arrest pipeline: a new module in the day pipeline that owns its own state, emits its own facts and registers its own reveal words.
- Unfinished features sit behind flags, so they can be built and tested without reaching players.
- Small modules in a typed language (for example TypeScript) with types for state and content, bundled into a single file when it needs to ship as a web artifact.

## Where the prototype stands

The plan for closing the gaps below is in `docs/foundations.md`.

| Principle | Prototype today |
| --- | --- |
| Layers | Done: ES modules with explicit imports for tuning, content, state, core, reveal, rules and interface, bundled by esbuild into one page |
| Content as data | Done: places, people, boroughs, actions, jobs, story events, memory types, homes, buyers and tips are data |
| Tuning | Done for balance numbers, grouped by system; some prices are still written in action text |
| Pure simulation | Done: the rules never touch the screen and run headless for tests |
| Facts first | Done (`src/happened.ts`, told by `src/tell.ts`): memories, the day’s log, the night report, news, texts, remarks and story outcomes. Still words: tip texts and home offers (content speech), and menu labels and hints (step 9) |
| Reveal layer | Mostly: a reveal file, plus a test that fails if a hidden number reaches the screen |
| LLM boundary | Text only, with written fallbacks; no reply checks yet |
| Saves | One version with ad-hoc migration and defaults for new fields |
| Tests | Done: content lint, invariants, replay determinism, five bots, a phone-size interface test, and replay fixtures against a recorded baseline (`tests/baseline.js`) |

# Part 5: What’s next

## The climb beyond the Arches (decided 20 December)

Today the climb tops out at running one crew. The rest of the ladder, in build order:

0. **Firms as data.** Boss, grip, heir, roster, base, roles, coup and succession become one firm template; the Arches is rebuilt on it.
1. **The Novaks (Harrowgate): rise from inside.** Work for them through Gaz, earn Marek’s trust against a rival in Vince; take over when Marek falls, with Ilona’s backing, or by out-earning Vince.
2. **Firms that need each other.** The Novaks import and your corners buy their stock; a deal or a takeover cuts costs, a war cuts supply and heats both boroughs. Each borough has an owner the others pay or fight.
3. **Front business and laundering.** Big cash draws a financial investigator; a front (launderette, Olympia, car wash) washes it, and its owner has a stake in you. Better homes come through the front.
4. **The Quinlans (Hollins Park): family politics.** Back Siobhan or Declan as Pat’s heir (the loser never forgets), or squeeze their building rackets through the council.
5. **Real stakes.** Charges, solicitors, witnesses (who’ll testify depends on what you did to them) and prison as a place with its own people.
6. **The top.** Every firm answers to you, pays tribute or is at war with you; above the street, Pike, a DI, a councillor and the Gazette.

**Rung 0 is built.** Every firm now has the same shape: a roster, a base, a boss (an NPC or you), the person you installed to run it (if any), grip, heirs in order, and who has left. The Arches is one of them. When a boss goes, the next heir still in the firm steps up with a looser grip; if that boss was yours, the firm stops answering to you. Installing someone takes them off your crew, puts them at the firm’s base, and they remember you trusted them with it.

**Rung 1 is built: the Novaks.**

- **Getting in.** Once Marek likes you, he offers van runs (£120). After five runs and more trust, he gives you the Hollins drop (£250) that Vince used to do. Vince now sees you as a threat; each run can deepen his resentment.
- **Vince.** He corners you now and then. Stand your ground (he may put you down, but the yard sees you didn’t fold), tell Marek (Vince is sidelined and hates you for it) or walk away (he loses respect for you).
- **Ilona.** If she likes you enough she asks whether you’re with her against her father. Back her, tell Marek (he trusts you completely; she never will) or stay out.
- **Three ways in.** Ilona moves on her father and you’re there (your crew, her backing and a sidelined Vince against Marek’s grip and loyal muscle); Marek is lifted on the police case that your runs and time build against him, and you step in before Vince does; or, after many runs, with Marek trusting you deeply and Vince sidelined, Marek retires and hands you the keys (or you tell him Ilona’s ready). Every way in needs someone to install: one of your crew, or Ilona if she backed you. Without them, the yard passes to Ilona.
- **After.** The person you install runs the yard from Novak Haulage and sends up £50–90 a night, less if they’re cooling on you, with a weekly line in the report. Passing over Ilona makes her walk out; Vince leaves rather than take orders and comes back for you now and then until your people run him out of Harrowgate.
- **Keeping it.** Visit them: after 14 days away they feel neglected. If they turn against you, two warnings reach you through people first; only then, if they’re ambitious or greedy or far gone, do they stop answering to you. A slow police case grows on them too (warned at 70%); if it lands they’re lifted and the firm passes on. Your own work for the yard never builds a case against your own boss. The Patch card lists firms that answer to you and when you last went round.

In testing, a player who goes after the Novaks takes the yard in about 7 games out of 12, between days 83 and 121; in the others Marek is lifted before they have anyone to install and Ilona takes over.

**Your own firm is built.** You can found a firm or take one over first; whichever comes first you run yourself, and any firm after that you install someone to run (decided 20 December).

- **Word of the trade.** You hear about rackets and firms before you can run either. Ask someone who rates you what they’ve heard, and from day 6 they may let slip one line at most every 3 days (content/trade.ts), in order: the idea of a racket, what a firm needs, where rackets come from. Then, as each becomes true, that what you have is a racket waiting to happen (the phone, the fencing, Gaz, the Avenues, Steve), and what founding still wants (a base, a crew, a second racket). Last, that you’re ready. Each line is said once, and only what’s true of your game.

- **Rackets** grow out of contacts and habits you already have, and each is run from a place:
  - *Dealing round* (Ferndale estate), once you have the dealer’s phone: the runner sells deals you hold, 1–3 a night at £40–50.
  - *Fencing* (your lock-up), once you’ve sold 15 lots of goods: the fence moves up to 3 items from your lock-up stash a night at 15% over Bernie.
  - *Car ring* (Big Save car park), once you deal through Gaz or he likes you: most nights a 35% chance of £150–300.
  - *Burglary team* (the Avenues), once you know the Avenues and Anjali: a 25% chance of £150–300. The hottest work.
  - *Supply run* (Harrowgate wholesale market), once you know Steve: eight deals a week for £120, cheaper than Taz.
- **Founding.** With no firm yet, a lock-up as a base, someone in your crew and at least two rackets you could run, a story moment offers to set it up properly (you pick a name). Not yet comes back after a week.
- **Running it.** At a racket’s place, or from a crew member’s card, put someone on it or take them off (one action each). Workers take their 30% cut; the heat lands on them and on the place, and they can be lifted for three days. Someone on a racket isn’t free for other jobs and is found where the racket runs. A weekly line says what the firm made. The Patch card lists the firm, each racket and who runs it.
- **The Arches react** a few days in, through their boss: pay £100 a week to operate (collected automatically; miss it and it’s war), promise to keep off their corners (only accepted if the boss rates you), or refuse (war).
- **Taking the Arches later.** If you already have your own firm when you take the Arches, you choose someone to run it for you (Shona, Lee, Taz, Dex or your own crew). The Arches crew then work for them, any corners you held stay yours, the money comes up weekly, and the Arches never taxes or wars with you. Running the Arches yourself counts as having a firm, so you can’t also found one.

* **Founding any time.** Once you could found a firm, your lock-up offers “Set up your own firm”, even after you’ve said “Not yet” to the story moment.
* **Founding alongside a firm you run.** If you run the Arches, you can still found your own (you need two in your crew). You then choose which one gets someone in charge: run the new firm yourself and put someone in at the Arches, or keep the Arches and put someone in charge of the new firm. A manager staffs every racket with their own people, keeps 20% on top of the workers’ cut, and is subject to the same loyalty rules as any installed boss: neglect after 14 days away, two warnings, and if they turn, the firm is theirs.
* **Asking someone to join.** The odds follow their regard. A no gives the real reason (they don't know you well enough yet, or they do but you're not going anywhere). The first ask costs nothing; asking again within a week is pushing, and costs a little goodwill. [INVENTED]
* **Who can join your crew.** Jaz, Ricky, Nadia and Sully from the start; Arches members who stay with you when you take the Arches; and anyone who walked out of the Arches when you took it. Everyone else has their own life and loyalties.

- **Rackets belong to firms.** Any firm you control can hold rackets, one firm per racket. In a firm you run yourself (your own, or the Arches if you’re its boss) you choose who works each one. To a firm someone runs for you, you hand the racket over at its place (“Give the car ring to the Novaks (Jaz)”): their people work it, the boss keeps 20%, and they remember you trusted them. You can take it back (they remember that too) and give it elsewhere.
- **Fit.** Each racket suits some firms: dealing and fencing the Arches, the car ring and the supply run the Novaks, burglary the Quinlans. Where it suits, it earns 20% more and runs 30% cooler; where it doesn’t, 20% less and 30% hotter. Your own firm is neutral.
- **Refusing.** A boss turns a racket down only for a strong reason, in their own words: they dislike you (“Not while you treat me like this”); it goes against what their firm stands for (the Quinlans won’t deal drugs or steal neighbours’ cars; the Arches don’t do houses); they’re cautious and it’s hot work outside their line; or they already hold three. A refusal still costs the action.
- **Power and risk.** A firm that stops answering to you, or whose boss is lifted, takes the rackets it held, and you can’t restart those while it has them. One weekly line reports what all your rackets made.

In testing with the whole map open, a firm-building player founds a firm in half of games (from day 7 to day 131). Without the map open, the test bot rarely manages it: it struggles to keep a lock-up, a crew member and two rackets at the same time, which a real player should find easier; worth checking in playtesting.

**Decisions.**

- **Running several firms:** when you take a firm beyond your first, you install one of your own people to run it. They run it their way, remember how you’ve treated them, and can turn on you.
- **Losing it:** you can lose a firm, through a coup by the person you installed, a war or prison, but it should be rare: a consequence of neglect or betrayal, never bad luck alone.
- **The ending:** the game carries on after you reach the top. Holding power becomes the challenge: rivals, ambitious lieutenants, the police and time.

## Why chase money once the rent’s paid

Today, once rent is covered, extra cash has nowhere to go, so earning more stops mattering. Money should never be the score. It should be the thing that lets you act, so there’s always something you want more than you can comfortably afford.

**The rule:** at every rung, the next thing worth having costs more than the current rung’s work comfortably pays. That pushes the player up the ladder, not into grinding, because grinding at the current rung raises heat faster than it raises the money.

**What money is for:**

| Motivation | Examples | Why it fits Manor |
| --- | --- | --- |
| **Climbing costs money** | Bulk supply for your corners, crew wages and rises, phones for every runner, Ray’s monthly cut if he steps back, buying into a front | The ladder’s gates have a price as well as a relationship |
| **Seizing chances** | Tips that need money up front: fund Connie’s shipment, buy a rival’s corner while he’s desperate, outbid Julian for a lease before the end of the week | Money lets you act on a chance before it’s gone, and tips already exist |
| **Buying loyalty** | Fair pay, bonuses after a good week, paying a crew member’s debt, covering someone’s rent | Money becomes memories. Loyalty protects you from plots and informants |
| **Insurance against the fall** | A good solicitor, bail, keeping your crew paid while you’re inside so the firm is still yours when you get out, a stash nobody knows about | Arrest is coming eventually. What you set aside decides how bad it is |
| **Being seen** | A car, clothes, a better flat, a table at Velvet, buying rounds at the Crown | People react: respect from some, envy from others, and attention from police and the financial investigator. Flashing money is a choice with a cost |
| **The estate** | Paying for the rec ground’s lights, helping Maureen through a bad month, the youth club’s trip | Goodwill makes the community protect you, which is a different kind of power from fear |
| **Competition** | Rival firms bid for the same people, businesses and leases | Money as a weapon: if you don’t buy it, Connie will |

**Costs that grow with you.** As you rise, people expect more. Crew want rises once you’re the boss. A bigger firm needs more supply and more lawyers. Rivals charge more to stay out of your way. Rent alone stops being the pressure; running the empire becomes the pressure.

**What not to do.** No net-worth display, high score or wealth meter. You see how rich you are through what you can do and how people treat you.

**Built:** wages and phones, lock-up rent, the Arches’ and Velvet’s demands, paying for peace, tips that need money up front (goods to sell on, bulk supply, investments that pay back later if they land), and crew asking for rises (a rise, a one-off bung, or no).

## Home as a constraint

The Ferndale flat is where you start, and it should become something you outgrow. Home limits you in three ways, and each one is a reason to earn more and move.

**1. Capacity.** A home holds only so much. The flat has room for a few items and a few deals, and space for one or two people to call round. Bulk supply, a bigger crew meeting, or a meeting with Connie don’t fit. A lock-up helps with storage but not with people, and every trip between the two is a chance to be stopped.

**2. Heat at your address.** Police come to know where you live, not just your face. Your address becomes known through:

- officers who know you well enough to follow you home
- neighbours who notice who visits and how often
- informants
- crew members who get arrested

Once police know your address and suspect enough, a raid becomes possible. It seizes whatever is kept at home and adds facts to your case. There’s no meter for this; the warnings come through people and small events:

- a neighbour says the police were asking about you
- the same car is parked outside two nights running
- Sully says “they know where you live”
- a letter from the landlord about the number of visitors

**3. Status.** Where you live says who you are. A boss living in the flat on the estate isn’t taken seriously by Connie or Julian, and some meetings won’t happen there. People also notice when you move up: respect from some, resentment from others.

**Places to live**, each with its own trade-offs:

| Home | Cost | Capacity | Who notices | Status |
| --- | --- | --- | --- | --- |
| Ferndale flat (start) | Low | A few items; a visitor or two | Neighbours who see everything | Petty |
| Room above the takeaway | Low | Little, but discreet | Only the owner, who then knows your business | Off the radar for a while |
| Another estate flat | Low to medium | Like Ferndale | New neighbours, new gossip | Moving sideways |
| Saltwharf flat by the water | Medium | Room for supply and crew meetings | Fewer eyes, but it’s Connie’s territory | On the way up |
| Ashby Green mews house | High, and needs clean money and references | Room to host anyone | A concierge or residents’ association | Someone to take seriously |

Later, a separate safe house for meetings and stock lets you keep the place you sleep clean.

**What moving does:**

- **It costs.** A deposit and the first month up front. Nicer places need clean money and references, which ties moving to the front business.
- **It resets your address, not your face.** Police have to find the new place, but officers who know you still know you.
- **It changes who hears about you.** Perception travels by geography, so moving off the estate loosens your ties to the Ferndale community. You get distance from people who’d talk, and lose some of the people who’d protect you. Sully and Kai notice you’ve gone.
- **It can be forced.** A raid, a landlord’s eviction, or a rival who finds out where you live can push you to move before you’re ready, and before you can afford it.

**Built:** home capacity with free storage, police learning your address (from crew visiting, dealing nearby, officers who know you, informants and arrests), neighbours’ warnings in three stages, raids, eviction and sleeping rough, and three homes to move to (South Tower via Sully, the room above the Olympia via Kostas, Wharfside via Ollie).

## The next rung: running the Arches

Today the climb stops once you hold a corner or two. The next rung has two halves that feed each other: **taking over the Arches crew**, then **opening a first front business**, because running a firm brings in cash you can’t explain.

### Taking the Arches

There are four routes. Each one works through the relationships the game already tracks, and each leaves a different firm behind.

| Route | How it opens | What it costs | The firm you inherit |
| --- | --- | --- | --- |
| Heir | Ray offers you a lieutenant’s role once he trusts and respects you and you’ve earned for the firm. When Ray falls (arrest, a failed coup, his grip collapsing), he names you. | Time, and loyalty to Ray while his rivals court you | Loyal and stable. Lee stays. Ray may want a cut from wherever he ends up. |
| Coup | Dex-style: you lead the move. You need enough members on your side, and Lee won over, bought, away or arrested. | If it fails: injury, war with the Arches, and Kilnfield closed to you until you make amends | Whoever backed you expects a reward. Whoever didn’t is a risk. |
| Hand Ray to Webb | Webb’s deal, with you named as the one who takes over | The grass risk, and Webb now knows exactly who runs Kilnfield | Hollow: the first time it gets out, members leave. Webb comes back for more. |
| Ray steps back | Ray is tired, his grip is weak and Webb’s case is heavy. If he trusts you, he offers to leave for a monthly cut. | A share of the income for as long as he’s alive and free | Calm, but Ray’s still in people’s ears, and he can come back if you stop paying. |

The coup is the only one decided on the night. It uses the same rule as Dex’s coup: your support against Ray’s grip, with each side’s backers adding weight. The other routes come through story events triggered by relationships, like the ones already in the game.

### Being the boss

Being the boss should feel different, not just pay more.

- **You give orders instead of doing jobs.** The firm’s members become your crew, each with a role: lieutenant, money, enforcer or street. You decide who works which corner, who collects, and who goes where. Doing street work yourself is still possible but costly: officers know your face, and the crew think less of a boss on a corner.
- **Income and outgoings.** Money comes in from corners, a cut from other dealers in the borough, and supply runs. It goes out on wages, supply, a solicitor and keeping people sweet. Money skimmed or lost shows up as Shona or Taz telling you the money’s light, never as a number.
- **Grip is now yours, and still hidden.** It drops when you’re absent, unfair, beaten or arrested. It rises with fair pay, wins and protecting your people. You find out through how fast orders are followed, who asks for a rise, who stops looking you in the eye, and what the estate says.
- **The nemesis loop turns on you.** Ambitious members (Dex, if he’s still around, or Taz) can plot against you, and they need support from inside the firm just as you did. Their memories of how you treated them decide who joins in. A loyal lieutenant may warn you, as you once warned Ray.
- **Distance from crime.** Crimes your crew commit only become facts against you if someone links you to them: a witness, an informant, or a crew member who talks once arrested. The more layers between you and the street, the slower Webb’s case grows. Every crew member who’s arrested is a test of their loyalty.
- **The city tests you.** Soon after you take over, Connie and Julian each make a move: a corner, a supply offer, a demand. How you answer sets how the other firms see you.

### The first front business

**Why you need one.** Cash you can’t explain becomes evidence. Above a hidden threshold, spending or holding a lot of cash raises attention with one specific person, a police financial investigator working with Webb, rather than with the street. Clean money is also what pays for the next rungs: property, leases, bribes at council level, and better lawyers.

**Candidates.** Businesses already in the world, each with an owner the player knows:

| Business | Owner and relationships | Fit |
| --- | --- | --- |
| Maureen’s laundrette | Maureen, a community anchor friendly with Jaz, Sully and Kai | Mostly cash trade. Taking it over by pressure costs a lot with the estate; a fair partnership earns respect. |
| The takeaway | Its owner, struggling with rent | All cash. An easy buy-in, but busy and full of witnesses. |
| Bernie’s pawnshop | Bernie, the fence | Natural for goods. Bernie wants a cut and knows too much. |
| A car wash (new place) | Someone new to meet | Clean, cash, plausible. A good first purchase when nothing else fits. |

**Three ways in,** each with consequences:

- **Buy it** outright with cash. Fast, but a big cash purchase is exactly what the financial investigator notices.
- **Partner with the owner.** They keep running it and take a cut. Cheaper and quieter, but their loyalty and nerves now matter.
- **Lean on them.** Protection first, then control. Cheapest, but the owner becomes a likely informant and their friends remember.

**Running it.** Each night the front can clean money up to what the business could plausibly earn. Cleaning more than that is possible, but it raises the investigator’s attention and makes the owner or the bookkeeper nervous. You learn the limit the way you learn everything else: Shona says the books look thin or fat, the owner mentions a letter from the tax office, or a regular says the place is always empty but never short of cash. Someone has to run the books; Shona can, or a hire later.

**What can go wrong.** Staff and regulars are witnesses. The owner can be arrested and offered a deal. A raid on the front seizes what’s there and turns cleaned money back into evidence. The front is also a new place where people know you, so it extends who hears about you.

### How this fits the rules

- **No meters.** Grip, the cleaning limit and the investigator’s interest are all hidden, and only come out through people.
- **Relationships decide everything.** Every route to the top runs through who trusts you, who fears you and who remembers what.
- **Anti-grind.** Bosses who still work corners pay for it. Cleaning too much money too fast draws a specific, personal kind of attention.
- **Criminal, not legitimate.** The front exists to serve the firm, not to replace it.

### Build order

1. **Built:** the lieutenant offer, from whoever runs the Arches once you’ve run enough packages and they rate you. Ray names you if he’s arrested while you’re his lieutenant.
2. **Built:** your own coup at the Arches, with the hint naming who’d back you and who’d stand with the boss.
3. **Built:** boss mode: the firm’s members become your crew, with roles (lieutenant, money, muscle) and corners to work. Income comes from the estate’s cut and your corners, minus supply. Grip slips when you’re absent or working the street yourself, and you hear about it from your people. Ambitious members plot, a loyal one may warn you, and you can lose the firm.
4. **Built:** Ray stepping back for a weekly pension, the Webb route (giving Ray up while you’re his lieutenant), and Connie testing you: give her a corner, buy her supply, or refuse and face Saltwharf.
5. **Next:** unexplainable cash, the financial investigator, and the first front with its three ways in.

### Questions to settle

- Should taking the Arches be possible before Saltwharf and Ashby Green have opened, or should it wait until you’ve seen the wider city?
- Can you lose the firm and start again from the bottom, or does losing it mean prison or exile?
- Should the player be able to name the firm once it’s theirs?

## Built so far

The prototype was built in playable phases: the day loop and petty jobs, then heat and the hidden case file, then people with memory and a crew, then the Arches power struggle and corners. It then grew into five boroughs and 66 people, with LLM voices and voice sheets, episodic memory stored as facts, tips, local and personal heat and standing, homes and raids, running the Arches, an attention budget with graded closeness, and status revealed only through people. Typed natural-language input was deliberately deferred.

## Backlog

Work still to do on the prototype, including engineering debt and things to settle, is tracked separately in `docs/backlog.md`. This doc keeps the design; the backlog keeps the to-do list.

## Open questions

- Should community opinion change mechanics directly: prices, who informs, who will work for the player, access to a firm’s boss?
- Should Saltwharf and Ashby Green copy the Arches model (corners, takeovers), or play differently (smuggling, protection, the club trade)?
- When should travel start to cost time or money?

## Risks

- **Scope:** the city simulation and the NPC system are each a full game.
- **LLM cost and response time:** fine for a prototype. At scale it needs caching, smaller models for routine lines and templates for passing remarks.
- **Consistency:** NPCs must never contradict the game state; the LLM only voices what the simulation decided.
- **Tone:** heavy themes such as county lines need care to land with impact without becoming exploitative.
