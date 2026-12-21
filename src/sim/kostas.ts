import type { GameState } from '../types.ts';
// What you have on you, counted the same way everywhere it's shown: things (an order you're holding included) and deals.
import { T } from '../tuning.ts';
import { N, regard } from '../state.ts';
import { DAYN, chance, dateOf, heat, log, money } from '../core.ts';
import { remember } from './memory.ts';
import { present } from './arches.ts';
import { firmIsYours } from './firm.ts';
import { isBoss } from './boss.ts';
import type { Action, NpcId, PlaceId, Said } from '../types.ts';

const carried = (S: GameState) => ({ items: S.goods.length + (S.order && S.order.got ? 1 : 0), deals: S.supply });
// ---------- Ray's supply: the Thursday van at the Olympia ----------
// Ricky, Kostas and others let slip that Ray's gear comes in on a van at the Olympia every Thursday. Once you've
// heard it (S.flags.kostasLead), the lead is worth something three ways: buy off the van yourself once Kostas
// trusts you, rob it, or sell what you know to someone who'd use it. Ray takes each of them badly if he finds out.
// None of it applies once the Arches are yours: then it's your own van.

const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const weekday = (S: GameState, d: number) => DAYN[dateOf(d || S.day).getUTCDay()];
const isThursday = (S: GameState) => weekday(S, S.day) === 'Thursday';
const daysToThursday = (S: GameState) => {
  const n = (3 - ((S.day - 1) % 7) + 7) % 7;
  return n;
};

// Hearing the lead: any line, spoken or delivered, that says where Ray's gear comes from.
const LEAD_RE = /(Ray's gear|Ray's people).*(Thursday|Kostas|Olympia)|Kostas.*(Ray's gear|Thursday)/;
function noticeLead(S: GameState, t: string) {
  if (!S.flags.kostasLead && LEAD_RE.test(t || '')) {
    S.flags.kostasLead = S.day;
    return true;
  }
  return false;
}

const vanOpen = (S: GameState) => S.flags.kostasLead && !isBoss(S) && !firmIsYours(S, 'arches') && present(S, 'ray');
const whenVan = (S: GameState) =>
  isThursday(S) ? "The van's due today" : `The van comes on Thursday. Today's ${weekday(S, S.day)}`;

// Ray finding out: a memory, word from his side, and war if it's bad enough.
function rayLearns(S: GameState, p: number, k: string, w: number, t: number, line: string) {
  if (!chance(S, 'firms', p)) return false;
  remember(S, 'ray', k, w, 'threat', { t });
  const by = present(S, 'lee') ? 'Lee' : present(S, 'shona') ? 'Shona' : 'Ray';
  if (t <= -4 && !S.ar.war) {
    S.ar.war = true;
    S.flags.vanWar = S.day;
  }
  (S.vanNews = S.vanNews || []).push([by, line]);
  return true;
}

function vanActs(S: GameState, id: PlaceId): Action[] {
  if (!vanOpen(S)) return [];
  const A: Action[] = [],
    T_ = T.van;
  if (id === 'olympia') {
    // Buying off the van: cheaper than Taz, if Kostas will have you at the back door.
    A.push({
      l: 'Buy off the Thursday van',
      h: '',
      hint: () =>
        !isThursday(S)
          ? whenVan(S)
          : regard(S, 'kostas') < T_.buyTrust
            ? "Kostas won't let you near the back door. He doesn't trust you enough yet"
            : S.flags.vanBought === S.day
              ? "You've had your lot for this week"
              : `${money(T_.buyCost)} for ${T_.buyDeals} deals, cheaper than Taz. If Ray hears, he won't like it`,
      ok: () =>
        isThursday(S) && regard(S, 'kostas') >= T_.buyTrust && S.flags.vanBought !== S.day && S.cash >= T_.buyCost,
      run: () => {
        S.cash -= T_.buyCost;
        S.spent += T_.buyCost;
        S.supply += T_.buyDeals;
        S.flags.vanBought = S.day;
        remember(S, 'kostas', 'buys-off-the-van', 1, 'money', { t: 0.3 });
        log(
          S,
          `Kostas took you round the back. ${money(T_.buyCost)} for ${T_.buyDeals} deals straight off Ray's van. “You didn't get these here.”`,
          'good'
        );
        rayLearns(
          S,
          T_.buyFound,
          'bought-round-me',
          3,
          -2,
          "Ray knows you've been buying off his van. He wants to know who you think you are."
        );
      }
    });
    // Robbing it: a big haul, and Ray will want a name.
    A.push({
      l: 'Hit the Thursday van',
      h: '',
      hint: () =>
        !isThursday(S)
          ? whenVan(S)
          : S.flags.vanHit && S.day - S.flags.vanHit < 14
            ? "They've doubled up on the van since it was hit"
            : `${T_.hitDeals} deals' worth if it goes right. Ray will want a name`,
      ok: () => isThursday(S) && !(S.flags.vanHit && S.day - S.flags.vanHit < 14),
      run: () => {
        heat(S, 'olympia', T_.hitHeat);
        S.flags.vanHit = S.day;
        if (chance(S, 'jobs', T_.hitOdds)) {
          S.supply += T_.hitDeals;
          log(
            S,
            `You had the back of the van open before the driver finished his cigarette. ${T_.hitDeals} deals of Ray's gear.`,
            'good'
          );
          const seen = present(S, 'kostas') && chance(S, 'people', 0.5);
          if (seen) remember(S, 'kostas', 'robbed-the-van', 3, 'threat', { t: -2 });
          rayLearns(
            S,
            seen ? T_.hitFoundSeen : T_.hitFound,
            'robbed-my-van',
            6,
            -6,
            'Ray wants a name for his van. Yours keeps coming up. Watch yourself.'
          );
        } else {
          log(S, 'The driver came back early with a mate. You walked off before it turned into anything.', 'bad');
          rayLearns(
            S,
            T_.hitFound / 2,
            'went-for-my-van',
            3,
            -3,
            "Someone had a go at Ray's van on Thursday. He thinks it was you."
          );
        }
      }
    });
  }
  // Selling what you know: once, to the police or to a rival firm.
  if (!S.flags.vanSold) {
    if (id === 'police' && present(S, 'webb'))
      A.push({
        l: 'Tell Webb about the Thursday van',
        h: "He'll go easier on you. If it gets out, you're a grass",
        run: () => {
          S.flags.vanSold = 'webb';
          halveSmall(S);
          S.ar.webbRay = (S.ar.webbRay || 0) + T_.webbCase;
          remember(S, 'webb', 'gave-me-the-van', 2, 'favour', { t: 1 });
          log(
            S,
            'Webb wrote it all down without looking up. “Thursdays. Good.” He crossed something out on your file.',
            'good'
          );
          if (chance(S, 'people', T_.grassOut)) {
            S.flags.grass = S.day;
            rayLearns(
              S,
              1,
              'grassed-on-my-van',
              6,
              -6,
              'Police were all over the Olympia on Thursday. Ray says someone talked, and he says it was you.'
            );
          }
        }
      });
    if (id === 'gate' && present(S, 'connie') && N(S, 'connie').met)
      A.push({
        l: 'Sell Connie the Thursday van',
        h: `${money(T_.connieCash)}. The Wharf firm would love to know where Ray gets his gear`,
        run: () => {
          S.flags.vanSold = 'connie';
          S.cash += T_.connieCash;
          S.earned += T_.connieCash;
          remember(S, 'connie', 'sold-me-rays-van', 2, 'favour', { t: 1.5, r: 0.5 });
          S.ar.grip = Math.max(0, S.ar.grip - 1);
          log(
            S,
            `Connie listened, then counted out ${money(T_.connieCash)}. “Thursdays. Mick, write that down.”`,
            'good'
          );
          rayLearns(
            S,
            T_.connieFound,
            'sold-me-to-connie',
            5,
            -5,
            "Connie's lot turned up at the Olympia on Thursday. Ray wants to know who told them."
          );
        }
      });
  }
  return A;
}
// The police case shrinks a little for what you gave Webb.
function halveSmall(S: GameState) {
  Object.keys(S.facts).forEach(k => {
    S.facts[k].w = Math.max(0, S.facts[k].w - T.van.webbEase);
    if (S.facts[k].w <= 0) delete S.facts[k];
  });
}
function vanDay(S: GameState, news: Said[]) {
  (S.vanNews || []).forEach(n => news.push([n[0], n[1], { must: 1 }]));
  S.vanNews = [];
}
export {
  carried,
  WEEK,
  weekday,
  isThursday,
  daysToThursday,
  LEAD_RE,
  noticeLead,
  vanOpen,
  whenVan,
  rayLearns,
  vanActs,
  halveSmall,
  vanDay
};
