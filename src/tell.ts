// The telling layer: the words for each fact, worked out when the line is shown. Pure: it reads the fact and the
// content tables, never the game. The rules never import this file (tests/facts.js checks).
import { NPCS } from './content/people.ts';
import { LOCS } from './content/places.ts';
import { COPHE, CORNERS, FIRMS } from './content/world.ts';
import { RACKETS } from './content/rackets.ts';
import { BUYERS } from './content/boroughs.ts';
import { short, pro } from './state.ts';
import { dateShort, daysAgo, money, theItem, weekdayOf } from './words.ts';
import type { Buyers, Happened, Glut, Item } from './happened.ts';
import type { Arrest, BossId, LogLine, NpcId, PlaceId, Words } from './types.ts';

type Tellers = { [K in Happened['k']]: (f: Extract<Happened, { k: K }>) => string };

const q = (who: NpcId, said: string) => `${short(who)}: “${said}”`;
const items = (n: number, item: Item | null) => (n === 1 && item ? theItem(item) : n + ' item' + (n > 1 ? 's' : ''));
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
const bossName = (b: BossId) => (b === 'you' ? 'you' : short(b));
// What a new corner's line tells you to do next.
const howTo = (crew: boolean) =>
  crew
    ? 'Put one of your crew on it (from their person card) and it sells for you every night.'
    : "It earns nothing until someone works it: you'll need crew. Jaz, Ricky, Nadia and Sully might be persuaded.";
const carried = (k: number, d: number) =>
  [k ? `${k} item${k > 1 ? 's' : ''}` : '', d ? `${d} deal${d > 1 ? 's' : ''}` : ''].filter(Boolean).join(' and ');
const NUM = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];
const first = (t: string) => (t.match(/^[^.!?]*[.!?]/) || [t])[0];
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
// What the police know, said mid-sentence: lower-case its first word, unless that word is someone's name or a title
// or initials ("DS Webb", "PC Reid", "CCTV": it used to give "dS Webb").
// (It used to lower-case the lot, so "Jaz Okafor" and "the High Street" came out as "jaz okafor", "the high street".)
const keepsCapital = (w: string) =>
  /^[A-Z]{2,}\b/.test(w) ||
  (Object.keys(NPCS) as NpcId[]).some(id => w === short(id) || w === NPCS[id].n.split(' ')[0]);
const known = (k: Words) => {
  const t = words(k);
  return (typeof k !== 'string' && (k.k === 'grassFact' || k.k === 'namedFact')) || keepsCapital(t.split(/[\s,.']/)[0])
    ? t
    : t.charAt(0).toLowerCase() + t.slice(1);
};

const TELL: Tellers = {
  line: f => f.t,
  all: f => f.parts.map(tell).join(' '),
  copWrites: f => `${NPCS[f.who].n} looks up, then back down at the file. They wrote something.`,
  rayNobody: () => "Lee steps in front of you. “Ray doesn't see nobodies.”",
  kostasBlank: () =>
    "Kostas looks straight through you and goes back to the fryer. He doesn't talk to people he doesn't know.",
  reidTalk: f => `PC Reid: “${f.said}” She's memorising your face.`,
  talk: f => q(f.who, f.said),
  bung: f => `You slipped ${short(f.who)} £20. ${q(f.who, f.said)}${f.again ? " They're starting to expect it." : ''}`,
  // not the action's own label again ("Help Jaz shift his mum's furniture." under the button that said so)
  helped: f => `You helped ${short(f.who)} out. ${q(f.who, f.said)}`,
  noTell: f => q(f.who, 'Why would I tell you anything?'),
  jazSully: () => "Jaz: “Sully's been talking to PC Reid about you. I'm sorry, mate.”",
  policeKnow: f =>
    q(f.who, `Word is the police know this: ${known(f.knows)}.${f.since ? ` They've had it ${f.since}.` : ''}`),
  intel: f => q(f.who, f.said),
  jazNo: () => 'Jaz: “After what you did to Kai? No chance.”',
  recruit: f => (f.yes ? `${short(f.who)} is in. “${f.said}” You can send them on jobs now.` : q(f.who, f.said)),
  hitBack: f => `${short(f.who)} hit back. You're hurt and lose your next action.`,
  backsDown: f => `${short(f.who)} backs down. “${f.said}” They won't forget it.`,
  kai: () =>
    'You gave Kai £20 and told him to stay off the corners. He looked at you like nobody had said that before.',
  pike: f =>
    f.knows
      ? `Pike pockets the money. “They've got this on you: ${known(f.knows)}.”`
      : 'Pike pockets the money. “Nothing on you. Yet. Come back next week.”',
  barlowGate: () => "Barlow pockets it without looking down. “Gate's open to you this week. I never saw you.”",
  dunn: f =>
    f.knows
      ? `Dunn, quietly: “They've got this on you: ${known(f.knows)}.”`
      : 'Dunn shrugs. “Nothing on you up at Central. Yet.”',
  askAround: f => `${f.lead}${known(f.knows)}.”`,
  gazetteKnows: f =>
    `A Gazette story about a police operation in Kilnfield. Reading between the lines, they know: ${known(f.knows)}.`,
  warnKnows: f =>
    `Watch yourself. Word is the police know this: ${known(f.knows)}.${f.since ? ` They've had it ${f.since}.` : ''}`,
  askedAboutLook: f => `PC Reid was asking me about someone in a ${f.look}. That's not you, is it?`,
  lockupDue: f =>
    `Lock-up rent's up today. ${f.held ? `Pay me again by ${dateShort(f.by)} or I clear it out.` : 'Pay again when you want it back.'}`,
  lockupLast: () => "Last chance on the lock-up. I clear it tomorrow night if you haven't paid.",
  askAroundOld: () => "Nobody's heard anything you haven't already. What the police have on you, you know.",
  pikeKnows: f => `Heard Pike talking. They know this: ${known(f.knows)}.`,
  crawling: f => `${LOCS[f.at].n}'s crawling with police. Someone's been taking the mick there.`,
  // not "was asking after you": it came the night you'd first met them
  askingAfter: f => `${short(f.who)} wants a word. Find ${pro(f.who).them} at ${LOCS[f.at].n}.`,
  grassFact: f => `${NPCS[f.who].n} has been talking to the police about you`,
  namedFact: f => `${NPCS[f.who].n} named you in a police interview`,
  crewTired: f => `“That's ${f.days} days straight. I need a day off, yeah? Give me one and I'm all yours.”`,
  crewHot: () => '“I think the police are onto me. I should keep my head down for a bit.”',
  crewLow: f => `${short(f.who)} takes the money and stays out of sight until ${dateShort(f.until)}.`,
  bentFact: f => `${NPCS[f.who].n} told Professional Standards you paid him`,
  offeredFact: f => `You offered ${NPCS[f.who].n} a bribe`,
  bentBurned: f =>
    `Word comes that ${NPCS[f.who].n} has been suspended. Professional Standards had been watching him, and he's told them everything, you included.`,
  honestNo: f =>
    `${NPCS[f.who].n} looks at the money, then at you. “I'll pretend I didn't hear that. It's going in my notebook, though.”`,
  bentDid: f =>
    f.ask === 'lose'
      ? `${NPCS[f.who].n} takes the envelope. The newest thing on your file goes missing.`
      : f.ask === 'weaken'
        ? `${NPCS[f.who].n} takes the envelope. Statements go astray; exhibits get mislabelled. The case against you looks thinner.`
        : `${NPCS[f.who].n} takes the envelope without a word. Word comes back that your file's been closed: insufficient evidence.`,
  patternFact: f =>
    `Police have linked ${f.n} ${f.noun} at ${LOCS[f.at].n}${f.since ? ` since ${dateShort(f.since)}` : ''}`,
  cornerTaken: f => `They've taken back the ${CORNERS[f.corner]}.`,
  muscleWith: f => `${short(f.who)} was with you. Mick came off worse.`,
  cornerRented: f =>
    `${bossName(f.boss)} thinks about it. “The ${CORNERS[f.corner]}. £100 a week. Don't make me regret it.” ${howTo(f.crew)}`,
  madeLt: f =>
    `${bossName(f.boss)} nods once. “Good.”${f.corner ? ` The ${CORNERS[f.corner]} is yours to run. ${howTo(f.crew)}` : ''}${f.ray ? " When Ray goes, whenever that is, it's you he'll name." : " Being this close to the top, you can see exactly how it's held."}`,
  plotterBacksDown: f => `${short(f.who)} backs down in front of the whole garage. Nobody's talking now.`,
  plotterWalks: f => `${short(f.who)} walks out. They'll turn up somewhere. Probably with Connie.`,
  plotterBought: f => `${short(f.who)} takes the envelope and stops talking. For now.`,
  riseRefused: f =>
    f.walked
      ? `${short(f.who)} laughs. “Then find someone else.” They've walked.`
      : `${short(f.who)} says nothing. Which says plenty.`,
  runsOwn: f => `Runs ${f.firm} for you`,
  webbComing: () =>
    "Webb was round asking where you're sleeping these days. They're coming for you. Tomorrow, I reckon.",
  groupView: f => {
    const C = f.group;
    return {
      'Afraid of you': `${C} are scared of you. Nobody says it, but they are.`,
      'With you': `${C} have got your back. Mostly.`,
      'Warm to you': `${C} reckon you're alright.`,
      'Respect you': `${C} don't like you, but they respect you.`,
      'Undecided about you': `${C} haven't made their minds up about you.`,
      'Wary of you': `${C} are wary of you. Watch yourself.`,
      'Against you': `${C} are turning against you. I'd keep your head down.`
    }[f.view]!;
  },
  copKnowsYou: f =>
    f.hard
      ? `${NPCS[f.cop].n} has got it in for you. Stay out of ${COPHE[f.cop] === 'she' ? 'her' : 'his'} way.`
      : `${NPCS[f.cop].n} knows your face now. Asked me who you run with.`,
  leftBehind: f =>
    `With nowhere to keep it, you left ${f.n === 1 && f.item ? 'the ' + f.item.toLowerCase() : f.n + ' things'} behind.`,
  sofaNights: f => `That's ${NUM[f.n] || f.n} nights. I've got my own stuff going on. Sort yourself out.`,
  roughStop: f =>
    `Two officers woke you at five and turned out your pockets. They took ${f.n === 1 ? 'what you had' : 'all ' + f.n + ' things you were carrying'}.`,
  evicted: f => `You're out. ${f.lost ? "Whatever you left, I've binned. " : ''}Don't come back.`,
  raidFact: f => `Police raided your home and found ${f.n} thing${f.n === 1 ? '' : 's'} that weren't yours to have`,
  raided: f =>
    `Police kicked your door in at six this morning. They carried out ${f.n} thing${f.n === 1 ? '' : 's'} in bags.`,
  evictNotice: f => `I've had the police through my door because of you. You've got ${f.days} days to get out.`,
  unpaid: f => `Where's my ${money(f.cash)}? I don't work for free.`,
  landed: f => `It landed. ${money(f.cash)}, like I said.`,
  phoneRang: f =>
    `The dealer's phone rang. You sold ${f.n} deal${f.n > 1 ? 's' : ''} for ${money(f.cash)}.${f.grew ? " A new number, too: word's getting round." : ''}${f.out ? " That's you out." : ''}`,
  phoneDry: f =>
    f.gone
      ? "The dealer's phone has gone quiet. Those customers buy elsewhere now."
      : "The dealer's phone kept ringing. You had nothing to sell, and one customer won't call again.",
  phoneSeized: () =>
    "When they arrested you, the police kept the dealer's phone. Its customers will buy elsewhere now.",
  gossip: f => `${f.who}: “${f.said}”`,
  nothingNew: () => "Nobody had anything you hadn't heard already.",
  news: f => {
    const when = f.d === f.day ? 'today' : daysAgo(f.day, f.d);
    return f.by === f.teller || f.by === 'The estate'
      ? `${f.teller}: “${words(f.said)}” That was ${when}.`
      : `${f.teller}: “${f.by} was saying ${when}: ${words(f.said)}”`;
  },
  retold: f => {
    const when = daysAgo(f.day, f.d),
      or = f.hearsay ? ' Or so I heard.' : '';
    return f.by === f.teller || f.by === 'The estate'
      ? `Did you hear, ${when}? ${words(f.said)}${or}`
      : `Did you hear what ${f.by} was saying, ${when}? “${words(f.said)}”${or}`;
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
    f.buy
      ? `Paid ${short(f.who)} ${money(f.cash)} for ${f.buy.n} ${f.buy.item.toLowerCase()}${f.buy.n > 1 ? 's' : ''}. Bernie should pay well for them.`
      : `Paid ${short(f.who)} ${money(f.cash)} for ${f.supply ? `${f.supply} deals` : 'a share'}.`,
  // only the advice that applies: a look to change if they hold a description (named, so you can act on it), a
  // solicitor if you haven't one
  caseClosing: f =>
    "Webb's nearly got enough on you. Keep your head down for a bit" +
    (f.look ? `, change your look (they've got "${f.look.charAt(0).toLowerCase() + f.look.slice(1)}")` : '') +
    (f.sol ? ', get a solicitor if you can,' : '') +
    " and don't keep anything at the flat.",
  credit: f =>
    (f.last
      ? "Your phone's got one more day of credit."
      : // said on the last night the phone works, so tonight's texts still come: it's from tomorrow that they stop
        f.crew
        ? "That's the last of your phone's credit. From tomorrow you can't call your crew until you top it up."
        : "That's the last of your phone's credit. From tomorrow nobody can text you until you top it up.") +
    ` Credit's ${money(f.price)} a week on the High Street.`,
  phoneLine: f =>
    `Paid ${short(f.who)} ${money(f.cash)} for the phone, ${f.line} regular customers and ${f.supply} deals. It'll ring tonight: every night you've got deals, they'll buy some.${f.handset ? " It's yours to use too, with a week's credit on it." : ''}`,
  staked: f => `Gave ${short(f.who)} ${money(f.cash)}. Now you wait.`,
  cardsWon: f =>
    `You walked out of the back room ${money(f.cash)} up. A couple of the players noted your face, approvingly.`,
  cardsLost: () => 'Lost the lot. Ricky reckons the dealer was marking the cards.',
  bernieTook: f =>
    `Bernie took ${items(f.n, f.item)} for ${money(f.cash)}.${f.n > 1 ? ' He knocked a bit off for taking the lot.' : ''}${glut(f.glut)}${f.car ? " He wouldn't go near the car." : ''}`,
  bernieOne: f => `Bernie gave you ${money(f.cash)} for ${theItem(f.item)}.${glut(f.glut)}`,
  fergal: f =>
    `Fergal weighed ${f.n === 1 && f.item ? theItem(f.item) : 'it all'} and paid ${money(f.cash)}. “Same again whenever.”`,
  exchange: f => `The man at the Exchange counted out ${money(f.cash)} for ${items(f.n, f.item)} without looking up.`,
  buyer: f => {
    const b = BUYERS[f.buyer];
    return (
      (f.n === 1 && f.item
        ? b.line.replace(/\{n\} \w+\{s\}/, theItem(f.item))
        : b.line.replace('{n}', String(f.n)).replace('{s}', f.n > 1 ? 's' : '')
      ).replace('{cash}', money(f.cash)) + (f.left ? ` ${b.leaves}` : '')
    );
  },
  // "Got a phone. Bernie took it for £48."
  withGot: f => {
    const sale = f.it ? tell(f.sale).replace(theItem(f.it), 'it') : tell(f.sale);
    return f.got.map(l => first(lineText(l))).join(' ') + ' ' + sale;
  },
  order: f =>
    `Bernie wants a ${f.item} from ${LOCS[f.at].n}. He'll pay ${money(f.pay)}${f.until ? `, if you get it by ${dateShort(f.until)}` : ''}.`,
  orderLapsed: f => `My buyer's found his ${f.item} somewhere else. Come and see me when you want another.`,
  orderPaid: f =>
    `Bernie paid ${money(f.pay)} for the ${f.item}.${f.by ? ` ${short(f.by)} took a cut for getting it: you keep ${money(f.keep)}.` : ''}`,
  barlowBlind: () => 'Sgt Barlow looks straight through you. Money well spent.',
  searched: f =>
    `${where(f)}, ${NPCS[f.cop].n} stopped and searched you. ${cap(COPHE[f.cop] || 'they')} took the ${carried(f.what.items, f.what.deals)} you were carrying, and the job's off. ${f.fake ? "Your fake ID held: the name on the file isn't yours." : f.filed ? 'They already had your details on file.' : 'Your details are on file now.'}`,
  searchedClean: f =>
    `${where(f)}, ${NPCS[f.cop].n} stopped and searched you. Nothing on you, so ${COPHE[f.cop] || 'they'} let you go after a good look at your face. The job's off.`,
  crewLifted: f =>
    `${short(f.who)} got lifted by the police at ${LOCS[f.at].n}. They'll be out of action for three days.`,
  dealt: f =>
    `${f.by ? short(f.by) + ' sold' : 'Sold'} ${f.n} deal${f.n > 1 ? 's' : ''} on the estate for ${money(f.cash)}${f.by ? ' after their cut' : ''}.${f.wary}`,
  deliver: f =>
    `Got the ${f.item.toLowerCase()}. ${short(f.to)} pays ${money(f.pay)} if you get ${f.item.endsWith('s') ? 'them' : 'it'} to him by ${dateShort(f.by)}.${f.wary}`,
  crewRun: f => `${short(f.by)} did the run. You get ${money(f.cash)} after their cut.${f.wary}`,
  gotGoods: f =>
    `${f.by ? short(f.by) + ' got' : 'Got'} ${f.item.k === 'phone' ? 'a phone' : f.item.n.toLowerCase()}. ${whereToSell(f.buyers, f.worth, f.noBuyer)}${f.by ? ' after their cut' : ''}.${f.wary}`,
  emptyHanded: f => `${short(f.by)} came back empty-handed.${f.wary}`,
  job: f => words(f.t) + f.wary,
  tipWon: f => `It came off. ${money(f.cash)}.`,
  rkNothing: f => `Nothing to sell on the ${RACKETS[f.racket].n}.`,
  rkNoMoney: f => `No money for the ${RACKETS[f.racket].n} this week.`,
  rkSupply: f => `The ${RACKETS[f.racket].n} brought back ${f.deals} deals.`,
  rkLifted: f => `${short(f.who)} was lifted working the ${RACKETS[f.racket].n}. Out for three days.`,
  rkWeek: f => `Your rackets made you ${money(f.cash)} this week.`,
  ownUnrun: f => `With ${short(f.who)} gone, ${f.firm} has nobody running it. It's yours to run again.`,
  managerWarns: f =>
    f.first
      ? `Word is ${short(f.who)} has been running ${f.firm} like it's his own.`
      : `${short(f.who)} has stopped picking up when you ring.`,
  ownTaken: f => `${short(f.who)} has taken ${f.firm} for himself, rackets and all. It doesn't answer to you any more.`,
  founded: f =>
    `${cap(f.firm)} it is.${f.boss ? " You can't run this and the Arches both: one of them needs someone in charge." : " Put your crew on the rackets from the places they're run, or from their cards."}`,
  runsFor: f => `${short(f.who)} runs ${f.firm} for you now.`,
  ownPromise: f =>
    f.ok
      ? `${short(f.who)} takes your word. For now.`
      : `${short(f.who)} doesn't think enough of you to take your word. The Arches will come for you.`,
  archesBoss: f => `${short(f.who)} runs the Arches now.`,
  walkedFrom: f => `${short(f.who)} won't work for ${short(f.next)} and has walked away.`,
  staysOn: f => `${short(f.who)} stays on, for now. Watch that space.`,
  backedPaid: f => `${short(f.who)} hasn't forgotten who backed them. The North Tower corner is yours.`,
  noTime: f => `${short(f.who)} has no time for you. Expect trouble from the Arches.`,
  cornerLifted: f => `${short(f.who)} got lifted on the ${CORNERS[f.corner]}.`,
  cornerRent: f => `${money(f.cash)} went to the Arches for the ${CORNERS[f.corner]}. Next due ${dateShort(f.due)}.`,
  cornerLost: f => `You couldn't find ${money(f.cash)} for the ${CORNERS[f.corner]}. The Arches have taken it back.`,
  archesWork: f =>
    `${f.vouch ? `${short(f.vouch)} says you're alright. ` : f.quiet ? "You've been about and you keep your mouth shut. " : ''}If you want work, come to the Arches. Packages to the estate, fifty a run. Don't open them.`,
  archesLonger: f =>
    `${f.runs} runs and not one went missing. ${short(f.boss)}'s noticed. There's a longer one if you want it, from the Arches over to Saltwharf. Ninety quid.`,
  wontWork: f => `${short(f.who)} won't work for you and has walked.`,
  hasGone: f => `${short(f.who)} has gone.`,
  alreadyRun: f => `You already run ${f.firm}. Someone has to run the Arches for you.`,
  plotBeaten: f =>
    `${f.mine.length ? names(f.mine) + ' stood' : 'You stood'} with you. ${short(f.who)} is out of Kilnfield by nightfall.`,
  plotLost: f =>
    `It's over. ${short(f.who)} runs the Arches now, and you're back on the street with a black eye. ${f.theirs.length ? names(f.theirs) + ' went with them.' : ''}`,
  succeeded: f =>
    [
      words(f.why),
      f.next ? `${short(f.next)} runs ${FIRMS[f.firm].n} now.` : `Nobody is left to run ${FIRMS[f.firm].n}.`
    ]
      .filter(Boolean)
      .join(' '),
  bossArrested: f => `${short(f.who)} was arrested.`,
  tribute: f => `${short(f.who)} sent up ${money(f.cash)} from ${FIRMS[f.firm].n} this week.`,
  firmTurned: f => `${short(f.who)} doesn't send money any more. ${cap(FIRMS[f.firm].n)} don't answer to you now.`,
  firmWatched: f =>
    `Police have been sitting outside ${LOCS[FIRMS[f.firm].base].n}. ${short(f.who)} should be careful.`,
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
// Words as written, or a happening told.
const words = (t: Words): string => (typeof t === 'string' ? t : tell(t));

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

// An arrest, as the night report tells it: where they found you, what they took, what Webb put to you, what it costs you.
// Where a search happened: on the way in, or where you'd already been all day.
const where = (f: { at: PlaceId; there?: boolean }) =>
  f.there ? `At ${LOCS[f.at].n}` : `On your way into ${LOCS[f.at].n}`;
const n_ = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;
const FOUND: Record<NonNullable<Arrest['from']>, string> = {
  home: 'DS Webb knocked at 5am.',
  sofa: "DS Webb knocked at Jaz's door at 5am.",
  hostel: 'DS Webb came to the hostel at 5am.',
  rough: 'Police picked you up in the stairwell at 5am.'
};
function taken(a: Arrest) {
  const what = [a.seized ? `${money(a.seized)} in cash` : ''];
  if (a.goods != null) what.push(a.goods ? n_(a.goods, 'item') : '', a.deals ? n_(a.deals, 'deal') : '');
  else what.push(a.items ? n_(a.items, 'item') : ''); // an older save
  const w = what.filter(Boolean);
  return w.length ? w.slice(0, -1).join(', ') + (w.length > 1 ? ' and ' : '') + w[w.length - 1] : '';
}
function arrestText(a: Arrest): string[] {
  const t = taken(a),
    put = (a.put || []).map(words);
  return [
    `${a.morning ? FOUND[a.from || 'home'].replace('5am', `5am on ${weekdayOf(a.morning)}`) : FOUND[a.from || 'home']} You were held at Kilnfield station, interviewed and released under investigation.`,
    t ? `They seized ${t}.` : 'They found nothing on you to seize.',
    put.length ? `What Webb put to you: ${put.map(p => p.replace(/\.$/, '')).join('. ')}.` : '',
    a.flat ? `They searched the flat and took ${a.flat} thing${a.flat === 1 ? '' : 's'} you'd left there.` : '',
    a.addr ? 'They took your address.' : '',
    'DS Webb and PC Reid know your face now.',
    a.sol
      ? 'Your solicitor had you out by breakfast.'
      : a.lose === 2
        ? 'With the night on the street as well, you lose tomorrow morning and afternoon.'
        : 'You lose tomorrow morning.'
  ].filter(Boolean);
}
// The same, in a few words for History.
const arrestShort = (a: Arrest | true) => {
  const t = a === true ? '' : taken(a);
  return t ? `arrested; they seized ${t}` : 'arrested';
};
export { TELL, tell, words, lineText, saidIn, arrestText, arrestShort };
