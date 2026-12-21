// ---------- What people say: the phrasebank ----------
// Every line a person speaks to you is built here, with no AI needed: a core line in their crowd's register,
// sometimes an opener, sometimes how they'd address you, sometimes a remark about what's around (who else is here,
// the police on the street, the time of day). Slots are filled from the game: {addr} how they'd call you, {did}
// what you did as they remember it, {when} when, said the way people say it, {other} someone actually here,
// {wd} today's weekday, {item} something you're carrying. A line whose slot can't be filled truthfully isn't used.
//
// Each person belongs to a crowd (their NPCS entry's crowd) and can have their own touches (OWN): extra lines, openers, closers and
// how they address you as they warm up. A person's own lines are preferred; the crowd's fill the gaps.
// Bands: first (meeting), warm, neutral, cold, scared. Moments: talk, thanks (you did them a favour), bung (you
// slipped them money), good/bad/heard (a memory comes back: a kindness, a grudge, something they heard).
import type { NpcId } from '../types.ts';

// Crowds, for reference: estate (Ferndale and the estates: young, fast, slangy), firm (firm men: few words, weight
// behind them), trade (shop counters and yards), cool (people who run things quietly), posh (money and manners),
// local (older or kind locals), police. Each character's entry in NPCS says which crowd they're in ("crowd"); if it
// doesn't, the game works one out (inferCrowd in sim/speech.js). CROWD lists who's in each, built from NPCS.
const CROWDS = ['estate', 'firm', 'trade', 'cool', 'posh', 'local', 'police'];

const BANK: Record<string, Record<string, string[]>> = {
  estate: {
    first: [
      'Who are you then?',
      "Don't know you. Should I?",
      'New face. Where you from?',
      "You're not from the estate, are you?"
    ],
    warm: [
      '{Addr}! Where you been?',
      "Here they are. What's the move?",
      'Always good to see you, {addr}.',
      'Look who it is. You good?',
      'You alright, {addr}? Long time.',
      "There's my favourite person. Don't tell no one I said that.",
      'You eating? You look like you need feeding.',
      "Sit down a sec, I've got stories.",
      'Proper glad you came by, {addr}.',
      "Thought you'd forgotten about us."
    ],
    neutral: [
      'Alright.',
      'What you saying?',
      'You good?',
      "What's happening?",
      'Yeah?',
      'Go on then, what is it?',
      'You need something or what?',
      "Can't stop long.",
      'Busy one today.',
      'Quiet out here, innit.'
    ],
    cold: [
      'What do you want?',
      'Not you again.',
      'Make it quick.',
      "I'm busy, yeah?",
      'Thought I told you.',
      "Don't come round here asking me stuff.",
      "You've got some front, showing up.",
      "Say what you've got to say.",
      'Nah. Not today.',
      'Walk on, {addr}.'
    ],
    scared: [
      "I don't want no trouble.",
      'Whatever you want, yeah? Just say.',
      "I ain't said nothing to no one.",
      "We're good, yeah? We're good.",
      'I was gonna come find you. Honest.',
      "Don't, please. I'll sort it."
    ],
    thanks: [
      'Cheers. I owe you one.',
      "Nice one. Won't forget it.",
      "You're alright, you.",
      'Proper sound. Cheers {addr}.',
      "That's love, that.",
      "I'll make it up to you, swear down."
    ],
    bung: [
      "Don't mind if I do.",
      'Twenty? Go on then.',
      "What's this for? Actually, don't tell me.",
      "You're spoiling me, {addr}."
    ],
    good: [
      "{When}, {did}. I ain't forgot.",
      'Still owe you for when {did}.',
      "Remember {when}? When {did}? That's why I rate you.",
      'Not many would have, {when}. You did.'
    ],
    bad: [
      "{When}, {did}. Thought I'd forget?",
      'I remember {when}. When {did}.',
      "You've got some cheek after {when}.",
      "Don't act like {when} never happened."
    ],
    heard: ['Heard {did}. That right?', 'People are saying {did}.', 'Word is {did}. Interesting.']
  },
  firm: {
    first: ['Who let you in?', "I don't know you.", 'You lost?', 'Who are you with?'],
    warm: [
      'Good to see you.',
      "You've been useful. Keep it that way.",
      'Sit. You want a drink?',
      "There's work if you want it.",
      "You're alright, {addr}.",
      'People speak well of you. I listen to people.'
    ],
    neutral: ['Yeah?', 'Go on.', 'What.', "I'm listening.", 'Be quick.', 'Something you want?'],
    cold: [
      "You've got a nerve.",
      'Walk away while you can.',
      "I've nothing to say to you.",
      'Careful, {addr}.',
      "Don't push your luck.",
      "You're not welcome here."
    ],
    scared: [
      "We don't need a problem, you and me.",
      'Alright. Alright. What do you want?',
      "I've done nothing to you.",
      "Let's keep this calm."
    ],
    thanks: ['Noted.', "That'll be remembered.", "Good. That's how it should be.", 'You did right.'],
    bung: ["I'll take it. Don't make a habit of it.", "Money's money.", "What's this buying?"],
    good: [
      "{When}, {did}. I remember who's useful.",
      'You did right by me {when}. When {did}.',
      '{Did}, {when}. That counts.'
    ],
    bad: [
      "{When}, {did}. I don't forget.",
      'You think I forgot {when}? When {did}?',
      "There's still the matter of {when}."
    ],
    heard: ['I hear {did}.', 'Someone told me {did}. Is it true?', "They say {did}. I'd like to know why."]
  },
  trade: {
    first: ['Help you?', 'What can I do for you?', 'You buying or browsing?', "Don't think I've seen you before."],
    warm: [
      'My favourite customer.',
      "Come in, come in. What've you got for me?",
      'Good timing, I was just putting the kettle on.',
      "You're looking well. Business must be good.",
      "For you, I've always got time.",
      "Ah, {addr}. Was hoping you'd come by."
    ],
    neutral: [
      "What're you after?",
      'Help you?',
      'Yes?',
      'Busy morning. What is it?',
      'Buying, selling, or just warming your hands?',
      "Go on, I'm listening."
    ],
    cold: [
      "We're closed. For you, anyway.",
      'Nothing here for you.',
      "Don't touch anything.",
      "I'll be watching you.",
      "Make it quick, I've got proper customers.",
      "Thought I'd seen the last of you."
    ],
    scared: [
      "Take what you want, I don't want trouble.",
      "I'm just running a business here.",
      'Please, not in the shop.',
      "I paid already. Didn't I pay?"
    ],
    thanks: [
      'Very kind. Very kind.',
      "I won't forget that.",
      "You didn't have to do that.",
      "That's decent of you. Rare, round here."
    ],
    bung: ['Most generous.', "I'll put it towards the rent.", 'Cash is always welcome here.'],
    good: [
      '{When}, {did}. Good for business, people like you.',
      'I still tell people how {did}.',
      "Remember {when}? {Did}. I don't forget a kindness."
    ],
    bad: [
      '{When}, {did}. Nobody does that to me twice.',
      'I remember {when}. When {did}. My prices just went up.',
      'Last time, {when}, {did}. So no.'
    ],
    heard: [
      'Heard {did}. None of my business, of course.',
      'Word is {did}. My customers talk.',
      "They're saying {did}. Are they?"
    ]
  },
  cool: {
    first: ['And you are?', "I don't think we've met.", "You'll want to explain yourself.", 'Who sent you?'],
    warm: [
      "Good. You're here.",
      "You've been reliable. I notice that.",
      "I was hoping you'd turn up.",
      'Sit down. We should talk.',
      "You're one of the few who listens."
    ],
    neutral: ['Yes?', 'What do you need?', 'Go on.', "I've got a minute.", 'Is this important?'],
    cold: [
      "I've nothing for you.",
      "You're wasting my time.",
      "Don't come here again.",
      'No.',
      "I'd think very carefully about your next sentence."
    ],
    scared: [
      "There's no need for this.",
      "Tell me what you want and we're done.",
      "I'm not your problem.",
      "Let's be sensible."
    ],
    thanks: ['Appreciated.', "I'll remember that.", 'That was useful. Thank you.', 'Good. Thank you.'],
    bung: ['Unnecessary. But fine.', "I'll note it.", "What's this for, exactly?"],
    good: [
      '{When}, {did}. I keep track of that sort of thing.',
      'You {didLower} {when}. It mattered.',
      "{Did}, {when}. I haven't forgotten."
    ],
    bad: [
      '{When}, {did}. I keep track of that too.',
      "There's the matter of {when}. When {did}.",
      "I haven't forgotten {when}."
    ],
    heard: ["I'm told {did}.", 'Apparently {did}.', 'I hear {did}. Careless.']
  },
  posh: {
    first: ['Sorry, have we met?', "I don't believe I know you.", 'Gosh. Hello?', 'Can I help you with something?'],
    warm: [
      'Darling! Marvellous to see you.',
      'There you are. Do come in.',
      'Just the person.',
      'You always turn up at the right moment.',
      'Lovely. Drink?'
    ],
    neutral: [
      'Yes, hello.',
      'What can I do for you?',
      'Mm?',
      "I've got about two minutes.",
      'Is this going to take long?'
    ],
    cold: [
      "I'm afraid I'm rather busy.",
      "I don't think we've anything to discuss.",
      "I'd rather you left.",
      'How did you get in here?',
      "Please don't make a scene."
    ],
    scared: [
      "Look, whatever you want, I'm sure we can sort it out.",
      "There's really no need for any of this.",
      "I'll pay. I always pay. Just say.",
      "Please. I've got a family."
    ],
    thanks: [
      "Oh, you're an absolute star.",
      'How kind. Genuinely.',
      'I owe you, I really do.',
      "That's terribly decent of you."
    ],
    bung: ["Oh, you shouldn't have. Well. Thank you.", 'How very generous.', "I'll pretend I didn't see that."],
    good: [
      '{When}, {did}. Simply wonderful of you.',
      'I still dine out on the time {did}.',
      'Remember {when}? {Did}. I owe you.'
    ],
    bad: [
      "{When}, {did}. I'd hoped we were better than that.",
      "I haven't forgotten {when}, you know.",
      'After {when}? Honestly.'
    ],
    heard: ['Someone mentioned {did}.', 'I gather {did}.', 'One hears {did}. Is it true?']
  },
  local: {
    first: [
      'Hello, love. You new round here?',
      "I don't know your face. Who's your mum?",
      "You're not from round here, are you, love?",
      'Hello. Can I help you?'
    ],
    warm: [
      'Hello, love! Come here.',
      'There you are. Have you eaten?',
      "Oh, it's you. Lovely.",
      "You're a sight for sore eyes, love.",
      "Sit down, sit down. I'll tell you what's been going on.",
      "Good to see you, {addr}. Kettle's on."
    ],
    neutral: ['Hello, love.', 'You alright?', 'What can I do for you?', 'Hello there.', 'Busy, busy. What is it?'],
    cold: [
      'I know what you are.',
      "I've got nothing to say to you.",
      'Off you go.',
      'You should be ashamed of yourself.',
      "Don't you come round here."
    ],
    scared: [
      "Please. I'm on my own here.",
      'Take it, just take it.',
      "I won't say anything, I promise.",
      "I don't want any bother."
    ],
    thanks: [
      "Oh, you're a good one. Thank you, love.",
      'Bless you.',
      "I'll tell everyone what you did.",
      "You didn't have to. Thank you."
    ],
    bung: ["Oh, I can't take that. Well, if you insist.", "You're too good to me.", "I'll put it in the tin."],
    good: [
      "{When}, {did}. You're a good one, whatever they say.",
      'I still think about when {did}.',
      'Remember {when}? You {didLower}. Bless you.'
    ],
    bad: [
      "{When}, {did}. I haven't forgotten, love.",
      "After {when}, I don't know what to think of you.",
      'I remember {when}. When {did}.'
    ],
    heard: [
      'I heard {did}. Is that true, love?',
      'People are saying {did}.',
      "Someone told me {did}. I didn't believe it."
    ]
  },
  police: {
    first: ['Can I help you?', "Don't think I know you. Yet.", 'Name?', 'Afternoon.'],
    warm: [
      'Staying out of trouble?',
      'You again. Behaving, I hope.',
      "Morning. Don't make my day harder.",
      'Keeping your nose clean?'
    ],
    neutral: ['Move along.', 'Something I can help you with?', 'Keep walking.', 'All right?'],
    cold: [
      "I know what you're up to.",
      'Turn out your pockets. Just kidding. For now.',
      "Don't get comfortable.",
      "We'll be seeing more of each other, I think."
    ],
    scared: ['Just doing my job.', "I didn't see anything.", 'We never spoke.'],
    thanks: ['Thank you. Noted.', 'Appreciated, citizen.', 'That helps.'],
    bung: ["I didn't see that.", "Don't wave that about.", "What's this for?"],
    good: ['{When}, {did}. I remember that.', 'You {didLower} {when}. On the record, that is.'],
    bad: ["{When}, {did}. It's in my notebook.", "Don't think I've forgotten {when}."],
    heard: ['I hear {did}.', 'Word reaches us, you know. {Did}.']
  }
};

// Openers and closers a crowd adds now and then. Same chance for everyone, so a line is often just its core.
const TAGS: Record<string, { open: string[]; close: string[] }> = {
  estate: {
    open: ['Ere,', 'Listen,', 'Yo,', 'Swear down,', 'Bruv,', 'Honestly,'],
    close: [' Innit.', ' Yeah?', ' Trust.']
  },
  firm: { open: ['Listen.', 'Look.'], close: [' Understood?'] },
  trade: { open: ['Now then,', 'Right,', 'Well,'], close: [' Anything else?'] },
  cool: { open: ['Right.', 'Look,'], close: [] },
  posh: { open: ['Gosh,', 'Look,', 'Honestly,'], close: [' Anyway.', ' Must dash.'] },
  local: { open: ['Ooh,', 'Well,', 'Here,'], close: [' Mind how you go.', ' Bless.'] },
  police: { open: ['Right.', 'Okay.'], close: [] }
};

// What's around. Added after the core line sometimes, only where it's true right now.
const AROUND: Record<string, string[]> = {
  other: [
    "Don't look now, {other}'s watching.",
    "Keep your voice down, {other}'s about.",
    "{Other}'s been asking after you."
  ],
  heat: [
    'Police all over today. Watch yourself.',
    'Bit hot round here today, know what I mean?',
    "Old Bill's about. Keep it short."
  ],
  morning: ["Bit early for you, isn't it?", "You're up early.", 'Morning. Barely.'],
  evening: ['Getting late.', "Don't you ever sleep?", 'Long day?'],
  weekend: ["{Wd} and you're working. Course you are.", "Thought you'd be resting, it being {wd}."],
  item: ["What's that you've got there?", "Is that {item}? Don't tell me where from."]
};

// A person's own touches. addr: how they call you as they warm up (cold, neutral, warm). Lines go first.
const OWN: Partial<Record<NpcId, Record<string, string[]>>> = {
  ray: {
    addr: ['son', 'son', 'son'],
    warm: [
      "Kilnfield's got an order to it. You're starting to understand it.",
      "Sit down, son. Tell me what you're hearing."
    ],
    cold: ["You've had your chances, son.", "Son, I'd go home now."]
  },
  dex: {
    addr: ['bruv', 'my guy', 'my guy'],
    warm: ["The future's coming, and you're in it. Trust.", 'Big moves soon. Stick with me.'],
    cold: ['You again? Run along.', "Not now. I've got moves to make."]
  },
  shona: {
    warm: ['Your numbers have been right. That matters.', 'Two things. Then you can go.'],
    cold: ["Numbers don't lie. People do. You do."]
  },
  lee: { addr: ['you', 'you', 'you'], warm: ['Ray rates you. So I do.'], cold: ['Ray says who comes in. Not you.'] },
  taz: {
    addr: ['bro', 'bro', 'fam'],
    warm: [
      'Business is business, innit. And business is good.',
      "I've got a little something, if you're interested. Course you are."
    ],
    cold: ["Business is business. You're not business."]
  },
  kai: {
    addr: ['', '', ''],
    warm: ["Jaz says you're alright.", "I'm saving up. Don't tell no one."],
    cold: ["I'm just doing what Dex says."],
    neutral: ['Yeah.', 'Nothing.']
  },
  jaz: {
    addr: ['mate', 'mate', 'mate'],
    warm: ['You alright? Mum was asking after you.', "Kai's driving me mad. Anyway, you."],
    cold: ["Don't make me regret knowing you."]
  },
  ricky: {
    addr: ['pal', 'pal', 'pal'],
    warm: ["Inside, you learn who to trust. You I'd trust. Mostly."],
    cold: ['Inside, you learn who to trust. Nobody.']
  },
  sully: {
    addr: ['mate', 'mate', 'mate'],
    warm: ['Got anything going? You always have something going.'],
    neutral: ['Got anything going? Anything at all?']
  },
  bernie: {
    addr: ['sunshine', 'my friend', 'my friend'],
    warm: ["If it's not nailed down, I'll make you an offer. Specially for you."]
  },
  maureen: { addr: ['love', 'love', 'pet'], warm: ["You're one of the good ones. I don't care what they say."] },
  kostas: { warm: ["Chips are on me. Don't argue."], neutral: ['Chips or kebab?'] },
  billy: {
    addr: ['son', 'son', 'son'],
    warm: [
      'When I started on these docks there were four thousand of us. Now look.',
      'Sit down, son. Let me tell you about the old days.'
    ]
  },
  dawn: { addr: ['love', 'love', 'love'], warm: ["First one's on me. Don't spread it about."] },
  aisha: { addr: ['', 'darling', 'darling'], warm: ['Three for a tenner. For you, four.'] },
  femi: { addr: ['my friend', 'my friend', 'my friend'], warm: ["Everyone's welcome here. You especially."] },
  norma: { addr: ['young man', 'love', 'love'], cold: ["I've seen your sort come and go. Mostly go."] },
  dev: { addr: ['boss', 'boss', 'boss'], warm: ["Sit down, you look starved. Tea's on the house."] },
  kwame: { addr: ['my friend', 'my friend', 'my brother'], warm: ["Sit down, sit down. Your usual's coming."] },
  theo: { addr: ['mate', 'mate', 'mate'], warm: ["Yah, no, I'm totally good for it. You know that."] },
  julian: { addr: ['', '', ''], cold: ["This is a members' establishment. You are not a member."] },
  connie: { warm: ["Everything off those boats is mine. You're welcome to some of it."] },
  marek: { warm: ["Nothing comes through my yard I don't know about. Including you. You're fine."] },
  pat: { addr: ['', '', 'son'], warm: ["My family's been in Hollins Park longer than the trees. You'd fit in."] },
  gaz: { addr: ['mate', 'mate', 'mate'], warm: ["Bring me a car, I'll make it disappear. Like magic, me."] },
  deano: { addr: ['mate', 'mate', 'mate'], warm: ['You looking for someone who can get things? You found him.'] },
  kyle: { addr: ['bruv', 'bruv', 'bruv'], warm: ['Whatever you need, I know a bloke. Or I am the bloke.'] },
  reid: { neutral: ['Keeping out of trouble?'] },
  pike: { neutral: ["Move along. Unless you've got something for me."] },
  webb: { neutral: ["I'm not here for you. Not yet."] }
};
export { CROWDS, BANK, TAGS, AROUND, OWN };
