import type { GameState } from '../types.ts';
// Things worth spending money on, and new places in the outer boroughs.
// Tips that need money up front: buy: goods you can sell on; supply: deals; fund: money back later, if it lands.
import type { Place } from '../types.ts';
import { LOCS } from './places.ts';
import { FACTS } from './facts.ts';
import { OPPS } from './tips.ts';
import { ACTS } from './jobs.ts';

OPPS.push(
  {
    k: 'laptops',
    loc: 'market',
    who: 'deano',
    l: "Buy Deano's laptops",
    tip: "Got four laptops off a van. £150 the lot. Bernie'll give you double.",
    stake: 150,
    buy: { n: 4, item: 'Laptop', lo: 60, hi: 90 }
  },
  {
    k: 'bulkbag',
    open: 1,
    loc: 'ferndale',
    who: 'taz',
    l: "Take Taz's bulk bag",
    tip: 'Got more than I can shift. Fifteen deals for £240. Today and tomorrow only.',
    stake: 240,
    supply: 15
  },
  {
    k: 'shipment',
    loc: 'gate',
    who: 'dawn',
    l: "Put money into Connie's container",
    tip: "Mick says Connie's short for a container landing this week. £200 in, £450 back if it lands.",
    open: 4, // she needs the money in before it lands, later this week
    stake: 200,
    fund: { back: 450, p: 0.8, days: 2 }
  },
  {
    k: 'watches',
    loc: 'wine',
    who: 'freddie',
    l: "Buy the watches off Hugo's nephew",
    tip: "Hugo's nephew needs cash fast. Three watches for £180, no box, no papers.",
    stake: 180,
    buy: { n: 3, item: 'Watch', lo: 90, hi: 130 }
  },
  {
    k: 'corner',
    loc: 'ferndale',
    who: 'ricky',
    l: "Buy a dealer's phone and customers",
    tip: "Lad from Saltwharf is getting out. He'll sell his phone and his customers for £300.",
    stake: 300,
    supply: 4,
    line: 4,
    rep: 1.5
  },
  {
    k: 'garage',
    loc: 'scrap',
    who: 'fergal',
    l: "Back Fergal's copper run",
    tip: "I've got a buyer up north for a van of copper. Put in £150 and I'll give you £320 back {back}.",
    stake: 150,
    fund: { back: 320, p: 0.75, days: 3 }
  }
);
const MONEY_LOCS = {
  exchange: {
    n: 'Quayside Exchange',
    s: 'Exchange',
    x: 1000,
    y: 860,
    b: 'salt',
    rv: 7,
    who: 'The man behind the counter',
    d: "Second-hand everything, cash paid. Pays less than Bernie, but he's never heard of Bernie.",
    intro: [
      'Bernie',
      "If you go to that Quayside Exchange lot in Saltwharf, don't expect them to be as generous as me."
    ]
  },
  depot: {
    n: 'Eastmarsh bus depot',
    s: 'Depot',
    x: 1130,
    y: 800,
    b: 'salt',
    rv: 8.5,
    who: 'Night shift',
    d: 'Rows of buses, a diesel tank and one man in a hut watching football.',
    intro: ['Fergal', 'Eastmarsh depot. Diesel tank round the back, and the night man never leaves his hut.']
  },
  tube: {
    n: 'Ashby Rise station',
    x: 1240,
    y: 390,
    b: 'ash',
    rv: 7,
    who: 'Commuters',
    d: 'Escalators, ticket barriers and people with their phones out. More cameras than Kilnfield.',
    intro: ['Theo', "Ashby Rise station at eight in the morning is just phones. Everyone's got their phone out."]
  },
  jewellers: {
    n: "Hartley's jewellers",
    s: 'Jewellers',
    x: 1100,
    y: 455,
    b: 'ash',
    rv: 8,
    who: 'Mr Hartley',
    d: 'Watches and rings behind thick glass. A shutter that comes down at six.',
    intro: ['Freddie', "Hartley's on the High Street still puts the good stuff in the window. Bold."]
  }
} satisfies Record<string, Place>;
Object.assign(LOCS, MONEY_LOCS);
Object.assign(FACTS, {
  depot: { t: 'Diesel keeps going missing from the Eastmarsh bus depot', w: 2 },
  tube: { t: 'A phone thief is working Ashby Rise station', w: 2 },
  jewellers: { t: "Someone smashed the window at Hartley's jewellers", w: 4 }
});
const exRate = (S: GameState, k: string) =>
  Math.max(0.35, 0.85 * (1 - 0.12 * S.sales.filter(x => x.k === k && x.at === 'ex' && S.day - x.d < 7).length));
Object.assign(ACTS, {
  exchange: [
    {
      l: 'Sell everything at the Exchange',
      needs: [['goods']],
      hint: '{exchangeRates}',
      do: [['sellAllExchange'], ['fact', 'bernie', 0.05]]
    }
  ],
  depot: [
    {
      job: {
        id: 'diesel',
        l: 'Siphon diesel from the depot',
        h: 'About £45 in cash from a man with a van',
        cash: 45,
        p: 0.8,
        att: 1.5,
        ev: 0.15,
        facts: ['depot'],
        noun: 'diesel runs',
        win: "Forty litres into jerry cans and into a man's van. {cash}.",
        fail: 'The night man came out of his hut. You left the cans.'
      }
    }
  ],
  tube: [
    {
      job: {
        id: 'snatch',
        l: 'Snatch a phone',
        h: '£30–60 via Bernie. Lots of cameras',
        k: 'phone',
        item: 'Phone',
        lo: 30,
        hi: 60,
        p: 0.7,
        att: 2,
        ev: 0.25,
        facts: ['hoodie', 'tube'],
        noun: 'phone snatches',
        fail: 'The barrier closed on you. Nothing.'
      }
    }
  ],
  jewellers: [
    {
      job: {
        id: 'smash',
        l: "Smash the window at Hartley's",
        h: 'Jewellery worth £120–220 via Bernie. Very loud, very seen',
        k: 'goods',
        item: 'Jewellery',
        lo: 120,
        hi: 220,
        p: 0.5,
        att: 5,
        ev: 0.5,
        facts: ['jewellers', 'hoodie'],
        noun: 'smash-and-grabs',
        fail: "The glass held. The alarm didn't. You ran with nothing."
      }
    }
  ]
});
export { exRate, MONEY_LOCS };
