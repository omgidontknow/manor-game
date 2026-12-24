// Every number that shapes balance, grouped by system. Rules read these by name.
// Change a value here and run the bots (node tests/run.js) to see the effect.
import type { Range } from './types.ts';

const T = {
  // Working an officer (sim/bent.ts). [INVENTED] price: a multiplier on each ask's cost; nerve: how many of the asks
  // (lose one thing, muddy it all, drop the case) he'll do. trust: the regard an ask needs; expose: the odds he's
  // caught doing it, plus exposeEach for every ask before.
  // A crew member the police are onto (sim/people.ts): warnHeat, when they tell you; lying low for lowDays at lowPay a
  // day, their heat falls by lowCool a night instead of 1. [INVENTED]
  recruit: {
    pushDays: 7, // asking again within this many days of a no is pushing, and costs goodwill; the first ask doesn't [INVENTED]
    knowWell: 3 // below this regard, a no says they don't know you well enough
  },
  crewWork: { dayOffAfter: 7 }, // days straight a crew member works before asking for a day off [INVENTED]
  crewHeat: { warnHeat: 6, lowDays: 3, lowPay: 20, lowCool: 3 },
  bent: {
    officers: { pike: { price: 1, nerve: 1 }, barlow: { price: 1.5, nerve: 2 }, dunn: { price: 2, nerve: 3 } },
    asks: [
      { cost: 150, trust: 2, expose: 0.05 },
      { cost: 400, trust: 3, expose: 0.1 },
      { cost: 1200, trust: 4, expose: 0.2 }
    ],
    exposeEach: 0.04,
    burnedWeight: 6,
    offeredWeight: 5
  },
  police: {
    arrestAt: 15, // case strength at which Webb comes for you: word reaches you that night, the knock comes the next
    warnAt: 10, // case strength at which people warn you most nights
    watchAt: 8, // case strength at which the first signs reach you now and then
    watchOdds: 0.4,
    warnOdds: 0.8, // chance a night that the signs or a warning reach you
    informAware: 3, // how much someone must have heard of what you do before they can inform on you, met or not
    warnNights: 2, // nights you've been warned before Webb will knock
    coldAfter: 7, // days with no new evidence before a case starts to go cold
    coldRate: 0.15, // weight each fact loses a night once it's going cold
    coldLowFactor: 2, // ...this many times as fast on a night you lie low
    rearrestAfter: 7, // days after a release under investigation before Webb can come again
    lieLowCool: 2, // extra points police attention fades everywhere on a night you lie low
    cutEase: 1, // a fresh cut takes this off each description of your look the police hold (once each)
    cutFace: 0.75, // ...and officers are this sure of your face afterwards
    searchMax: 0.3, // stop-and-search chance never exceeds this
    searchPerAttention: 0.02, // per point of attention on the spot
    searchPerFamiliarity: 0.035 // per point of the patrolling officer's familiarity with your face
  },
  trade: { gapDays: 3, chance: 0.6, crewChance: 0.35 }, // crewChance: a crew member brings it up unasked, a night // the word of the trade (content/trade.ts): days between lines at least, and how often asked
  // Your phone (sim/phone.ts). [INVENTED: the prices; a week's credit at a time]
  style: {
    known: 4 // people who know you before the screen's look takes its first step (backlog 47)
  },
  phone: {
    handset: 20, // Bernie's handset
    clear: 10, // Bernie clearing a stolen phone so it works for you [SIMPLIFIED: a stolen phone is blocked once reported]
    credit: 10, // a week's credit, at the High Street
    creditDays: 7
  },
  jobs: {
    orderPay: [90, 150] as Range,
    orderGap: 3, // days after a delivery before Bernie has another buyer [INVENTED]
    orderDays: 7, // how long his buyer waits for something not yet stolen [INVENTED]
    ordersAfter: 2,
    busyOdds: 0.1,
    busyPay: 1.4,
    tipsDaily: 3,
    tipRampDays: 2, // what Bernie pays for something stolen to order
    // Tips (see sim/tips.js)
    tipGap: 8, // days before the same tip can come round again, counted from when it ends
    tipOpen: 3, // days a tip stays good once you've heard it
    tipWait: 2, // days someone holds a tip for you to come and see them in person
    tipTextCloseness: 2, // close enough that they'd text you a tip, if you've got a burner
    tipsMax: 4,
    closePerTip: 2,
    tipCloseWeight: 0.5, // tips on the go at once; one more per this many close contacts; how much closeness tilts who tips you
    tipBonusPer: 0.08,
    tipBonusMax: 0.4, // tip jobs pay this much more per point of the tipper's closeness, up to the max
    tipOnAsk: 0.5, // chance someone who'll talk has a tip for you when you ask what they've heard
    tipOnBump: 0.25,
    bumpRegard: 0, // chance a day that someone who knows you (and doesn't dislike you) has a tip when you turn up where they are
    poundsPerHeat: 120, // attention in proportion to the crime (sim/jobs.ts): what's taken draws a point per £120
    haulHeatMax: 3, //   at most this much from the haul
    attemptHeatMin: 0.3, // the attempt alone always draws this much
    lowRisk: 1.2, // a job drawing this little or less says so in its hint; this much or more says the police care
    highRisk: 3.5,
    repeatHeat: 1.35,
    repeatHeatCap: 3, // attention multiplies by this per repeat this week, up to the cap
    repeatPay: 0.85,
    repeatPayCap: 5, // pay multiplies by this per repeat, up to the cap
    repeatOdds: 0.08, // success chance lost per repeat
    // Practice (sim/jobs.ts): jobs you've done yourself of the same sort. Never done: worse odds than the job's own;
    // then the job's own odds, then a little better at each step. INVENTED numbers; the idea is plain learning.
    skillSteps: [1, 4, 10, 20] as number[], // done this many times or more: the next stage
    skillOdds: [-0.1, 0, 0.04, 0.08, 0.12] as number[], // what each stage adds to the odds (stage 0: never done)
    crewShare: 0.7, // what you keep when crew do the job
    crewArrestMax: 0.35,
    crewArrestPer: 0.03, // crew arrest chance per point of (place attention + their own heat)
    crewEvidenceHeat: 4, // what evidence from a crew member's job adds to their own heat (not your case)
    repeatEvidence: 0.1, // extra chance of leaving evidence per repeat
    // Linked incidents: a pattern starts at the job's attention, rounded (shoplifting 1, a burglary 3), and each further
    // linked job adds patternStep, up to patternCap above where it started. (It used to start at 3 for anything and
    // add 1 a job without limit, so Bernie's orders at the retail park alone reached 9.) [INVENTED]
    patternStep: 0.5,
    patternCap: 2,
    pettyEvidence: 0.5 // evidence and patterns from a low-risk job ("nobody chases it hard") count this much [INVENTED]
  },
  perception: {
    witnessed: 1.5,
    rumour: 0.3,
    toTheirFace: 2, // how much people learn: seeing it, hearing it in the borough, it being done to them
    tieLinked: 0.25,
    tieSamePlace: 0.2,
    tieSameBorough: 0.05,
    tieCity: 0.01,
    copSameBorough: 0.25,
    copCity: 0.04,
    copDetective: 0.1,
    hearsayCeiling: 0.7,
    copHearsayCeiling: 0.6, // hearsay carries at most this share of what the source knows
    spread: 0.4,
    copSpread: 0.3,
    fade: 0.99
  },
  reach: { perAwareness: 0.08, perDay: 0.12, perPersonMet: 0.15 },
  gates: { rayAwareness: 4, kostasAwareness: 6, kostasWithTrust: 3, cornerByForce: 4, cornerRent: 5, dexOffer: 4 },
  // Firms other than the Arches: running them through someone you install (sim/novaks.js)
  firms: {
    tribute: [50, 90] as Range, // what an installed boss sends up each night (less if they're cooling on you)
    neglectDays: 14, // leave them this long without a visit and they start to feel it
    warnBelow: 0,
    turnBelow: -3, // how they feel about you before warnings start, and before they stop answering to you
    caseDrift: 0.05, // the police case on a boss who isn't yours grows by this each night
    caseDriftYours: 0.04, // ...and on one you've installed (slower: they're careful)
    caseFall: 10, // when a case reaches this, they're lifted
    runsForTrust: 5,
    runsForRetire: 14,
    managerShare: 0.2
  }, // what someone running your own firm for you keeps, on top of the workers' cut
  money: {
    startCash: 0, // what you start the game with
    rentEvery: 7,
    crewWage: 40,
    rise: 20,
    askGap: 14,
    line: { buy: 0.5, price: [40, 50] as Range, grow: 0.1, max: 8 }
  }, // a dealer's phone: each customer's nightly chance to buy, what they pay, chance of a new number on a good night, most customers   // rent is per home, in content/homes.js
  home: {
    perCrewVisitor: 0.06,
    perDealNearby: 0.1,
    forget: 0.08, // how fast comings and goings give your address away, and how fast it's forgotten
    raidAddress: 6,
    raidCase: 8, // police need to know where you live, and have this strong a case, before they raid
    raidChance: 0.12,
    raidGap: 14,
    evictNotice: 5,
    arrestAddress: 5,
    evictIfEmpty: 0.3 // chance the landlord throws you out even when the police found nothing
  },
  // With no home: a hostel bed costs this a night; you can carry this many things; a sofa lasts this many nights before
  // the host cools, and is gone after the next; a rough night draws this much attention, risks a stop and search,
  // and gives each of your crew this chance of losing faith in you.
  // Ray's Thursday van: buying off it (Kostas must trust you this much), robbing it, and selling the lead. *Found: the chance Ray hears.
  van: {
    buyTrust: 3,
    buyCost: 60,
    buyDeals: 5,
    buyFound: 0.2,
    hitOdds: 0.55,
    hitDeals: 12,
    hitHeat: 4,
    hitFound: 0.5,
    hitFoundSeen: 0.9,
    webbCase: 3,
    webbEase: 2,
    grassOut: 0.35,
    connieCash: 180,
    connieFound: 0.6
  },
  // The phrasebank: how many recent lines a person and the town avoid repeating; how often a line gets an extra.
  speech: { personMemory: 12, townMemory: 30, aroundChance: 0.3, openChance: 0.25, closeChance: 0.12, addrChance: 0.3 },
  homeless: { hostel: 15, carry: 3, sofaNights: 4, sofaBan: 14, roughHeat: 1.5, stopChance: 0.25, crewDoubt: 0.3 },
  arches: {
    gripSlip: 0.15,
    webbCaseGrowth: 0.2,
    webbArrestsRay: 12,
    cornerTake: [30, 55] as Range,
    tax: 60,
    cornerRent: 100,
    peace: 150,
    warHits: 3
  },
  velvet: { warHits: 3 },
  character: {
    helpAfterDays: 2,
    helpOnRegard: 2, // people take your help after dealings on this many days, or if they already think this well of you
    callbackGap: 3,
    callbackWeight: 1.5, // a callback at most every few days per person, about something that mattered
    maxAsks: 2,
    askGap: 10,
    askCloseness: 2,
    askChance: 0.12, // asks: how many open at once, how often per person, who's close enough to ask
    textCloseness: 3,
    textsPerNight: 1,
    textChance: 0.15, // burner texts: who's close enough to text you, and how often
    lowStock: 2, // deals or fewer: a corner worker's "need more stock" text is true
    catchUp: 3 // news you hear when you go looking for it (a pint, hanging about)
  },
  news: {
    perNight: 3, // pieces of news (beyond what happens to you directly) that reach you each night
    closeEnough: 6, // closeness at which someone's news reaches you straight away
    daysPerStep: 2, // days of delay for each point of closeness below that
    forgetAfter: 60, // news older than this is never passed on
    halfLife: 10,
    memoryWeight: 0.6,
    pastWeight: 0.08,
    crew: 3,
    role: 1,
    neighbour: 0.5,
    viaTies: 0.25, // what closeness is made of
    talk: 1 // weight of the small memory every conversation leaves
  },
  boss: {
    runsForOffer: 6,
    rayRegardForOffer: 3,
    runsForTrust: 4, // package runs before the Arches trust you with the longer run          // Ray's lieutenant offer
    retireGrip: 3.5,
    retireCase: 8,
    retireRegard: 5,
    pension: 100, // Ray stepping back
    coupAwareness: 5,
    coupCooldown: 30, // making your own move
    estateCut: 60,
    supply: 15,
    supplyCheap: 8, // nightly income and costs once the Arches are yours
    absentDays: 3,
    absentSlip: 0.3,
    streetSlip: 0.25, // what loosens your grip
    plotGrip: 4, // below this, the ambitious start plotting
    checkIn: 0.2 // showing your face at the Arches
  }
};
export { T };
