import { S } from '../state.js';
import { KEY, UI } from '../core.js';
import { showReport } from './report.js';
import { render } from './render.js';

const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
  } catch (e) {}
};
UI.changed = () => {
  save();
  render();
};
UI.dayEnded = () => {
  save();
  render();
  showReport();
};
export { save };
