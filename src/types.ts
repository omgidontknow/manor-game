// The shapes of the game's data: the saved state and the content tables.
// Taken from what the game actually stores (sampled across bot games) and what the content declares.
// Fields marked ? are added later in a game, by a migration, or only by some content.

// ---------- Ids ----------
// Plain strings for now. Step 2 narrows these to unions built from the content, so a mistyped id fails to compile.
import type { NPCS_BASE, NPCS_MORE } from './content/people.ts';
import type { BOROUGH_LOCS, BOROUGH_NPCS } from './content/boroughs.ts';
import type { LOCS_BASE, LOCS_MORE } from './content/places.ts';
import type { HOME_LOCS } from './content/homes.ts';
import type { MONEY_LOCS } from './content/money.ts';
import type { Happened } from './happened.ts';
import type { Label } from './offer.ts';
// Ids are the keys of the content tables, so a mistyped id fails to compile.
export type NpcId = keyof typeof NPCS_BASE | keyof typeof NPCS_MORE | keyof typeof BOROUGH_NPCS;
export type PlaceId =
  | keyof typeof LOCS_BASE
  | keyof typeof LOCS_MORE
  | keyof typeof BOROUGH_LOCS
  | keyof typeof HOME_LOCS
  | keyof typeof MONEY_LOCS;
// Firms and boroughs are short fixed lists, written out (deriving them from content/world.ts would be circular:
// a borough names its officer, and a person names their borough). Their tables are typed by these, so a borough
// or firm missing from either place fails to compile.
export type FirmId = 'arches' | 'novak' | 'quinlan';
export type BoroughId = 'kf' | 'salt' | 'ash' | 'harrow' | 'hollins';
// Who a racket is run for: one of the city's firms, or your own (S.own).
export type RacketFirm = FirmId | 'own';
// Who runs a firm: a person, or you.
export type BossId = NpcId | 'you';
// Who holds an estate corner: a person, you, or the Arches crew as a whole.
export type CornerHolder = BossId | 'arches';
// A person named in a story: an id, or a role filled in when the story runs.
export type StoryWho = BossId | '@boss' | '@riser' | '@plotter' | '@warner';
// A low and high value: a dice roll between them.
export type Range = [number, number];

// ---------- Content ----------

export interface Place {
  n: string; // name
  s?: string; // short name for the map
  x: number;
  y: number;
  b?: BoroughId;
  who?: string; // who you find there
  d: string; // description
  dYou?: string; // description once it's yours
  hidden?: number; // not on the map until revealed
  home?: number; // you can live here
  rv?: number; // how much a theft here is worth
  intro?: [string, string]; // who first mentions it, and what they say
}

export interface Npc {
  n: string; // full name
  sh?: string; // short name, if not the first name
  crowd: string; // estate, firm, trade, cool, posh, local, police
  role: string;
  loc: PlaceId;
  tr: string[]; // traits
  t: number; // starting trust
  r: number; // starting respect
  line: string; // signature line
  outTo?: PlaceId; // where they go when they leave a crew
  met?: number; // known from the start
  police?: number;
}

export interface Look {
  s: string; // skin
  h: string; // hair
  hc: string; // hair colour
  c: string; // clothes
  x: string[]; // extras
  cap?: string;
}

export interface Voice {
  speech: string;
  never: string;
  cares: string;
}

export interface FactDef {
  t: string;
  w: number; // weight as evidence
  look?: number;
}

export interface MemoryType {
  t: string | ((a: MemoryArgs) => string);
  kind: string;
  pub?: number;
}

export interface Crew {
  n: string;
  base: PlaceId;
  outTo: PlaceId;
  roster: NpcId[];
  boss0: NpcId;
  grip0: number;
  heirs: NpcId[];
  b: BoroughId;
}

export interface Buyer {
  who: NpcId;
  rates: Record<string, number>;
  memory: string;
  line: string;
  leaves: string;
  none: string;
}

export interface HomeDef {
  n: string;
  loc: PlaceId;
  rent: number;
  cap: number;
  eyes: number;
  landlord: string;
  neighbour: NpcId;
  b: BoroughId;
  into?: string;
  // Someone offers it to you: where, who, what they say, and the action it becomes.
  offer?: {
    at: PlaceId;
    by: NpcId;
    personal?: number;
    tell?: string;
    l: string;
    h: string;
    ok?: (s: GameState) => boolean;
    no?: string;
  };
}

// A tip someone gives you: a job, a deal, a delivery or a stake.
// A tip passed on to you, open until exp; a card game has a stake and winnings, a deal a stake.
export type OpenOpp = Opp & { exp: number };
export type GameOpp = OpenOpp & { stake: number; win: number; p: number };
export type DealOpp = OpenOpp & { stake: number };

export interface Opp {
  k: string;
  k2?: string;
  loc: PlaceId;
  who: NpcId;
  l: string;
  tip: string;
  item?: string;
  lo?: number;
  hi?: number;
  p?: number;
  att?: number;
  ev?: number;
  facts?: string[];
  cash?: number;
  rep?: number;
  open?: number;
  game?: number;
  stake?: number;
  win?: number;
  deliver?: Delivery;
  needSupply?: number;
  buy?: { item: string; n: number; lo: number; hi: number };
  supply?: number;
  fund?: { p: number; back: number; days: number };
  line?: number;
}

export interface Delivery {
  item: string;
  to: NpcId;
  pay: number;
  v: number;
  days: number;
  k?: string;
}

// The words actions and stories are written in (see sim/verbs.ts): a condition or an effect is a name and its arguments.
export type Clause = [string, ...unknown[]];

export interface ActionDef {
  l: string;
  h?: string;
  needs?: Clause[];
  hint?: string | [Clause | null, string][]; // the first hint whose condition holds (null: always)
  free?: number;
  do?: Clause[];
  say?: string;
  hideUnless?: Clause[];
  once?: 1; // makes no sense twice in a day (a haircut, the same paper): greyed once done, until tomorrow
}

export interface JobDef {
  id: string;
  l: Label; // content's words; a tip's job is an offer
  h?: string;
  hideUnless?: Clause[]; // left off the list (not greyed) until these hold
  k?: string; // kind of goods
  item?: string;
  lo?: number;
  hi?: number;
  p: number; // chance
  att: number; // attention drawn
  ev: number; // chance of evidence
  facts: string[];
  noun?: string;
  fail?: string | ((s: GameState) => string);
  sort?: string; // theft, errand, deal, squeeze
  needs?: Clause[];
  hint?: ActionDef['hint'] | ((s: GameState) => string | undefined);
  cash?: number;
  rep?: number;
  deliver?: Delivery; // stolen to order: who pays for it, and by when
  gotIt?: { you: string; crew: string } | ((s: GameState, cid?: NpcId | null) => string); // the line for a prize that isn't goods or cash
  onWin?: Clause[] | ((s: GameState, cid?: NpcId | null) => void);
  win?: string | ((s: GameState, cash: number) => Words);
  ok?: (s: GameState) => unknown;
  deal?: number;
  busy?: string;
  price?: number[];
}

// A job once compiled (sim/verbs.ts job): its words and effects are functions.
export interface Job extends Omit<JobDef, 'gotIt' | 'onWin' | 'win' | 'hint' | 'fail'> {
  fail?: (s: GameState) => string;
  gotIt?: (s: GameState, cid?: NpcId | null) => string;
  onWin?: (s: GameState, cid?: NpcId | null) => void;
  win?: (s: GameState, cash: number) => Words;
  hint?: (s: GameState) => string | undefined;
}

// Something a person asks of you, with a deadline.
export interface AskDef {
  k: string;
  mem: string; // what they'll remember you did
  t: string; // how they ask
  l: string; // the action
  done: string;
  days: number;
  also?: [NpcId, number][]; // others it matters to
  cost?: number;
}

// A favour you can do someone: the action, its hint, what it costs, what they'll remember.
// label, hint, cost, what they remember, days before they need it again (0: a one-off, never asked twice) [INVENTED]
export type FavourDef = [string, string, number, string, number];

// A racket your firm runs every night.
interface RacketBase {
  n: string;
  open: string; // the condition that opens it
  where: PlaceId;
  role: string;
  suits: RacketFirm[];
  refuse?: Partial<Record<RacketFirm, string>>;
  h: string;
  heat: number;
  crewHeat: number;
}
// What a night's work does, by kind (content/rackets.ts).
export type RacketDef = RacketBase &
  (
    | { kind: 'sellSupply'; per: Range; price: Range }
    | { kind: 'sellStash'; per: Range; mark: number }
    | { kind: 'job'; p: number; cash: Range }
    | { kind: 'supply'; every: number; qty: number; cost: number }
  );

// What content declares: an action, or a job (a crime with odds).
export type ActionSrc = ActionDef | { job: JobDef };

// An action as the game offers it, compiled from an ActionDef or a JobDef.
export interface Action {
  l: Label; // what the menu says: an offer the screen words (src/menu.ts), or content's words
  h?: string;
  id?: string;
  ok?: (s: GameState) => unknown; // callers always pass the state; truthy means you can
  hint?: ((s: GameState) => string | undefined) | string;
  hide?: (s: GameState) => boolean;
  label?: (s: GameState) => Label; // a label that depends on the state (filled in by actsFor)
  run: (s: GameState) => unknown; // called with the state (sim/turn.ts)
  free?: number;
  job?: number;
  def?: Job;
  compiled?: number;
  src?: Partial<ActionDef> & { job?: JobDef };
  do?: Clause[];
  risk?: 'low' | 'high'; // a job's word on how hard the police chase it (sim/jobs.ts jobRisk)
  skill?: string; // the sort of crime a job is, for practice (sim/jobs.ts skillOf)
  pay?: (S: GameState) => number; // what a job's pay is multiplied by right now (sim/jobs.ts payMult), for its hint
  once?: string; // once a day: the key it's remembered by in S.did
  opp?: number; // a tip being acted on
  oppK?: string;
}

// A story event compiled from its StoryDef (sim/stories.ts).
export interface EventChoice {
  l: string;
  h?: string;
  src: StoryDef['choices'][number];
  ok?: (s: GameState) => unknown;
  run: (s: GameState) => Words;
}
export interface StoryEvent {
  id: string;
  repeats: boolean;
  src: StoryDef;
  when: (s: GameState) => unknown;
  title: ((s: GameState) => string) | string;
  text: (s: GameState) => string;
  choices: EventChoice[];
}

export interface StoryDef {
  id: string;
  repeats?: number;
  when: Clause[];
  title: string;
  text: string;
  choices: { l: string; h?: string; needs?: Clause[]; do?: Clause[]; say?: string }[];
}

// Street talk: who says it, and what.
export type Gossip = [string, string];

// A community and its people.
export type Community = [string, NpcId[]];

// ---------- State ----------

export interface Good {
  n: string;
  v: number; // what it's worth
  k: string; // goods, phone, car, …
  gotId?: number;
  gotDay?: number;
  for?: NpcId;
  by?: number;
  pay?: number;
}

export interface MemoryArgs {
  who?: NpcId;
  did?: string;
  role?: string;
  deed?: string;
  deals?: number;
  items?: number;
  [k: string]: unknown;
}

export interface Memory {
  id: number;
  k: string; // memory type, a key of MEMS
  kind: string;
  d: number; // day
  loc: PlaceId | null;
  w: number;
  refs: number[];
  a?: MemoryArgs;
  act?: number; // which of your actions made it
  sgn?: number;
  src?: NpcId;
  rep?: number;
  tag?: string;
  wk?: number;
  after?: { k: string; d: number; a?: MemoryArgs };
  amends?: number;
  amendsOf?: { k: string; a?: Memory['a'] }; // the hurt it made up for, so the note can say what it was
  first?: number;
  wit?: NpcId[];
  cb?: number;
  soft?: number;
  note?: string; // overrides how it relates to earlier ones
  t?: string; // saves from before memory types: the words themselves
}

export interface NpcState {
  t: number; // trust
  fe: number; // fear
  r: number; // respect
  aw?: number; // awareness of you
  fam?: number; // familiarity (police)
  h: number;
  met: boolean;
  crew: boolean;
  loc?: PlaceId;
  out: number; // in custody until
  role?: Words; // set in play (content's words, or a happening); else the content's role
  wage?: number;
  asked?: number;
  askDay?: number;
  bung?: number;
  cbDay?: number;
  talked?: number;
  used: number;
  jobs: number[]; // days they did a job for you
  lru?: string[];
  mc?: number; // memory counter
  mem: Memory[];
  gist?: Record<string, number>;
  said?: { t: string; d?: number }[];
  bribed?: boolean;
  low?: number; // crew: lying low until (paid to stay off work)
  worn?: number; // crew: the day they last said you're working them into the ground
  tired?: number; // crew: the day they asked you for a day off (cleared by one)
  hw?: boolean; // crew: has told you the police are onto them, since their heat last rose
  asks?: number; // favours asked of a bent officer (sim/bent.ts)
  did?: { d: number; l: Label; loc: PlaceId }; // the job a crew member did today
}

export interface Fact {
  w: number;
  known: boolean;
  day: number;
  t?: Words; // what it is, for facts made in play (a named grass, a pattern); else the content's words
  cut?: boolean; // a description of your look that a fresh cut has already blurred
  last?: number; // the last day it was added to (day: the first)
}

export interface Firm {
  boss: BossId | null; // null: nobody left to run it
  grip: number;
  webbRay?: number;
  backed?: NpcId | null;
  dexOut?: boolean;
  war?: boolean;
  taxPaid?: number;
  corners?: Record<string, CornerHolder>;
  work: Record<string, NpcId>;
  gone: NpcId[];
  roles?: Record<string, NpcId>;
  free?: NpcId[];
  case?: number;
  caseWarned?: number;
  checked?: number;
  coupFailed?: number;
  flags?: Record<string, number>;
  hits?: number;
  installed?: NpcId | null;
  lt?: boolean;
  mine?: number;
  plot?: { who: NpcId; d: number; by?: NpcId; warned?: number } | null; // a crew member plotting against you
  runs?: number;
  seen?: number;
  since?: number;
  street?: number;
  visit?: number;
  week?: number;
  rent?: { k: string; due: number } | null; // a corner you rent from them
  pension?: number; // what you pay a retired boss
  connie?: boolean; // cheaper supply through Connie: read but never set (backlog)
  warned?: number;
  warnedOn?: number;
}

// A borough as content declares it (content/world.ts).
export interface BoroughDef {
  n: string;
  label: [number, number]; // where its name sits on the map
  beat: NpcId; // the police officer whose patch it is
  local: NpcId;
  gossip: string;
  milestones: [number, number, string][];
}

// A firm as content declares it (content/world.ts); its state is a Firm.
export interface FirmDef {
  n: string;
  base: PlaceId;
  outTo: PlaceId;
  roster: NpcId[];
  boss0: NpcId;
  grip0: number;
  heirs: NpcId[];
  b: BoroughId;
}

// The Arches always have a boss (maybe you): their succession is a story of its own (sim/arches.ts).
export type ArchesFirm = Firm & {
  boss: BossId;
  backed: NpcId | null; // who Ray's backing
  war: boolean;
  taxPaid: number;
  corners: Record<string, CornerHolder>; // who holds each estate corner
};

// The firm you set up yourself (sim/own.ts).
export interface OwnFirm {
  n: string;
  day: number;
  tax: number;
  taxDue?: number; // set whenever tax is
  runBy: NpcId | null;
  seen?: number;
  warned?: number;
  warnedOn?: number;
}

export interface Racket {
  firm: RacketFirm;
  since: number;
  worker: NpcId | null; // null: the firm's boss staffs it
}

export interface LogLine {
  f?: Happened; // what happened: the words are worked out when shown (src/tell.ts)
  t?: string; // words kept as they were, in saves from before facts
  vq?: { who: NpcId; t: string }; // a live voice's words, in place of what the person said
  c: string;
  id?: number;
  wait?: number; // a live voice is still being fetched for it
  sp?: NpcId;
  cb?: string;
  part?: string;
  tip?: string;
  what?: string;
  who?: NpcId;
  v?: unknown;
}

// Word on the street: who, what, and how it reached you.
// Words someone says or the game tells you: as written (content, the phrasebank), or what happened, told when shown.
export type Words = string | Happened;
export type Word = [who: string, t: Words, channel?: string, note?: string]; // note: where a tip is

export interface Report {
  day: number;
  start: number;
  end: number;
  earned: number;
  spent: number;
  repaid: number;
  rent: number;
  debt: number;
  lines: LogLine[];
  word: Word[] | Word;
  goods: number;
  worth?: number;
  arrest: Arrest | null;
  seized?: number; // cash the police took tonight: its own row, so the table adds up
}

// An arrest, as it happened: the night report and History tell it (src/tell.ts arrestText).
export interface Arrest {
  seized: number; // cash taken
  items: number; // goods and deals taken
  goods?: number;
  deals?: number;
  sol: boolean; // your solicitor got you out by breakfast
  from?: 'home' | 'hostel' | 'sofa' | 'rough'; // where they found you (older saves: home)
  morning?: number; // the day it happened: the morning after the night it's reported in
  put?: Words[]; // what Webb put to you: facts you hadn't known they had
  flat?: number; // things found and taken when they searched your flat
  addr?: boolean; // they have your address now, and didn't before
  lose?: number; // parts of tomorrow lost: 0, 1 (the morning) or 2 (with a night on the street, the afternoon too)
}

export interface DiaryDay {
  day: number;
  lines: Pick<LogLine, 'f' | 't' | 'vq' | 'c' | 'v'>[];
  word: Word[] | Word;
  earned: number;
  spent: number;
  repaid: number;
  debt: number;
  end: number;
  arrest: boolean | Arrest; // older diaries: true
  story?: { title: string; text: string; chose: string; out: Words }; // a story put to you that night, and your answer
}

// How a memory changes what someone feels about you: trust, fear, respect.
export interface NpcFeel {
  t: number;
  fe: number;
  r: number;
}
// How a memory was made (sim/memory.ts remember): its details, where, and whether it's secondhand (src) or a
// consequence of another memory (chain).
export interface MemoryOpts {
  a?: MemoryArgs;
  loc?: PlaceId | null;
  src?: NpcId;
  chain?: boolean | number;
}
// Something a person asked you to do (content/asks.ts), once you've heard it.
export interface Ask {
  k: string;
  id: NpcId;
  due: number;
  made: number;
  heard?: boolean;
}
// What an effect list runs with (sim/verbs.ts runEffects): who's doing it, what it made, the lines it says.
export interface EffectCtx {
  cid?: NpcId | null;
  cash?: number;
  lines?: Words[];
  dice?: Dice; // whose dice a content 'chance' rolls: an action's are the jobs', a story's the events'
}

// A line for the night's news: who says it, what, and how it's sent.
export type Said = [who: string, t: Words, m?: NewsMeta];

// What a line for the night's news can say about itself as it's added: who it's about, how much it matters,
// whether it must be shown, how it's sent.
export interface NewsMeta {
  about?: NpcId | null;
  w?: number;
  must?: boolean | number;
  you?: boolean | number;
  direct?: boolean | number;
  until?: number;
  reveal?: string;
  ask?: NpcId;
  channel?: string; // 'text', 'line', or 'visit' (they came and found you, so they needn't know you already)
  note?: string;
  home?: string;
  once?: boolean | number; // idle talk: once you've heard it, nobody tells you it again
}

// A piece of news as it's held until it reaches you (sim/news.ts newsItem).
export interface News {
  d: number;
  by: string;
  t: Words;
  about: NpcId | null;
  w: number;
  must: boolean;
  you: boolean;
  direct: boolean;
  until?: number;
  reveal?: string;
  ask?: NpcId;
  channel?: string;
  note?: string;
  home?: string;
  once?: boolean;
  due?: number; // the day it reaches you
}

export interface Stash {
  goods: Good[];
  supply: number;
}

// A system with its own dice (core.ts DICE).
export type Dice = 'police' | 'people' | 'jobs' | 'firms' | 'tips' | 'events' | 'words';

export interface GameState {
  v: number; // save version
  seed: number; // the game's seed, as chosen
  seed0?: number; // the same, kept by name for older saves
  dice: Record<Dice, number>; // one stream per system (core.ts)
  day: number;
  slot: number; // actions used today
  loc: PlaceId;
  sel: PlaceId; // place on screen
  been?: PlaceId[]; // places you've gone to, in order (older saves: none until you move)
  person: NpcId | null; // person on screen
  cash: number;
  debt: number;
  start: number;
  earned: number;
  spent: number;
  sold: number;
  repaid?: number;
  soldEver?: number;
  goods: Good[];
  supply: number;
  order: { item: string; at: PlaceId; pay: number; got?: boolean; by?: NpcId; until?: number } | null; // Bernie's order; until: the last day his buyer waits
  lastOrder?: string;
  today: LogLine[];
  did?: string[]; // once-a-day things done today (Action.once), cleared each morning
  logN?: number;
  actN?: number;
  actFrom?: number;
  report: Report | null;
  diary?: DiaryDay[];
  journal?: { d: number; w: string; t: Words }[];
  area: Partial<Record<PlaceId, number>>;
  facts: Record<string, Fact>;
  hist: { a: string; loc: PlaceId; d: number; c?: unknown }[];
  skill: Record<string, number>; // jobs you've done yourself, by sort of crime (content/jobs.ts SKILL): practice
  sales: { k: string; d: number; at?: string }[];
  low: boolean;
  warns?: number; // nights you've been warned about the case as it builds (Webb knocks only after enough)
  knock?: number; // the night Webb decided to come for you: he knocks the night after
  rui?: number; // the day you were last released under investigation
  debug: boolean;
  npc: Record<NpcId, NpcState>;
  rep: number;
  repB?: Partial<Record<BoroughId, number>>;
  flags: Record<string, any>;
  firms: Record<FirmId, Firm>;
  readonly ar: ArchesFirm; // the Arches: firms.arches (a getter set up on load, not saved)
  own?: OwnFirm | null; // the firm you set up yourself
  rk?: Record<string, Racket>;
  rkLost?: Record<string, RacketFirm>;
  rkWeek?: number;
  seen: PlaceId[];
  opps?: OpenOpp[];
  oppLast?: Record<string, number>;
  oppSeen?: unknown;
  tipsHeld?: { k: string; who: NpcId; by: number }[];
  tipsOn?: Record<string, number>;
  held?: News[];
  asks?: Ask[];
  payouts: { k: string; who: NpcId; p: number; back: number; d: number }[];
  vanNews?: string[][];
  line?: { c: number; since: number } | null;
  bumped?: { d: number; ids: NpcId[] };
  outOf?: Partial<Record<NpcId, number>>;
  lru?: string[];
  memv?: number;
  fixups?: number; // old-save fix-ups done (sim/save.ts): they run once per save
  awInit?: number;
  // Home and kit
  home: string;
  hs: Stash; // stash at home
  stash: Stash; // stash at the lock-up
  addr: number; // how well the police know where you live
  locked: boolean;
  arrears: number;
  evict?: number;
  hostel?: number;
  rough?: number;
  sofaBan?: number;
  sofaN?: number;
  raided?: number;
  lockup: number;
  stage: number; // how far up the ladder you are, 0–4, for the look of the screen only (sim/stage.ts)
  handset: number; // you've a phone of your own (sim/phone.ts)
  credit: number; // the day its credit runs out
  withToday: NpcId[]; // people you were with today, who could tell you things in person
  driver: number;
  solicitor: number;
  fakeId: number;
  gate: number;
  fit: number;
  clean: number;
  cased?: number;
  alarmCode?: number;
  toBernie?: number;
  event: string | null;
  // The screen
  mapStyle: string;
  voices: boolean;
  zoomIn: boolean;
  zoom?: number;
  pan: [number, number] | null;
  vb: number[] | null;
  vbv?: number;
}

// ---------- The page ----------
// What the page itself carries: the claude.ai artifact runtime (voices, hot reload), the dev handle and a drag flag.
declare global {
  interface Window {
    claude?: any;
    __manor?: any;
    __dragged?: boolean;
  }
}
