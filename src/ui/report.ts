import { S } from '../current.ts';
import { dateLong, money } from '../core.ts';
import { $, wordList } from './dom.ts';
import { dispatch } from './dispatch.ts';
import { esc } from './voice.ts';
import { showEvent } from './events.ts';
import { render } from './render.ts';
import { lineText, words } from '../tell.ts';

function showReport() {
  const r = S.report;
  if (!r) return;
  const a = r.arrest;
  $('sheet').innerHTML = `<h2 id="rTitle">End of ${dateLong(r.day)}</h2>
  <p class="sub">${a ? 'A bad night.' : r.end > r.start ? 'A decent day.' : r.end < r.start ? 'Down on the day.' : 'Nothing gained, nothing lost.'}</p>
  ${a ? `<div class="word" style="border-color:var(--brick)"><small>Arrested</small><p>DS Webb knocked at 5am. You spent the night in a cell and were released under investigation. They seized ${money(a.seized)} in cash${a.items ? ` and ${a.items} item${a.items > 1 ? 's' : ''}` : ''}. ${a.sol ? 'Your solicitor had you out by breakfast.' : 'You lose tomorrow morning.'} Every officer in Kilnfield knows your face now.</p></div>` : ''}
  <table><tr><td>Started with</td><td>${money(r.start)}</td></tr>
  <tr><td>Earned</td><td class="good">+${money(r.earned)}</td></tr>
  <tr><td>Spent${r.rent ? ' (including rent ' + money(r.rent) + ')' : ''}</td><td class="bad">−${money(r.spent)}</td></tr>
  ${r.repaid ? `<tr><td>Paid off debt</td><td class="bad">−${money(r.repaid)}</td></tr>` : ''}<tr><td>Ended with</td><td>${money(r.end)}</td></tr>
  ${r.goods ? `<tr><td>Unsold goods</td><td>${r.goods}${r.worth != null ? `, worth about ${money(r.worth)}` : ''}</td></tr>` : ''}
  ${r.debt ? `<tr><td>Owed to the landlord</td><td class="bad">${money(r.debt)}</td></tr>` : ''}</table>
  <h3 style="font-size:22px">What happened</h3>
  <ul>${r.lines.map(l => `<li class="${l.c}">${esc(lineText(l))}</li>`).join('') || '<li class="empty">Nothing much.</li>'}</ul>
  <div class="word"><small>Word on the street</small>${wordList(r.word)
    .map(w =>
      w[2] === 'line'
        ? `<p>${esc(words(w[1]))}</p>`
        : w[2] === 'text'
          ? `<p><b>Text from ${w[0]}:</b> ${words(w[1])}${w[3] ? `<span class="tipwhere">★ ${esc(w[3])}</span>` : ''}</p>`
          : `<p><b>${w[0]}:</b> “${words(w[1])}”${w[3] ? `<span class="tipwhere">★ ${esc(w[3])}</span>` : ''}</p>`
    )
    .join('')}</div>
  <div class="btns"><button class="go" id="closeR">Next</button></div>`;
  $('modal').classList.add('open');
  $('closeR').focus();
  $('closeR').onclick = () => {
    dispatch({ type: 'dismiss' });
    if (S.event) {
      showEvent();
      return;
    }
    $('modal').classList.remove('open');
    render();
  };
}
export { showReport };
