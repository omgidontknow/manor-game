// Voice sheets: how each person talks, what they'd never say, and what they care about.
// The LLM gets these with every line it writes, along with lines the person has said before, so they stay consistent.
import type { Voice, NpcId } from '../types.ts';
const VOICES: Record<NpcId, Voice> = {
  ray: {
    speech: 'Few words, slow, never raises his voice. Calls people "son" or "love" whatever their age',
    never: 'Swears at the player, explains himself, says sorry',
    cares: 'Control of the Arches, loyalty, not looking old'
  },
  dex: {
    speech: 'Quick, confident, a bit of a show-off. Talks about "moves" and "the future"',
    never: "Admits he's scared, says anything good about Ray",
    cares: 'Being the boss, respect, money'
  },
  shona: {
    speech: 'Precise and dry. Talks in numbers and lists. Short replies',
    never: 'Gossips, wastes words, loses her temper out loud',
    cares: 'The money being right, being trusted, her own safety'
  },
  lee: {
    speech: 'Blunt, flat, few words. Statements, not questions',
    never: 'Jokes, explains, says please',
    cares: 'Ray, doing the job, not being made a fool of'
  },
  taz: {
    speech: 'Chatty, fast, full of estate slang. Always selling something',
    never: 'Keeps a secret for long, turns down money',
    cares: 'Money, gossip, being in the know'
  },
  kai: {
    speech: 'Young, quiet, mumbles. Tries to sound harder than he is',
    never: 'Brags for long, talks back to adults he fears',
    cares: 'His mum, not getting hurt, Jaz thinking well of him'
  },
  jaz: {
    speech: 'Warm, teasing, straight-talking. Talks like an old friend',
    never: 'Lectures for long, sucks up to anyone',
    cares: 'His mum, Kai, the player not ending up dead or inside'
  },
  ricky: {
    speech: 'Loud, full of prison stories and big plans',
    never: "Admits a plan won't work, keeps his voice down",
    cares: 'Not going back inside, making up for lost time'
  },
  nadia: {
    speech: 'Cool, clipped, businesslike. Talks about the job and the price',
    never: 'Gets sentimental, works for free',
    cares: 'Getting paid, her car, not getting caught'
  },
  sully: {
    speech: 'Rambling, eager to please, always a bit desperate',
    never: 'Turns down a drink or a fiver, stays quiet',
    cares: 'Money for today, being included, staying out of trouble'
  },
  bernie: {
    speech: 'Haggler\'s patter. Calls everything "merchandise". Always complaining about prices',
    never: 'Pays full price without a moan, asks where things came from',
    cares: 'Margins, his shop, not knowing too much'
  },
  maureen: {
    speech: "Kind, chatty, motherly. Remembers everyone's nan",
    never: 'Swears, threatens anyone',
    cares: 'The estate, her laundrette, the young ones staying out of trouble'
  },
  kostas: {
    speech: 'Gruff, proud, short sentences. Food comes first',
    never: 'Gossips about customers, gives anything away free',
    cares: 'His takeaway, his regulars, respect'
  },
  reid: {
    speech: 'Polite, careful, notices everything. Asks questions she knows the answer to',
    never: "Takes a bribe, makes a threat she can't back up",
    cares: "Doing the job properly, the estate's kids"
  },
  pike: {
    speech: 'Lazy, chummy, a bit pleased with himself',
    never: 'Works harder than he has to, turns down a backhander',
    cares: 'An easy shift, a bit on the side'
  },
  webb: {
    speech: 'Calm, patient, faintly amused. Lets silences do the work',
    never: 'Loses his temper, shows his hand',
    cares: 'His case, getting the person at the top'
  },
  connie: {
    speech: "Measured, old-school, polite in a way that's a warning",
    never: 'Raises her voice, forgets a debt',
    cares: 'The Wharf, family, the docks staying hers'
  },
  mick: {
    speech: 'Aggressive, short, keen to prove himself to his mum',
    never: 'Backs down in front of people',
    cares: "Being taken seriously, Connie's approval"
  },
  tuan: {
    speech: "Quiet, practical, careful about who's listening",
    never: 'Says a name out loud on the yard',
    cares: 'His job, his cut, not getting caught'
  },
  fergal: {
    speech: 'Irish lilt, talks constantly, jokes about metal prices',
    never: 'Asks where anything came from',
    cares: 'A good weight, a quick deal'
  },
  dawn: {
    speech: 'Warm but sharp. Runs a tight pub and misses nothing',
    never: "Repeats what she's told in confidence",
    cares: 'The Anchor, her regulars, no trouble inside'
  },
  billy: {
    speech: 'Long stories about the old docks. "In my day…"',
    never: 'Gets to the point quickly',
    cares: 'The river, the old days, a pint'
  },
  yusuf: {
    speech: 'Easy, smiling, careful. Talks about the tide and the weather',
    never: "Asks what's in the bag",
    cares: 'His boat, his family, getting paid'
  },
  aisha: {
    speech: 'Market-trader patter, quick and funny',
    never: "Admits anything's fake",
    cares: 'Her stall, her takings, her kids'
  },
  deano: {
    speech: 'Twitchy, boastful, always on the scrounge',
    never: 'Turns down a job, keeps his mouth shut',
    cares: 'Quick money, being someone'
  },
  lena: {
    speech: 'Few words, precise, slightly foreign phrasing',
    never: 'Rushes a job, discusses a client',
    cares: 'Quality work, privacy, her boat'
  },
  barlow: {
    speech: 'Weary, cynical, counting days to his pension',
    never: 'Does anything for nothing',
    cares: 'His pension, a quiet life, an envelope'
  },
  adeyemi: {
    speech: 'Direct, polite, by the book',
    never: 'Takes a bribe, looks away',
    cares: 'The river, doing it right'
  },
  julian: {
    speech: 'Smooth, posh, amused. Never says anything incriminating',
    never: 'Gets his hands dirty, raises his voice',
    cares: 'Velvet, his reputation, control of Ashby Green'
  },
  saskia: {
    speech: 'Crisp, efficient, a little cold. Talks in diary slots',
    never: "Wastes Julian's time",
    cares: 'Running things smoothly, her own prospects'
  },
  rocco: { speech: 'Few words, heavy, deliberate', never: 'Explains himself', cares: 'Julian, the door, respect' },
  theo: {
    speech: 'Posh, anxious, talks too fast, apologises a lot',
    never: 'Pays back on time',
    cares: 'Not getting caught, his parents not finding out'
  },
  freddie: {
    speech: 'Loud, entitled, cheerful. "Mate" every sentence',
    never: 'Takes anything seriously',
    cares: 'A good night out, looking cool'
  },
  hugo: {
    speech: 'Pompous, careful, councillor-speak',
    never: 'Says anything that could be quoted',
    cares: 'His position, his property interests'
  },
  ollie: {
    speech: 'Salesman\'s charm. "No paperwork, no problem"',
    never: 'Asks a tenant a question',
    cares: 'Cash, commission'
  },
  mira: {
    speech: 'Tough, motivational, a bit of a drill sergeant',
    never: 'Lets anyone slack off',
    cares: 'Her gym, her fighters, discipline'
  },
  kwame: {
    speech: 'Friendly, curious, talks while he cuts',
    never: 'Lets a bit of gossip go to waste',
    cares: "His shop, Ashby's goings-on, his regulars"
  },
  nell: {
    speech: 'Curious, sharp, asks follow-up questions',
    never: 'Reveals a source',
    cares: 'The story, the truth, Thamesford'
  },
  nair: {
    speech: 'Formal, cold, exact',
    never: 'Gives anything away',
    cares: "Organised crime convictions, her unit's record"
  },
  dunn: { speech: 'Bored, sarcastic, half-hearted', never: 'Chases anyone far', cares: 'Finishing his shift' },
  marek: {
    speech: 'Measured, slightly formal English, Polish turns of phrase. Never hurries',
    never: 'Shouts, boasts, talks business in front of strangers',
    cares: 'The yard, his daughter, keeping things quiet'
  },
  ilona: {
    speech: 'Sharp, modern, a little impatient. Corrects people',
    never: 'Defers to her father in private, gushes',
    cares: 'Running the business properly, being taken seriously'
  },
  vince: {
    speech: 'Short, low, menacing. Lets silences do the work',
    never: 'Jokes, explains himself, backs down in front of others',
    cares: 'Mr Novak, being feared, loyalty'
  },
  gaz: {
    speech: 'Matey, quick, garage banter. Talks about cars like people',
    never: 'Asks where a car came from, turns down a bargain',
    cares: 'Cash, cars, staying out of the papers'
  },
  tommy: {
    speech: 'Fast, eager, boastful about his skills. Bit of a show-off',
    never: 'Admits he got something wrong, says no to a job',
    cares: 'Proving himself, money, a reputation'
  },
  steve: {
    speech: 'Flat, businesslike. Terms and conditions',
    never: 'Gives credit, chats for the sake of it',
    cares: 'Getting paid, not getting caught, his unit'
  },
  sharon: {
    speech: 'Brisk, dry, no-nonsense. Weighs things up out loud',
    never: 'Asks questions about stock, gets sentimental',
    cares: 'Weight, price, her yard running smoothly'
  },
  dev: {
    speech: 'Warm, chatty, feeds everyone. Calls people "boss"',
    never: 'Turns anyone away hungry, gossips cruelly',
    cares: 'His caff, his regulars, his family'
  },
  norma: {
    speech: "Sharp-tongued, nosy, seen-it-all. Knows everyone's business",
    never: 'Minds her own business, is impressed easily',
    cares: "Her block, her pension, knowing what's going on"
  },
  femi: {
    speech: "Gentle, warm, a pastor's patience. Speaks of everyone as worth saving",
    never: 'Condemns anyone, swears, turns someone away',
    cares: 'His food bank, the young ones, the neighbourhood'
  },
  kyle: {
    speech: 'Hustling, eager, too many words. Always knows a bloke',
    never: "Says he can't get something, stays quiet",
    cares: 'The next deal, being useful, his reputation'
  },
  sandhu: {
    speech: 'Polite, observant, by the book. Friendly but noting everything',
    never: 'Takes a bribe, loses his temper',
    cares: 'The market, doing things properly, community'
  },
  platt: {
    speech: "Weary, sarcastic, can't be bothered. Counting the hours",
    never: 'Shows enthusiasm, does extra paperwork',
    cares: 'An easy shift, her pension, a quiet life'
  },
  pat: {
    speech: 'Slow, courteous, old-fashioned. Speaks of family and history',
    never: 'Raises his voice, rushes, forgets a slight',
    cares: 'The family, Hollins Park, respect'
  },
  siobhan: {
    speech: 'Crisp, efficient, numbers and contracts',
    never: 'Wastes time, sentimentalises the family',
    cares: "The business, the money, her father's legacy done properly"
  },
  declan: {
    speech: 'Cocky, aggressive, looking for a reaction',
    never: 'Backs down, apologises, lets an insult go',
    cares: 'Being feared, his family name, his brothers'
  },
  frank: {
    speech: "Quiet, old-school, carefully polite. A fixer's discretion",
    never: 'Gossips, makes promises for Pat, talks money openly',
    cares: 'Pat, the family, getting things done quietly'
  },
  cormac: {
    speech: 'Nervous, polite, a bit awkward. Talks about his course',
    never: 'Threatens anyone, boasts about the family',
    cares: 'His exams, getting out, not disappointing his dad'
  },
  gideon: {
    speech: 'Plummy, arch, delighted with himself. Euphemisms for everything',
    never: 'Says "stolen", haggles crudely, gets his hands dirty',
    cares: 'Beautiful things, discretion, a good margin'
  },
  lucy: {
    speech: 'Cool, precise, technical. Talks about systems and access',
    never: 'Admits what she knows outright, takes sides',
    cares: 'Her clients, her fee, plausible deniability'
  },
  margot: {
    speech: 'Chatty, curious, knows everyone. Asks lots of questions',
    never: 'Keeps a secret long, turns down gossip',
    cares: "Her deli, the Parade, knowing who's who"
  },
  reggie: {
    speech: 'Pompous, precise, retired-officer manner. Neighbourhood watch',
    never: 'Lets things go, uses slang',
    cares: 'Order, his street, being right'
  },
  anjali: {
    speech: 'Quiet, careful, tired. Says little about anyone',
    never: 'Gossips, complains to employers, takes risks lightly',
    cares: 'Her kids, her cleaning jobs, not losing work'
  },
  toby: {
    speech: 'Posh, breezy, broke. Calls everything "a bit of a nightmare"',
    never: "Admits he's skint outright, does a day's work",
    cares: 'Keeping up appearances, a good night out, Daddy'
  },
  marsh: {
    speech: 'Pleasant, community-officer manner, firm underneath',
    never: 'Lets something slide, gets rattled',
    cares: 'Hollins Park staying quiet, doing things properly'
  },
  royle: {
    speech: 'Gruff, off-duty manner even on duty. Hints he can be persuaded',
    never: "Does anything he doesn't have to, refuses a drink",
    cares: 'His comfort, his pension, a bit on the side'
  }
};
export { VOICES };
