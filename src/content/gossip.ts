import type { Gossip } from '../types.ts';
const GOSSIP: Gossip[] = [
  ['Taz', "Dex thinks he should be running things. Don't say I said that."],
  ['Sully', 'Pike was at the Arches again. Envelope job, I reckon.'],
  ['Ricky', "Ray's getting old. Everyone can smell it."],
  ['Jaz', "Kai's carrying for Dex now. He's fifteen, man."],
  ['Nadia', "Shona counts every penny twice. That's why Ray keeps her."],
  ['Taz', "Some detective's been asking about the Arches for years. Webb. Never gets anywhere."],
  ['Sully', 'Lee put a lad through a window last month over twenty quid.'],
  [
    'Ricky',
    "Ray's gear comes in on a van at the Olympia every Thursday. Kostas keeps the back door. Worth knowing, that."
  ]
];

const SALTGOSSIP: Gossip[] = [
  ['Billy', "Forty years I gave those docks. Now it's all Connie's."],
  ['Dawn', "Mick drinks in here when his mum isn't looking."],
  ['Aisha', "Port police only search the vans they're told to search."],
  ['Yusuf', 'You can move anything on the river if you know the tide.']
];
const GOSSIPS: Record<string, Gossip[]> = {};
const ASHGOSSIP: Gossip[] = [
  ['Kwame', "Velvet's queue was round the corner again. Julian's printing money."],
  ['Freddie', "Literally everyone at the Vine is on something. It's the economy."],
  ['Mira', "Rocco broke a lad's wrist on the door. Julian paid it away."],
  ['Theo', 'Velvet put their prices up. Students are skint. Opportunity, right?']
];

Object.assign(GOSSIPS, { kf: GOSSIP, salt: SALTGOSSIP, ash: ASHGOSSIP });
export { GOSSIP, SALTGOSSIP, GOSSIPS, ASHGOSSIP };
