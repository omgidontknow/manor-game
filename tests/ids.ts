// Type-level test, checked by `tsc -p .` (npm run check): a misspelt id must fail to compile.
// Each line below is a deliberate typo. If one ever stops being an error, @ts-expect-error fails the check.
import type { BoroughId, FirmId, NpcId, PlaceId, RacketFirm } from '../src/types.ts';
import { N } from '../src/state.ts';

// @ts-expect-error not a person
export const person: NpcId = 'dexx';
// @ts-expect-error not a place
export const place: PlaceId = 'arhces';
// @ts-expect-error not a firm
export const firm: FirmId = 'novaks';
// @ts-expect-error your own firm only runs rackets; it isn't one of the city's firms
export const own: FirmId = 'own';
// @ts-expect-error not a borough
export const borough: BoroughId = 'kfx';
// @ts-expect-error a borough is not a place
export const boroughAsPlace: PlaceId = 'kf';
export const ownRacket: RacketFirm = 'own'; // fine
// @ts-expect-error not a person
export const lookup = () => N(S, 'rey');
