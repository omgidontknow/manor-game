// Small personal asks people make of the player, with a deadline. Doing one is remembered; so is letting them down,
// but only if the ask actually reached you. t: what they say; l: the action; done: what happens; cost: cash; days: deadline.
import type { AskDef, NpcId } from '../types.ts';
const ASKS: Partial<Record<NpcId, AskDef[]>> = {
  jaz: [
    {
      k: 'kai-home',
      mem: 'Walked me home',
      t: "Can you walk Kai home from the rec tonight? He won't listen to me.",
      l: 'Walk Kai home',
      done: 'You walked Kai back to Ferndale. He pretended not to need it.',
      days: 1,
      also: [['kai', 1]]
    },
    {
      k: 'mum-shop',
      mem: 'Took shopping round to my mum',
      t: "Mum's not well. Could you drop some shopping round hers this week?",
      l: "Take shopping round to Jaz's mum",
      done: 'You dropped two bags round. His mum made you stay for tea.',
      cost: 15,
      days: 3
    }
  ],
  maureen: [
    {
      k: 'mind-shop',
      mem: 'Minded the laundrette for me',
      t: "Could you mind the laundrette for an hour tomorrow? I've got the doctor's.",
      l: 'Mind the laundrette for Maureen',
      done: "An hour of folding other people's towels. Maureen was very grateful.",
      days: 2
    }
  ],
  kostas: [
    {
      k: 'delivery',
      mem: 'Ran my delivery for me',
      t: "My driver's off. Can you take a big order up to North Tower tomorrow?",
      l: "Run Kostas's delivery",
      done: 'Four bags of kebabs up nine flights. The lift was broken. Kostas nodded at you.',
      days: 2
    }
  ],
  bernie: [
    {
      k: 'van',
      mem: 'Helped me move my stock',
      t: 'Need a hand moving stock out the back before the inspectors come {due}.',
      l: 'Help Bernie move his stock',
      done: "You moved boxes Bernie definitely didn't want inspected.",
      days: 2
    }
  ],
  sully: [
    {
      k: 'tenner',
      mem: 'Lent me a tenner',
      t: 'Lend us a tenner till {due}? Swear down.',
      l: 'Lend Sully £10',
      done: 'Sully took the tenner like it was a lifeline.',
      cost: 10,
      days: 2
    }
  ],
  kai: [
    {
      k: 'cover',
      mem: 'Backed up my story',
      t: 'If anyone asks, I was with you the other night. Yeah?',
      l: "Back up Kai's story",
      done: "You told Pike Kai was with you that night. Pike didn't believe it but wrote it down.",
      days: 2
    }
  ],
  taz: [
    {
      k: 'lookout',
      mem: 'Kept lookout for me',
      t: 'Watch the end of the walkway for me tonight? Just shout if you see blue.',
      l: 'Keep lookout for Taz',
      done: 'A quiet night. Taz bumped your fist when he packed up.',
      days: 1
    }
  ],
  shona: [
    {
      k: 'count',
      mem: 'Helped me with the count',
      t: 'I need a second pair of eyes on the count tonight. Someone I trust.',
      l: 'Help Shona with the count',
      done: 'You counted with Shona until two. It came out right.',
      days: 1
    }
  ],
  ricky: [
    {
      k: 'probation',
      mem: 'Came with me to probation',
      t: 'Come with me to see my probation officer? I lose my rag in there.',
      l: 'Go with Ricky to probation',
      done: 'You sat in a waiting room for an hour. Ricky kept his temper.',
      days: 2
    }
  ],
  nadia: [
    {
      k: 'car',
      mem: 'Lent me £50 for the car',
      t: "My car's in the garage. Can you lend me fifty for the part? You'll get it back.",
      l: 'Lend Nadia £50',
      done: 'Nadia counted it, nodded and was gone.',
      cost: 50,
      days: 2
    }
  ],
  dawn: [
    {
      k: 'barrels',
      mem: 'Helped me with the barrels',
      t: "Delivery's early tomorrow and my back's gone. Help me with the barrels?",
      l: 'Help Dawn with the barrels',
      done: 'Six barrels down the cellar steps. Dawn poured you a pint after.',
      days: 2
    }
  ],
  billy: [
    {
      k: 'hospital',
      mem: 'Took me to the hospital and sat with me',
      t: "They've got me in for tests {due}. Would you run me there? Hate buses.",
      l: 'Take Billy to the hospital',
      done: 'You sat with Billy through two hours of stories about the 1970s.',
      days: 3
    }
  ],
  aisha: [
    {
      k: 'stall',
      mem: 'Watched my stall',
      t: "Watch my stall {due} morning? My boy's got a match.",
      l: "Watch Aisha's stall",
      done: 'You sold three handbags and a fake watch. Aisha said you were a natural.',
      days: 2
    }
  ],
  kwame: [
    {
      k: 'sign',
      mem: 'Helped me clean my window',
      t: 'Someone tagged my shop window. Help me get it off before the council sees it {due}?',
      l: 'Help Kwame clean his window',
      done: 'An hour with a scraper. Kwame gave you a free cut.',
      days: 2
    }
  ],
  theo: [
    {
      k: 'loan',
      mem: 'Lent me £80',
      t: "I owe some people. Could you possibly lend me eighty? I'll pay you back, honestly.",
      l: 'Lend Theo £80',
      done: "Theo nearly cried. He won't pay it back.",
      cost: 80,
      days: 2
    }
  ],
  lee: [
    {
      k: 'drive',
      mem: 'Did my drop-off for me',
      t: "Ray wants something dropped off. I can't be seen there. You can.",
      l: "Do Lee's drop-off",
      done: 'You dropped an envelope at an address in Saltwharf. Lee grunted when you told him.',
      days: 1
    }
  ]
};
// Burner texts: short messages from people you're close to. Picked by how they feel about you, or by their place in your crew.
// A text that says something happened is sent only when it did: [words, the condition that makes it true]
// (sim/character.ts TEXT_TRUE). Plain strings claim nothing and can be sent any night.
const TEXTS: Record<string, (string | [string, string])[]> = {
  warm: [
    'You about later?',
    "Pint at the Crown if you're around",
    "Heard you're doing alright. Don't get cocky",
    'Mum says hi',
    'Keep your head down this week yeah'
  ],
  crew: [
    ['Sorted. Same again tomorrow?', 'ranToday'],
    ['Bit lively tonight, police about', 'policeNear'],
    ["Shout if there's work", 'wantsWork'],
    ['Here if you need me', 'wantsWork']
  ],
  corner: [
    ['All quiet on the corner', 'quietHere'],
    ['Need more stock soon', 'lowStock']
  ],
  cold: [
    "You've got a nerve",
    "Don't come round here",
    'I know what you did',
    'Funny how you only call when you want something'
  ],
  hostile: ["You'll get yours", 'Watch your back', 'Everyone knows what you are', "I'm not done with you"]
};
export { ASKS, TEXTS };
