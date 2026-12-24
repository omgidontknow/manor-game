// "The game being played", for tests and headless tools: each rule here acts on the current game (src/current.ts),
// so a test can say visit('pawn') instead of visit(S, 'pawn'). The rules themselves never use this.
// tests/commands.js checks that every exported rule that takes the state has a wrapper here.
import { S, setS } from '../current.ts';
import * as R from './rules.ts';
import type { GameState } from '../types.ts';
import type { Command } from './step.ts';

const cur =
  <A extends unknown[], T>(f: (s: GameState, ...a: A) => T) =>
  (...a: A): T =>
    f(S, ...a);
// Loading and stepping make the game they return the current one.
const loadState = (...a: Parameters<typeof R.loadState>) => setS(R.loadState(...a));
const step = (state: GameState | null, c: Command) => {
  const r = R.step(state, c);
  setS(r.state);
  return r;
};
const N = cur(R.N);
const actsFor = cur(R.actsFor);
const addFact = cur(R.addFact);
const addRep = cur(R.addRep);
const addRepBorough = cur(R.addRepBorough);
const arDay = cur(R.arDay);
const archesActs = cur(R.archesActs);
const archesCrewMet = cur(R.archesCrewMet);
const archesVouch = cur(R.archesVouch);
const archesWordDay = cur(R.archesWordDay);
const around = cur(R.around);
const arrestMember = cur(R.arrestMember);
const ask = cur(R.ask);
const askActs = cur(R.askActs);
const askDay = cur(R.askDay);
const askTip = cur(R.askTip);
const aw = cur(R.aw);
const backsYou = cur(R.backsYou);
const bandOf = cur(R.bandOf);
const belongs = cur(R.belongs);
const bernieRate = cur(R.bernieRate);
const between = cur(R.between);
const bossDay = cur(R.bossDay);
const bossName = cur(R.bossName);
const bribePike = cur(R.bribePike);
const bumpInto = cur(R.bumpInto);
const bung = cur(R.bung);
const creditDay = cur(R.creditDay);
const firmPhone = cur(R.firmPhone);
const phoneOn = cur(R.phoneOn);
const topUp = cur(R.topUp);
const canTell = cur(R.canTell);
const byPhone = cur(R.byPhone);
const stageNow = cur(R.stageNow);
const stageDay = cur(R.stageDay);
const loyal = cur(R.loyal);
const skillStage = cur(R.skillStage);
const callbackFor = cur(R.callbackFor);
const callbackLine = cur(R.callbackLine);
const canRecruit = cur(R.canRecruit);
const carried = cur(R.carried);
const catchUp = cur(R.catchUp);
const heardBefore = cur(R.heardBefore);
const chance = cur(R.chance);
const checkIn = cur(R.checkIn);
const chooseEvent = cur(R.chooseEvent);
const closeness = cur(R.closeness);
const closenessOwn = cur(R.closenessOwn);
const commRemark = cur(R.commRemark);
const community = cur(R.community);
const controls = cur(R.controls);
const copRemark = cur(R.copRemark);
const cornerActs = cur(R.cornerActs);
const hasCrew = cur(R.hasCrew);
const cornerOf = cur(R.cornerOf);
const cornerRentDay = cur(R.cornerRentDay);
const coup = cur(R.coup);
const coupOdds = cur(R.coupOdds);
const crewCanWork = cur(R.crewCanWork);
const crewFree = cur(R.crewFree);
const crewNow = cur(R.crewNow);
const crewStatus = cur(R.crewStatus);
const dayAgo = cur(R.dayAgo);
const dayAhead = cur(R.dayAhead);
const dayDone = cur(R.dayDone);
const dayName = cur(R.dayName);
const dayOr = cur(R.dayOr);
const dayOver = cur(R.dayOver);
const dayRoll = cur(R.dayRoll);
const daysKnown = cur(R.daysKnown);
const daysToThursday = cur(R.daysToThursday);
const delayFor = cur(R.delayFor);
const deliverNews = cur(R.deliverNews);
const directFirm = cur(R.directFirm);
const endDay = cur(R.endDay);
const exRate = cur(R.exRate);
const factText = cur(R.factText);
const fam = cur(R.fam);
const favour = cur(R.favour);
const feel = cur(R.feel);
const fill = cur(R.fill);
const fillDays = cur(R.fillDays);
const firmBossName = cur(R.firmBossName);
const firmDay = cur(R.firmDay);
const firmIsYours = cur(R.firmIsYours);
const firmLabel = cur(R.firmLabel);
const firmMembers = cur(R.firmMembers);
const firmSucceed = cur(R.firmSucceed);
const firmTakesRackets = cur(R.firmTakesRackets);
const firmsYouControl = cur(R.firmsYouControl);
const forBernie = cur(R.forBernie);
const forBuyer = cur(R.forBuyer);
const giveRacket = cur(R.giveRacket);
const glut = cur(R.glut);
const halveSmall = cur(R.halveSmall);
const has_mem = cur(R.has_mem);
const hear = cur(R.hear);
const heard = cur(R.heard);
const heat = cur(R.heat);
const home = cur(R.home);
const homeDay = cur(R.homeDay);
const homeLoad = cur(R.homeLoad);
const homeLoc = cur(R.homeLoc);
const homeOffers = cur(R.homeOffers);
const homeRoom = cur(R.homeRoom);
const homeWordDay = cur(R.homeWordDay);
const homelessNight = cur(R.homelessNight);
const initStories = cur(R.initStories);
const initVerbs = cur(R.initVerbs);
const installArches = cur(R.installArches);
const installBoss = cur(R.installBoss);
const installFrom = cur(R.installFrom);
const isBoss = cur(R.isBoss);
const isOut = cur(R.isOut);
const isThursday = cur(R.isThursday);
const knowAddress = cur(R.knowAddress);
const knowFace = cur(R.knowFace);
const leave = cur(R.leave);
const letsYouHelp = cur(R.letsYouHelp);
const lineDay = cur(R.lineDay);
const locOf = cur(R.locOf);
const log = cur(R.log);
const lookOutKai = cur(R.lookOutKai);
const meets = cur(R.meets);
const memLine = cur(R.memLine);
const memNote = cur(R.memNote);
const memPattern = cur(R.memPattern);
const memTally = cur(R.memTally);
const memTop = cur(R.memTop);
const members = cur(R.members);
const migrateMemories = cur(R.migrateMemories);
const mood = cur(R.mood);
const moveTo = cur(R.moveTo);
const myCorners = cur(R.myCorners);
const nearHere = cur(R.nearHere);
const newsItem = cur(R.newsItem);
const noteTip = cur(R.noteTip);
const noticeLead = cur(R.noticeLead);
const newNight = cur(R.newNight);
const npcDay = cur(R.npcDay);
const npcsAt = cur(R.npcsAt);
const offerKnown = cur(R.offerKnown);
const officerFor = cur(R.officerFor);
const openTip = cur(R.openTip);
const oppActs = cur(R.oppActs);
const oppDay = cur(R.oppDay);
const oppDeal = cur(R.oppDeal);
const oppGame = cur(R.oppGame);
const oppJob = cur(R.oppJob);
const orderActs = cur(R.orderActs);
const orderPlace = cur(R.orderPlace);
const ordersDay = cur(R.ordersDay);
const ownManagerDay = cur(R.ownManagerDay);
const ownsFirm = cur(R.ownsFirm);
const pacts = cur(R.pacts);
const lyingLow = cur(R.lyingLow);
const bentActs = cur(R.bentActs);
const offerHonest = cur(R.offerHonest);
const payoutDay = cur(R.payoutDay);
const perceptionDay = cur(R.perceptionDay);
const pick = cur(R.pick);
const pickEvent = cur(R.pickEvent);
const playerCoup = cur(R.playerCoup);
const present = cur(R.present);
const putOnCorner = cur(R.putOnCorner);
const putOnRacket = cur(R.putOnRacket);
const quitCrew = cur(R.quitCrew);
const racketActs = cur(R.racketActs);
const racketDay = cur(R.racketDay);
const racketOf = cur(R.racketOf);
const racketPersonActs = cur(R.racketPersonActs);
const racketsOpen = cur(R.racketsOpen);
const rayLearns = cur(R.rayLearns);
const reach = cur(R.reach);
const recallSaid = cur(R.recallSaid);
const recruit = cur(R.recruit);
const refusal = cur(R.refusal);
const regard = cur(R.regard);
const remember = cur(R.remember);
const repIn = cur(R.repIn);
const reps = cur(R.reps);
const resolvePlot = cur(R.resolvePlot);
const revealDay = cur(R.revealDay);
const riseCandidate = cur(R.riseCandidate);
const rkOf = cur(R.rkOf);
const rnd = cur(R.rnd);
const role = cur(R.role);
const roleOf = cur(R.roleOf);
const roomWords = cur(R.roomWords);
const runEffects = cur(R.runEffects);
const runJob = cur(R.runJob);
const runsAFirm = cur(R.runsAFirm);
const say = cur(R.say);
const searchChance = cur(R.searchChance);
const sendCrew = cur(R.sendCrew);
const setRole = cur(R.setRole);
const setRoleFor = cur(R.setRoleFor);
const soldLog = cur(R.soldLog);
const factSince = cur(R.factSince);
const onceADay = cur(R.onceADay);
const doneToday = cur(R.doneToday);
const foldTips = R.foldTips; // lines only, no game
const soldOrderElsewhere = cur(R.soldOrderElsewhere);
const soldRecently = cur(R.soldRecently);
const speak = cur(R.speak);
const spread = cur(R.spread);
const standingDay = cur(R.standingDay);
const standsWith = cur(R.standsWith);
const stashAtHome = cur(R.stashAtHome);
const stillTrue = cur(R.stillTrue);
const strength = cur(R.strength);
const wholePounds = cur(R.wholePounds);
const payMult = cur(R.payMult);
const workWorth = cur(R.workWorth);
const earn = cur(R.earn);
const spend = cur(R.spend);
const lookNow = cur(R.lookNow);
const lookBefore = cur(R.lookBefore);
const succession = cur(R.succession);
const tagGot = cur(R.tagGot);
const tagTip = cur(R.tagTip);
const takeAction = cur(R.takeAction);
const takeOffCorner = cur(R.takeOffCorner);
const takeOffRacket = cur(R.takeOffRacket);
const takeOver = cur(R.takeOver);
const takeRacketBack = cur(R.takeRacketBack);
const talk = cur(R.talk);
const targetView = cur(R.targetView);
const textDay = cur(R.textDay);
const threaten = cur(R.threaten);
const tidyCrew = cur(R.tidyCrew);
const tie = cur(R.tie);
const timeSaid = cur(R.timeSaid);
const tipFree = cur(R.tipFree);
const tipRoom = cur(R.tipRoom);
const tipSaid = cur(R.tipSaid);
const told = cur(R.told);
const trueTalk = cur(R.trueTalk);
const vanActs = cur(R.vanActs);
const vanDay = cur(R.vanDay);
const vanOpen = cur(R.vanOpen);
const visit = cur(R.visit);
const wageOf = cur(R.wageOf);
const weekday = cur(R.weekday);
const buyersFor = cur(R.buyersFor);
const whoIs = cur(R.whoIs);
const wordOnStreet = cur(R.wordOnStreet);
export {
  loadState,
  step,
  N,
  actsFor,
  addFact,
  addRep,
  addRepBorough,
  arDay,
  archesActs,
  archesCrewMet,
  archesVouch,
  archesWordDay,
  around,
  arrestMember,
  ask,
  askActs,
  askDay,
  askTip,
  aw,
  backsYou,
  bandOf,
  belongs,
  bernieRate,
  between,
  bossDay,
  bossName,
  bribePike,
  bumpInto,
  bung,
  creditDay,
  firmPhone,
  phoneOn,
  topUp,
  canTell,
  byPhone,
  stageNow,
  stageDay,
  loyal,
  skillStage,
  callbackFor,
  callbackLine,
  canRecruit,
  carried,
  catchUp,
  heardBefore,
  chance,
  checkIn,
  chooseEvent,
  closeness,
  closenessOwn,
  commRemark,
  community,
  controls,
  copRemark,
  cornerActs,
  hasCrew,
  cornerOf,
  cornerRentDay,
  coup,
  coupOdds,
  crewCanWork,
  crewFree,
  crewNow,
  crewStatus,
  dayAgo,
  dayAhead,
  dayDone,
  dayName,
  dayOr,
  dayOver,
  dayRoll,
  daysKnown,
  daysToThursday,
  delayFor,
  deliverNews,
  directFirm,
  endDay,
  exRate,
  factText,
  fam,
  favour,
  feel,
  fill,
  fillDays,
  firmBossName,
  firmDay,
  firmIsYours,
  firmLabel,
  firmMembers,
  firmSucceed,
  firmTakesRackets,
  firmsYouControl,
  forBernie,
  forBuyer,
  giveRacket,
  glut,
  halveSmall,
  has_mem,
  hear,
  heard,
  heat,
  home,
  homeDay,
  homeLoad,
  homeLoc,
  homeOffers,
  homeRoom,
  homeWordDay,
  homelessNight,
  initStories,
  initVerbs,
  installArches,
  installBoss,
  installFrom,
  isBoss,
  isOut,
  isThursday,
  knowAddress,
  knowFace,
  leave,
  letsYouHelp,
  lineDay,
  locOf,
  log,
  lookOutKai,
  meets,
  memLine,
  memNote,
  memPattern,
  memTally,
  memTop,
  members,
  migrateMemories,
  mood,
  moveTo,
  myCorners,
  nearHere,
  newsItem,
  noteTip,
  noticeLead,
  newNight,
  npcDay,
  npcsAt,
  offerKnown,
  officerFor,
  openTip,
  oppActs,
  oppDay,
  oppDeal,
  oppGame,
  oppJob,
  orderActs,
  orderPlace,
  ordersDay,
  ownManagerDay,
  ownsFirm,
  pacts,
  lyingLow,
  bentActs,
  offerHonest,
  payoutDay,
  perceptionDay,
  pick,
  pickEvent,
  playerCoup,
  present,
  putOnCorner,
  putOnRacket,
  quitCrew,
  racketActs,
  racketDay,
  racketOf,
  racketPersonActs,
  racketsOpen,
  rayLearns,
  reach,
  recallSaid,
  recruit,
  refusal,
  regard,
  remember,
  repIn,
  reps,
  resolvePlot,
  revealDay,
  riseCandidate,
  rkOf,
  rnd,
  role,
  roleOf,
  roomWords,
  runEffects,
  runJob,
  runsAFirm,
  say,
  searchChance,
  sendCrew,
  setRole,
  setRoleFor,
  soldLog,
  factSince,
  onceADay,
  doneToday,
  foldTips,
  soldOrderElsewhere,
  soldRecently,
  speak,
  spread,
  standingDay,
  standsWith,
  stashAtHome,
  stillTrue,
  strength,
  wholePounds,
  payMult,
  workWorth,
  earn,
  spend,
  lookNow,
  lookBefore,
  succession,
  tagGot,
  tagTip,
  takeAction,
  takeOffCorner,
  takeOffRacket,
  takeOver,
  takeRacketBack,
  talk,
  targetView,
  textDay,
  threaten,
  tidyCrew,
  tie,
  timeSaid,
  tipFree,
  tipRoom,
  tipSaid,
  told,
  trueTalk,
  vanActs,
  vanDay,
  vanOpen,
  visit,
  wageOf,
  weekday,
  buyersFor,
  whoIs,
  wordOnStreet
};
