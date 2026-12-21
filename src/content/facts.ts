// Facts the police can hold about you. w = how much it adds to the case.
import type { FactDef } from '../types.ts';
const FACTS: Record<string, FactDef> = {
  hoodie: { t: 'Someone in a grey hoodie is behind the thefts', w: 2, look: 1 },
  highst: { t: 'A regular face hanging round the High Street shops', w: 1 },
  snatch: { t: 'Phone snatches by someone on foot, running towards Ferndale', w: 2 },
  station: { t: 'The same thief working the station at rush hour', w: 2 },
  sleepsrough: { t: 'Known to sleep rough on the Ferndale estate', w: 1 },
  retailcctv: { t: 'A clear picture of you on the retail park CCTV', w: 2 },
  bernie: { t: "You sell stolen goods through Lyle's Pawn", w: 2 },
  arches: { t: 'You run packages for the Arches crew', w: 2 },
  caught: { t: 'You were stopped with stolen goods on you', w: 4 },
  threats: { t: "You've been threatening people around Kilnfield", w: 2 },
  dealing: { t: 'Someone new is dealing on the Ferndale estate', w: 2 },
  laundrette: { t: 'Someone has been robbing the laundrette on the estate', w: 2 },
  possession: { t: 'You were caught carrying deals to sell', w: 5 }
};

Object.assign(FACTS, {
  river: { t: "Someone is running parcels across the river on Yusuf's boat", w: 2 },
  market: { t: 'A pickpocket is working Saltwharf market', w: 2 },
  copper: { t: 'Copper keeps disappearing from the old docks warehouse', w: 2 },
  docks: { t: 'Goods are going missing from the container yard', w: 3 },
  ashbycctv: { t: 'Ashby Green CCTV caught a phone thief in the wine bar crowd', w: 2 },
  ashdeal: { t: 'Someone new is selling to students and the Velvet queue', w: 2 }
});

Object.assign(FACTS, { burglary: { t: 'A flat on the Ferndale estate was burgled while the family were away', w: 3 } });
export { FACTS };
