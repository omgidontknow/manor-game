import type { Word } from '../types.ts';

// Find an element on the page by id. Imports nothing, so any screen module can use it while loading.
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

// A night's word on the street: one line, or several.
// The night's word as a list: older saves hold a single one; an empty list is nothing heard (not one empty word).
const wordList = (w: Word | Word[]): Word[] => (!w.length || Array.isArray(w[0]) ? (w as Word[]) : [w as Word]);

export { $, wordList };
