// ---------- Phase 2: people ----------
// Starting feelings towards the player: t = trust, fe = fear, r = respect (each -10..10).
import type { FavourDef, Npc, NpcId } from '../types.ts';
const NPCS_BASE = {
  ray: {
    n: 'Ray Coyle',
    crowd: 'firm',
    role: 'Boss of the Arches crew',
    loc: 'arches',
    tr: ['cautious', 'proud'],
    t: 0,
    r: 0,
    line: "Kilnfield's got an order to it. Remember that."
  },
  dex: {
    n: 'Dexter “Dex” Mensah',
    crowd: 'firm',
    sh: 'Dex',
    role: 'Arches crew lieutenant',
    loc: 'arches',
    tr: ['ambitious', 'proud'],
    t: -2,
    r: -3,
    line: 'You again? Run along.'
  },
  shona: {
    outTo: 'bookies',
    n: 'Shona Petrie',
    crowd: 'cool',
    role: 'Arches crew lieutenant, handles the money',
    loc: 'arches',
    tr: ['cautious', 'loyal'],
    t: -1,
    r: 0,
    line: "Numbers don't lie. People do."
  },
  lee: {
    n: 'Lee Farrow',
    crowd: 'firm',
    role: "Ray's enforcer",
    loc: 'arches',
    tr: ['violent', 'loyal'],
    t: -2,
    r: -1,
    line: 'Ray says who comes in. Not you.'
  },
  taz: {
    n: 'Tariq “Taz” Hussain',
    crowd: 'estate',
    sh: 'Taz',
    role: 'Arches crew dealer on the estate',
    loc: 'ferndale',
    tr: ['greedy', 'talkative'],
    t: 0,
    r: 0,
    line: 'Business is business, innit.'
  },
  kai: {
    n: 'Kai Bennett',
    crowd: 'estate',
    role: '15, runs packages for Dex',
    loc: 'rec',
    tr: ['scared', 'loyal'],
    t: 0,
    r: 0,
    line: "I'm just doing what Dex says."
  },
  jaz: {
    n: 'Jaz Okafor',
    crowd: 'estate',
    role: 'Lives on the estate',
    loc: 'ferndale',
    tr: ['loyal', 'cautious'],
    t: 1,
    r: 0,
    line: "Alright? Don't think I've seen you round here."
  },
  ricky: {
    n: 'Ricky Doyle',
    crowd: 'estate',
    role: 'Just out of prison',
    loc: 'crown',
    tr: ['ambitious', 'talkative'],
    t: 1,
    r: 0,
    line: 'Inside, you learn who to trust. Nobody.'
  },
  nadia: {
    n: 'Nadia Kowalski',
    crowd: 'trade',
    role: 'Getaway driver for hire',
    loc: 'carwash',
    tr: ['greedy', 'cool-headed'],
    t: 0,
    r: 0,
    line: "I drive. I don't ask. Rates went up."
  },
  sully: {
    n: 'Sean “Sully” Sullivan',
    crowd: 'estate',
    sh: 'Sully',
    role: 'Hanger-on, always skint',
    loc: 'crown',
    tr: ['desperate', 'talkative'],
    t: 1,
    r: -1,
    line: 'Got anything going? Anything at all?'
  },
  bernie: {
    n: 'Bernie Lyle',
    crowd: 'trade',
    role: "Fence, runs Lyle's Pawn & Gold",
    loc: 'pawn',
    tr: ['greedy', 'cautious'],
    t: 0,
    r: 0,
    line: "If it's not nailed down, I'll make you an offer."
  },
  maureen: {
    n: 'Maureen Walsh',
    crowd: 'local',
    role: 'Has run the laundrette for thirty years',
    loc: 'laundrette',
    tr: ['kind', 'talkative'],
    t: 1,
    r: 0,
    line: "You're one of the Ferndale lot, aren't you? I knew your nan."
  },
  kostas: {
    n: 'Kostas Andreou',
    crowd: 'trade',
    role: 'Runs the Olympia takeaway',
    loc: 'olympia',
    tr: ['cautious', 'proud'],
    t: 0,
    r: 0,
    line: 'Chips or kebab?'
  },
  reid: {
    sh: 'Reid',
    n: 'PC Hannah Reid',
    crowd: 'police',
    role: 'Beat officer',
    loc: 'high',
    tr: ['honest', 'observant'],
    t: 0,
    r: 0,
    police: 1,
    line: 'Keeping out of trouble?'
  },
  pike: {
    sh: 'Pike',
    n: 'PCSO Gary Pike',
    crowd: 'police',
    role: 'Community support officer',
    loc: 'station',
    tr: ['lazy', 'greedy'],
    t: 0,
    r: 0,
    police: 1,
    line: "Move along. Unless you've got something for me."
  },
  webb: {
    sh: 'Webb',
    n: 'DS Marcus Webb',
    crowd: 'police',
    role: 'CID detective',
    loc: 'police',
    tr: ['patient', 'ambitious'],
    t: 0,
    r: 0,
    police: 1,
    line: "I'm not here for you. Not yet."
  }
} satisfies Record<string, Npc>;
const NPCS = NPCS_BASE as Record<NpcId, Npc>; // filled in below and by boroughs.ts
const RECRUIT = ['jaz', 'ricky', 'nadia', 'sully'];
// Who hears about what you do to whom. 1 = friend (shares the feeling), -1 = rival (feels the opposite).
const RELS: Partial<Record<NpcId, [NpcId, number][]>> = {
  maureen: [
    ['jaz', 1],
    ['sully', 1],
    ['kai', 1],
    ['reid', 1]
  ],
  kai: [['jaz', 1]],
  dex: [
    ['shona', -1],
    ['lee', 1]
  ],
  shona: [
    ['dex', -1],
    ['ray', 1]
  ],
  ray: [
    ['lee', 1],
    ['shona', 1]
  ],
  taz: [['bernie', 1]],
  lee: [['ray', 1]],
  jaz: [
    ['kai', 1],
    ['sully', 1]
  ],
  sully: [['jaz', 1]],
  ricky: [['taz', 1]],
  bernie: [['taz', 1]],
  nadia: [['ricky', 1]]
};
// A role that names someone: what it becomes once they've gone ("Kai: runs packages for Dex" after Dex was run out).
const ROLE_AFTER: Partial<Record<NpcId, [NpcId, string]>> = {
  lee: ['ray', 'Used to be Ray’s enforcer'],
  kai: ['dex', '15, ran packages for Dex till he went']
};
const FAVOURS: Partial<Record<NpcId, FavourDef>> = {
  jaz: [
    "Help Jaz shift his mum's furniture",
    "Takes your afternoon. He won't forget it",
    0,
    "Helped me shift Mum's furniture",
    0
  ],
  ricky: ["Cover Ricky's bar tab", "£10. He's been inside, he's skint", 10, 'Covered my bar tab', 7],
  nadia: ['Wash cars for Nadia for a shift', 'Hard graft. She respects that', 0, 'Washed cars with me for a shift', 7],
  sully: ['Get Sully some food in', "£10. He's not eaten properly in days", 10, 'Got me some food in', 3],
  taz: ['Keep watch while Taz deals', "He'll owe you. The estate will notice you", 0, 'Kept watch while I dealt', 7],
  bernie: [
    "Mind the shop while Bernie's out",
    "He's trusting you with the till. Not many get that",
    0,
    'Minded the shop while I was out',
    7
  ],
  maureen: [
    'Help Maureen fix a broken dryer',
    "She'll tell the whole estate you're a good one",
    0,
    'Fixed my broken dryer',
    0
  ],
  shona: [
    'Help Shona count a bag of cash',
    "She's testing whether you can be trusted",
    0,
    'Helped me count a bag of cash',
    0
  ]
};
const INTEL: Partial<Record<NpcId, string>> = {
  ray: "Dex thinks I don't see him. I see everything.",
  dex: "Shona's got Ray's ear. For now.",
  shona: "Dex skims off the top. I can't prove it yet.",
  lee: "Ray's all I need to know.",
  taz: 'Dex skims. Shona knows, I reckon.',
  kai: "Dex says if I keep my mouth shut I'll get my own corner.",
  jaz: 'Watch Sully. He talks to that PC Reid.',
  ricky: "Kostas gets a van in on Thursdays. That's where Ray's gear comes from.",
  nadia: 'Shona pays on time. Dex never does.',
  sully: 'Pike takes envelopes from Ray. Everyone knows.',
  bernie: "Taz owes me four hundred. He'll pay, one way or another.",
  kostas: "Ray's people come on Thursdays. I keep the door shut.",
  maureen: "Kai's mum works nights. That boy's on his own far too much."
};

const NPCS_MORE = {
  connie: {
    n: 'Connie Hale',
    crowd: 'cool',
    role: 'Runs the Wharf firm from the dock gate',
    loc: 'gate',
    tr: ['cautious', 'proud'],
    t: 0,
    r: 0,
    line: 'Everything that comes off those boats is mine until I say otherwise.'
  },
  mick: {
    n: 'Mick Hale',
    crowd: 'firm',
    role: "Connie's son, Wharf firm lieutenant",
    loc: 'gate',
    tr: ['violent', 'ambitious'],
    t: -1,
    r: -1,
    line: "Mum doesn't need new faces."
  },
  tuan: {
    n: 'Tuan Nguyen',
    crowd: 'trade',
    role: 'Crane driver at the container yard',
    loc: 'yard',
    tr: ['cautious', 'greedy'],
    t: 0,
    r: 0,
    line: 'I just move boxes. Which boxes is a different conversation.'
  },
  fergal: {
    n: 'Fergal Byrne',
    crowd: 'trade',
    role: 'Owns the scrapyard, buys anything metal',
    loc: 'scrap',
    tr: ['greedy', 'talkative'],
    t: 0,
    r: 0,
    line: "Copper, lead, catalytic converters. I don't want to know where from."
  },
  dawn: {
    n: 'Dawn Pierce',
    crowd: 'local',
    role: 'Landlady of the Anchor',
    loc: 'anchor',
    tr: ['observant', 'loyal'],
    t: 0,
    r: 0,
    line: "First one's full price. Every one's full price, actually."
  },
  billy: {
    n: 'Billy Rook',
    crowd: 'local',
    role: 'Retired docker, forty years on the river',
    loc: 'anchor',
    tr: ['talkative', 'kind'],
    t: 1,
    r: 0,
    line: 'When I started on these docks there were four thousand men.'
  },
  yusuf: {
    n: 'Yusuf Demir',
    crowd: 'cool',
    role: 'Runs the water taxi',
    loc: 'pier',
    tr: ['ambitious', 'cool-headed'],
    t: 0,
    r: 0,
    line: "River's the only road the police forget about."
  },
  aisha: {
    n: 'Aisha Bello',
    crowd: 'trade',
    role: 'Market trader, knock-off everything',
    loc: 'market',
    tr: ['greedy', 'cool-headed'],
    t: 0,
    r: 0,
    line: 'Three for a tenner. For you, three for a tenner.'
  },
  deano: {
    n: 'Dean “Deano” Marsh',
    crowd: 'estate',
    sh: 'Deano',
    role: 'Market thief, runs errands for the Wharf',
    loc: 'market',
    tr: ['desperate', 'talkative'],
    t: 0,
    r: -1,
    line: 'You looking for someone who can get things?'
  },
  lena: {
    n: 'Lena Kovač',
    crowd: 'cool',
    role: 'Lives on a houseboat. Makes documents',
    loc: 'boats',
    tr: ['cautious', 'cool-headed'],
    t: 0,
    r: 0,
    line: "I don't do favours. I do prices."
  },
  barlow: {
    sh: 'Barlow',
    n: 'Sgt Tom Barlow',
    crowd: 'police',
    role: 'Port police sergeant',
    loc: 'gate',
    tr: ['lazy', 'greedy'],
    t: 0,
    r: 0,
    police: 1,
    line: 'This is a restricted area. Mostly.'
  },
  adeyemi: {
    sh: 'Adeyemi',
    n: 'PC Grace Adeyemi',
    crowd: 'police',
    role: 'River police officer',
    loc: 'pier',
    tr: ['honest', 'observant'],
    t: 0,
    r: 0,
    police: 1,
    line: 'Lot of traffic on the water lately. Funny, that.'
  },
  julian: {
    n: 'Julian Pryce',
    crowd: 'posh',
    role: 'Owns Velvet. Supplies Ashby Green',
    loc: 'velvet',
    tr: ['proud', 'cautious'],
    t: 0,
    r: 0,
    line: "This is a members' establishment. You are not a member."
  },
  saskia: {
    n: 'Saskia Lowe',
    crowd: 'cool',
    role: "Runs Velvet's books and Julian's diary",
    loc: 'velvet',
    tr: ['ambitious', 'cool-headed'],
    t: 0,
    r: 0,
    line: "Julian's busy. I'm busier."
  },
  rocco: {
    n: 'Rocco Ferraro',
    crowd: 'firm',
    role: 'Head doorman at Velvet',
    loc: 'velvet',
    tr: ['violent', 'loyal'],
    t: -1,
    r: -1,
    line: 'Not tonight, mate.'
  },
  theo: {
    n: 'Theo Hart',
    crowd: 'posh',
    role: 'Student. Sells to his friends, owes everyone',
    loc: 'halls',
    tr: ['desperate', 'talkative'],
    t: 1,
    r: -1,
    line: "Yah, no, I'm totally good for it. Next week."
  },
  freddie: {
    n: 'Freddie Cole',
    crowd: 'posh',
    role: 'Trust-fund regular at the Vine',
    loc: 'wine',
    tr: ['talkative', 'greedy'],
    t: 0,
    r: -2,
    line: 'Do I know you? You look like you know a guy.'
  },
  hugo: {
    n: 'Cllr Hugo Bancroft',
    crowd: 'posh',
    sh: 'Hugo',
    role: 'Councillor, chairs the planning committee',
    loc: 'wine',
    tr: ['greedy', 'proud'],
    t: 0,
    r: -1,
    line: "I'm a public servant. Very public. Very servant."
  },
  ollie: {
    n: 'Ollie Grant',
    crowd: 'trade',
    role: 'Estate agent at Grant & Co',
    loc: 'agents',
    tr: ['greedy', 'cautious'],
    t: 0,
    r: 0,
    line: 'Cash is fine. Cash is great, actually.'
  },
  mira: {
    n: 'Mira Shah',
    crowd: 'cool',
    role: 'Owns Shah Fitness, trains doormen',
    loc: 'gym',
    tr: ['ambitious', 'cool-headed'],
    t: 0,
    r: 0,
    line: "You're dropping your guard. Everyone does."
  },
  kwame: {
    n: 'Kwame Asante',
    crowd: 'trade',
    role: 'Barber. Knows everyone in Ashby',
    loc: 'barber',
    tr: ['talkative', 'loyal'],
    t: 1,
    r: 0,
    line: "Sit down, sit down. Usual? You haven't got a usual. Let's fix that."
  },
  nell: {
    n: 'Nell Ashworth',
    crowd: 'posh',
    role: 'Reporter, Thamesford Gazette',
    loc: 'cafe',
    tr: ['honest', 'observant'],
    t: 0,
    r: 0,
    line: "I'm writing a piece on Thamesford's hidden economy. Got a minute?"
  },
  nair: {
    sh: 'Nair',
    n: 'DI Priya Nair',
    crowd: 'police',
    role: 'Organised crime unit, Thamesford Central',
    loc: 'nick',
    tr: ['patient', 'ambitious'],
    t: 0,
    r: 0,
    police: 1,
    line: "Everyone thinks they're the clever one. Until the paperwork."
  },
  dunn: {
    sh: 'Dunn',
    n: 'PC Sam Dunn',
    crowd: 'police',
    role: 'Ashby Green beat officer',
    loc: 'nick',
    tr: ['lazy', 'greedy'],
    t: 0,
    r: 0,
    police: 1,
    line: "Honestly, I'm just counting down to my shift ending."
  }
} satisfies Record<string, Npc>;
Object.assign(NPCS, NPCS_MORE);
RECRUIT.push('deano', 'theo', 'mira');
Object.assign(RELS, {
  connie: [
    ['mick', 1],
    ['dawn', 1],
    ['barlow', 1]
  ],
  mick: [['deano', 1]],
  dawn: [
    ['connie', 1],
    ['billy', 1]
  ],
  billy: [['dawn', 1]],
  aisha: [['deano', 1]],
  tuan: [['connie', 1]],
  fergal: [['aisha', 1]],
  yusuf: [['lena', 1]],
  lena: [['yusuf', 1]],
  julian: [
    ['saskia', 1],
    ['rocco', 1]
  ],
  saskia: [['julian', 1]],
  rocco: [['julian', 1]],
  theo: [['freddie', 1]],
  freddie: [['theo', 1]],
  kwame: [
    ['theo', 1],
    ['mira', 1]
  ],
  mira: [['kwame', 1]],
  hugo: [['ollie', 1]],
  ollie: [['hugo', 1]],
  nell: [['kwame', 1]],
  deano: [['aisha', 1]]
});
Object.assign(FAVOURS, {
  dawn: ['Help Dawn change a barrel', 'Heavy work. She notices who helps', 0, 'Helped me change a barrel'],
  billy: [
    'Buy Billy a pint and listen',
    "£5. He's got forty years of stories",
    5,
    'Bought me a pint and listened to my stories'
  ],
  aisha: [
    "Mind Aisha's stall for an hour",
    'She trusts very few people near her cash tin',
    0,
    'Minded my stall for an hour'
  ],
  yusuf: ['Help Yusuf scrape the boat', "Cold, wet work. He'll remember it", 0, 'Helped me scrape the boat'],
  kwame: ["Sweep up at Kwame's", 'He likes people who make themselves useful', 0, 'Swept up for me'],
  theo: ['Lend Theo £20', "£20. He'll never pay it back. He'll owe you", 20, 'Lent me £20'],
  mira: ["Spot for Mira's evening class", 'She respects people who turn up', 0, 'Spotted for my evening class'],
  deano: ['Get Deano a fry-up', "£8. He's always hungry", 8, 'Got me a fry-up'],
  fergal: ['Help Fergal on the weighbridge', "He'll weigh your stuff kindly after", 0, 'Helped me on the weighbridge']
});
Object.assign(INTEL, {
  connie: "Mick thinks he's ready to run things. He isn't.",
  mick: "Mum's old. Everybody knows it except her.",
  tuan: "The blue containers. Don't ask what's in them.",
  fergal: 'Bernie sends me anything too big for his shop. Your Arches lot buy my scrap vans.',
  dawn: "Connie's been talking to someone from Ashby. Velvet people. That's new.",
  billy: 'The Wharf supplied Ray Coyle for twenty years. Connie and Ray go way back.',
  yusuf: "River police changed their patrol times. Adeyemi's on nights now.",
  aisha: "Deano's been nicking from Connie's lot. He thinks nobody's noticed.",
  deano: "Mick's been meeting Julian Pryce. Behind his mum's back.",
  lena: 'DI Nair has been asking the river police about Kilnfield.',
  julian: "Kilnfield's a mess. Messes are opportunities.",
  saskia: "Julian buys from the Wharf. Connie's prices went up. He's not happy.",
  rocco: 'Nobody sells in our queue. Nobody.',
  theo: 'Half the halls buy from Velvet. The other half buy from me. Badly.',
  freddie: "Hugo on the council takes envelopes. Literally envelopes. It's so retro.",
  hugo: 'The old docks are being rezoned. Whoever owns land there will be very rich.',
  ollie: 'Councillor Bancroft owns three of the lock-ups through a company. Small world.',
  mira: "Rocco trains here. He talks when he's tired.",
  kwame: "Nell from the Gazette is writing about the Velvet. Julian's furious.",
  nell: "Somebody in Thamesford Central is leaking to the Wharf. I just can't prove who."
});
export { NPCS, NPCS_BASE, NPCS_MORE, RECRUIT, RELS, FAVOURS, ROLE_AFTER, INTEL };
