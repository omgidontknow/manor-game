// The telling layer for menus: words for what the rules offer (src/offer.ts). Like src/tell.ts, it reads only the
// offer and the content tables; the rules never import it.
import { NPCS, FAVOURS, ROLE_AFTER } from './content/people.ts';
import { LOCS } from './content/places.ts';
import { CORNERS } from './content/world.ts';
import { RACKETS } from './content/rackets.ts';
import { pro, short } from './state.ts';
import { dateShort, money, theItem, weekdayOf } from './words.ts';
import { words } from './tell.ts';
import { skillStage } from './sim/jobs.ts';
import type { Doing, Label, Offer } from './offer.ts';
import type { Action, BossId, GameState, NpcId, Words } from './types.ts';

type Menu = { l: string; h?: string }; // h left out: the action's own hint stands
type Menus = { [K in Offer['k']]: (o: Extract<Offer, { k: K }>) => Menu };

const met = (m: boolean, h: string) => (m ? h : 'Meet them first');
const names = (ids: NpcId[]) =>
  ids.length < 2
    ? ids.map(short).join('')
    : ids.slice(0, -1).map(short).join(', ') + ' and ' + short(ids[ids.length - 1]);
const bossName = (b: BossId) => (b === 'you' ? 'you' : short(b));
const vanDue = (day: number) => `The van comes on Thursday. Today's ${weekdayOf(day)}`;

const MENU: Menus = {
  tryTalk: o => ({ l: `Try talking to ${short(o.who)}`, h: "They'll notice you" }),
  crewLow: o => ({
    l: `Pay ${short(o.who)} ${money(o.cash)} to lie low for ${o.days} days`,
    h: 'No work from them, and the police lose interest faster'
  }),
  askBent: o => ({
    l: `Ask ${short(o.who)} ${
      o.ask === 'lose'
        ? 'to lose something from your file'
        : o.ask === 'weaken'
          ? 'to muddy the evidence against you'
          : 'to make the case go away'
    } (${money(o.cost)})`,
    h: 'He might get caught doing it'
  }),
  offerHonest: o => ({ l: `Offer ${short(o.who)} money to look the other way`, h: 'Not every officer can be bought' }),
  talk: o => ({ l: `Talk to ${short(o.who)}`, h: o.met ? 'See how they are' : 'Introduce yourself' }),
  bung: o => ({
    l: `Bung ${short(o.who)} ${money(o.cash)}`,
    h: met(o.met, 'Money talks. Greedy people listen harder')
  }),
  favour: o => ({
    l: FAVOURS[o.who]![0],
    h: met(
      o.met,
      !o.lets
        ? `${short(o.who)} doesn't know you well enough to take your help yet`
        : o.wait > 0
          ? `${short(o.who)} won't need that again until ${o.wait === 1 ? 'tomorrow' : dateShort(o.next)}`
          : FAVOURS[o.who]![1]
    )
  }),
  askHeard: o => ({
    l: `Ask ${short(o.who)} what ${pro(o.who).theyve} heard`,
    h: met(
      o.met,
      pro(o.who).they === 'they'
        ? 'They need to trust you, or fear you'
        : `${pro(o.who).they === 'he' ? 'He' : 'She'} needs to trust you, or fear you`
    )
  }),
  makeRole: o => ({
    l: `Make ${short(o.who)} your ${o.role}`,
    h: o.holder ? `Free. ${short(o.holder)} won't like losing it` : 'Free'
  }),
  join: o => ({ l: `Ask ${short(o.who)} to join you`, h: met(o.met, 'Works best when they trust you') }),
  threaten: o => ({
    l: `Threaten ${short(o.who)}`,
    h: met(o.met, o.violent ? "They're likely to hit back" : 'Fear works. People remember it')
  }),
  asked: o => ({ l: o.l, h: `${o.cost ? `£${o.cost}. ` : ''}${short(o.who)} asked. By ${dateShort(o.due)}` }),
  cornerOn: o => ({
    l: `Put ${short(o.who)} on the ${CORNERS[o.corner]}`,
    h: 'Uses an action: you take them round and set them up. They sell for you every night, about £30–55, and the heat is theirs'
  }),
  cornerOff: o => ({
    l: `Take ${short(o.who)} off the ${CORNERS[o.corner]}`,
    h: 'Uses an action: you go and pull them off'
  }),
  cornerNobody: o => ({
    l: `Nobody on the ${CORNERS[o.corner]}`,
    h: o.crew
      ? 'All your crew are busy or away'
      : 'You need crew to work it. Jaz, Ricky, Nadia and Sully might be persuaded'
  }),
  racketOn: o => ({
    l: `Put ${short(o.who)} on the ${RACKETS[o.racket].n}`,
    h: `Uses an action. For ${o.firm}. ${RACKETS[o.racket].h}`
  }),
  racketOff: o => ({ l: `Take ${short(o.who)} off the ${RACKETS[o.racket].n}`, h: 'Uses an action' }),
  racketGive: o => ({
    l: `Give the ${RACKETS[o.racket].n} to ${o.firm} (${short(o.boss)})`,
    h: `Uses an action. ${short(o.boss)} staffs it with their own people and takes a share. ${o.suits ? 'It suits them.' : "It isn't their kind of work."}`
  }),
  racketBack: o => ({
    l: `Take the ${RACKETS[o.racket].n} back from ${short(o.boss)}`,
    h: "Uses an action. They'll remember it"
  }),
  racketNobody: o => ({ l: `Nobody free for the ${RACKETS[o.racket].n}`, h: 'All your crew are busy or away' }),
  tip: o => ({
    l: `★ ${o.l}`,
    h: !o.need
      ? `Tip from ${short(o.who)}. Until ${dateShort(o.exp)}` // not "one time only": the same tip can come round again weeks later
      : o.short
        ? `Needs ${o.need} deals. Taz sells them`
        : `Tip from ${short(o.who)}. Uses ${o.need} of your deals. Until ${dateShort(o.exp)}`
  }),
  tipGame: o => ({ l: `★ ${o.l}`, h: `Tip from ${short(o.who)}. £${o.stake} to sit in. Until ${dateShort(o.exp)}` }),
  tipDeal: o => ({
    l: `★ ${o.l}`,
    h: `Tip from ${short(o.who)}. ${money(o.stake)} up front${o.fund ? `, ${money(o.fund.back)} back in ${o.fund.days} days if it lands` : ''}. Until ${dateShort(o.exp)}`
  }),
  home: o => ({
    l: o.l,
    h:
      o.no != null
        ? o.no
        : o.debt
          ? 'Clear what you owe your landlord first'
          : `${o.h}. ${money(o.up)} up front, then ${money(o.rent)} a week`
  }),
  vanBuy: o => ({
    l: 'Buy off the Thursday van',
    h:
      o.why === 'day'
        ? vanDue(o.day)
        : o.why === 'trust'
          ? "Kostas won't let you near the back door. He doesn't trust you enough yet"
          : o.why === 'had'
            ? "You've had your lot for this week"
            : `${money(o.cost)} for ${o.deals} deals, cheaper than Taz. If Ray hears, he won't like it`
  }),
  vanHit: o => ({
    l: 'Hit the Thursday van',
    h:
      o.why === 'day'
        ? vanDue(o.day)
        : o.why === 'guarded'
          ? "They've doubled up on the van since it was hit"
          : `${o.deals} deals' worth if it goes right. Ray will want a name`
  }),
  vanConnie: o => ({
    l: 'Sell Connie the Thursday van',
    h: `${money(o.cash)}. The Wharf firm would love to know where Ray gets his gear`
  }),
  coup: o => {
    const b = bossName(o.boss);
    return {
      l: `Make your move on ${b}`,
      h: !o.known
        ? // the gate is how much of a name you are to the boss (what they've heard you've done), not how close you are
          `You're not enough of a name yet. ${b} hasn't heard enough about you, and nobody would follow you`
        : `${o.with_.length ? `${names(o.with_)} would back you` : 'Nobody at the Arches would back you'}. ${o.against.length ? `${names(o.against)} would stand with ${b}` : `Nobody's sure they'd stand with ${b}`}`
    };
  },
  sellOne: o => ({ l: `Sell ${theItem(o.item)}${o.to}` })
};

const menu = (o: Offer): Menu => (MENU[o.k] as (o: Offer) => Menu)(o);
// What a menu entry says, and its hint. A content action's hint can depend on the moment (its conditions are content).
const labelText = (l: Label) => (typeof l === 'string' ? l : menu(l).l);
const labelOf = (a: Pick<Action, 'l'>) => labelText(a.l);
// A job's hint ends with how hard the police chase that sort of thing, when it's little or a lot (sim/jobs.ts jobRisk),
// and how practised you are at that sort of crime (skillStage).
// How practice reads on a job's hint, stage by stage (stage 0: never done it; sim/jobs.ts skillStage).
// Practice counts by sort of crime, not by job (lifting a top-up card is shoplifting), so the words say so: "You've
// done this before" was shown on jobs never done, after other jobs of the same sort.
const SKILL_SAY = [
  "You've never done this sort of job",
  "You've done this sort of job before",
  'You know how this sort of job goes',
  "You're good at this sort of job",
  'You could do this sort of job in your sleep'
];
const RISK = { low: 'Small enough that nobody chases it hard', high: 'The police take this sort of thing seriously' };
// A job's price range, as the job would pay it now: the hint's "£15–40" scaled by the same multiplier the pay uses.
const priced = (h: string | undefined, m: number) =>
  h && m !== 1 ? h.replace(/£(\d+)[–-](\d+)/, (_, lo, hi) => `£${Math.round(lo * m)}–${Math.round(hi * m)}`) : h;
function hintOf(a: Pick<Action, 'l' | 'h' | 'hint' | 'risk' | 'skill' | 'pay'>, S: GameState): string | undefined {
  const h0 = typeof a.l === 'string' ? undefined : menu(a.l).h,
    h = priced(h0 != null ? h0 : typeof a.hint === 'function' ? a.hint(S) : a.h, a.pay ? a.pay(S) : 1),
    say = [h, a.risk && RISK[a.risk], a.skill && SKILL_SAY[skillStage(S, a.skill)]].filter(Boolean);
  return say.length ? say.join('. ') : h;
}

// What a crew member is up to, in words.
function doingText(d: Doing): string {
  switch (d.k) {
    case 'custody':
      return `in custody until ${dateShort(d.until)}`;
    case 'lyingLow':
      return `lying low until ${dateShort(d.until)}`;
    case 'corner':
      return `working the ${CORNERS[d.corner]}`;
    case 'racket':
      return `running the ${RACKETS[d.racket].n}`;
    case 'did': {
      const job =
        typeof d.what === 'string' ? d.what.replace(/^★ /, '') : d.what.k === 'tip' ? d.what.l : labelText(d.what);
      return `${job.charAt(0).toLowerCase() + job.slice(1)} at ${LOCS[d.at].n} today`;
    }
    case 'busy':
      return 'done a job today';
    case 'free':
      return 'free';
  }
}
// A person's role, as the page heads it: content's words, or what the rules recorded.
// A role that names someone who's gone says so ("Kai: runs packages for Dex" after Dex was run out of Kilnfield).
const roleText = (id: NpcId, r?: Words, gone?: (o: NpcId) => boolean) => {
  if (r) return words(r);
  const after = ROLE_AFTER[id];
  return after && gone && gone(after[0]) ? after[1] : NPCS[id].role;
};

export { MENU, labelOf, labelText, hintOf, doingText, roleText };
