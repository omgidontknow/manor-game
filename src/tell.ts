// The telling layer: the words for each fact, worked out when the line is shown. Pure: it reads the fact and the
// content tables, never the game. The rules never import this file (tests/facts.js checks).
import { NPCS } from './content/people.ts';
import { LOCS } from './content/places.ts';
import { COPHE, CORNERS } from './content/world.ts';
import { RACKETS } from './content/rackets.ts';
import { BUYERS } from './content/boroughs.ts';
import { short } from './state.ts';
import { dateShort, daysAgo, money } from './words.ts';
import type { Buyers, Happened, Glut } from './happened.ts';
import type { LogLine, NpcId } from './types.ts';

type Tellers = { [K in Happened['k']]: (f: Extract<Happened, { k: K }>) => string };

const q = (who: NpcId, said: string) => `${short(who)}: “${said}”`;
const items = (n: number, item: string | null) => (n === 1 && item ? item : n + ' item' + (n > 1 ? 's' : ''));
const GLUT: Record<string, string> = {
  phone: " “More phones? I can't shift them fast enough.”",
  goods: " “I've got a back room full of this stuff already.”"
};
const glut = (g: Glut) => (g ? GLUT[g] : '');
const names = (ids: NpcId[]) =>
  ids.length < 2
    ? ids.map(short).join('')
    : ids.slice(0, -1).map(short).join(', ') + ' and ' + short(ids[ids.length - 1]);
const either = (ns: string[]) => (ns.length > 1 ? ns.slice(0, -1).join(', ') + ' or ' + ns.at(-1) : ns[0]);
const whereToSell = (b: Buyers, worth: number, noBuyer: string | null) => {
  if (!b.full.length && !b.less.length) return noBuyer || `Worth about ${money(worth)}`;
  const full = b.full.map(short),
    less = b.less.map(short);
  return `${either(full.length ? full : less)} should pay about ${money(worth)}${full.length && less.length ? ` (${less.join(' or ')} a bit less)` : ''}`;
};
const first = (t: string) => (t.match(/^[^.!?]*[.!?]/) || [t])[0];
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);

const TELL: Tellers = {
  line: f => f.t,
  all: f => f.parts.map(tell).join(' '),
  copWrites: f => `${NPCS[f.who].n} looks up, then back down at the file. They wrote something.`,
  rayNobody: () => "Lee steps in front of you. “Ray doesn't see nobodies.”",
  kostasBlank: () => 'Kostas serves you chips and looks straight through you.',
  reidTalk: f => `PC Reid: “${f.said}” She's memorising your face.`,
  talk: f => q(f.who, f.said),
  bung: f => `You slipped ${short(f.who)} £20. ${q(f.who, f.said)}${f.again ? " They're starting to expect it." : ''}`,
  helped: f => `${f.did}. ${q(f.who, f.said)}`,
  noTell: f => q(f.who, 'Why would I tell you anything?'),
  jazSully: () => "Jaz: “Sully's been talking to PC Reid about you. I'm sorry, mate.”",
  policeKnow: f => q(f.who, `Word is the police know this: ${f.knows.toLowerCase()}.`),
  intel: f => q(f.who, f.said),
  jazNo: () => 'Jaz: “After what you did to Kai? No chance.”',
  recruit: f => (f.yes ? `${short(f.who)} is in. “${f.said}” You can send them on jobs now.` : q(f.who, f.said)),
  hitBack: f => `${short(f.who)} hit back. You're hurt and lose your next action.`,
  backsDown: f => `${short(f.who)} backs down. “${f.said}” They won't forget it.`,
  kai: () =>
    'You gave Kai £20 and told him to stay off the corners. He looked at you like nobody had said that before.',
  pike: f =>
    f.knows
      ? `Pike pockets the money. “They've got this on you: ${f.knows.toLowerCase()}.”`
      : 'Pike pockets the money. “Nothing on you. Yet. Come back next week.”',
  barlowGate: () => "Barlow pockets it without looking down. “Gate's open to you this week. I never saw you.”",
  dunn: f =>
    f.knows
      ? `Dunn, quietly: “They've got this on you: ${f.knows.toLowerCase()}.”`
      : 'Dunn shrugs. “Nothing on you up at Central. Yet.”',
  askAround: f => `${f.lead}${f.knows.toLowerCase()}.”`,
  gazetteKnows: f =>
    `A Gazette story about a police operation in Kilnfield. Reading between the lines, they know: ${f.knows.toLowerCase()}.`,
  gossip: f => `${f.who}: “${f.said}”`,
  news: f => {
    const when = f.d === f.day ? 'today' : daysAgo(f.day, f.d);
    return f.by === f.teller || f.by === 'The estate'
      ? `${f.teller}: “${f.said}” That was ${when}.`
      : `${f.teller}: “${f.by} was saying ${when}: ${f.said}”`;
  },
  tip: f => q(f.who, f.said),
  onCorner: f => `${short(f.who)} is working the ${CORNERS[f.corner]} from tonight.`,
  offCorner: f => `${short(f.who)} is off the ${CORNERS[f.corner]}.`,
  tookCorner: f => `You took the ${CORNERS[f.corner]}. The Arches will want it back.`,
  onRacket: f => `${short(f.who)} is running the ${RACKETS[f.racket].n} for ${f.firm} from tonight.`,
  offRacket: f => `${short(f.who)} is off the ${RACKETS[f.racket].n}.`,
  refused: f => q(f.who, f.said),
  takesRacket: f => `${short(f.who)} takes the ${RACKETS[f.racket].n} on for ${f.firm}.`,
  racketBack: f => `${short(f.who)} hands the ${RACKETS[f.racket].n} back without a word.`,
  cornersTake: f => `Your corners brought in ${money(f.cash)} overnight.`,
  estateCut: f =>
    `The estate's cut came in: ${money(f.cash)}${f.supply ? `, less ${money(f.supply)} to stock your corners` : ''}.`,
  role: f =>
    `${short(f.who)} is your ${f.role} now.${f.was ? ` ${short(f.was)} heard about it before you could tell them.` : ''}`,
  garageEmpty: () => "The garage is empty. Nobody's waiting for you.",
  checkIn: f =>
    `${short(f.who)}: “${f.said}${f.sour ? ` ${short(f.sour)}'s in a mood with you.` : ''}${f.noMoney ? " And nobody's minding the money." : ''}”`,
  coupFailed: f =>
    `It went wrong. ${f.against.length ? names(f.against) : short(f.boss)} held the garage, and you took a beating getting out. You've lost your corners and the Arches want you finished.`,
  rentShort: f => `You were ${money(f.cash)} short on tonight's rent. It's been added to what you owe the landlord.`,
  debtPaid: f => `Paid ${money(f.cash)} off what you owe the landlord.`,
  landlordPaid: f =>
    f.key
      ? `Paid the landlord ${money(f.cash)}. You got a new key without a word.`
      : `Paid the landlord ${money(f.cash)}.${f.owe ? ` You still owe ${money(f.owe)}.` : ' All square.'}`,
  hostel: f => `You paid ${money(f.cash)} for a bunk at the hostel tonight. A locker, a curfew, and a bed.`,
  stashed: f =>
    `Left ${f.n} thing${f.n === 1 ? '' : 's'} at home.${f.left ? ` No room for the other ${f.left}. You're still carrying ${f.left === 1 ? 'it' : 'them'}.` : ''}`,
  moved: f =>
    `You moved into ${f.into}. ${money(f.cash)} up front. ${f.brought ? 'You brought your things with you. ' : ''}The police will have to find you all over again.`,
  paidFor: f =>
    `Paid ${short(f.who)} ${money(f.cash)} for ${f.what}.${f.forBernie ? ' Bernie should pay well for them.' : ''}`,
  phoneLine: f =>
    `Paid ${short(f.who)} ${money(f.cash)} for the phone, ${f.line} regular customers and ${f.supply} deals. It'll ring tonight: every night you've got deals, they'll buy some.`,
  staked: f => `Gave ${short(f.who)} ${money(f.cash)}. Now you wait.`,
  cardsWon: f =>
    `You walked out of the back room ${money(f.cash)} up. A couple of the players noted your face, approvingly.`,
  cardsLost: () => 'Lost the lot. Ricky reckons the dealer was marking the cards.',
  bernieTook: f =>
    `Bernie took ${items(f.n, f.item)} for ${money(f.cash)}.${f.n > 1 ? ' He knocked a bit off for taking the lot.' : ''}${glut(f.glut)}${f.car ? " He wouldn't go near the car." : ''}`,
  bernieOne: f => `Bernie gave you ${money(f.cash)} for ${f.item}.${glut(f.glut)}`,
  fergal: f =>
    `Fergal weighed ${f.n === 1 && f.item ? f.item : 'it all'} and paid ${money(f.cash)}. “Same again whenever.”`,
  exchange: f => `The man at the Exchange counted out ${money(f.cash)} for ${items(f.n, f.item)} without looking up.`,
  buyer: f => {
    const b = BUYERS[f.buyer];
    return (
      (f.n === 1 && f.item
        ? b.line.replace(/\{n\} \w+\{s\}/, f.item)
        : b.line.replace('{n}', String(f.n)).replace('{s}', f.n > 1 ? 's' : '')
      ).replace('{cash}', money(f.cash)) + (f.left ? ` ${b.leaves}` : '')
    );
  },
  // "Got a phone. Bernie took it for £48."
  withGot: f => {
    const sale = f.it ? tell(f.sale).replace(f.it, 'it') : tell(f.sale);
    return f.got.map(l => first(lineText(l))).join(' ') + ' ' + sale;
  },
  order: f => `Bernie wants a ${f.item} from ${LOCS[f.at].n}. He'll pay ${money(f.pay)}.`,
  orderPaid: f =>
    `Bernie paid ${money(f.pay)} for the ${f.item}.${f.by ? ` ${short(f.by)} took a cut for getting it: you keep ${money(f.keep)}.` : ''}`,
  barlowBlind: () => 'Sgt Barlow looks straight through you. Money well spent.',
  searched: f =>
    `On your way into ${LOCS[f.at].n}, ${NPCS[f.cop].n} stopped and searched you. ${cap(COPHE[f.cop] || 'they')} took the ${f.what} you were carrying, and the job's off. ${f.fake ? "Your fake ID held: the name on the file isn't yours." : 'Your details are on file now.'}`,
  searchedClean: f =>
    `On your way into ${LOCS[f.at].n}, ${NPCS[f.cop].n} stopped and searched you. Nothing on you, so ${COPHE[f.cop] || 'they'} let you go after a good look at your face. The job's off: too many eyes on you here today.`,
  crewLifted: f =>
    `${short(f.who)} got lifted by the police at ${LOCS[f.at].n}. They'll be out of action for three days.`,
  dealt: f =>
    `${f.by ? short(f.by) + ' sold' : 'Sold'} ${f.n} deal${f.n > 1 ? 's' : ''} on the estate for ${money(f.cash)}${f.by ? ' after their cut' : ''}.${f.wary}`,
  deliver: f =>
    `Got the ${f.item.toLowerCase()}. ${short(f.to)} pays ${money(f.pay)} if you get ${f.item.endsWith('s') ? 'them' : 'it'} to him by ${dateShort(f.by)}.${f.wary}`,
  crewRun: f => `${short(f.by)} did the run. You get ${money(f.cash)} after their cut.${f.wary}`,
  gotGoods: f =>
    `${f.by ? short(f.by) + ' got' : 'Got'} ${f.item}. ${whereToSell(f.buyers, f.worth, f.noBuyer)}${f.by ? ' after their cut' : ''}.${f.wary}`,
  emptyHanded: f => `${short(f.by)} came back empty-handed.${f.wary}`,
  job: f => f.t + f.wary,
  vanBuy: f =>
    `Kostas took you round the back. ${money(f.cash)} for ${f.deals} deals straight off Ray's van. “You didn't get these here.”`,
  vanHit: f =>
    `You had the back of the van open before the driver finished his cigarette. ${f.deals} deals of Ray's gear.`,
  vanCaught: () => 'The driver came back early with a mate. You walked off before it turned into anything.',
  webbVan: () => 'Webb wrote it all down without looking up. “Thursdays. Good.” He crossed something out on your file.',
  connieVan: f => `Connie listened, then counted out ${money(f.cash)}. “Thursdays. Mick, write that down.”`,
  tipHeard: f => f.parts.map(lineText).join(' '),
  tipDone: f =>
    `★ ${short(f.who)}'s tip, ${f.what.charAt(0).toLowerCase() + f.what.slice(1)}: ${f.parts.map(lineText).join(' ')}`
};

const tell = (f: Happened): string => (TELL[f.k] as (f: Happened) => string)(f);

// A log line's words: its fact told, with any live voice in place of what the person said.
function lineText(l: Pick<LogLine, 'f' | 't' | 'vq'>): string {
  const t = l.f ? tell(l.f) : l.t || '';
  if (!l.vq) return t;
  const m = t.match(/“([^”]*)”/);
  return m ? t.replace(m[0], `“${l.vq.t}”`) : `${t} ${short(l.vq.who)}: “${l.vq.t}”`;
}
// The words a person said in a line, if any: what a live voice would replace.
const saidIn = (l: Pick<LogLine, 'f' | 't' | 'vq'>) => {
  const m = lineText(l).match(/“([^”]*)”/);
  return m ? m[1] : null;
};

export { TELL, tell, lineText, saidIn };
