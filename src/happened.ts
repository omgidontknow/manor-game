// What happened, as data: a "happening" (not the police's facts, which are S.facts). The rules record these; the
// telling layer (src/tell.ts) turns each into the words the player reads, when they're shown. A happening holds
// only what was true at the time: names are ids, money is numbers, days are day numbers. Two kinds of words can
// ride along, because nobody in the rules composes them:
//   said  the words a person said, as the phrasebank or content gave them (the live voices replace these)
//   t     a line written in content (a job's outcome, a story's text), passed through as written.
import { isNpc, short } from './state.ts';
import type { BossId, FirmId, LogLine, NpcId, PlaceId, Words } from './types.ts';

// Who might buy something you've just got: the ones who'd pay full price, and the ones who'd pay a bit less.
export interface Buyers {
  full: NpcId[];
  less: NpcId[];
}
// A thing you carry, named in a happening: its name and kind (told as "the phone", "the laptop").
export interface Item {
  n: string;
  k: string;
}
// A buyer's grumble about the market: too many phones, or too much stuff in general.
export type Glut = 'phone' | 'goods' | null;

export type Happened =
  // In content's own words
  | { k: 'line'; t: string }
  | { k: 'all'; parts: Happened[] } // several facts told as one line
  // People
  | { k: 'copWrites'; who: NpcId }
  | { k: 'rayNobody' }
  | { k: 'kostasBlank' }
  | { k: 'reidTalk'; said: string }
  | { k: 'talk'; who: NpcId; said: string }
  | { k: 'bung'; who: NpcId; said: string; again: boolean }
  | { k: 'helped'; who: NpcId; did: string; said: string }
  | { k: 'noTell'; who: NpcId }
  | { k: 'jazSully' }
  | { k: 'policeKnow'; who: NpcId; knows: Words; since?: string } // since: how long they've had it, roughly
  | { k: 'intel'; who: NpcId; said: string }
  | { k: 'jazNo' }
  | { k: 'recruit'; who: NpcId; said: string; yes: boolean }
  | { k: 'hitBack'; who: NpcId }
  | { k: 'backsDown'; who: NpcId; said: string }
  | { k: 'kai' }
  | { k: 'pike'; knows: Words | null }
  | { k: 'barlowGate' }
  | { k: 'dunn'; knows: Words | null }
  | { k: 'askAround'; lead: string; knows: Words } // lead: content's opening words, up to the open quote
  | { k: 'gazetteKnows'; knows: Words }
  | { k: 'warnKnows'; knows: Words; since?: string } // said: someone warns you what the police know, and roughly since when
  | { k: 'pikeKnows'; knows: Words } // said: overheard from Pike
  | { k: 'lockupDue'; by: number; held: boolean } // said: Ollie, the lock-up's rent is up
  | { k: 'lockupLast' } // said: Ollie, clearing it tomorrow night
  | { k: 'askAroundOld' } // asked around, and nobody knew more than you'd heard
  | { k: 'askedAboutLook'; look: string } // said: Sully, about the description
  | { k: 'crawling'; at: PlaceId } // said: a place is crawling with police
  | { k: 'askingAfter'; who: NpcId; at: PlaceId }
  // What the police know, for facts made in play
  | { k: 'grassFact'; who: NpcId }
  | { k: 'namedFact'; who: NpcId }
  | { k: 'crewHot' } // said by the crew member
  | { k: 'crewTired'; days: number } // said by the crew member
  | { k: 'crewLow'; who: NpcId; until: number }
  | { k: 'bentFact'; who: NpcId }
  | { k: 'offeredFact'; who: NpcId }
  | { k: 'bentBurned'; who: NpcId }
  | { k: 'honestNo'; who: NpcId }
  | { k: 'bentDid'; who: NpcId; ask: 'lose' | 'weaken' | 'drop' }
  | { k: 'patternFact'; n: number; noun: string; at: PlaceId; since?: number }
  // Story outcomes
  | { k: 'cornerTaken'; corner: string } // the Arches take a corner back
  | { k: 'muscleWith'; who: NpcId }
  | { k: 'cornerRented'; boss: BossId; corner: string; crew: boolean }
  | { k: 'madeLt'; boss: BossId; corner: string | null; crew: boolean; ray: boolean }
  | { k: 'plotterBacksDown'; who: NpcId }
  | { k: 'plotterWalks'; who: NpcId }
  | { k: 'plotterBought'; who: NpcId }
  | { k: 'riseRefused'; who: NpcId; walked: boolean }
  // A role recorded in play
  | { k: 'runsOwn'; firm: string } // "Runs <your firm> for you"
  // What people say about you
  | { k: 'groupView'; group: string; view: string } // said: how a community sees you
  | { k: 'webbComing' } // said: Webb has decided to come for you; he knocks the next night
  | { k: 'copKnowsYou'; cop: NpcId; hard: boolean } // said: a local on a police officer who knows you
  // Home, and nights without one
  | { k: 'leftBehind'; n: number; item: string | null }
  | { k: 'sofaNights'; n: number } // said by Jaz
  | { k: 'roughStop'; n: number }
  | { k: 'evicted'; lost: boolean } // said by the landlord
  | { k: 'raidFact'; n: number }
  | { k: 'raided'; n: number } // said by a neighbour
  | { k: 'evictNotice'; days: number } // said by the landlord
  // Money said and done overnight
  | { k: 'unpaid'; cash: number } // said: a crew member you didn't pay
  | { k: 'landed'; cash: number } // said: a stake that paid off
  | { k: 'phoneRang'; n: number; cash: number; grew: boolean; out: boolean }
  | { k: 'phoneDry'; gone: boolean } // the dealer's phone rang with nothing to sell; gone: the last customer gave up
  | { k: 'phoneSeized' } // arrested: the police kept the dealer's phone
  | { k: 'gossip'; who: string; said: string }
  | { k: 'nothingNew' }
  | { k: 'news'; teller: string; by: string; said: Words; d: number; day: number }
  | { k: 'retold'; by: string; teller: string; said: Words; d: number; day: number; hearsay: boolean } // news heard late, secondhand
  | { k: 'tip'; who: NpcId; said: string }
  // Work: corners, rackets, your firm
  | { k: 'onCorner'; who: NpcId; corner: string }
  | { k: 'offCorner'; who: NpcId; corner: string }
  | { k: 'tookCorner'; corner: string }
  | { k: 'onRacket'; who: NpcId; racket: string; firm: string }
  | { k: 'offRacket'; who: NpcId; racket: string }
  | { k: 'refused'; who: NpcId; said: string }
  | { k: 'takesRacket'; who: NpcId; racket: string; firm: string }
  | { k: 'racketBack'; who: NpcId; racket: string }
  | { k: 'cornersTake'; cash: number }
  | { k: 'estateCut'; cash: number; supply: number }
  | { k: 'role'; who: NpcId; role: string; was: NpcId | null }
  | { k: 'garageEmpty' }
  | { k: 'checkIn'; who: NpcId; said: string; sour: NpcId | null; noMoney: boolean }
  | { k: 'coupFailed'; against: NpcId[]; boss: NpcId }
  // Money, rent, home
  | { k: 'rentShort'; cash: number }
  | { k: 'debtPaid'; cash: number }
  | { k: 'landlordPaid'; cash: number; owe: number; key: boolean }
  | { k: 'hostel'; cash: number }
  | { k: 'stashed'; n: number; left: number }
  | { k: 'moved'; into: string; cash: number; brought: boolean }
  | { k: 'paidFor'; who: NpcId; cash: number; buy: { n: number; item: string } | null; supply: number } // for goods (Bernie should pay well), deals, or a share
  | { k: 'caseClosing'; look?: string | null; sol?: boolean } // the case is strong enough to arrest you: a warning, with what you can do (the description they hold; get a solicitor)
  | { k: 'credit'; last: 0 | 1; crew: boolean; price: number } // your phone's credit: one day left, or gone
  | { k: 'phoneLine'; who: NpcId; cash: number; line: number; supply: number; handset?: boolean }
  | { k: 'staked'; who: NpcId; cash: number }
  | { k: 'cardsWon'; cash: number }
  | { k: 'cardsLost' }
  // Selling
  | { k: 'bernieTook'; n: number; item: Item | null; cash: number; glut: Glut; car: boolean }
  | { k: 'bernieOne'; item: Item; cash: number; glut: Glut }
  | { k: 'fergal'; n: number; item: Item | null; cash: number }
  | { k: 'exchange'; n: number; item: Item | null; cash: number }
  | { k: 'buyer'; buyer: string; n: number; item: Item | null; cash: number; left: boolean }
  | { k: 'withGot'; got: LogLine[]; sale: Happened; it: Item | null } // a sale joined to how you got what you sold
  | { k: 'order'; item: string; at: PlaceId; pay: number; until?: number }
  | { k: 'orderLapsed'; item: string }
  | { k: 'orderPaid'; item: string; pay: number; by: NpcId | null; keep: number }
  // Jobs
  | { k: 'barlowBlind' }
  | {
      k: 'searched';
      cop: NpcId;
      at: PlaceId;
      what: { items: number; deals: number };
      fake: boolean;
      there?: boolean;
      filed?: boolean;
    }
  | { k: 'searchedClean'; cop: NpcId; at: PlaceId; there?: boolean }
  | { k: 'crewLifted'; who: NpcId; at: PlaceId }
  | { k: 'dealt'; by: NpcId | null; n: number; cash: number; wary: string }
  | { k: 'deliver'; item: string; to: NpcId; pay: number; by: number; wary: string }
  | { k: 'crewRun'; by: NpcId; cash: number; wary: string }
  | {
      k: 'gotGoods';
      by: NpcId | null;
      item: Item;
      buyers: Buyers;
      worth: number;
      wary: string;
      noBuyer: string | null;
    }
  | { k: 'emptyHanded'; by: NpcId; wary: string }
  | { k: 'job'; t: Words; wary: string } // a job's outcome in content's words
  | { k: 'tipWon'; cash: number }
  // Rackets and your own firm
  | { k: 'rkNothing'; racket: string }
  | { k: 'rkNoMoney'; racket: string }
  | { k: 'rkSupply'; racket: string; deals: number }
  | { k: 'rkLifted'; who: NpcId; racket: string }
  | { k: 'rkWeek'; cash: number }
  | { k: 'ownUnrun'; who: NpcId; firm: string }
  | { k: 'managerWarns'; who: NpcId; firm: string; first: boolean }
  | { k: 'ownTaken'; who: NpcId; firm: string }
  | { k: 'founded'; firm: string; boss: boolean }
  | { k: 'runsFor'; who: NpcId; firm: string } // "X runs <firm> for you now."
  | { k: 'ownPromise'; who: NpcId; ok: boolean }
  // The Arches
  | { k: 'archesBoss'; who: NpcId }
  | { k: 'walkedFrom'; who: NpcId; next: NpcId }
  | { k: 'staysOn'; who: NpcId }
  | { k: 'backedPaid'; who: NpcId }
  | { k: 'noTime'; who: NpcId }
  | { k: 'cornerLifted'; who: NpcId; corner: string }
  | { k: 'cornerRent'; cash: number; corner: string; due: number }
  | { k: 'cornerLost'; cash: number; corner: string }
  | { k: 'archesWork'; vouch: NpcId | null; quiet: boolean }
  | { k: 'archesLonger'; runs: number; boss: NpcId }
  | { k: 'wontWork'; who: NpcId }
  | { k: 'hasGone'; who: NpcId }
  | { k: 'alreadyRun'; firm: string }
  | { k: 'plotBeaten'; mine: NpcId[]; who: NpcId }
  | { k: 'plotLost'; who: NpcId; theirs: NpcId[] }
  // Firms
  | { k: 'succeeded'; firm: FirmId; why: Words; next: NpcId | null } // a firm's boss goes and the next takes over
  | { k: 'bossArrested'; who: NpcId }
  | { k: 'tribute'; who: NpcId; cash: number; firm: FirmId }
  | { k: 'firmTurned'; who: NpcId; firm: FirmId }
  | { k: 'firmWatched'; who: NpcId; firm: FirmId }
  // Ray's van
  | { k: 'vanBuy'; cash: number; deals: number }
  | { k: 'vanHit'; deals: number }
  | { k: 'vanCaught' }
  | { k: 'webbVan' }
  | { k: 'connieVan'; cash: number }
  // Tips, folded for the night report and History
  | { k: 'tipHeard'; parts: LogLine[] }
  | { k: 'tipDone'; who: NpcId; what: string; parts: LogLine[] };

export type HappenedKind = Happened['k'];

// What the rules may ask of some words without telling them. A key that is the same when the words are the same.
const wordKey = (t: Words) => (typeof t === 'string' ? t : JSON.stringify(t));
// The names that appear in some words: a person's short name for each id a happening holds, and any words it
// carries as written. Used to tell whether the words still hold, and who could pass them on.
function namesIn(t: Words): string {
  if (typeof t === 'string') return t;
  const out: string[] = [];
  const walk = (v: unknown): void => {
    if (typeof v === 'string') out.push(isNpc(v) ? short(v) : v);
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => k !== 'k' && walk(x));
  };
  walk(t);
  return out.join(' ');
}
// Is this a happening? (What a content verb returns is words, a happening, or nothing to tell.)
const isHappening = (r: unknown): r is Happened =>
  !!r && typeof r === 'object' && typeof (r as { k?: unknown }).k === 'string';
export { wordKey, namesIn, isHappening };
