// Fill the shared tables, in the order the rules were written to expect. Runs once, after all content has loaded.
import { initVerbs } from './verbs.ts';
import { initNovaks } from './novaks.ts';
import { initOwn } from './own.ts';
import { initStories } from './stories.ts';

initVerbs();
initNovaks();
initOwn();
initStories();
