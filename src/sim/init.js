// Fill the shared tables, in the order the rules were written to expect. Runs once, after all content has loaded.
import { initVerbs } from './verbs.js';
import { initNovaks } from './novaks.js';
import { initOwn } from './own.js';
import { initStories } from './stories.js';

initVerbs();
initNovaks();
initOwn();
initStories();
