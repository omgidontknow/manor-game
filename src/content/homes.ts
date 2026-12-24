// Places to live. Each home limits how much you can keep there, how many eyes see who visits,
// and what it says about you. Rent is weekly; moving costs two weeks up front.
// eyes: how fast comings and goings give your address away (1 = an estate where everyone watches).
import { LOCS } from './places.ts';
import { FACTS } from './facts.ts';
import { N, regard } from '../state.ts';
import type { Action, ActionSrc, HomeDef, Place } from '../types.ts';

const HOMES: Record<string, HomeDef> = {
  flat: {
    n: 'Your flat',
    loc: 'flat',
    rent: 120,
    cap: 6,
    eyes: 1,
    landlord: 'Your landlord',
    neighbour: 'sully',
    b: 'kf'
  },
  tower: {
    n: 'Flat in South Tower',
    into: 'a flat in South Tower',
    loc: 'tower',
    rent: 130,
    cap: 6,
    eyes: 1,
    landlord: 'Your landlord',
    neighbour: 'sully',
    b: 'kf',
    offer: {
      at: 'ferndale',
      by: 'sully',
      personal: 1,
      tell: "There's a flat going in South Tower. Same estate, different door. I know the bloke.",
      l: 'Take the flat Sully knows about',
      h: "A flat going in South Tower. Same estate, new door the police don't know"
    }
  },
  room: {
    n: 'Room above the Olympia',
    into: 'the room above the Olympia',
    loc: 'olyroom',
    rent: 90,
    cap: 3,
    eyes: 0.35,
    landlord: 'Kostas',
    neighbour: 'kostas',
    b: 'kf',
    offer: {
      at: 'olympia',
      by: 'kostas',
      personal: 1,
      tell: "The room upstairs is empty. I don't rent it to just anyone.",
      l: "Rent Kostas's room upstairs",
      h: "Small, but only Kostas sees who comes and goes. He'll know your business",
      ok: S => N(S, 'kostas').met && regard(S, 'kostas') >= 2,
      no: 'Kostas only rents to people he trusts'
    }
  },
  wharf: {
    n: 'Wharfside flat',
    into: 'a Wharfside flat',
    loc: 'wharfflat',
    rent: 220,
    cap: 15,
    eyes: 0.5,
    landlord: 'The letting agent',
    neighbour: 'dawn',
    b: 'salt',
    offer: {
      at: 'agents',
      by: 'ollie',
      l: 'Take a Wharfside flat from Ollie',
      h: "Room for stock and a crew meeting. Fewer eyes, but it's Connie's side of the river"
    }
  }
};
const HOME_LOCS = {
  tower: {
    n: 'Your flat, South Tower',
    s: 'Home',
    x: 452,
    y: 366,
    b: 'kf',
    hidden: 1,
    home: 1,
    who: 'Just you',
    d: 'Another flat on Ferndale. Thin walls, a view of North Tower.'
  },
  olyroom: {
    n: 'Your room above the Olympia',
    s: 'Home',
    x: 712,
    y: 498,
    b: 'kf',
    hidden: 1,
    home: 1,
    who: 'Just you',
    d: 'One room, a kettle and the smell of chips. Kostas hears every footstep on the stairs.'
  },
  wharfflat: {
    n: 'Your Wharfside flat',
    s: 'Home',
    x: 960,
    y: 740,
    b: 'salt',
    hidden: 1,
    home: 1,
    who: 'Just you',
    d: 'A new-build by the water. Concierge desk nobody sits at. Room to think.'
  }
} satisfies Record<string, Place>;
Object.assign(LOCS, HOME_LOCS);
LOCS.flat.home = 1;
const HOME_ACTS = [
  {
    l: "Leave what you're carrying here",
    free: 1,
    needs: [['carrying'], ['homeRoom']],
    hint: [
      [['!carrying'], "You're not carrying anything"],
      [['homeRoom'], 'Free. Only what you carry can be searched. {room}'],
      [null, "There's no room left here"]
    ],
    do: [['stashHome']]
  },
  {
    l: 'Pick up what you left here',
    free: 1,
    h: 'Free',
    needs: [['homeHas']],
    hint: '{homeStashed} here',
    do: [['collectHome'], ['say', "Picked up everything you'd left at home."]]
  },
  {
    l: 'Pay the landlord',
    needs: [['inDebt'], ['cash', 0.01]],
    hint: [
      [['inDebt'], 'You owe {debt}{lockedNote}'],
      [null, "You don't owe anything. Your {rentNext}"]
    ],
    do: [['payLandlord']]
  },
  {
    l: 'Lie low',
    h: "Stay in. The streets cool off you faster. It won't undo what the police already have",
    needs: [['notLocked']],
    do: [
      ['set', 'low', true],
      ['say', 'You stayed in and watched the street from the window.']
    ]
  },
  {
    l: 'Change your look',
    once: 1,
    h: '£30. Ditch the {look}, new trainers, a haircut',
    needs: [['cash', 30], ['hoodieKnown']],
    hint: [
      [['hoodieKnown'], '£30. Ditch the {look}, new trainers, a haircut'],
      [null, "You don't know of any description of you to shake off. Ask around first"]
    ],
    do: [
      ['spend', 30],
      ['shakeDescription'],
      ['say', "Binned the {lookBefore} and got a haircut. That description doesn't fit you any more.", 'good']
    ]
  }
] satisfies ActionSrc[] as unknown as Action[];
Object.assign(FACTS, { raid: { t: 'Police raided your home and found stolen goods or drugs', w: 4 } });
export { HOMES, HOME_ACTS, HOME_LOCS };
