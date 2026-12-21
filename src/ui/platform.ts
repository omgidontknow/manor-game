import { S } from '../state.ts';
import { KEY, UI } from '../core.ts';
import { showReport } from './report.ts';
import { render } from './render.ts';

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
