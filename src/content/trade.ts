// Word of the trade: what people who rate you let slip about rackets and firms, before you can run either, and then
// what you're missing. Said when you ask someone what they've heard (sim/people.ts ask), one line every few days at
// most (T.trade), each line once, the first in this list whose condition holds. Slowly: never the whole picture early.
// Every line is true of the game: the conditions are the ones the rackets and founding use (sim/own.ts).
import type { Clause } from '../types.ts';

const TRADE: { id: string; when: Clause[]; says: string }[] = [
  {
    id: 'idea',
    when: [['dayAtLeast', 6], ['!firmOwned']],
    says: "Odd jobs keep you fed. The real money's in a racket: something that earns every week, whether you're out there or not."
  },
  {
    id: 'firm',
    when: [['tradeHeard', 'idea'], ['!firmOwned']],
    says: "Nobody runs a racket on their own. You'd need a firm: somewhere to work from, people you trust, and more than one thing earning."
  },
  {
    id: 'where',
    when: [['tradeHeard', 'firm'], ['!racketsAtLeast', 1], ['!firmOwned']],
    says: "Rackets grow out of what you already do. A dealer's phone becomes a round. Move enough gear and fencing's a trade. Gaz takes cars. Steve knows people."
  },
  {
    id: 'round',
    when: [['tradeHeard', 'idea'], ['hasPhoneLine'], ['!firmOwned']],
    says: 'That phone of yours is a dealing round waiting to happen. Someone on it every night, and it earns while you sleep.'
  },
  {
    id: 'fence',
    when: [['tradeHeard', 'idea'], ['fencedEnough'], ['!firmOwned']],
    says: "You've moved enough gear to know who buys what. Fencing it every night from a lock-up is a racket in itself."
  },
  {
    id: 'cars',
    when: [['tradeHeard', 'idea'], ['gazDeals'], ['!firmOwned']],
    says: "You and Gaz get on. A car for him now and then, regular: that's a car ring."
  },
  {
    id: 'burglary',
    when: [['tradeHeard', 'idea'], ['knowsAvenues'], ['!firmOwned']],
    says: "You know the Avenues now, and you know Anjali. That's the makings of a burglary team."
  },
  {
    id: 'supply',
    when: [['tradeHeard', 'idea'], ['knowsSteve'], ['!firmOwned']],
    says: "Steve knows someone who sells deals by the eight, cheaper than Taz. Buy regular and you're the supply."
  },
  {
    id: 'base',
    when: [['tradeHeard', 'firm'], ['racketsAtLeast', 1], ['!foundBase'], ['!firmOwned']],
    says: 'A firm wants a base. Ollie rents lock-ups.'
  },
  {
    id: 'crew',
    when: [['tradeHeard', 'firm'], ['racketsAtLeast', 1], ['!foundCrew'], ['!firmOwned']],
    says: "A firm's its people. You'd want someone in your crew you'd trust with the takings."
  },
  {
    id: 'second',
    when: [['tradeHeard', 'firm'], ['racketsAtLeast', 1], ['!racketsAtLeast', 2], ['!firmOwned']],
    says: "One racket's a sideline. Two and it's a firm."
  },
  {
    id: 'ready',
    when: [['tradeHeard', 'firm'], ['foundReady']],
    says: "You've got a base, the people and the work. Time you set yourself up properly. The lock-up's the place to do it."
  }
];
export { TRADE };
