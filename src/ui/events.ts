import { S } from '../current.ts';
import { EVENTS } from '../sim/stories.ts';
import { $ } from './dom.ts';
import { dispatch } from './dispatch.ts';
import { render } from './render.ts';
import { words } from '../tell.ts';

function showEvent() {
  const id = S.event;
  if (!id) return;
  const e = EVENTS[id];
  $('sheet').innerHTML =
    `<h2 id="rTitle">${typeof e.title === 'function' ? e.title(S) : e.title}</h2><p>${e.text(S)}</p><div class="acts">${e.choices.map((c, i: number) => `<button class="act" data-ev="${i}" ${c.ok && !c.ok(S) ? 'disabled' : ''}>${c.l}${c.h ? `<small>${c.h}</small>` : ''}</button>`).join('')}</div>`;
  $('modal').classList.add('open');
}
$('sheet').addEventListener('click', e => {
  const b = (e.target as HTMLInputElement).closest<HTMLButtonElement>('[data-ev]');
  if (!b || b.disabled) return;
  const r = dispatch({ type: 'choose', i: Number(b.dataset.ev) });
  if (!r.ok) return;
  const out = words(r.told ?? '');
  $('sheet').innerHTML =
    `<h2 id="rTitle">What happened</h2><p>${out}</p><div class="btns"><button class="go" id="closeE">Carry on</button></div>`;
  $('closeE').onclick = () => {
    $('modal').classList.remove('open');
    render();
  };
  $('closeE').focus();
});
export { showEvent };
