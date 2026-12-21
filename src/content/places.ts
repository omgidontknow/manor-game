import type { Place, PlaceId } from '../types.ts';
const SLOTS = ['Morning', 'Afternoon', 'Evening'];
const LOCS_BASE = {
  flat: {
    n: 'Your flat',
    x: 500,
    y: 546,
    who: 'Just you',
    d: 'A damp one-bed above a closed-down shop. Somewhere to sleep and stash things.'
  },
  ferndale: {
    n: 'Ferndale estate',
    x: 476,
    y: 392,
    who: 'Taz, Kai, Jaz, Sully',
    d: "Three towers and a lot of eyes. Taz runs the Arches crew's trade here."
  },
  arches: {
    n: 'The Arches',
    x: 596,
    y: 358,
    who: 'Ray, Dex, Shona, Lee',
    d: 'A garage under the railway. The Arches crew run Kilnfield from here.'
  },
  station: {
    n: 'Kilnfield station',
    x: 718,
    y: 356,
    who: 'Commuters, PCSO Pike',
    d: 'Busy at rush hour. Distracted people with phones out.'
  },
  crown: {
    n: 'The Crown',
    x: 550,
    y: 436,
    who: 'Ricky, Taz, Sully',
    d: 'Sticky carpet, loose talk. Everyone hears everything here eventually.'
  },
  high: {
    n: 'High Street',
    x: 632,
    y: 450,
    who: 'Shopkeepers, PC Reid',
    d: 'Chain shops, CCTV and a PC who knows faces.'
  },
  pawn: {
    n: "Lyle's Pawn & Gold",
    x: 596,
    y: 490,
    who: 'Bernie',
    d: 'Bernie buys from everyone and asks no questions out loud.'
  },
  olympia: {
    n: 'Olympia takeaway',
    x: 690,
    y: 476,
    who: 'Kostas',
    d: 'Best chips in Kilnfield. Kostas watches the door more than the fryer.'
  },
  bookies: {
    n: 'Bookies',
    x: 696,
    y: 432,
    who: 'Ricky, Nadia',
    d: "Warm, bright and full of people pretending they're winning."
  },
  laundrette: {
    n: 'Laundrette',
    x: 510,
    y: 502,
    who: 'Maureen',
    d: 'Warm, steamy and smelling of fabric conditioner. Maureen keeps saying she wants to sell up.'
  },
  rec: { n: 'Rec ground', x: 440, y: 468, who: 'Kai, runners', d: 'Patchy grass, a burnt-out bench, kids on bikes.' },
  retail: {
    n: 'Retail park',
    x: 752,
    y: 528,
    who: 'Security guards',
    d: 'Big sheds, wide aisles, guards on minimum wage.'
  },
  carwash: { n: 'Car wash', x: 700, y: 562, who: 'Nadia', d: 'Cash only. Nadia drives for whoever pays.' },
  police: { n: 'Police station', x: 762, y: 400, who: 'DS Webb, PC Reid, PCSO Pike', d: 'Best walked past quickly.' }
} satisfies Record<string, Place>;
const LOCS = LOCS_BASE as Record<PlaceId, Place>; // filled in below and by other content files

// ---------- Thamesford beyond Kilnfield: places, people, looks ----------
const LOCS_MORE = {
  lockup: {
    n: 'Your lock-up',
    x: 590,
    y: 560,
    b: 'kf',
    hidden: 1,
    who: 'Just you',
    d: 'A rented lock-up under the Wharf Road arches. Nobody stops and searches a lock-up.'
  },
  pier: {
    n: 'Ferry pier',
    x: 520,
    y: 684,
    b: 'salt',
    rv: 2,
    who: 'Yusuf',
    d: 'A floating pontoon and a water taxi that runs whenever Yusuf feels like it.',
    intro: ['Sully', 'Yusuf runs a water taxi off the Ferry pier across the river. Cash, no questions.']
  },
  anchor: {
    n: 'The Anchor',
    x: 600,
    y: 770,
    b: 'salt',
    rv: 3,
    who: 'Dawn, Billy',
    d: "A docker's pub that never got the memo the docks closed. Dawn sees everything.",
    intro: ['Ricky', 'Ever been to the Anchor? Over the river. Different crowd. Older money, older grudges.']
  },
  market: {
    n: 'Saltwharf market',
    x: 700,
    y: 830,
    b: 'salt',
    rv: 4,
    who: 'Aisha, Deano',
    d: 'Stalls of phone cases, fake perfume and real bargains. Always crowded.',
    intro: ['Taz', "Saltwharf market's always rammed. Easy pickings, if you're into that."]
  },
  scrap: {
    n: "Byrne's scrapyard",
    x: 420,
    y: 744,
    b: 'salt',
    rv: 4.5,
    who: 'Fergal',
    d: "Rust, dogs and a weighbridge. Fergal pays cash for metal and doesn't ask where it's from.",
    intro: ['Bernie', "If it's too big for my shop, take it to Fergal Byrne at the scrapyard. Tell him I sent you."]
  },
  warehouse: {
    n: 'Old docks warehouse',
    s: 'Warehouse',
    x: 480,
    y: 872,
    b: 'salt',
    rv: 5,
    who: 'Nobody, officially',
    d: 'A derelict Victorian warehouse, boarded up and full of old cable. The security dogs are real.',
    intro: [
      'Fergal',
      "The old docks warehouse is stuffed with copper cable. Nobody's been in there for years. Bring it to me."
    ]
  },
  boats: {
    n: 'Salt Creek moorings',
    s: 'Houseboats',
    x: 370,
    y: 732,
    b: 'salt',
    rv: 6,
    who: 'Lena',
    d: 'An old dock creek off the river, lined with narrowboats. One of them has a printer that makes passports.',
    intro: ['Yusuf', "There's a woman on the narrowboats up Salt Creek, Lena. Makes paperwork. Very good paperwork."]
  },
  gate: {
    n: 'Dock gate',
    x: 700,
    y: 700,
    b: 'salt',
    rv: 6.5,
    who: 'Connie, Mick, Sgt Barlow',
    d: 'A security hut and a barrier. Connie Hale decides who goes through it, whatever the sign says.',
    intro: ['Billy', "Nothing comes off those boats without Connie Hale knowing. Her hut's by the dock gate."]
  },
  yard: {
    n: 'Container yard',
    x: 870,
    y: 780,
    b: 'salt',
    rv: 8,
    who: 'Tuan',
    d: 'Stacks of containers and two cranes. Some boxes never make it onto the paperwork.',
    intro: ['Connie', "The container yard. You didn't hear it from me."]
  },
  cafe: {
    n: 'Bean There café',
    x: 880,
    y: 284,
    b: 'ash',
    rv: 3.5,
    who: 'Nell',
    d: 'Oat milk, sourdough and a journalist who writes down everything she overhears.',
    intro: ['Jaz', "Ashby Green's all flat whites now. Up past the railway. Different world."]
  },
  barber: {
    n: "Kwame's barbers",
    x: 910,
    y: 486,
    b: 'ash',
    rv: 4,
    who: 'Kwame',
    d: 'Three chairs, the football on and every bit of gossip in Ashby Green.',
    intro: ['Taz', "Kwame's barbers in Ashby. Best cut in town, and he hears everything."]
  },
  gym: {
    n: 'Shah Fitness',
    x: 980,
    y: 296,
    b: 'ash',
    rv: 5,
    who: 'Mira',
    d: 'Exposed brick and kettlebells. Mira trains bankers by day and doormen by night.',
    intro: ['Nadia', "I train at Shah Fitness in Ashby. Mira's hard as nails. You'd like her."]
  },
  agents: {
    n: 'Grant & Co',
    x: 870,
    y: 396,
    b: 'ash',
    rv: 5.5,
    who: 'Ollie',
    d: 'Estate agents. Glass front, coffee machine, and a few lock-ups on the books that never get advertised.',
    intro: ['Bernie', "Need somewhere to keep things? Ollie Grant at Grant & Co rents lock-ups and doesn't do checks."]
  },
  wine: {
    n: 'The Vine',
    x: 1070,
    y: 360,
    b: 'ash',
    rv: 6,
    who: 'Hugo, Freddie',
    d: 'A wine bar full of phones left on tables and people who can afford to lose them.',
    intro: ['Ricky', 'The Vine in Ashby. City boys, phones on the table. Like taking sweets.']
  },
  halls: {
    n: 'University halls',
    x: 1160,
    y: 296,
    b: 'ash',
    rv: 6.5,
    who: 'Theo',
    d: 'Student blocks. Freshers with loans and no sense.',
    intro: ['Kai', "Some posh lad from the uni halls buys off Taz. Theo. He's always skint after."]
  },
  velvet: {
    n: 'Velvet nightclub',
    x: 1010,
    y: 420,
    b: 'ash',
    rv: 7.5,
    who: 'Julian, Saskia, Rocco',
    d: 'Black paint, a velvet rope and a queue round the block. Julian Pryce supplies everyone inside.',
    intro: [
      'Theo',
      "Everyone in Ashby gets their stuff at Velvet. Julian Pryce runs it. Don't even think about selling in his queue."
    ]
  },
  nick: {
    n: 'Thamesford Central police',
    x: 1190,
    y: 494,
    b: 'ash',
    rv: 9,
    who: 'DI Nair, PC Dunn',
    d: 'A glass headquarters. The organised crime unit works on the fourth floor.',
    intro: ['Pike', "There's a DI at Central asking about Kilnfield. Nair. She's not like Webb."]
  }
} satisfies Record<string, Place>;
Object.assign(LOCS, LOCS_MORE);

LOCS.arches.dYou = 'Your garage now. The crew look up when you walk in, and wait to hear what you want.';
export { SLOTS, LOCS, LOCS_BASE, LOCS_MORE };
