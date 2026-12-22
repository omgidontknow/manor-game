// What happened, as data: a "happening" (not the police's facts, which are S.facts). The rules record these; the
// telling layer (src/tell.ts) turns each into the words the player reads, when they're shown. A happening holds
// only what was true at the time: names are ids, money is numbers, days are day numbers. Two kinds of words can
// ride along, because nobody in the rules composes them:
//   said  the words a person said, as the phrasebank or content gave them (the live voices replace these)
//   t     a line written in content (a job's outcome, a story's text), passed through as written.
import type { LogLine, NpcId, PlaceId } from './types.ts';

// Who might buy something you've just got: the ones who'd pay full price, and the ones who'd pay a bit less.
export interface Buyers {
  full: NpcId[];
  less: NpcId[];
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
  | { k: 'policeKnow'; who: NpcId; knows: string }
  | { k: 'intel'; who: NpcId; said: string }
  | { k: 'jazNo' }
  | { k: 'recruit'; who: NpcId; said: string; yes: boolean }
  | { k: 'hitBack'; who: NpcId }
  | { k: 'backsDown'; who: NpcId; said: string }
  | { k: 'kai' }
  | { k: 'pike'; knows: string | null }
  | { k: 'barlowGate' }
  | { k: 'dunn'; knows: string | null }
  | { k: 'askAround'; lead: string; knows: string } // lead: content's opening words, up to the open quote
  | { k: 'gazetteKnows'; knows: string }
  | { k: 'gossip'; who: string; said: string }
  | { k: 'news'; teller: string; by: string; said: string; d: number; day: number }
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
  | { k: 'paidFor'; who: NpcId; cash: number; what: string; forBernie: boolean }
  | { k: 'phoneLine'; who: NpcId; cash: number; line: number; supply: number }
  | { k: 'staked'; who: NpcId; cash: number }
  | { k: 'cardsWon'; cash: number }
  | { k: 'cardsLost' }
  // Selling
  | { k: 'bernieTook'; n: number; item: string | null; cash: number; glut: Glut; car: boolean }
  | { k: 'bernieOne'; item: string; cash: number; glut: Glut }
  | { k: 'fergal'; n: number; item: string | null; cash: number }
  | { k: 'exchange'; n: number; item: string | null; cash: number }
  | { k: 'buyer'; buyer: string; n: number; item: string | null; cash: number; left: boolean }
  | { k: 'withGot'; got: LogLine[]; sale: Happened; it: string | null } // a sale joined to how you got what you sold
  | { k: 'order'; item: string; at: PlaceId; pay: number }
  | { k: 'orderPaid'; item: string; pay: number; by: NpcId | null; keep: number }
  // Jobs
  | { k: 'barlowBlind' }
  | { k: 'searched'; cop: NpcId; at: PlaceId; what: string; fake: boolean }
  | { k: 'searchedClean'; cop: NpcId; at: PlaceId }
  | { k: 'crewLifted'; who: NpcId; at: PlaceId }
  | { k: 'dealt'; by: NpcId | null; n: number; cash: number; wary: string }
  | { k: 'deliver'; item: string; to: NpcId; pay: number; by: number; wary: string }
  | { k: 'crewRun'; by: NpcId; cash: number; wary: string }
  | {
      k: 'gotGoods';
      by: NpcId | null;
      item: string;
      buyers: Buyers;
      worth: number;
      wary: string;
      noBuyer: string | null;
    }
  | { k: 'emptyHanded'; by: NpcId; wary: string }
  | { k: 'job'; t: string; wary: string } // a job's outcome in content's words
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
