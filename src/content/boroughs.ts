// ---------- Two more boroughs: Harrowgate (west) and Hollins Park (north) ----------
// Cast and built to Part 3 of the design doc: a firm, trade, locals, police, ties, hooks and a way in.
// Harrowgate: rough, haulage yards and a wholesale market. The Novak yard moves cars and goods; vehicle crime.
// Hollins Park: leafy and rich. The Quinlans, an old family firm: pubs, protection, building sites; burglary.
import { LOCS } from './places.ts';
import { GOSSIPS } from './gossip.ts';
import { FACTS } from './facts.ts';
import { FAVOURS, INTEL, NPCS, RECRUIT, RELS } from './people.ts';
import { LOOK } from './looks.ts';
import { COMMUNITIES } from './world.ts';
import { OPPS } from './tips.ts';
import { ACTS } from './jobs.ts';
import { MEMS } from './memories.ts';
import { STORIES } from './events.ts';
import { VOICES } from './voices.ts';
import { ASKS } from './asks.ts';
import type { ActionSrc, Buyer, Npc, NpcId, Place, PlaceId } from '../types.ts';

const BOROUGH_LOCS = {
  // Harrowgate
  wholesale: {
    n: 'Harrowgate wholesale market',
    x: 116,
    y: 400,
    b: 'harrow',
    rv: 7.5,
    who: 'Steve, PC Sandhu',
    d: 'Sheds of cash-and-carry. Pallets come and go with more paperwork than questions, or the other way round.',
    intro: [
      'Bernie',
      'Harrowgate wholesale market. Steve Oduya sells things cheaper than I can buy them. Makes you think.'
    ]
  },
  caff: {
    n: "Dev's Caff",
    x: 164,
    y: 455,
    b: 'harrow',
    rv: 7,
    who: 'Dev',
    d: 'Fry-ups, strong tea and every van driver in the city. Dev hears it all.',
    intro: ['Nadia', "Best fry-up in Thamesford is Dev's caff in Harrowgate. Every driver in the city eats there."]
  },
  harrowtowers: {
    n: 'Harrow Towers',
    x: 212,
    y: 360,
    b: 'harrow',
    rv: 7,
    who: 'Norma',
    d: 'Three slab blocks and a car park nobody owns. The lifts work when they feel like it.',
    intro: ['Sully', "My cousin's in Harrow Towers. Makes Ferndale look like Hollins Park."]
  },
  superstore: {
    n: 'Big Save car park',
    x: 290,
    y: 420,
    b: 'harrow',
    rv: 6,
    who: 'Shoppers, PC Platt',
    d: 'Hundreds of cars, two cameras, one of them pointing at the sky.',
    intro: ['Deano', 'Big Save car park in Harrowgate. Hundreds of cars, two cameras, one of them broken.']
  },
  tyres: {
    n: 'Tilley Tyres & Exhaust',
    x: 80,
    y: 525,
    b: 'harrow',
    rv: 8,
    who: 'Sharon',
    d: "Tyres stacked to the ceiling. Sharon buys catalytic converters and doesn't ask what they came off.",
    intro: ['Fergal', "Sharon at Tilley Tyres pays better than me for converters. Don't tell her I said so."]
  },
  carboot: {
    n: 'Sunday car boot',
    x: -28,
    y: 525,
    b: 'harrow',
    rv: 9,
    who: 'Kyle',
    d: 'The old airfield on a Sunday: trestle tables, burger vans and goods with no history.',
    intro: ['Aisha', 'Sunday car boot on the old airfield in Harrowgate. Half my stock comes from there.']
  },
  church: {
    n: "St Columba's food bank",
    x: 260,
    y: 525,
    b: 'harrow',
    rv: 6.5,
    who: 'Pastor Femi',
    d: 'A church hall full of tins and volunteers. Pastor Femi knows every family in Harrowgate.',
    intro: ['Maureen', "Pastor Femi runs a food bank in Harrowgate. Good man. They're always short of volunteers."]
  },
  chopshop: {
    n: "Pell's Motors",
    x: 44,
    y: 450,
    b: 'harrow',
    rv: 8,
    who: 'Gaz, Tommy',
    d: 'A garage with no customers out front and a lot of work out back. Cars go in whole.',
    intro: ['Nadia', "Pell's Motors in Harrowgate. Cars go in one end and parts come out the other."]
  },
  haulage: {
    n: 'Novak Haulage',
    x: 2,
    y: 380,
    b: 'harrow',
    rv: 10,
    who: 'Marek, Ilona, Vince',
    d: 'A fenced yard of lorries and containers. Everything is clean, labelled and watched.',
    intro: [
      'Connie',
      "Novak Haulage. Marek moves things for people who don't like customs. He doesn't like competition either."
    ]
  },
  // Hollins Park
  parade: {
    n: 'Hollins Parade',
    x: 560,
    y: 201,
    b: 'hollins',
    rv: 7.5,
    who: 'Declan, PC Marsh',
    d: 'Boutiques, a florist, a wine bar. Every shop pays someone to stay this pretty.',
    intro: ['Freddie', 'Hollins Park Parade, mate. Boutiques, delis, and Declan Quinlan collecting envelopes.']
  },
  deli: {
    n: "Margot's deli",
    x: 625,
    y: 218,
    b: 'hollins',
    rv: 7,
    who: 'Margot',
    d: 'Olives, sourdough and the best gossip north of the river.',
    intro: ['Theo', "Margot's deli on the Parade knows everyone's business in Hollins Park."]
  },
  green: {
    n: 'Hollins Green',
    x: 520,
    y: 103,
    b: 'hollins',
    rv: 10,
    who: 'Reggie',
    d: 'A cricket pitch, a duck pond and a Neighbourhood Watch sign on every lamppost.',
    intro: ['Hugo', 'Hollins Green. Lovely spot. The Neighbourhood Watch is fierce.']
  },
  royaloak: {
    n: 'The Royal Oak',
    x: 480,
    y: 159,
    b: 'hollins',
    rv: 9,
    who: 'Pat, Frank, Cormac, Sgt Royle',
    d: 'Low beams, a real fire, and a corner table nobody sits at unless Pat Quinlan asks them to.',
    intro: ['Ricky', "The Royal Oak in Hollins Park. Quinlan pub. Don't sit in Pat's seat."]
  },
  antiques: {
    n: 'Shaw Antiques',
    x: 700,
    y: 194,
    b: 'hollins',
    rv: 8,
    who: 'Gideon',
    d: 'Silver, clocks and paintings of horses. Gideon buys as quietly as he sells.',
    intro: [
      'Bernie',
      "Gideon Shaw, antiques, Hollins Park. Pays more than me for silver. Asks fewer questions than you'd think."
    ]
  },
  avenues: {
    n: 'The Avenues',
    x: 660,
    y: 131,
    b: 'hollins',
    rv: 9,
    who: 'Anjali',
    d: 'Tree-lined roads of big detached houses. Half of them are empty half the year.',
    intro: ['Freddie', 'My folks live on the Avenues. Half the houses are empty half the year.']
  },
  golf: {
    n: 'Hollins Park Golf Club',
    x: 360,
    y: 117,
    b: 'hollins',
    rv: 10,
    who: 'Toby',
    d: 'A clubhouse, a car park of prestige cars and members who never look at the car park.',
    intro: ['Freddie', 'Golf club car park in Hollins Park. Range Rovers as far as the eye can see.']
  },
  security: {
    n: 'Penrose Security',
    x: 420,
    y: 222,
    b: 'hollins',
    rv: 8.5,
    who: 'Lucy',
    d: 'A small office above the dry cleaner. Lucy Penrose fitted half the alarms in Hollins Park.',
    intro: ['Ollie', 'Penrose Security fit the alarms in Hollins Park. Lucy Penrose knows every code.']
  },
  site: {
    n: 'Quinlan Construction site',
    x: 760,
    y: 250,
    b: 'hollins',
    rv: 11,
    who: 'Siobhan',
    d: 'Hoardings, cranes and a site office. The Quinlans build half of Hollins Park, and get the contracts first.',
    intro: ['Hugo', 'Quinlan Construction have the big site on Hollins Road. I sit on the committee that approved it.']
  }
} satisfies Record<string, Place>;
Object.assign(LOCS, BOROUGH_LOCS);

const BOROUGH_NPCS = {
  // The Novak yard
  marek: {
    n: 'Marek Novak',
    crowd: 'cool',
    role: 'Runs Novak Haulage and the import crew',
    loc: 'haulage',
    tr: ['cautious', 'cool-headed'],
    t: -1,
    r: 0,
    line: "Nothing comes through my yard that I don't know about. Including you."
  },
  ilona: {
    n: 'Ilona Novak',
    crowd: 'cool',
    role: "Marek's daughter, keeps the paperwork clean",
    loc: 'haulage',
    tr: ['ambitious', 'observant'],
    t: 0,
    r: 0,
    line: "Dad thinks the old way still works. I keep the books, so I know it doesn't."
  },
  vince: {
    n: 'Vince Kerr',
    crowd: 'firm',
    role: "Marek's driver and enforcer",
    loc: 'haulage',
    tr: ['violent', 'loyal'],
    t: -1,
    r: 0,
    line: "Mr Novak's busy. I'm not."
  },
  gaz: {
    n: 'Gareth “Gaz” Pell',
    crowd: 'trade',
    sh: 'Gaz',
    role: "Runs Pell's Motors, the yard's chop shop",
    loc: 'chopshop',
    tr: ['greedy', 'talkative'],
    t: 0,
    r: 0,
    line: "Bring me a car, I'll make it disappear. Bring me a good one, I'll make it worth your while."
  },
  tommy: {
    n: 'Tommy Reece',
    crowd: 'estate',
    role: '17, steals cars to order for Gaz',
    loc: 'chopshop',
    tr: ['desperate', 'ambitious'],
    t: 0,
    r: 0,
    line: 'I can do any car in under a minute. Any car.'
  },
  // Harrowgate trade and locals
  steve: {
    n: 'Steve Oduya',
    crowd: 'trade',
    role: 'Runs a cash-and-carry at the wholesale market',
    loc: 'wholesale',
    tr: ['greedy', 'cautious'],
    t: 0,
    r: 0,
    line: 'Cash, no receipts, no returns. Those are the terms.'
  },
  sharon: {
    n: 'Sharon Tilley',
    crowd: 'trade',
    role: 'Owns Tilley Tyres & Exhaust',
    loc: 'tyres',
    tr: ['greedy', 'cool-headed'],
    t: 0,
    r: 0,
    line: "Converters, I pay by weight. Don't tell me which car."
  },
  dev: {
    n: 'Dev Mistry',
    crowd: 'trade',
    role: "Runs Dev's Caff",
    loc: 'caff',
    tr: ['talkative', 'kind'],
    t: 1,
    r: 0,
    line: "Sit down, you look starved. Tea's on the house the first time."
  },
  norma: {
    n: 'Norma Briggs',
    crowd: 'local',
    role: 'Has lived in Harrow Towers since it was built',
    loc: 'harrowtowers',
    tr: ['observant', 'talkative'],
    t: 0,
    r: 0,
    line: "I've seen your sort come and go. Mostly go."
  },
  femi: {
    n: 'Pastor Femi Adebayo',
    crowd: 'local',
    role: "Runs the food bank at St Columba's",
    loc: 'church',
    tr: ['kind', 'honest'],
    t: 1,
    r: 0,
    line: "Everyone's welcome here. Even you, whatever you've done."
  },
  kyle: {
    n: 'Kyle Moss',
    crowd: 'estate',
    role: 'Car boot regular, does anything for cash',
    loc: 'carboot',
    tr: ['desperate', 'talkative'],
    t: 0,
    r: 0,
    line: 'Whatever you need, I know a bloke. Or I am the bloke.'
  },
  sandhu: {
    n: 'PC Ravi Sandhu',
    crowd: 'police',
    role: 'Harrowgate beat officer',
    loc: 'wholesale',
    tr: ['honest', 'observant'],
    t: 0,
    r: 0,
    police: 1,
    line: 'Morning. Just keeping an eye on the market.'
  },
  platt: {
    n: 'Sgt Wendy Platt',
    crowd: 'police',
    role: 'Harrowgate response sergeant',
    loc: 'superstore',
    tr: ['lazy', 'greedy'],
    t: 0,
    r: 0,
    police: 1,
    line: "Unless it's on fire, it can wait."
  },
  // The Quinlans
  pat: {
    n: 'Pat Quinlan',
    crowd: 'cool',
    role: 'Head of the Quinlan family',
    loc: 'royaloak',
    tr: ['proud', 'patient'],
    t: -1,
    r: 0,
    line: "My family's been in Hollins Park longer than the trees."
  },
  siobhan: {
    n: 'Siobhan Quinlan',
    crowd: 'cool',
    role: "Pat's daughter, runs Quinlan Construction",
    loc: 'site',
    tr: ['ambitious', 'cool-headed'],
    t: 0,
    r: 0,
    line: 'Dad runs the pub. I run the money. People forget which matters more.'
  },
  declan: {
    n: 'Declan Quinlan',
    crowd: 'firm',
    role: "Pat's son, collects on the Parade",
    loc: 'parade',
    tr: ['violent', 'proud'],
    t: -1,
    r: 0,
    line: "You're not from round here. I'd remember."
  },
  frank: {
    n: 'Frank Moody',
    crowd: 'firm',
    role: "Pat's oldest friend and fixer",
    loc: 'royaloak',
    tr: ['loyal', 'cautious'],
    t: 0,
    r: 0,
    line: "Pat doesn't talk to people he hasn't met. You're meeting me."
  },
  cormac: {
    n: 'Cormac Quinlan',
    crowd: 'local',
    role: "19, Pat's nephew, works behind the bar",
    loc: 'royaloak',
    tr: ['scared', 'kind'],
    t: 1,
    r: 0,
    line: "I'm doing a course. Accounting. I'm not, you know. Part of it."
  },
  // Hollins Park trade and locals
  gideon: {
    n: 'Gideon Shaw',
    crowd: 'trade',
    role: 'Antiques dealer on the Parade',
    loc: 'antiques',
    tr: ['greedy', 'cautious'],
    t: 0,
    r: 0,
    line: "Provenance is such a tiresome word, don't you think?"
  },
  lucy: {
    n: 'Lucy Penrose',
    crowd: 'trade',
    role: 'Owns Penrose Security',
    loc: 'security',
    tr: ['greedy', 'cool-headed'],
    t: 0,
    r: 0,
    line: 'I fit alarms. What people do with what I know is their business.'
  },
  margot: {
    n: 'Margot Ellis',
    crowd: 'local',
    role: 'Runs the deli on the Parade',
    loc: 'deli',
    tr: ['talkative', 'observant'],
    t: 1,
    r: 0,
    line: "You're new. I know everyone. So, who are you?"
  },
  reggie: {
    n: 'Reggie Fairweather',
    crowd: 'posh',
    role: 'Retired, chairs the Neighbourhood Watch',
    loc: 'green',
    tr: ['observant', 'proud'],
    t: -1,
    r: 0,
    line: "I make a note of every unfamiliar face. It's a hobby."
  },
  anjali: {
    n: 'Anjali Rao',
    crowd: 'local',
    role: 'Cleans for half the houses on the Avenues',
    loc: 'avenues',
    tr: ['desperate', 'kind'],
    t: 0,
    r: 0,
    line: "I just clean. I don't know anything about anyone."
  },
  toby: {
    n: 'Toby Vance',
    crowd: 'posh',
    role: 'Dropped out, hangs round the golf club',
    loc: 'golf',
    tr: ['desperate', 'talkative'],
    t: 0,
    r: 0,
    line: "Daddy's cut me off, so I'm sort of freelance now."
  },
  marsh: {
    n: 'PC Helen Marsh',
    crowd: 'police',
    role: 'Hollins Park beat officer',
    loc: 'parade',
    tr: ['honest', 'observant'],
    t: 0,
    r: 0,
    police: 1,
    line: "We don't get much trouble in Hollins Park. Let's keep it that way."
  },
  royle: {
    n: 'Sgt Colin Royle',
    crowd: 'police',
    role: 'Hollins Park sergeant, drinks at the Royal Oak',
    loc: 'royaloak',
    tr: ['lazy', 'greedy'],
    t: 0,
    r: 0,
    police: 1,
    line: "I'm off duty. Mostly."
  }
} satisfies Record<string, Npc>;
Object.assign(NPCS, BOROUGH_NPCS);
RECRUIT.push('tommy', 'kyle', 'toby');
Object.assign(RELS, {
  kostas: [
    ['maureen', 1],
    ['dev', 1]
  ],
  marek: [
    ['ilona', 1],
    ['vince', 1],
    ['gaz', 1]
  ],
  ilona: [
    ['marek', 1],
    ['gaz', -1]
  ],
  vince: [['marek', 1]],
  gaz: [
    ['tommy', 1],
    ['deano', 1],
    ['ilona', -1]
  ],
  tommy: [
    ['gaz', 1],
    ['norma', 1]
  ],
  steve: [
    ['bernie', -1],
    ['dev', 1]
  ],
  sharon: [
    ['gaz', 1],
    ['fergal', -1]
  ],
  dev: [
    ['steve', 1],
    ['femi', 1],
    ['norma', 1]
  ],
  norma: [
    ['dev', 1],
    ['tommy', 1]
  ],
  femi: [['dev', 1]],
  kyle: [
    ['sully', 1],
    ['tommy', 1]
  ],
  pat: [
    ['frank', 1],
    ['declan', 1],
    ['siobhan', 1],
    ['hugo', 1]
  ],
  siobhan: [
    ['pat', 1],
    ['declan', -1]
  ],
  declan: [
    ['pat', 1],
    ['siobhan', -1]
  ],
  frank: [
    ['pat', 1],
    ['cormac', 1]
  ],
  cormac: [
    ['frank', 1],
    ['margot', 1]
  ],
  gideon: [
    ['bernie', 1],
    ['margot', 1]
  ],
  lucy: [
    ['reggie', 1],
    ['royle', 1]
  ],
  margot: [
    ['gideon', 1],
    ['reggie', 1],
    ['anjali', 1]
  ],
  reggie: [
    ['margot', 1],
    ['marsh', 1]
  ],
  anjali: [['margot', 1]],
  toby: [
    ['theo', 1],
    ['freddie', 1]
  ]
});
Object.assign(FAVOURS, {
  marek: [
    'Fix a paperwork problem for Marek',
    'He notices people who solve things quietly',
    0,
    'Fixed a paperwork problem for me'
  ],
  ilona: [
    "Help Ilona audit a lorry's load",
    "She wants to know what her father isn't telling her",
    0,
    "Helped me audit a lorry's load"
  ],
  gaz: ['Give Gaz a hand stripping a car', "Dirty work. He'll remember", 0, 'Gave me a hand stripping a car'],
  tommy: ['Teach Tommy to keep his head down', "He won't thank you now", 0, 'Told me to keep my head down'],
  steve: [
    "Mind Steve's unit for an hour",
    "He trusts people who don't touch the stock",
    0,
    'Minded my unit for an hour'
  ],
  sharon: ['Help Sharon unload a tyre delivery', 'Heavy, filthy, appreciated', 0, 'Helped me unload a tyre delivery'],
  dev: ['Wash up at the caff during the rush', 'Dev never forgets a favour', 0, 'Washed up during the rush'],
  norma: [
    "Carry Norma's shopping up eleven floors",
    "The lift's broken again",
    0,
    'Carried my shopping up eleven floors'
  ],
  femi: ['Volunteer at the food bank', 'Femi will tell people you came', 0, 'Volunteered at the food bank'],
  kyle: ["Give Kyle a lift to his nan's", "He'll tell everyone you're sound", 0, "Gave me a lift to my nan's"],
  pat: [
    'Pay respects to Pat with a bottle of Jameson',
    '£40. Old men like old manners',
    40,
    'Paid respects with a bottle of Jameson'
  ],
  siobhan: [
    "Sort out a squatter on Siobhan's site",
    'She likes problems that go away',
    0,
    'Sorted out the squatter on my site'
  ],
  declan: ['Stand Declan a round', '£20. He likes an audience', 20, 'Stood me a round'],
  frank: ['Run an errand for Frank', "He's testing you", 0, 'Ran an errand for me'],
  cormac: ['Help Cormac with his coursework', "He's really trying", 0, 'Helped me with my coursework'],
  gideon: ['Carry a grandfather clock for Gideon', 'He pays in information', 0, 'Carried a grandfather clock for me'],
  lucy: ["Recommend Lucy's alarms to a mark", 'She appreciates referrals', 0, 'Sent a customer my way'],
  margot: [
    'Help Margot with a big catering order',
    "She'll tell the whole Parade",
    0,
    'Helped me with a big catering order'
  ],
  reggie: ['Report a suspicious car to Reggie', "He'll think you're on his side", 0, 'Reported a suspicious car to me'],
  anjali: ['Give Anjali a lift between jobs', "She's always running late", 0, 'Gave me a lift between jobs'],
  toby: [
    'Get Toby home after a big night',
    "He won't remember, but his friends will",
    0,
    'Got me home after a big night'
  ]
});
Object.assign(INTEL, {
  marek: "Ilona wants the yard. She's cleverer than me, and that worries me.",
  ilona: "Gaz sells parts out the back that never go through Dad's books.",
  vince: "Mr Novak has a buyer in Hollins Park. Posh. Don't ask me who.",
  gaz: "Ilona's been asking about my books. If she finds out, I'm finished.",
  tommy: "Gaz takes half and says it's for Marek. I don't think it is.",
  steve: "Bernie's been buying from me and selling it on at double. Don't tell him I told you.",
  sharon: 'Fergal underpays. Everyone knows. He just pays quick.',
  dev: 'Vince eats here every morning at seven. Never pays.',
  norma: "That Tommy's a good boy really. Gaz has got his hooks in him.",
  femi: 'Half the families I feed have someone working for the Novaks. Nobody says no to Marek.',
  kyle: 'Platt takes a drink to let the car boot run without the council finding out.',
  pat: "Declan thinks he's ready. Siobhan knows she is. Frank keeps the peace.",
  siobhan: "Councillor Bancroft owes my father. That's how we get the contracts.",
  declan: 'Siobhan wants to sell the pubs and go legit. Over my dead body.',
  frank: 'Sgt Royle is ours. Has been for twenty years.',
  cormac: "Frank keeps a ledger of everyone who owes Pat. It's in the cellar.",
  gideon: 'Lucy Penrose sells codes to anyone with cash. Discreetly.',
  lucy: 'Reggie Fairweather writes down number plates. All of them.',
  margot: "The Hendersons on Lime Avenue are away more than they're home.",
  reggie: 'PC Marsh reads every report I send. Sgt Royle reads none of them.',
  anjali: 'I could lose everything if anyone thought I talked. Please.',
  toby: "Freddie's dad keeps a Range Rover at the golf club he never drives."
});
Object.assign(LOOK, {
  marek: { s: '#efcfb5', h: 'balding', hc: '#9a9a9a', c: '#2b3a4a', x: ['greying', 'collar', 'thick'] },
  ilona: { s: '#f1d2bd', h: 'ponytail', hc: '#3a2a1e', c: '#4b5563', x: ['glasses', 'earrings'] },
  vince: { s: '#e8c2a0', h: 'bald', hc: '#000000', c: '#1e1e1e', x: ['thick', 'scar', 'stubble'] },
  gaz: { s: '#e6b998', h: 'messy', hc: '#6b4a2e', c: '#355e7a', x: ['hivis', 'stubble'] },
  tommy: { s: '#c48a63', h: 'fade', hc: '#1b1b1b', c: '#6b7280', x: ['young', 'hood'] },
  steve: { s: '#6b4430', h: 'short', hc: '#1b1b1b', c: '#7c3a2a', x: ['beard', 'apron'] },
  sharon: { s: '#f0c9a8', h: 'bun', hc: '#b07a3c', c: '#1f2937', x: ['earrings', 'zip'] },
  dev: { s: '#9c6b45', h: 'side', hc: '#2a2a2a', c: '#e5e7eb', x: ['apron', 'moustache'] },
  norma: { s: '#f2d4c0', h: 'perm', hc: '#e5e5e5', c: '#7a4a7a', x: ['glasses'] },
  femi: { s: '#4a2f22', h: 'short', hc: '#1b1b1b', c: '#1f2a44', x: ['collar', 'glasses', 'greying'] },
  kyle: { s: '#efc7a5', h: 'buzz', hc: '#c9a26b', c: '#3f6212', x: ['young', 'cap', 'chain'] },
  sandhu: { s: '#9b6a46', h: 'short', hc: '#1b1b1b', c: '#1f2a44', x: ['police', 'beard'] },
  platt: { s: '#f0cdb5', h: 'bun', hc: '#7a5a3a', c: '#1f2a44', x: ['police'] },
  pat: { s: '#f2cdb6', h: 'balding', hc: '#d1d1d1', c: '#3f3f2e', x: ['greying', 'tie'] },
  siobhan: { s: '#f4d6c4', h: 'side', hc: '#a3442a', c: '#111827', x: ['earrings', 'collar'] },
  declan: { s: '#efc8ae', h: 'fade', hc: '#7a3a1e', c: '#2b2b2b', x: ['chain', 'stubble'] },
  frank: { s: '#ecc5aa', h: 'short', hc: '#bdbdbd', c: '#5a4632', x: ['moustache', 'greying'] },
  cormac: { s: '#f5d9c8', h: 'messy', hc: '#a3442a', c: '#14532d', x: ['young', 'apron'] },
  gideon: { s: '#f0d0bb', h: 'side', hc: '#8a8a8a', c: '#6b2d3a', x: ['glasses', 'tie'] },
  lucy: { s: '#e9c0a0', h: 'ponytail', hc: '#d9b35a', c: '#0f172a', x: ['zip'] },
  margot: { s: '#f2d3bf', h: 'curly', hc: '#5a3a22', c: '#9a3412', x: ['apron', 'earrings'] },
  reggie: { s: '#f3d6c6', h: 'balding', hc: '#e0e0e0', c: '#3f5f3f', x: ['moustache', 'tie'] },
  anjali: { s: '#a8744f', h: 'bun', hc: '#1b1b1b', c: '#6d28d9', x: ['earrings'] },
  toby: { s: '#f4d8c6', h: 'messy', hc: '#d9b35a', c: '#be185d', x: ['young', 'shades'] },
  marsh: { s: '#ead0bd', h: 'ponytail', hc: '#4a3a2a', c: '#1f2a44', x: ['police'] },
  royle: { s: '#f0c4a6', h: 'balding', hc: '#9a9a9a', c: '#1f2a44', x: ['police', 'thick', 'moustache'] }
});
Object.assign(VOICES, {
  marek: {
    speech: 'Quiet, exact, slightly formal English. Never wastes a word',
    never: 'Raises his voice, talks business in public',
    cares: 'The yard, his daughter, nobody bringing police to his gate'
  },
  ilona: {
    speech: "Sharp, modern, impatient with her father's caution",
    never: "Admits she's unsure, talks about feelings",
    cares: 'Taking over the yard properly, numbers that add up'
  },
  vince: {
    speech: 'Short, flat, menacing by understatement',
    never: 'Explains himself, jokes',
    cares: 'Mr Novak, the yard, being obeyed'
  },
  gaz: {
    speech: 'Motor-trade patter, cheerful, always on the make',
    never: 'Refuses a car, keeps a secret for long',
    cares: 'Parts, profit, his side deals'
  },
  tommy: {
    speech: 'Young, cocky, fast-talking, trying to sound older',
    never: "Admits he's out of his depth",
    cares: 'Being good at something, money, his nan'
  },
  steve: {
    speech: "Brisk trader's talk, terms first, chat never",
    never: 'Gives credit, asks where you got the cash',
    cares: 'Turnover, cash, no comebacks'
  },
  sharon: {
    speech: 'Dry, unflappable, all business',
    never: 'Asks what car it came off',
    cares: 'Weight, price, her business'
  },
  dev: {
    speech: 'Warm, chatty, calls everyone "boss"',
    never: 'Turns someone hungry away, keeps quiet for long',
    cares: 'His caff, his regulars, the neighbourhood'
  },
  norma: {
    speech: 'Sharp-tongued old lady, seen it all, unimpressed',
    never: 'Is frightened of anyone',
    cares: 'Her block, the youngsters, the old days'
  },
  femi: {
    speech: "Gentle, firm, a preacher's rhythm without the sermon",
    never: 'Judges out loud, takes dirty money knowingly',
    cares: "The families he feeds, the young men he's losing"
  },
  kyle: {
    speech: 'Eager, scattered, talks himself up',
    never: 'Turns down a job, keeps quiet',
    cares: 'Cash today, being in on things'
  },
  sandhu: {
    speech: 'Friendly, observant, asks about your day',
    never: 'Takes a bribe, forgets a face',
    cares: 'The market, the kids on the Towers'
  },
  platt: {
    speech: 'Weary, sarcastic, wants a quiet shift',
    never: 'Runs anywhere',
    cares: 'Her pension, a drink, no paperwork'
  },
  pat: {
    speech: 'Soft-spoken, old-fashioned courtesy that is also a warning. Irish turns of phrase',
    never: 'Swears, hurries, forgets',
    cares: 'Family, respect, Hollins Park staying his'
  },
  siobhan: {
    speech: 'Crisp, businesslike, thinks in contracts',
    never: 'Shows her hand, loses her temper',
    cares: 'Going legit on her terms, being taken seriously by her father'
  },
  declan: {
    speech: 'Swaggering, quick to bristle, likes an audience',
    never: 'Backs down in public',
    cares: "Respect, his father's approval, winning"
  },
  frank: {
    speech: 'Unhurried, kindly on the surface, misses nothing',
    never: 'Says anything that could be repeated',
    cares: 'Pat, the family peace, the ledger'
  },
  cormac: {
    speech: 'Nervous, polite, a bit too honest',
    never: 'Threatens anyone, brags',
    cares: 'Getting out, his course, not letting Frank down'
  },
  gideon: {
    speech: 'Plummy, amused, euphemisms for everything',
    never: 'Asks where something came from',
    cares: 'Margins, provenance he can invent, discretion'
  },
  lucy: {
    speech: 'Calm, technical, faintly amused',
    never: 'Admits she sells codes',
    cares: 'Her business, her cut, not being traced'
  },
  margot: {
    speech: 'Bright, nosy, warm. Every sentence has a name in it',
    never: 'Keeps a secret, turns down a chat',
    cares: "The Parade, who's doing what, her deli"
  },
  reggie: {
    speech: 'Pompous, military, notes everything',
    never: 'Lets a thing go',
    cares: 'Order, the Watch, his reports being read'
  },
  anjali: {
    speech: 'Quiet, tired, careful with every word',
    never: 'Gossips about her clients, makes a fuss',
    cares: 'Her children, keeping her jobs, her rent'
  },
  toby: {
    speech: 'Posh, flailing, oversharing. "Honestly" and "literally" a lot',
    never: 'Takes responsibility',
    cares: 'Money, looking cool, getting back in with his dad'
  },
  marsh: {
    speech: 'Polite, alert, by the book',
    never: 'Ignores a report, takes a favour',
    cares: 'Doing it properly, the Avenues burglaries'
  },
  royle: {
    speech: 'Jovial, beery, evasive',
    never: 'Arrests a Quinlan',
    cares: 'His envelope, a quiet patch, his pint'
  }
});
Object.assign(ASKS, {
  dev: [
    {
      k: 'rush',
      mem: 'Helped me through the breakfast rush',
      t: "I'm two staff down tomorrow. Help me through the breakfast rush?",
      l: 'Help Dev through the rush',
      done: 'Three hours of eggs and tea. Dev slipped you a twenty.',
      days: 2
    }
  ],
  norma: [
    {
      k: 'pension',
      mem: 'Walked me to the post office for my pension',
      t: "Walk me to the post office for my pension? There's lads hanging about.",
      l: 'Walk Norma to the post office',
      done: 'You walked Norma there and back. The lads hanging about found somewhere else to be.',
      days: 2
    }
  ],
  femi: [
    {
      k: 'van',
      mem: 'Helped me collect the delivery',
      t: "Our van's broken down and we've a delivery to collect. Could you help?",
      l: 'Help Femi collect the delivery',
      done: 'Two trips with borrowed trolleys. Femi shook your hand like he meant it.',
      days: 2
    }
  ],
  margot: [
    {
      k: 'catering',
      mem: 'Delivered my platters',
      t: 'Big party on the Avenues {due}. Could you help me deliver the platters?',
      l: "Deliver Margot's platters",
      done: 'You carried platters into a house the size of a hotel. You noticed where everything was.',
      days: 3
    }
  ],
  cormac: [
    {
      k: 'exam',
      mem: 'Covered my shift on my exam day',
      t: "Could you cover my shift {due}? It's my exam. Frank won't mind if it's you.",
      l: "Cover Cormac's shift",
      done: 'An evening behind the Royal Oak bar. Pat watched you all night and said nothing.',
      days: 3,
      also: [['frank', 0.5]]
    }
  ],
  anjali: [
    {
      k: 'kids',
      mem: 'Picked my youngest up from school',
      t: "Could you pick my youngest up from school? I can't leave this job.",
      l: "Pick up Anjali's son",
      done: 'You walked a seven-year-old home. He told you everything about dinosaurs.',
      days: 1
    }
  ]
});
COMMUNITIES.push(
  ['The Novak yard', ['marek', 'ilona', 'vince', 'gaz', 'tommy']],
  ['Harrowgate locals', ['dev', 'norma', 'femi', 'kyle', 'steve', 'sharon']],
  ['The Quinlans', ['pat', 'siobhan', 'declan', 'frank', 'cormac']],
  ['Hollins Park locals', ['margot', 'reggie', 'anjali', 'toby', 'gideon', 'lucy']]
);
GOSSIPS.harrow = [
  ['Dev', "Vince ate here this morning. Didn't pay again. Never does."],
  ['Norma', 'Third car nicked off the Towers this month. Police came once.'],
  ['Kyle', 'Gaz is paying double for anything German this week.'],
  ['Steve', 'A lorry came in at three in the morning. Nobody unloaded it while I was watching.'],
  ['Dev', 'Tommy Reece came in with a new jacket. Seventeen and a new jacket every week.'],
  ['Norma', 'Pastor Femi had three new families at the food bank yesterday.']
];
GOSSIPS.hollins = [
  ['Margot', 'Declan Quinlan threw a waiter out of the wine bar. Literally threw him.'],
  ['Reggie', 'A grey hatchback has been parked on Lime Avenue three nights. I have the plate.'],
  ['Margot', 'The Hendersons are away again. Portugal, I think.'],
  ['Toby', "The golf club's put up cameras. They don't work. Everyone knows."],
  ['Margot', 'Siobhan Quinlan was in the planning office all week. Something big.'],
  ['Reggie', "Sgt Royle hasn't answered one of my reports since Easter."]
];
Object.assign(FACTS, {
  cartheft: { t: 'Cars are being stolen to order in Harrowgate', w: 3 },
  catalytic: { t: 'Someone is cutting catalytic converters off cars in Harrowgate', w: 2 },
  wholesale: { t: 'Stock is going missing from lorries at the wholesale market', w: 2 },
  harrowdeal: { t: 'Someone new is dealing on Harrow Towers', w: 2 },
  haulage: { t: 'Someone is driving vans for Novak Haulage', w: 3 },
  hollinsburglary: { t: 'Houses on the Avenues are being burgled', w: 3 },
  golfcar: { t: 'A prestige car was taken from the golf club car park', w: 3 },
  parade: { t: 'A shoplifter is working the Hollins Parade boutiques', w: 2 },
  protection: { t: 'Someone is collecting protection money on Hollins Parade', w: 3 },
  site: { t: 'Tools and copper are going missing from the Quinlan site', w: 2 }
});

// Who buys what. rates by kind of goods (0 = won't touch it). See the sellTo verb.
const BUYERS: Record<string, Buyer> = {
  gaz: {
    who: 'gaz',
    rates: { car: 0.9, scrap: 0.75 },
    memory: 'brings-me-motors',
    line: 'Gaz looked over {n} item{s} and counted out {cash}.',
    leaves: "He wasn't interested in the rest.",
    none: "Gaz isn't interested in anything you've got."
  },
  sharon: {
    who: 'sharon',
    rates: { scrap: 1 },
    memory: 'brings-me-metal',
    line: 'Sharon weighed {n} item{s} and paid {cash}.',
    leaves: "The rest isn't her line.",
    none: 'Sharon only buys metal.'
  },
  gideon: {
    who: 'gideon',
    rates: { goods: 1.05, phone: 0.4 },
    memory: 'brings-me-nice-things',
    line: 'Gideon examined {n} piece{s} through a loupe and paid {cash}.',
    leaves: 'He wrinkled his nose at the rest.',
    none: "Gideon doesn't deal in anything you've got."
  },
  carboot: {
    who: 'kyle',
    rates: { goods: 0.6, phone: 0.6, scrap: 0.5 },
    memory: 'sells-at-the-boot',
    line: 'You sold {n} item{s} off a pasting table for {cash}.',
    leaves: 'Nobody wanted the rest.',
    none: "Nothing you've got would sell here."
  }
};

// Who to point the player to after a theft, best price first. Only buyers whose place
// the player has found are named; [person, place, share of full value].
const SELL_TO: Record<string, [NpcId, PlaceId, number][]> = {
  goods: [['bernie', 'pawn', 1]],
  phone: [['bernie', 'pawn', 1]],
  scrap: [
    ['bernie', 'pawn', 1],
    ['sharon', 'tyres', 1],
    ['fergal', 'scrap', 0.8]
  ],
  car: [['gaz', 'chopshop', 0.9]]
};
const NO_BUYER: Record<string, string> = { car: 'Nobody you know takes cars yet. Someone in Harrowgate must.' };

const HARROW_ACTS = {
  wholesale: [
    {
      l: 'Buy hooky stock from Steve',
      h: '£120 for four boxes of electricals. Bernie or the car boot will pay more',
      needs: [['cash', 120]],
      do: [
        ['spend', 120],
        ['addGoods', 4, 'Boxed electricals', 'goods', 45, 70],
        ['meet', 'steve'],
        ['remember', 'steve', 'pays-cash', 1, 'money', { t: 0.5 }],
        ['say', 'Steve counted your money twice and pointed at four boxes. “Never saw you.”']
      ]
    },
    {
      job: {
        id: 'pallet',
        l: 'Lift a pallet off a lorry',
        h: 'Goods worth £60–120. Lorries are watched',
        k: 'goods',
        item: 'Pallet of stock',
        lo: 60,
        hi: 120,
        p: 0.65,
        att: 2.5,
        ev: 0.25,
        facts: ['wholesale'],
        noun: 'pallet thefts',
        fail: 'A forklift driver shouted. You walked away fast.'
      }
    }
  ],
  caff: [
    {
      l: 'Have a fry-up',
      h: "£6. Catch up on what's going on in Harrowgate",
      needs: [['cash', 6]],
      do: [
        ['spend', 6],
        ['catchUp', 'Dev', 'harrow']
      ]
    }
  ],
  harrowtowers: [
    {
      job: {
        id: 'deal',
        l: 'Deal on Harrow Towers',
        k: 'deal',
        deal: 1,
        price: [30, 40],
        p: 0.75,
        att: 2,
        ev: 0.2,
        facts: ['harrowdeal'],
        noun: 'deals',
        needs: [['supply']],
        hint: [
          [['supply'], 'You have {deals}. Sells 1–2 at £30–40 each'],
          [null, 'You need something to sell']
        ],
        fail: 'A lad on a bike told you to get off his block. You dropped a deal.'
      }
    }
  ],
  superstore: [
    {
      job: {
        id: 'car',
        l: 'Steal a car from the car park',
        h: "A car worth £150–300 to Gaz at Pell's Motors. Nobody else will touch it",
        k: 'car',
        item: 'Stolen car',
        lo: 150,
        hi: 300,
        p: 0.55,
        att: 3,
        ev: 0.35,
        facts: ['cartheft', 'hoodie'],
        noun: 'car thefts',
        fail: 'The alarm went off before you were in. You walked away.'
      }
    },
    {
      job: {
        id: 'converter',
        l: 'Cut a catalytic converter',
        h: 'Worth £40–90 as scrap metal. Noisy',
        k: 'scrap',
        item: 'Catalytic converter',
        lo: 40,
        hi: 90,
        p: 0.7,
        att: 2,
        ev: 0.2,
        facts: ['catalytic'],
        noun: 'converter thefts',
        fail: 'The saw jammed halfway through. Someone came out of the shop.'
      }
    }
  ],
  tyres: [
    {
      l: 'Sell metal to Sharon',
      h: 'Pays full value for converters and scrap metal. Nothing else',
      needs: [['sellableTo', 'sharon']],
      do: [['sellTo', 'sharon']]
    }
  ],
  carboot: [
    {
      l: 'Sell at the car boot',
      h: '60% of value for goods and phones, no questions. Nobody you know will hear',
      needs: [['onDay', 'Sunday'], ['goods']],
      hint: [
        [['!onDay', 'Sunday'], "The car boot's only on Sundays. Next one {nextSunday}"],
        [null, '60% of value for goods and phones, no questions. Nobody you know will hear']
      ],
      do: [['sellTo', 'carboot']]
    }
  ],
  church: [
    {
      l: 'Volunteer at the food bank',
      once: 1,
      h: 'Free. Femi and the families notice',
      do: [
        ['meet', 'femi'],
        ['remember', 'femi', 'helped-at-the-food-bank', 1, 'favour', { t: 0.6, r: 0.3 }],
        ['say', 'You stacked tins for three hours. A kid asked if you were a policeman.']
      ]
    }
  ],
  chopshop: [
    {
      l: 'Sell cars and parts to Gaz',
      h: '90% of value for cars, 75% for metal. The only place a stolen car goes',
      needs: [['sellableTo', 'gaz']],
      do: [['sellTo', 'gaz']]
    }
  ],
  haulage: [
    {
      job: {
        id: 'vandrive',
        sort: 'errand',
        l: 'Drive a van for Marek',
        h: '',
        needs: [['flag', 'novak']],
        hint: [
          [['flag', 'novak'], "£120. Don't open the back"],
          [null, "Marek hasn't offered you work"]
        ],
        cash: 120,
        p: 0.85,
        att: 1.5,
        ev: 0.15,
        facts: ['haulage'],
        noun: 'van runs',
        rep: 1,
        win: "A sealed van from the yard to a lock-up in Ashby Green. Vince paid {cash} and didn't say a word.",
        fail: 'A traffic stop on the ring road. You left the van and walked.',
        onWin: [
          ['remember', 'marek', 'drives-for-the-yard', 1, 'favour', { t: 0.4, r: 0.4 }],
          ['firmRun', 'novak'],
          ['firmCase', 'novak', 0.25],
          ['chance', 0.2, [['remember', 'vince', 'muscling-in', 1, 'threat', { t: -0.6 }]]]
        ]
      }
    }
  ]
} satisfies Partial<Record<PlaceId, ActionSrc[]>>;
const HOLLINS_ACTS = {
  parade: [
    {
      job: {
        id: 'boutique',
        l: 'Shoplift from the boutiques',
        h: 'Goods worth £30–60 via Bernie or Gideon. Every shop has cameras',
        k: 'goods',
        item: 'Designer goods',
        lo: 30,
        hi: 60,
        p: 0.6,
        att: 2,
        ev: 0.25,
        facts: ['parade', 'hoodie'],
        noun: 'boutique thefts',
        fail: 'The assistant followed you round the shop. You bought a candle to get out.'
      }
    },
    {
      job: {
        id: 'collect',
        sort: 'squeeze',
        l: 'Collect protection for the Quinlans',
        h: '',
        needs: [['flag', 'quinlan']],
        hint: [
          [['flag', 'quinlan'], '£90. Envelopes from the shops on the Parade'],
          [null, "The Quinlans haven't offered you work"]
        ],
        cash: 90,
        p: 0.9,
        att: 1.5,
        ev: 0.2,
        facts: ['protection'],
        noun: 'collections',
        rep: 1,
        win: 'Seven shops, seven envelopes. Nobody looked you in the eye. Frank paid you {cash}.',
        fail: 'The florist refused to pay and called PC Marsh. You walked off.',
        onWin: [['remember', 'pat', 'collects-for-the-family', 1, 'favour', { t: 0.4, r: 0.4 }]]
      }
    }
  ],
  deli: [
    {
      l: 'Buy a coffee',
      h: "£4. Margot knows everyone's business",
      needs: [['cash', 4]],
      do: [
        ['spend', 4],
        ['catchUp', 'Margot', 'hollins']
      ]
    }
  ],
  green: [
    {
      l: 'Walk round the green',
      h: 'Free. Reggie notices strangers',
      do: [
        ['heat', 'avenues', 0.3],
        ['catchUp', 'Reggie', 'hollins']
      ]
    }
  ],
  royaloak: [
    {
      l: 'Have a pint at the Royal Oak',
      h: '£6. Quinlan pub. Ears everywhere',
      needs: [['cash', 6]],
      do: [
        ['spend', 6],
        ['catchUp', 'Frank', 'hollins']
      ]
    }
  ],
  antiques: [
    {
      l: 'Sell to Gideon',
      h: 'Over full value for jewellery, silver and goods. Little for phones',
      needs: [['sellableTo', 'gideon']],
      do: [['sellTo', 'gideon']]
    }
  ],
  avenues: [
    {
      l: 'Case a house',
      h: 'Watch a house for the day. Makes a burglary in the next three days far safer',
      do: [
        ['until', 'cased', 3],
        ['heat', 'avenues', 0.5],
        [
          'sayOne',
          [
            "You watched a house on Lime Avenue all afternoon. The cleaner leaves at two. Nobody's home till seven.",
            "You walked a dog you'd borrowed past the same three houses. One has a key safe by the door.",
            'You noted which houses have their bins out and their curtains shut.'
          ]
        ]
      ]
    },
    {
      job: {
        id: 'burgle',
        l: 'Burgle the house you cased',
        h: '',
        needs: [['running', 'cased']],
        hint: [
          [['running', 'cased'], 'Jewellery and silver worth £90–200 via Gideon or Bernie'],
          [null, 'Case a house first']
        ],
        k: 'goods',
        item: 'Jewellery and silver',
        lo: 90,
        hi: 200,
        p: 0.7,
        att: 3,
        ev: 0.3,
        facts: ['hollinsburglary', 'hoodie'],
        noun: 'burglaries',
        onWin: [['set', 'cased', 0]],
        fail: "A neighbour's dog went off. You left through the garden."
      }
    },
    {
      job: {
        id: 'burglecode',
        l: 'Burgle a house with the alarm code',
        h: '',
        needs: [['running', 'alarmCode']],
        hint: [
          [['running', 'alarmCode'], "Lucy's code gets you in clean. Worth £120–240"],
          [null, 'Needs an alarm code from Lucy Penrose']
        ],
        k: 'goods',
        item: 'Jewellery and silver',
        lo: 120,
        hi: 240,
        p: 0.85,
        att: 2.5,
        ev: 0.2,
        facts: ['hollinsburglary'],
        noun: 'burglaries',
        onWin: [['set', 'alarmCode', 0]],
        fail: 'The code was wrong. You ran before the response team came.'
      }
    },
    {
      job: {
        id: 'burglespec',
        l: 'Burgle a house on spec',
        h: 'No casing, no code. Worth £60–180. Very risky',
        k: 'goods',
        item: 'Jewellery and silver',
        lo: 60,
        hi: 180,
        p: 0.45,
        att: 4,
        ev: 0.45,
        facts: ['hollinsburglary', 'hoodie'],
        noun: 'burglaries',
        fail: 'Someone was home. You were back over the fence before they screamed.'
      }
    }
  ],
  golf: [
    {
      job: {
        id: 'golfcar',
        l: 'Steal a car from the golf club',
        h: 'A prestige car worth £350–700 to Gaz. Hard and very seen',
        k: 'car',
        item: 'Prestige car',
        lo: 350,
        hi: 700,
        p: 0.45,
        att: 4,
        ev: 0.4,
        facts: ['golfcar', 'cartheft'],
        noun: 'car thefts',
        fail: "The keyless relay didn't pick up the fob. A member started taking photos."
      }
    }
  ],
  security: [
    {
      l: 'Buy an alarm code from Lucy',
      needs: [
        ['cash', 120],
        ['expired', 'alarmCode']
      ],
      hint: [
        [['running', 'alarmCode'], 'You already have a code'],
        [null, '£120. One house, good for four days']
      ],
      do: [
        ['spend', 120],
        ['until', 'alarmCode', 4],
        ['meet', 'lucy'],
        ['remember', 'lucy', 'buys-codes-off-me', 1, 'money', { t: 0.5 }],
        [
          'say',
          "Lucy wrote four digits on the back of a business card and slid it over. “For the Garcias on Beech Avenue. I don't know you.”"
        ]
      ]
    }
  ],
  site: [
    {
      job: {
        id: 'site',
        l: 'Strip the building site at night',
        h: 'Copper and tools worth £40–90. The Quinlans own it',
        k: 'scrap',
        item: 'Copper and tools',
        lo: 40,
        hi: 90,
        p: 0.7,
        att: 2,
        ev: 0.2,
        facts: ['site'],
        noun: 'site thefts',
        onWin: [['chance', 0.3, [['remember', 'siobhan', 'robbed-my-site', 3, 'threat', { t: -3 }]]]],
        fail: 'A security guard with a torch. You went over the hoarding.'
      }
    }
  ]
} satisfies Partial<Record<PlaceId, ActionSrc[]>>;
Object.assign(ACTS, HARROW_ACTS, HOLLINS_ACTS);

OPPS.push(
  {
    k: 'rangerover',
    open: 1,
    loc: 'golf',
    who: 'gaz',
    l: 'Lift a white Range Rover for Gaz',
    tip: "Got a buyer for a white Range Rover. There's one at the golf club most mornings. £600 if it's with me by tomorrow night.",
    deliver: { item: 'White Range Rover', to: 'gaz', pay: 600, v: 300, days: 1, k: 'car' },
    p: 0.5,
    att: 4,
    ev: 0.35,
    facts: ['golfcar', 'cartheft']
  },
  {
    k: 'lorryload',
    open: 0,
    loc: 'wholesale',
    who: 'steve',
    l: "Take Steve's lorry-load",
    tip: 'Lorry came in light on paperwork. Six boxes of electricals for £200. Today only.',
    stake: 200,
    buy: { n: 6, item: 'Boxed electricals', lo: 50, hi: 75 }
  },
  {
    k: 'hendersons',
    loc: 'avenues',
    who: 'margot',
    l: "Do the Hendersons' house on Lime Avenue",
    tip: 'The Hendersons are in Portugal for a fortnight. Told the whole shop. Some people.',
    open: 13, // a fortnight away, just gone
    k2: 'goods',
    item: 'Jewellery and silver',
    lo: 150,
    hi: 300,
    p: 0.75,
    att: 3,
    ev: 0.3,
    facts: ['hollinsburglary']
  },
  {
    k: 'vans',
    loc: 'superstore',
    who: 'kyle',
    l: 'Do the converters on the delivery vans',
    tip: 'Twelve vans parked up at Big Save overnight. Nobody watches them.',
    k2: 'scrap',
    item: 'Catalytic converters',
    lo: 150,
    hi: 250,
    p: 0.6,
    att: 3,
    ev: 0.3,
    facts: ['catalytic']
  }
);

// Story events for the two new firms. Wars go first so they're checked before quieter events.
STORIES.unshift(
  {
    id: 'harrowWar',
    repeats: 1,
    when: [
      ['flag', 'hwar'],
      ['chance', 0.25]
    ],
    title: 'The Novak yard comes for you',
    text: 'Vince and two drivers box you in on the ring road.',
    choices: [
      { l: 'Take it', do: [['firmHit', 'hwar', 'hhits']] },
      {
        l: 'Pay Marek £250 to end it',
        needs: [['cash', 250]],
        do: [
          ['add', 'cash', -250],
          ['flagSet', 'hwar', 0],
          ['remember', 'marek', 'paid-to-end-it', 2, 'money', { t: 1 }]
        ],
        say: 'Vince takes the envelope. “Mr Novak accepts.”'
      }
    ]
  },
  {
    id: 'quinlanWar',
    repeats: 1,
    when: [
      ['flag', 'qwar'],
      ['chance', 0.25]
    ],
    title: 'The Quinlans send a message',
    text: 'Declan and two lads from the Royal Oak catch you behind the Parade.',
    choices: [
      { l: 'Take it', do: [['firmHit', 'qwar', 'qhits']] },
      {
        l: 'Pay Pat £250 to end it',
        needs: [['cash', 250]],
        do: [
          ['add', 'cash', -250],
          ['flagSet', 'qwar', 0],
          ['remember', 'pat', 'paid-to-end-it', 2, 'money', { t: 1 }]
        ],
        say: "Frank takes the money to Pat's table. Pat raises his glass to you without looking up."
      }
    ]
  }
);
STORIES.push(
  {
    id: 'carWarn',
    repeats: 1,
    when: [
      ['doneThisWeek', ['car', 'golfcar', 'opp-rangerover'], null, 2],
      ['!flag', 'carDeal'],
      ['!flag', 'hwar'],
      ['daysSinceFlag', 'carWarned', 14]
    ],
    title: 'Vince has a word',
    text: 'Vince leans on your car door. “Cars in Harrowgate go through Gaz. Mr Novak takes his share. You sell to Gaz, or you stop.”',
    choices: [
      {
        l: 'Sell through Gaz',
        h: 'Marek gets his cut. You get left alone',
        do: [
          ['flagSet', 'carDeal', 1],
          ['flagSet', 'carWarned', '{day}'],
          ['remember', 'marek', 'plays-by-our-rules', 2, 'favour', { t: 1, r: 0.5 }]
        ],
        say: 'Vince nods and walks back to his car.'
      },
      {
        l: 'Refuse',
        h: 'The Novak yard will come for you',
        do: [
          ['flagSet', 'hwar', 1],
          ['flagSet', 'carWarned', '{day}'],
          ['remember', 'marek', 'refused-our-terms', 4, 'threat', { t: -3, r: 1 }],
          ['remember', 'vince', 'refused-mr-novak', 3, 'threat', { t: -2 }]
        ],
        say: "Vince smiles for the first time. That's worse."
      }
    ]
  },
  {
    id: 'novakJob',
    when: [
      ['met', 'marek'],
      ['regardAtLeast', 'marek', 2],
      ['seen', 'haulage']
    ],
    title: 'Marek Novak has work',
    text: "Marek walks you round the yard without saying why. At the last lorry he stops. “I need drivers who don't open doors. £120 a run.”",
    choices: [
      {
        l: 'Take the work',
        h: 'Steady money. The Novaks will expect loyalty',
        do: [
          ['flagSet', 'novak', 1],
          ['remember', 'marek', 'took-my-work', 2, 'favour', { t: 1 }]
        ],
        say: 'Marek nods once. “Vince will call you.”'
      },
      {
        l: 'Say no',
        do: [['remember', 'marek', 'turned-down-my-work', 2, 'talk', { t: -1, r: 0.5 }]],
        say: '“As you like.” He walks off without looking back.'
      }
    ]
  },
  {
    id: 'quinlanTax',
    repeats: 1,
    when: [
      ['doneThisWeek', ['burgle', 'burglecode', 'burglespec', 'opp-hendersons'], 'hollins', 2],
      ['!flag', 'qwar'],
      ['daysSinceFlag', 'qtax', 7],
      ['regardBelow', 'pat', 5]
    ],
    title: 'The Quinlans want their share',
    text: 'Declan sits down at your table uninvited. “Nothing goes missing in Hollins Park without my dad getting his share. £120 a week.”',
    choices: [
      {
        l: 'Pay £120',
        needs: [['cash', 120]],
        do: [
          ['add', 'cash', -120],
          ['flagSet', 'qtax', '{day}'],
          ['remember', 'pat', 'pays-what-they-owe', 1, 'money', { t: 0.5 }]
        ],
        say: 'Declan pockets it. “Good. Dad likes manners.”'
      },
      {
        l: 'Refuse',
        h: 'The Quinlans will come for you',
        do: [
          ['flagSet', 'qwar', 1],
          ['remember', 'pat', 'refused-our-terms', 4, 'threat', { t: -3, r: 1 }],
          ['remember', 'declan', 'refused-dad', 3, 'threat', { t: -2 }]
        ],
        say: 'Declan laughs and knocks your drink over on his way out.'
      }
    ]
  },
  {
    id: 'quinlanJob',
    when: [
      ['met', 'pat'],
      ['regardAtLeast', 'pat', 2],
      ['seen', 'parade']
    ],
    title: 'Pat Quinlan sends for you',
    text: "Frank takes you to the corner table. Pat doesn't get up. “Declan scares the shopkeepers. I'd rather they liked the person who collects. Ninety a week.”",
    choices: [
      {
        l: 'Collect for the Quinlans',
        h: "Steady money. Declan won't like it",
        do: [
          ['flagSet', 'quinlan', 1],
          ['remember', 'pat', 'took-my-work', 2, 'favour', { t: 1 }],
          ['remember', 'declan', 'took-my-job', 2, 'talk', { t: -1.5 }]
        ],
        say: 'Pat nods. “Frank will give you the list.”'
      },
      {
        l: 'Say no',
        do: [['remember', 'pat', 'turned-down-my-work', 2, 'talk', { t: -1, r: 0.5 }]],
        say: 'Pat looks at you for a long moment. “Another time, then.”'
      }
    ]
  },
  {
    id: 'anjali',
    when: [
      ['met', 'anjali'],
      ['regardAtLeast', 'anjali', 1],
      ['seen', 'avenues']
    ],
    title: "Anjali's rent",
    text: "You find Anjali crying in her car between jobs. She's two months behind on rent. She cleans for half the Avenues and knows exactly which houses are empty when.",
    choices: [
      {
        l: 'Ask her which houses are empty',
        h: "Easy money. She'll know what you used her for",
        do: [
          ['until', 'cased', 10],
          ['remember', 'anjali', 'used-me', 4, 'threat', { t: -3, fe: 2 }],
          ['chance', 0.3, [['noteFact', 'anjali', 'A cleaner on the Avenues has been questioned about the burglaries']]]
        ],
        say: "She tells you, in a voice you won't forget. You know the Avenues for the next ten days."
      },
      {
        l: 'Give her £100 for the rent',
        needs: [['cash', 100]],
        h: 'Nothing in it for you',
        do: [
          ['spend', 100],
          ['remember', 'anjali', 'helped-me-when-i-was-desperate', 4, 'favour', { t: 4 }],
          ['spread', 'anjali', true, 'helped']
        ],
        say: "She can't speak for a moment. Then she squeezes your hand and drives to her next job."
      },
      { l: 'Leave her be', say: "You walk on. It isn't your business." }
    ]
  }
);
Object.assign(MEMS, {
  'brings-me-motors': { t: 'Brings me motors', kind: 'money' },
  'brings-me-metal': { t: 'Brings me metal', kind: 'money' },
  'brings-me-nice-things': { t: 'Brings me nice things', kind: 'money' },
  'sells-at-the-boot': { t: 'Sells at the car boot', kind: 'money' },
  'helped-at-the-food-bank': { t: 'Helped at the food bank', kind: 'favour' },
  'drives-for-the-yard': { t: 'Drives for the yard', kind: 'favour' },
  'collects-for-the-family': { t: 'Collects for the family', kind: 'favour' },
  'buys-codes-off-me': { t: 'Buys codes off me', kind: 'money' },
  'robbed-my-site': { t: 'Robbed my site', kind: 'threat' },
  'paid-to-end-it': { t: 'Paid to end it', kind: 'money' },
  'plays-by-our-rules': { t: 'Plays by our rules', kind: 'favour' },
  'refused-our-terms': { t: 'Refused our terms', kind: 'threat' },
  'refused-mr-novak': { t: 'Refused Mr Novak', kind: 'threat' },
  'refused-dad': { t: 'Refused Dad', kind: 'threat' },
  'took-my-job': { t: 'Took my job', kind: 'talk' },
  'used-me': { t: 'Used me', kind: 'threat' },
  'helped-me-when-i-was-desperate': { t: 'Helped me when I was desperate', kind: 'favour' }
});
export { BOROUGH_LOCS, BOROUGH_NPCS, BUYERS, SELL_TO, NO_BUYER, HARROW_ACTS, HOLLINS_ACTS };
