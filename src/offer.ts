// What a menu offers, as data. The rules say what you could do and the facts that matter to it (who, how much,
// until when, why not); the screen words it (src/menu.ts). Labels and hints straight from content, or fixed in the
// rules, stay as plain strings: the rules don't compose them.
import type { Item } from './happened.ts';
import type { BossId, NpcId, PlaceId } from './types.ts';

export type Offer =
  // Someone's page
  | { k: 'tryTalk'; who: NpcId } // the police you haven't got round
  | { k: 'crewLow'; who: NpcId; cash: number; days: number }
  | { k: 'askBent'; who: NpcId; ask: 'lose' | 'weaken' | 'drop'; cost: number } // a bent officer (sim/bent.ts)
  | { k: 'offerHonest'; who: NpcId }
  | { k: 'talk'; who: NpcId; met: boolean }
  | { k: 'bung'; who: NpcId; cash: number; met: boolean }
  | { k: 'favour'; who: NpcId; met: boolean; lets: boolean; next: number; wait: number } // the favour itself is content
  | { k: 'askHeard'; who: NpcId; met: boolean }
  | { k: 'makeRole'; who: NpcId; role: string; holder: NpcId | null } // holder: who has it now, if they're about
  | { k: 'join'; who: NpcId; met: boolean }
  | { k: 'threaten'; who: NpcId; met: boolean; violent: boolean }
  | { k: 'asked'; l: string; who: NpcId; cost: number; due: number } // something someone asked of you (content)
  // Corners and rackets
  | { k: 'cornerOn'; who: NpcId; corner: string }
  | { k: 'cornerOff'; who: NpcId; corner: string }
  | { k: 'cornerNobody'; corner: string; crew: boolean }
  | { k: 'racketOn'; who: NpcId; racket: string; firm: string }
  | { k: 'racketOff'; who: NpcId; racket: string }
  | { k: 'racketGive'; racket: string; firm: string; boss: NpcId; suits: boolean }
  | { k: 'racketBack'; racket: string; boss: NpcId }
  | { k: 'racketNobody'; racket: string }
  // Tips: the tip's own words are content
  | { k: 'tip'; l: string; who: NpcId; exp: number; need: number; short: boolean } // need: deals it uses
  | { k: 'tipGame'; l: string; who: NpcId; stake: number; exp: number }
  | { k: 'tipDeal'; l: string; who: NpcId; stake: number; fund: { back: number; days: number } | null; exp: number }
  // Places
  | { k: 'home'; l: string; no: string | null; debt: boolean; h: string; up: number; rent: number } // no: content's reason
  | { k: 'vanBuy'; day: number; why: 'day' | 'trust' | 'had' | null; cost: number; deals: number }
  | { k: 'vanHit'; day: number; why: 'day' | 'guarded' | null; deals: number }
  | { k: 'vanConnie'; cash: number }
  | { k: 'coup'; boss: BossId; known: boolean; with_: NpcId[]; against: NpcId[] }
  | { k: 'sellOne'; item: Item; to: string }; // "Sell the drill to Bernie": to is the content's own ending

// A menu entry: an offer, or words as content (or the rules) wrote them.
export type Label = string | Offer;

// What a crew member is up to, for the crew list and the place panel.
export type Doing =
  | { k: 'custody'; until: number }
  | { k: 'lyingLow'; until: number }
  | { k: 'corner'; corner: string }
  | { k: 'racket'; racket: string }
  | { k: 'did'; what: Label; at: PlaceId } // today's job
  | { k: 'busy' } // done a job today
  | { k: 'free' };

// The same entry, the same key: commands name the action they meant by it, so a replay can check it.
const keyOf = (l: Label) =>
  typeof l === 'string'
    ? l
    : [
        l.k,
        ...Object.values(l)
          .slice(1)
          .map(v => (typeof v === 'object' ? JSON.stringify(v) : String(v)))
      ].join(':');

export { keyOf };
