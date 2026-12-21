import { S } from '../state.ts';
import { chooseEvent } from '../sim/turn.ts';
import { EVENTS } from '../sim/stories.ts';
import { $ } from './dom.ts';
import { save } from './platform.ts';
import { render } from './render.ts';

function showEvent() {
  const id = S.event;
  if (!id) return;
  const e = EVENTS[id];
  $('sheet').innerHTML =
    `<h2 id="rTitle">${typeof e.title === 'function' ? e.title() : e.title}</h2><p>${e.text()}</p><div class="acts">${e.choices.map((c, i) => `<button class="act" data-ev="${i}" ${c.ok && !c.ok() ? 'disabled' : ''}>${c.l}${c.h ? `<small>${c.h}</small>` : ''}</button>`).join('')}</div>`;
  $('modal').classList.add('open');
}
document.getElementById('sheet').addEventListener('click', e => {
  const b = (e.target as HTMLInputElement).closest<HTMLButtonElement>('[data-ev]');
  if (!b || b.disabled) return;
  const out = chooseEvent(+b.dataset.ev);
  if (out == null) return;
  save();
  $('sheet').innerHTML =
    `<h2 id="rTitle">What happened</h2><p>${out}</p><div class="btns"><button class="go" id="closeE">Carry on</button></div>`;
  $('closeE').onclick = () => {
    $('modal').classList.remove('open');
    render();
  };
  $('closeE').focus();
});
export { showEvent };
