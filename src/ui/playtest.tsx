// The playtest card: live voices, the hidden numbers, replays and a new game.
import { useRef, useState } from 'preact/hooks';
import { LOCS } from '../content/places.ts';
import { NPCS } from '../content/people.ts';
import { N, keys, short } from '../state.ts';
import { S } from '../current.ts';
import { ARREST_AT, KEY, WARN_AT, bernieRate, factText, strength } from '../core.ts';
import { fam, searchChance } from '../sim/police.ts';
import { bossName } from '../sim/arches.ts';
import { aw } from '../sim/standing.ts';
import { closeness } from '../sim/news.ts';
import { words } from '../tell.ts';
import { LOG_KEY, cmdLog } from './platform.ts';
import { checkReplay, dispatch, newSeed, replayText, bugText } from './dispatch.ts';
import { SAMPLE } from './voice.ts';
import { closeSheet, showIntro } from './sheet.tsx';
import { closeMenu } from './tabs.tsx';
import { render } from './render.tsx';
import type { NpcId } from '../types.ts';

// The hidden numbers, for playtesting only.
function Numbers() {
  const list = (x: string[], none: string) => x.join(', ') || none;
  return (
    <>
      <p>
        Officers who know your face:{' '}
        {list(
          keys(NPCS)
            .filter(id => NPCS[id].police && fam(S, id) > 0.05)
            .map(id => `${short(id)} ${fam(S, id).toFixed(1)}`),
          'none'
        )}
        .
      </p>
      <p>
        {' '}
        Case strength: <b>{Math.round(strength(S) * 10) / 10}</b> (warnings from {WARN_AT}, arrest at {ARREST_AT}).
      </p>
      <p>
        Area attention:{' '}
        {list(
          keys(S.area)
            .filter(k => S.area[k]! > 0)
            .map(k => `${LOCS[k].s || LOCS[k].n} ${S.area[k]!.toFixed(1)}`),
          'none'
        )}
        .
      </p>
      <p>
        Police facts:{' '}
        {Object.keys(S.facts)
          .map(k => `${words(factText(S, k))} (weight ${S.facts[k].w}${S.facts[k].known ? ', known' : ''})`)
          .join('; ') || 'none'}
        .
      </p>
      <p>
        Bernie pays {Math.round(bernieRate(S, 'phone') * 100)}% for phones, {Math.round(bernieRate(S, 'goods') * 100)}%
        for goods. Stop-and-search chance here: {Math.round(searchChance(S, S.sel) * 100)}%.
      </p>
      <p>
        Closest to you (0–10):{' '}
        {list(
          keys(NPCS)
            .map((id): [NpcId, number] => [id, closeness(S, id)])
            .filter(x => x[1] >= 0.5)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10)
            .map(([id, c]) => `${short(id)} ${c.toFixed(1)}`),
          'nobody yet'
        )}
        . News waiting: {(S.held || []).length}.
      </p>
      <p>
        Who knows of you (0–10):{' '}
        {list(
          keys(NPCS)
            .filter(id => aw(S, id) >= 0.5)
            .sort((a, b) => aw(S, b) - aw(S, a))
            .map(id => `${short(id)} ${aw(S, id).toFixed(1)}`),
          'nobody yet'
        )}{' '}
        (Ray sees you from 4, Kostas from 6). Arches: boss {bossName(S)}, grip {S.ar.grip.toFixed(1)}, Webb's case on
        Ray {S.ar.webbRay!.toFixed(1)}/12{S.ar.backed ? `, you backed ${short(S.ar.backed)}` : ''}
        {S.ar.war ? ', at war' : ''}.
      </p>
      <p>
        People (trust / fear / respect):{' '}
        {keys(NPCS)
          .map(id => {
            const x = N(S, id);
            return `${short(id)} ${x.t.toFixed(1)}/${x.fe.toFixed(1)}/${x.r.toFixed(1)}`;
          })
          .join(', ')}
        .
      </p>
    </>
  );
}

// "New game" asks twice: the first tap arms it for three seconds.
function NewGame() {
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const tap = () => {
    clearTimeout(timer.current);
    if (!armed) {
      setArmed(true);
      timer.current = setTimeout(() => setArmed(false), 3000);
      return;
    }
    setArmed(false);
    localStorage.removeItem(KEY);
    localStorage.removeItem(LOG_KEY);
    dispatch({ type: 'new', seed: newSeed() });
    closeSheet();
    closeMenu();
    render();
    showIntro();
  };
  return (
    <button class="end" id="newGame" onClick={tap}>
      {armed ? 'Tap again to wipe your save' : 'New game'}
    </button>
  );
}

function Replay() {
  const [text, setText] = useState<string | null>(null),
    [result, setResult] = useState(''),
    out = useRef<HTMLTextAreaElement>(null);
  return (
    <div id="replayBox" class="dbg" hidden={!S.debug}>
      <p id="replayInfo">
        {S.debug
          ? cmdLog.whole
            ? `Replay: ${cmdLog.cmds.length} commands since this game began.`
            : `Replay: ${cmdLog.cmds.length} commands kept so far (this game can't be replayed from the start).`
          : ''}
      </p>
      <div class="btns">
        <button
          class="end"
          id="replayCopy"
          onClick={() => {
            setText(replayText());
            setTimeout(() => out.current?.select());
          }}
        >
          Show the replay
        </button>{' '}
        <button class="end" id="replayCheck" onClick={() => setResult(checkReplay())}>
          Check the replay
        </button>
      </div>
      <p id="replayResult">{result}</p>
      <textarea
        id="replayOut"
        ref={out}
        readOnly
        rows={4}
        style={{ width: '100%', display: text == null ? 'none' : '' }}
        value={text ?? ''}
        aria-label="Replay: the seed and every command so far"
      />
    </div>
  );
}

// One tap copies this game's seed and every command so far: pasted into a chat with Claude, it rebuilds the game
// exactly, so a bug can be traced to the move that caused it.
function BugCopy() {
  const [done, setDone] = useState('');
  return (
    <p style={{ margin: '4px 0 8px' }}>
      <button
        class="end"
        id="bugCopy"
        onClick={() =>
          navigator.clipboard.writeText(bugText()).then(
            () => setDone('Copied. Paste it into your message, with what went wrong.'),
            () => setDone("Couldn't copy here. Tick the hidden heat numbers below, then Show the replay.")
          )
        }
      >
        Copy this game for a bug report
      </button>{' '}
      <span class="who">{done}</span>
    </p>
  );
}
function Playtest() {
  return (
    <>
      <h3>Playtest</h3>
      <label class="chk">
        <input
          type="checkbox"
          id="voicesChk"
          checked={S.voices === true}
          disabled={!SAMPLE}
          onChange={e => {
            dispatch({ type: 'view', voices: e.currentTarget.checked });
            render();
          }}
        />{' '}
        Live voices by Claude (experimental; ✦ marks their lines)
      </label>
      <p class="who" id="voiceState" style={{ margin: 0 }}>
        {!SAMPLE
          ? "People speak from the written phrasebank. Live voices need Claude, which isn't available on this page."
          : S.voices === true
            ? 'Live voices are on: Claude rewrites what people say. The first conversation asks for your permission.'
            : 'People speak from the written phrasebank. Tick to have Claude rewrite lines live (experimental).'}
      </p>
      <BugCopy />
      <label class="chk">
        <input
          type="checkbox"
          id="debug"
          checked={!!S.debug}
          onChange={e => {
            dispatch({ type: 'view', debug: e.currentTarget.checked });
            render();
          }}
        />{' '}
        Show the hidden heat numbers
      </label>
      <div id="dbg" class="dbg">
        {S.debug ? <Numbers /> : null}
      </div>
      <Replay />
      <div class="btns" style={{ marginTop: '12px' }}>
        <NewGame />
      </div>
    </>
  );
}
export { Playtest };
