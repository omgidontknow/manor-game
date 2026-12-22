// Your phone (backlog 65). You start with none. A handset comes from Bernie, from a stolen phone he clears for you,
// or with the dealer's line when he gets out; it works only while it has credit, bought or lifted a week at a time.
// Running a firm puts you on the firm's phones: they always work. People text you only when your phone works;
// without one, you hear things in person.
import { T } from '../tuning.ts';
import { NPCS } from '../content/people.ts';
import { N, keys, short } from '../state.ts';
import { firmsYouControl } from './own.ts';
import type { GameState, NpcId } from '../types.ts';

// The firm keeps you in phones once you run one.
const firmPhone = (S: GameState) => firmsYouControl(S).length > 0;
// Whether people can reach you by phone right now.
const phoneOn = (S: GameState) => firmPhone(S) || (!!S.handset && S.credit > S.day);
// A week's credit on top of whatever's left. [INVENTED: credit by the week; real pay-as-you-go credit usually lasts]
function topUp(S: GameState, days = T.phone.creditDays) {
  S.credit = Math.max(S.credit || 0, S.day) + days;
}
// Who can pass you word tonight: someone who knows you, and, without a phone, only someone you were with today.
function canTell(S: GameState, who: string) {
  const id = (keys(NPCS) as NpcId[]).find(i => i === who || short(i) === who);
  if (!id) return true; // not a person (the Gazette, a rumour you overheard)
  return !!N(S, id).met && (phoneOn(S) || (S.withToday || []).includes(id));
}
// Whether word from this person tonight came by phone: they know you, your phone works, and you didn't see them today.
function byPhone(S: GameState, who: string) {
  const id = (keys(NPCS) as NpcId[]).find(i => i === who || short(i) === who);
  return !!id && !!N(S, id).met && !((N(S, id).out || 0) > S.day) && phoneOn(S) && !(S.withToday || []).includes(id);
}
export { firmPhone, phoneOn, topUp, canTell, byPhone };
