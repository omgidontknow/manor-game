// The boroughs of Thamesford. Each has a beat officer, a local who passes on what people say about you,
// a gossip pool, where its name sits on the map, and milestones as your name spreads there.
import type { BoroughDef, BoroughId, Community, FirmDef, FirmId, NpcId, PlaceId } from '../types.ts';
const BOROUGHS: Record<BoroughId, BoroughDef> = {
  kf: {
    n: 'Kilnfield',
    label: [600, 470],
    beat: 'reid',
    local: 'sully',
    gossip: 'kf',
    milestones: [
      [2, 3, 'People on the estate have started to know your name.'],
      [4, 5, "You're somebody in Kilnfield now. Doors that were shut are opening."],
      [6, 8, 'In Kilnfield, people step aside for you.']
    ]
  },
  salt: {
    n: 'Saltwharf',
    label: [640, 930],
    beat: 'adeyemi',
    local: 'billy',
    gossip: 'salt',
    milestones: [
      [2, 3, 'Over the river, the Anchor crowd have started asking who you are.'],
      [4, 5, 'Saltwharf knows your name. Connie Hale has noticed.'],
      [5, 8, 'On the docks, your name opens gates.']
    ]
  },
  ash: {
    n: 'Ashby Green',
    label: [1060, 230],
    beat: 'dunn',
    local: 'kwame',
    gossip: 'ash',
    milestones: [
      [2, 3, 'Someone in my chair mentioned you. Ashby Green is starting to notice.'],
      [4, 5, "Ashby Green's money crowd knows who to call."],
      [5, 8, "Even Velvet's door staff nod you through."]
    ]
  },
  harrow: {
    n: 'Harrowgate',
    label: [130, 330],
    beat: 'sandhu',
    local: 'dev',
    gossip: 'harrow',
    milestones: [
      [2, 3, 'People at the market are asking who you are.'],
      [4, 5, 'Harrowgate knows your name. So does Marek Novak.'],
      [5, 8, 'In Harrowgate, the yard gates open when you turn up.']
    ]
  },
  hollins: {
    n: 'Hollins Park',
    label: [560, 80],
    beat: 'marsh',
    local: 'margot',
    gossip: 'hollins',
    milestones: [
      [2, 3, "One of my customers asked about you. Hollins Park doesn't usually ask."],
      [4, 5, 'They know your name on the Parade now. The Quinlans have noticed.'],
      [5, 8, 'In Hollins Park, even the Neighbourhood Watch looks the other way.']
    ]
  }
};
// How each person is spoken of, as the content already writes them (voices, lines, story text). Anyone not listed is
// "they": a pronoun is never guessed from a name. Police come from COPHE below.
const PRONOUN: Partial<Record<NpcId, 'he' | 'she'>> = {
  ray: 'he',
  dex: 'he',
  shona: 'she',
  lee: 'he',
  taz: 'he',
  kai: 'he',
  jaz: 'he',
  ricky: 'he',
  nadia: 'she',
  sully: 'he',
  bernie: 'he',
  maureen: 'she',
  kostas: 'he',
  connie: 'she',
  mick: 'he',
  tuan: 'he',
  dawn: 'she',
  yusuf: 'he',
  aisha: 'she',
  deano: 'he',
  lena: 'she',
  julian: 'he',
  saskia: 'she',
  rocco: 'he',
  hugo: 'he',
  mira: 'she',
  kwame: 'he',
  ilona: 'she',
  vince: 'he',
  tommy: 'he',
  steve: 'he',
  sharon: 'she',
  dev: 'he',
  norma: 'she',
  femi: 'he',
  kyle: 'he',
  pat: 'he',
  siobhan: 'she',
  declan: 'he',
  cormac: 'he',
  gideon: 'he',
  lucy: 'she',
  margot: 'she',
  reggie: 'he',
  anjali: 'she',
  toby: 'he'
};
const BEAT = Object.fromEntries(Object.entries(BOROUGHS).map(([k, b]) => [k, b.beat]));
const COPHE: Partial<Record<NpcId, string>> = {
  reid: 'she',
  adeyemi: 'she',
  dunn: 'he',
  barlow: 'he',
  pike: 'he',
  webb: 'he',
  nair: 'she',
  sandhu: 'he',
  platt: 'she',
  marsh: 'she',
  royle: 'he'
};

const CORNERS: Record<string, string> = {
  north: 'North Tower corner',
  south: 'South Tower corner',
  rec: 'Rec ground corner'
};
const CORNER_LOC: Record<string, PlaceId> = { north: 'ferndale', south: 'ferndale', rec: 'rec' }; // where each corner is on the map

const COMMUNITIES: Community[] = [
  ['The Arches crew', ['ray', 'dex', 'shona', 'lee', 'taz', 'kai']],
  ['Ferndale estate', ['jaz', 'maureen', 'sully', 'kai', 'taz']],
  ['The Wharf firm', ['connie', 'mick', 'tuan', 'deano', 'barlow']],
  ['Saltwharf locals', ['dawn', 'billy', 'aisha', 'yusuf', 'lena', 'fergal']],
  ['Velvet', ['julian', 'saskia', 'rocco']],
  ['Ashby Green locals', ['kwame', 'mira', 'theo', 'freddie', 'ollie', 'hugo', 'nell']]
];

const BORO_N = Object.fromEntries(Object.entries(BOROUGHS).map(([k, b]) => [k, b.n]));

// Crews and their bases. Anyone on a roster who no longer belongs to the crew
// (thrown out, quit, walked) is never found at its base: they go to their own
// "outTo" place if they have one, otherwise the crew's "outTo". Worked out from
// who belongs, never stored, so it holds for every way of leaving and old saves.
// Firms: every crew the player can work for, rise in or end up running. One template for all of them
// (see sim/firm.js). boss0 and grip0 are how each starts; heirs are who'd step up if the boss went, in order.
const FIRMS: Record<FirmId, FirmDef> = {
  arches: {
    n: 'the Arches crew',
    base: 'arches',
    outTo: 'crown',
    roster: ['ray', 'dex', 'shona', 'lee', 'taz', 'kai'],
    boss0: 'ray',
    grip0: 7,
    heirs: ['dex', 'shona', 'lee'],
    b: 'kf'
  },
  novak: {
    n: 'the Novaks',
    base: 'haulage',
    outTo: 'caff',
    roster: ['marek', 'ilona', 'vince', 'gaz', 'tommy'],
    boss0: 'marek',
    grip0: 6,
    heirs: ['ilona', 'vince'],
    b: 'harrow'
  },
  quinlan: {
    n: 'the Quinlans',
    base: 'royaloak',
    outTo: 'parade',
    roster: ['pat', 'siobhan', 'declan', 'frank', 'cormac'],
    boss0: 'pat',
    grip0: 8,
    heirs: ['siobhan', 'declan', 'frank'],
    b: 'hollins'
  }
};
const CREWS = FIRMS; // older name, kept so existing code reads the same
export { BOROUGHS, BEAT, COPHE, PRONOUN, CORNERS, CORNER_LOC, COMMUNITIES, BORO_N, FIRMS, CREWS };
