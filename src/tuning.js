// Every number that shapes balance, grouped by system. Rules read these by name.
// Change a value here and run the bots (node tests/run.js) to see the effect.
const T={
  police:{
    arrestAt:15,          // case strength at which Webb arrests you
    warnAt:10,            // case strength at which people start warning you
    searchMax:.3,         // stop-and-search chance never exceeds this
    searchPerAttention:.02,   // per point of attention on the spot
    searchPerFamiliarity:.035 // per point of the patrolling officer's familiarity with your face
  },
  jobs:{
    orderPay:[90,150], ordersAfter:2, busyOdds:.1, busyPay:1.4, tipsDaily:3, tipRampDays:2,                // what Bernie pays for something stolen to order
    // Tips (see sim/tips.js)
    tipGap:8,                         // days before the same tip can come round again, counted from when it ends
    tipOpen:3,                        // days a tip stays good once you've heard it
    tipWait:2,                        // days someone holds a tip for you to come and see them in person
    tipTextCloseness:2,               // close enough that they'd text you a tip, if you've got a burner
    tipsMax:4, closePerTip:2, tipCloseWeight:.5, // tips on the go at once; one more per this many close contacts; how much closeness tilts who tips you
    tipBonusPer:.08, tipBonusMax:.4,  // tip jobs pay this much more per point of the tipper's closeness, up to the max
    tipOnAsk:.5,                      // chance someone who'll talk has a tip for you when you ask what they've heard
    tipOnBump:.25, bumpRegard:0,      // chance a day that someone who knows you (and doesn't dislike you) has a tip when you turn up where they are
    repeatHeat:1.35, repeatHeatCap:3,  // attention multiplies by this per repeat this week, up to the cap
    repeatPay:.85, repeatPayCap:5,     // pay multiplies by this per repeat, up to the cap
    repeatOdds:.08,                    // success chance lost per repeat
    crewShare:.7,                      // what you keep when crew do the job
    crewArrestMax:.35, crewArrestPer:.03, // crew arrest chance per point of (place attention + their own heat)
    repeatEvidence:.1                  // extra chance of leaving evidence per repeat
  },
  perception:{
    witnessed:1.5, rumour:.3, toTheirFace:2, // how much people learn: seeing it, hearing it in the borough, it being done to them
    tieLinked:.25, tieSamePlace:.2, tieSameBorough:.05, tieCity:.01,
    copSameBorough:.25, copCity:.04, copDetective:.1,
    hearsayCeiling:.7, copHearsayCeiling:.6, // hearsay carries at most this share of what the source knows
    spread:.4, copSpread:.3, fade:.99
  },
  reach:{perAwareness:.08, perDay:.12, perPersonMet:.15},
  gates:{rayAwareness:4, kostasAwareness:6, kostasWithTrust:3, cornerByForce:4, cornerRent:5, dexOffer:4},
  // Firms other than the Arches: running them through someone you install (sim/novaks.js)
  firms:{tribute:[50,90],        // what an installed boss sends up each night (less if they're cooling on you)
    neglectDays:14,              // leave them this long without a visit and they start to feel it
    warnBelow:0, turnBelow:-3,   // how they feel about you before warnings start, and before they stop answering to you
    caseDrift:.05,               // the police case on a boss who isn't yours grows by this each night
    caseDriftYours:.04,          // ...and on one you've installed (slower: they're careful)
    caseFall:10,                 // when a case reaches this, they're lifted
    runsForTrust:5, runsForRetire:14,
    managerShare:.2},            // what someone running your own firm for you keeps, on top of the workers' cut
  money:{startCash:0,          // what you start the game with
    rentEvery:7, crewWage:40, rise:20, askGap:14,
    line:{buy:.5, price:[40,50], grow:.1, max:8}},   // a dealer's phone: each customer's nightly chance to buy, what they pay, chance of a new number on a good night, most customers   // rent is per home, in content/homes.js
  home:{
    perCrewVisitor:.06, perDealNearby:.1, forget:.08, // how fast comings and goings give your address away, and how fast it's forgotten
    raidAddress:6, raidCase:8,  // police need to know where you live, and have this strong a case, before they raid
    raidChance:.12, raidGap:14, evictNotice:5, arrestAddress:5,
    evictIfEmpty:.3  // chance the landlord throws you out even when the police found nothing
  },
  // With no home: a hostel bed costs this a night; you can carry this many things; a sofa lasts this many nights before
  // the host cools, and is gone after the next; a rough night draws this much attention, risks a stop and search,
  // and gives each of your crew this chance of losing faith in you.
  // Ray's Thursday van: buying off it (Kostas must trust you this much), robbing it, and selling the lead. *Found: the chance Ray hears.
  van:{buyTrust:3, buyCost:60, buyDeals:5, buyFound:.2, hitOdds:.55, hitDeals:12, hitHeat:4, hitFound:.5, hitFoundSeen:.9,
    webbCase:3, webbEase:2, grassOut:.35, connieCash:180, connieFound:.6},
  // The phrasebank: how many recent lines a person and the town avoid repeating; how often a line gets an extra.
  speech:{personMemory:12, townMemory:30, aroundChance:.3, openChance:.25, closeChance:.12, addrChance:.3},
  homeless:{hostel:15, carry:3, sofaNights:4, sofaBan:14, roughHeat:1.5, stopChance:.25, crewDoubt:.3},
  arches:{gripSlip:.15, webbCaseGrowth:.2, webbArrestsRay:12, cornerTake:[30,55], tax:60, cornerRent:100, peace:150, warHits:3},
  velvet:{warHits:3},
  character:{
    helpAfterDays:2, helpOnRegard:2,  // people take your help after dealings on this many days, or if they already think this well of you
    callbackGap:3, callbackWeight:1.5,                 // a callback at most every few days per person, about something that mattered
    maxAsks:2, askGap:10, askCloseness:2, askChance:.12, // asks: how many open at once, how often per person, who's close enough to ask
    textCloseness:3, textsPerNight:1, textChance:.15,   // burner texts: who's close enough to text you, and how often
    catchUp:3                                           // news you hear when you go looking for it (a pint, hanging about)
  },
  news:{
    perNight:3,          // pieces of news (beyond what happens to you directly) that reach you each night
    closeEnough:6,       // closeness at which someone's news reaches you straight away
    daysPerStep:2,       // days of delay for each point of closeness below that
    forgetAfter:60,      // news older than this is never passed on
    halfLife:10, memoryWeight:.6, pastWeight:.08, crew:3, role:1, neighbour:.5, viaTies:.25, // what closeness is made of
    talk:1               // weight of the small memory every conversation leaves
  },
  boss:{
    runsForOffer:6, rayRegardForOffer:3,
    runsForTrust:4,                               // package runs before the Arches trust you with the longer run          // Ray's lieutenant offer
    retireGrip:3.5, retireCase:8, retireRegard:5, pension:100, // Ray stepping back
    coupAwareness:5, coupCooldown:30,             // making your own move
    estateCut:60, supply:15, supplyCheap:8,       // nightly income and costs once the Arches are yours
    absentDays:3, absentSlip:.3, streetSlip:.25,  // what loosens your grip
    plotGrip:4,                                   // below this, the ambitious start plotting
    checkIn:.2                                    // showing your face at the Arches
  }
};
export { T };
