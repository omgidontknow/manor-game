"""Interface smoke test: random taps at phone size, no page errors, no meters on screen."""
import random, sys, os
from playwright.sync_api import sync_playwright
# Use the system Chrome if there is one (set CHROME to point elsewhere), else Playwright's own Chromium.
_c = os.environ.get('CHROME') or ('/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None)
CHROME = {'executable_path': _c} if _c else {}
HTML = os.environ.get('MANOR_HTML') or 'file://' + os.path.abspath(os.path.join(os.path.dirname(__file__), '../dist/manor.html'))
def run(seed=3, steps=150, w=390, h=844):
    random.seed(seed); fails = []
    with sync_playwright() as p:
        b = p.chromium.launch(**CHROME)
        pg = b.new_page(viewport={'width': w, 'height': h})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(HTML); pg.wait_for_timeout(300)
        for _ in range(steps):
            for _ in range(3):
                if pg.is_visible('#closeR'): pg.click('#closeR')
                if pg.is_visible('[data-ev]'):
                    ev = [x for x in pg.query_selector_all('[data-ev]') if x.is_enabled()]; random.choice(ev).click()
                if pg.is_visible('#closeE'): pg.click('#closeE')
            locs = pg.eval_on_selector_all('.loc', 'els=>els.map(e=>e.dataset.id)')
            pg.eval_on_selector(f'.loc[data-id="{random.choice(locs)}"]', 'e=>e.dispatchEvent(new MouseEvent("click",{bubbles:true}))')
            if random.random() < .4 and pg.query_selector('.pchip'): random.choice(pg.query_selector_all('.pchip')).click()
            btns = [x for x in pg.query_selector_all('.act') if x.is_enabled()]
            if btns: random.choice(btns).click()
        if errs: fails.append('page errors: ' + '; '.join(errs[:3]))
        # No meters: nothing bar-like and no hidden numbers outside the debug panel.
        meters = pg.evaluate("[...document.querySelectorAll('.bar,meter,progress')].filter(e=>!e.closest('#dbg')&&e.offsetParent).length")
        if meters: fails.append(f'{meters} meter-like elements on screen')
        txt = pg.evaluate("[...document.body.querySelectorAll('main,section')].map(e=>e.innerText).join(' ')")
        import re
        if re.search(r'\b(trust|fear|respect|awareness|familiarity)\s*[:=]?\s*-?\d', txt, re.I): fails.append('a hidden value is shown as a number')
        mw = pg.evaluate("document.getElementById('mapwrap').getBoundingClientRect().width")
        if abs(mw - w) > 2: fails.append(f'map is {mw}px wide, screen is {w}px')
        # History shows the last 5 days, older ones on request, and folds back
        pg.goto(HTML + '#dev'); pg.reload(); pg.wait_for_timeout(300)
        # Reload with a night report waiting, so the sheet opens with it (and must close once it's dealt with).
        pg.evaluate("()=>{const M=window.__manor;M.S.event=null;M.S.slot=3;M.endDay();M.save()}"); pg.reload(); pg.wait_for_timeout(300)
        pg.evaluate("()=>{const M=window.__manor,S=M.S;for(let i=0;i<20;i++){S.slot=3;M.endDay();S.report=null;S.event=null}document.getElementById('modal').classList.remove('open');M.render()}")
        if pg.evaluate("document.getElementById('modal').classList.contains('open')"): fails.append('the sheet stayed open with nothing waiting')
        n = [pg.locator('#diary details').count()]
        pg.click('#diaryMore'); n.append(pg.locator('#diary details').count())
        pg.click('#diaryLess'); n.append(pg.locator('#diary details').count())
        if n != [5, 12, 5]: fails.append(f'History should show 5 days, then 12, then 5 again: got {n}')
        pg.evaluate("()=>{const M=window.__manor,S=M.S;S.journal=Array.from({length:15},(_,i)=>({d:S.day-1-i,w:'Ricky',t:'Heard about you.'}));M.render()}")
        m = [pg.locator('#talkabout li:not(:has(button)):not(.dayhd)').count()]
        pg.click('#talkMore'); m.append(pg.locator('#talkabout li:not(:has(button)):not(.dayhd)').count())
        pg.click('#talkLess'); m.append(pg.locator('#talkabout li:not(:has(button)):not(.dayhd)').count())
        if m != [4, 10, 4]: fails.append(f'What people say should show 4, then 10, then 4 again: got {m}')
        # A day shows once, as a heading, however many lines share it
        pg.evaluate("()=>{const M=window.__manor,S=M.S;S.journal=[0,0,0,1,1].map(k=>({d:S.day-1-k,w:'Ricky',t:'Heard about you.'}));M.render()}")
        hd = pg.locator('#talkabout li.dayhd').all_inner_texts(); body = ' '.join(pg.locator('#talkabout li:not(.dayhd)').all_inner_texts())
        if len(hd) != 2 or len(set(hd)) != 2 or 'Day ' in body or 'Last night' in body: fails.append(f'Days should head the list once each: headings {hd}')
        # The status bar counts what's on you the same way the list does: an order you're holding is an item, deals are deals
        pg.evaluate("()=>{const M=window.__manor,S=M.S;S.goods=[{n:'Scooter',v:133,k:'goods'}];S.order={item:'pair of designer sunglasses',at:'high',pay:120,got:true};S.supply=3;M.render()}")
        sl = pg.inner_text('#sline'); li = pg.locator('#stash li:not(.who)').count()
        if '2 items' not in sl or '3 deals' not in sl or li != 3: fails.append(f'status bar and On you disagree: {sl!r}, {li} lines')
        # Dates, never day numbers, anywhere on screen
        txt = pg.inner_text('body')
        import re as _re
        if _re.search(r'\b[Dd]ay \d+\b', txt): fails.append('a day number is on screen: ' + _re.search(r'.{30}\b[Dd]ay \d+\b.{10}', txt, _re.S).group(0))
        # Every place in view has its name showing, whatever the zoom
        pg.evaluate("()=>{const M=window.__manor,S=M.S;S.seen=Object.keys(M.LOCS).filter(l=>!M.LOCS[l].hidden);S.vb=[-120,-40,1500,1200];M.render()}")
        for z in [1, 1.6, 2.4, 3.5]:
            pg.evaluate(f"()=>{{const M=window.__manor,S=M.S;S.zoom={z};S.pan=[600,460];M.render()}}")
            d, n = pg.evaluate("""()=>{const svg=document.querySelector('#mapwrap svg'),vb=svg.viewBox.baseVal,L=window.__manor.LOCS;
              const g=[...svg.querySelectorAll('.loc')].filter(e=>{const l=L[e.dataset.id];return l.x>=vb.x&&l.x<=vb.x+vb.width&&l.y>=vb.y&&l.y<=vb.y+vb.height});return [g.length,g.filter(e=>e.querySelector('text')).length]}""")
            if d != n: fails.append(f'zoom {z}: {d - n} of {d} places in view have no name')
            sizes = pg.evaluate("()=>[...new Set([...document.querySelectorAll('#mapwrap svg .loc text')].map(e=>e.style.fontSize))]")
            if len(sizes) != 1: fails.append(f'zoom {z}: place names at {len(sizes)} different sizes {sizes}')
        # A redraw keeps what didn't change (step 9): a selection in a card survives, an opened History day stays open,
        # and the text nodes themselves are the same nodes, not copies.
        pg.evaluate("()=>{const M=window.__manor,S=M.S;S.journal=[{d:S.day-1,w:'Ricky',t:'Heard about you, and it was good.'}];M.render()}")
        kept = pg.evaluate("""()=>{const M=window.__manor,li=document.querySelector('#talkabout li:not(.dayhd)');
          const r=document.createRange();r.selectNodeContents(li);const sel=getSelection();sel.removeAllRanges();sel.addRange(r);
          const d=document.querySelector('#diary details');if(d)d.open=true;const node=li.firstChild;
          M.S.cash+=7;M.render();
          const loc=[...document.querySelectorAll('.loc')].find(e=>e.dataset.id!==M.S.sel);loc.dispatchEvent(new MouseEvent('click',{bubbles:true}));
          const d2=document.querySelector('#diary details');return {sel:sel.toString(),same:li.isConnected&&li.firstChild===node,open:!d||(d2===d&&d2.open)}}""")
        if 'Heard about you' not in kept['sel']: fails.append(f"a redraw wiped a selection in What people say: {kept['sel']!r}")
        if not kept['same']: fails.append('a redraw replaced text that had not changed')
        if not kept['open']: fails.append('a redraw closed a History day you had opened')
        b.close()
    return fails
if __name__ == '__main__':
    f = run(); print('\n'.join('FAIL ' + x for x in f) or 'UI smoke passed'); sys.exit(1 if f else 0)
