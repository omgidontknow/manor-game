"""Interface smoke test: random taps at phone size, no page errors, no meters on screen."""
import random, re, sys, os
from playwright.sync_api import sync_playwright
# Use the system Chrome if there is one (set CHROME to point elsewhere), else Playwright's own Chromium.
_c = os.environ.get('CHROME') or ('/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None)
CHROME = {'executable_path': _c} if _c else {}
TABS = ['map', 'today', 'phone', 'you', 'crew']
HTML = os.environ.get('MANOR_HTML') or 'file://' + os.path.abspath(os.path.join(os.path.dirname(__file__), '../dist/manor.html'))
def run(seed=3, steps=150, w=390, h=844):
    random.seed(seed); fails = []
    with sync_playwright() as p:
        b = p.chromium.launch(**CHROME)
        pg = b.new_page(viewport={'width': w, 'height': h})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e) + ' @ ' + (e.stack or '')[:600]))
        pg.goto(HTML); pg.wait_for_timeout(300)
        # A new game opens with the intro: four cards, Next through them, Start on the last closes it. It comes once per
        # game (not again on reload), the ⋯ menu's How to play brings it back, and it sends no command.
        log0 = pg.evaluate("Object.keys(localStorage).filter(k=>/log/i.test(k)).map(k=>localStorage.getItem(k)).join('')")
        if not pg.is_visible('#closeI'): fails.append('a new game should open with the intro')
        else:
            cards = pg.locator('#rCards .rcard').count(); labels = []
            for _ in range(cards):
                labels.append(pg.inner_text('#closeI')); pg.click('#closeI'); pg.wait_for_timeout(450)
            if cards != 4 or labels != ['Next', 'Next', 'Next', 'Start'] or pg.is_visible('#closeI'): fails.append(f'intro: {cards} cards, buttons {labels}')
            pg.reload(); pg.wait_for_timeout(300)
            if pg.is_visible('#closeI'): fails.append('the intro came back on reload')
            pg.click('#menuBtn'); pg.click('#howTo'); pg.wait_for_timeout(100)
            if not pg.is_visible('#closeI') or pg.is_visible('#menu'): fails.append('How to play should close the menu and open the intro')
            for _ in range(4):
                if pg.is_visible('#closeI'): pg.click('#closeI'); pg.wait_for_timeout(450)
            if pg.evaluate("Object.keys(localStorage).filter(k=>/log/i.test(k)).map(k=>localStorage.getItem(k)).join('')") != log0: fails.append('the intro changed the game')
        # The day bar on a phone: above the tabs on every tab, End the day in it.
        for t in TABS:
            pg.click('#tab-' + t)
            if not pg.is_visible('#endBtn'): fails.append(f'End the day is out of view on the {t} tab')
        gapd = pg.evaluate("document.getElementById('tabs').getBoundingClientRect().top-document.getElementById('daybar').getBoundingClientRect().bottom")
        if abs(gapd) > 1: fails.append(f'the day bar does not sit on the tab bar ({gapd}px)')
        if pg.locator('#panel #endBtn').count(): fails.append('End the day is still in the place panel')
        pg.click('#tab-map')
        for _ in range(steps):
            for _ in range(3):
                for _ in range(6):
                    if pg.is_visible('#closeI'): pg.click('#closeI')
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
        # The items count opens a quick list of what's on you, with what each is worth; a tap elsewhere closes it.
        # (Clear any story or report the earlier play left open, so the sheet isn't over the bar.)
        pg.evaluate("(()=>{const M=window.__manor;M.S.event=null;M.S.report=null;document.getElementById('modal').classList.remove('open');M.S.goods.push({n:'a test phone',v:48,k:'phone'});M.render()})()")
        pg.click('#carryBtn'); pg.wait_for_timeout(100)
        if not pg.is_visible('#carry') or 'a test phone, about £48' not in pg.inner_text('#carry'): fails.append('the items count should open a list of what you carry')
        pg.mouse.click(5, 700); pg.wait_for_timeout(100)
        if pg.is_visible('#carry'): fails.append('the list of what you carry should close on a tap elsewhere')
        pg.evaluate("(()=>{const M=window.__manor;M.S.goods.pop();M.render()})()")
        # With no phone credit, a free crew member still shows on each job, greyed, with why (it used to vanish)
        sent = pg.evaluate("""(()=>{const M=window.__manor,S=M.S;S.handset=true;S.credit=0;S.npc.sully.met=true;S.npc.sully.crew=true;
          S.person=null;S.sel='high';S.slot=0;M.render();const b=[...document.querySelectorAll('.crewact')].map(x=>[x.disabled,x.textContent]);
          S.npc.sully.crew=false;M.render();return b})()""")
        if not sent or not all(d for d, _ in sent) or not any('Top it up' in t for _, t in sent):
            fails.append(f'with no credit, sending crew should show greyed with the reason: {sent[:2]}')
        # Zoomed right out over the whole city, no two names on the map overlap (labels with no clear spot are left off).
        pg.evaluate("(()=>{const M=window.__manor,S=M.S;S.seen=Object.keys(M.LOCS).filter(i=>!M.LOCS[i].home||i==='flat');const xs=S.seen.map(i=>M.LOCS[i].x),ys=S.seen.map(i=>M.LOCS[i].y),x0=Math.min(...xs)-60,y0=Math.min(...ys)-60;S.vb=[x0,y0,Math.max(...xs)+60-x0,Math.max(...ys)+60-y0];S.zoom=1;M.render()})()")
        # ...whichever place is picked (its name always shows, so whatever it would cover gives way).
        clash = pg.evaluate("""(()=>{const M=window.__manor,S=M.S,was=S.sel,o=[];for(const id of S.seen){S.sel=id;M.render();const ts=[...document.querySelectorAll('#map text')].map(t=>[t.textContent,t.getBoundingClientRect()]).filter(x=>x[1].width);
            for(let i=0;i<ts.length;i++)for(let j=i+1;j<ts.length;j++){const a=ts[i][1],b=ts[j][1];if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)o.push(id+': '+ts[i][0]+' / '+ts[j][0])}}S.sel=was;M.render();return o})()""")
        if clash: fails.append(f'map names overlap zoomed out with a place picked: {clash[:4]}')
        clash = pg.evaluate("""(()=>{const ts=[...document.querySelectorAll('#map text')].map(t=>[t.textContent,t.getBoundingClientRect()]).filter(x=>x[1].width);const o=[];
            for(let i=0;i<ts.length;i++)for(let j=i+1;j<ts.length;j++){const a=ts[i][1],b=ts[j][1];if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)o.push(ts[i][0]+' / '+ts[j][0])}return o})()""")
        if clash: fails.append(f'map names overlap zoomed out: {clash[:4]}')
        # Zoomed right out, a tap on any place's icon or name opens that place. (A name sat over the next icon, and
        # each place's invisible tap circle covered its neighbours: "Bookies" opened the police station.)
        targets = pg.evaluate("""(()=>{const M=window.__manor;M.S.sel=M.S.loc;M.render();const o=[];for(const g of document.querySelectorAll('#map .loc')){
            for(const el of [g.querySelector('.dot'),g.querySelector('text')]){if(!el)continue;const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,e=document.elementFromPoint(x,y);
            if(e&&e.closest('#map'))o.push([g.dataset.id,el.tagName,x,y])}}return o})()""")
        wrong = []
        for pid, what, x, y in targets:
            pg.evaluate("(()=>{const M=window.__manor;M.S.sel=M.S.loc;M.render()})()")
            pg.mouse.click(x, y)
            got = pg.evaluate("window.__manor.S.sel")
            if got != pid: wrong.append(f'{pid} {what} opened {got}')
        if wrong: fails.append(f'map taps zoomed out land on the wrong place: {wrong[:4]}')
        if len(targets) < 40: fails.append(f'only {len(targets)} map icons and names could be tapped zoomed out')
        # The light through the day fades from one part of the day to the next rather than jumping.
        pg.click('#tab-map')
        mood = "[...document.querySelectorAll('.mood')].map(r=>+getComputedStyle(r).opacity)"
        pg.evaluate("(()=>{const M=window.__manor;M.S.slot=0;M.S.mapStyle='day';M.render()})()"); pg.wait_for_timeout(2800)
        m0 = pg.evaluate(mood); pg.evaluate("(()=>{const M=window.__manor;M.S.slot=1;M.render()})()"); pg.wait_for_timeout(900); m1 = pg.evaluate(mood)
        pg.wait_for_timeout(2500); m2 = pg.evaluate(mood)
        if not (m0 and m0[0] > 0.99 and 0.05 < m1[0] < 0.95 and m2[0] < 0.01): fails.append(f'the morning light should fade out: {m0} then {m1} then {m2}')
        # The day map is a place: buildings cast shadows, each place shows what it is, street names appear once and
        # on top, and windows are dark in the morning and lit by evening (fading in like the light).
        lit = "+getComputedStyle(document.querySelector('#map .lit')).opacity"
        pg.evaluate("(()=>{const M=window.__manor;M.S.slot=0;M.render()})()"); pg.wait_for_timeout(2800)
        l0 = pg.evaluate(lit); pg.evaluate("(()=>{const M=window.__manor;M.S.slot=2;M.render()})()"); pg.wait_for_timeout(2800); l2 = pg.evaluate(lit)
        if not (l0 < 0.01 and l2 > 0.5): fails.append(f'windows should be dark in the morning and lit in the evening: {l0} then {l2}')
        place = pg.evaluate("(()=>{const s=document.getElementById('map');const locs=[...s.querySelectorAll('.loc')];return {sh:s.querySelectorAll('.bsh').length,bld:s.querySelectorAll('.bcap').length,gly:s.querySelectorAll('.loc use.gly').length,locs:locs.length,homes:s.querySelectorAll('.loc.home').length,names:[...s.querySelectorAll('text.rn')].map(t=>t.textContent)}})()")
        if not (place['sh'] > 100 and place['sh'] == place['bld']): fails.append(f"every building should cast a shadow: {place['sh']} shadows, {place['bld']} buildings")
        if place['gly'] < place['locs'] - place['homes'] - 2: fails.append(f"each place should show what it is: {place['gly']} drawings for {place['locs']} places")
        drawn = sorted(re.findall(r'<text[^>]*class="[^"]*\brn\b[^"]*"[^>]*>([^<]*)<', open('src/content/mapart.ts').read()))
        if sorted(place['names']) != drawn: fails.append(f"street names should appear as drawn, once each: {sorted(place['names'])}")
        # Places you hold carry a tag, and only those; the key explains it once there is one.
        tags = "(()=>{const M=window.__manor,S=M.S;S.lockup=0;S.rk={};S.ar.corners={};M.render();return [document.querySelectorAll('#map .tag').length,document.getElementById('key').textContent.includes('Yours')]})()"
        t0 = pg.evaluate(tags); t1 = pg.evaluate(tags.replace('S.ar.corners={};', "S.ar.corners={rec:'you'};"))
        if t0 != [0, False] or t1 != [1, True]: fails.append(f'a corner you hold should be tagged on the map (and in the key): {t0} then {t1}')
        # What you've heard the police know is stamped as hearsay once there's something, and the stamp is selectable text.
        pg.evaluate("(()=>{const M=window.__manor,S=M.S;S.facts.hoodie={w:9,known:true};M.render()})()")
        st = pg.evaluate("(()=>{const s=document.querySelector('#heard .stamp');return s&&[s.textContent.trim(),getComputedStyle(s).userSelect]})()")
        if not st or st[0] != 'Hearsay' or st[1] == 'none': fails.append(f'heard police facts should carry a selectable hearsay stamp: {st}')
        pg.evaluate("(()=>{const M=window.__manor;M.S.slot=0;M.render()})()")
        # Reload with a night report waiting, so the sheet opens with it (and must close once it's dealt with).
        pg.evaluate("()=>{const M=window.__manor;M.S.event=null;M.S.slot=3;M.endDay();M.save()}"); pg.reload(); pg.wait_for_timeout(300)
        pg.evaluate("()=>{const M=window.__manor,S=M.S;for(let i=0;i<20;i++){S.slot=3;M.endDay();S.report=null;S.event=null}document.getElementById('modal').classList.remove('open');M.render()}")
        if pg.evaluate("document.getElementById('modal').classList.contains('open')"): fails.append('the sheet stayed open with nothing waiting')
        pg.click('#tab-today')
        n = [pg.locator('#diary details').count()]
        pg.click('#diaryMore'); n.append(pg.locator('#diary details').count())
        pg.click('#diaryLess'); n.append(pg.locator('#diary details').count())
        if n != [5, 12, 5]: fails.append(f'History should show 5 days, then 12, then 5 again: got {n}')
        # The Phone tab is message threads (mobile step 5): one per sender, newest first, the dealer's phone its own
        # thread, messages oldest first inside, only texts (not things said in person), an open thread stays open across a
        # redraw, and without a working phone the tab says so.
        pg.evaluate("""()=>{const M=window.__manor,S=M.S,d=S.day;S.handset=0;S.credit=0;S.diary=[
          {day:d-1,lines:[],word:[['Jaz','Two.','text'],['','x',''],['',{k:'phoneRang',n:2,cash:80,grew:false,out:false},'line']],earned:0,spent:0,repaid:0,debt:0,end:0,arrest:false},
          {day:d-2,lines:[],word:[['Sully','Said in person.','line'],['Jaz','One.','text']],earned:0,spent:0,repaid:0,debt:0,end:0,arrest:false},
          {day:d-3,lines:[],word:[['Sully','Old text.','text']],earned:0,spent:0,repaid:0,debt:0,end:0,arrest:false}];M.render()}""")
        pg.click('#tab-phone')
        names = pg.eval_on_selector_all('.thread summary b', 'els=>els.map(e=>e.textContent)')
        if names != ['Jaz', "Dealer's phone", 'Sully']: fails.append(f'threads should be Jaz, the dealer\'s phone, Sully: got {names}')
        pg.click('.thread summary')
        bub = pg.eval_on_selector_all('.thread[open] .bubble', 'els=>els.map(e=>e.textContent)')
        if bub != ['Two.', 'One.']: fails.append(f"Jaz's thread should read newest first, Two. then One.: got {bub}")
        pg.evaluate("window.__manor.render()")
        if not pg.is_visible('.thread[open] .bubble'): fails.append('a redraw closed an open thread')
        if 'Said in person' in pg.inner_text('#texts'): fails.append('something said in person shows as a text')
        if not pg.is_visible('.nophone'): fails.append('without a working phone the Phone tab should say so')
        pg.evaluate("(()=>{const M=window.__manor;M.S.handset=1;M.S.credit=M.S.day+3;M.S.diary=[];M.render()})()")
        if pg.is_visible('.nophone') or 'No messages yet' not in pg.inner_text('#texts'): fails.append('with a working phone and no texts the tab should say no messages yet')
        pg.click('#tab-today')
        # The night report is cards (mobile step 4): an arrest first, Next steps through them and closes after the last,
        # a swipe moves the dots, a card with nothing to say is left out, and the text stays selectable.
        pg.evaluate("()=>{const M=window.__manor,S=M.S;S.facts={hoodie:{w:9,known:true},retailcctv:{w:7}};S.knock=S.day-1;S.slot=3;M.endDay();S.event=null;M.save()}")
        pg.reload(); pg.wait_for_timeout(300)
        cards = pg.eval_on_selector_all('#rCards .rcard', 'els=>els.map(e=>e.getAttribute("aria-label"))')
        if not pg.evaluate("document.getElementById('sheet').classList.contains('wet')"): fails.append('the night report should be on a wet night')
        # A night when nobody had any word for you: no word card, and nothing breaks.
        quiet = pg.evaluate("(()=>{const M=window.__manor,w=M.S.report.word;M.S.report.word=[];M.render();const r=[...document.querySelectorAll('#rCards .rcard')].map(e=>e.getAttribute('aria-label'));M.S.report.word=w;M.render();return r})()")
        if 'Word on the street' in quiet: fails.append(f'a night with no word should have no word card: {quiet}')
        want = ['Arrested', 'The money'] + [c for c in ['What happened', 'Word on the street'] if c in cards]
        if cards != want: fails.append(f'report cards should be the arrest, then the money, ...: got {cards}')
        dots = lambda: pg.get_attribute('.dots', 'aria-label')
        d = [dots()]
        pg.click('#closeR'); pg.wait_for_timeout(500); d.append(dots())
        sl = pg.evaluate("()=>{const b=document.getElementById('rCards');return Math.round(b.scrollLeft/b.clientWidth)}")
        pg.evaluate("()=>{const b=document.getElementById('rCards');b.scrollLeft=0;b.dispatchEvent(new Event('scroll'))}"); pg.wait_for_timeout(100); d.append(dots())
        if d != [f'Card 1 of {len(cards)}', f'Card 2 of {len(cards)}', f'Card 1 of {len(cards)}'] or sl != 1: fails.append(f'report cards: Next and swipe gave {d}, showing card {sl + 1}')
        if pg.evaluate("getComputedStyle(document.querySelector('.rcard p')).userSelect") == 'none': fails.append('report card text is not selectable')
        for i in range(len(cards)):
            if not pg.evaluate("!!window.__manor.S.report"): fails.append(f'the report closed after {i} of {len(cards)} cards'); break
            pg.click('#closeR'); pg.wait_for_timeout(450)
        if pg.evaluate("!!window.__manor.S.report") or pg.is_visible('#closeR'): fails.append(f'the report stayed open after Next on all {len(cards)} cards')
        pg.click('#tab-today')
        pg.evaluate("()=>{const M=window.__manor,S=M.S;S.journal=Array.from({length:15},(_,i)=>({d:S.day-1-i,w:'Ricky',t:'Heard about you.'}));M.render()}")
        pg.click('#tab-you')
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
        # Dates, never day numbers, anywhere on screen (every tab, and the menu)
        txt = ''
        for t in TABS: pg.click('#tab-' + t); txt += pg.inner_text('body')
        pg.click('#menuBtn'); txt += pg.inner_text('#menu'); pg.keyboard.press('Escape')
        import re as _re
        if _re.search(r'\b[Dd]ay \d+\b', txt): fails.append('a day number is on screen: ' + _re.search(r'.{30}\b[Dd]ay \d+\b.{10}', txt, _re.S).group(0))
        # Every place in view has its name showing, whatever the zoom, and no two names overlap. Only zoomed right out
        # over the whole city may a few (at most 1 in 8) be left off rather than run into each other.
        pg.click('#tab-map')
        pg.evaluate("()=>{const M=window.__manor,S=M.S;S.seen=Object.keys(M.LOCS).filter(l=>!M.LOCS[l].hidden);S.vb=[-120,-40,1500,1200];M.render()}")
        for z in [1, 1.6, 2.4, 3.5]:
            pg.evaluate(f"()=>{{const M=window.__manor,S=M.S;S.zoom={z};S.pan=[600,460];M.render()}}")
            d, n = pg.evaluate("""()=>{const svg=document.querySelector('#mapwrap svg'),vb=svg.viewBox.baseVal,L=window.__manor.LOCS;
              const g=[...svg.querySelectorAll('.loc')].filter(e=>{const l=L[e.dataset.id];return l.x>=vb.x&&l.x<=vb.x+vb.width&&l.y>=vb.y&&l.y<=vb.y+vb.height});return [g.length,g.filter(e=>e.querySelector('text')).length]}""")
            if d - n > (d // 8 if z == 1 else 0): fails.append(f'zoom {z}: {d - n} of {d} places in view have no name')
            ov = pg.evaluate("""()=>{const ts=[...document.querySelectorAll('#mapwrap svg .loc text')].map(t=>t.getBoundingClientRect());let c=0;
              for(let i=0;i<ts.length;i++)for(let j=i+1;j<ts.length;j++){const a=ts[i],b=ts[j];if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)c++}return c}""")
            if ov: fails.append(f'zoom {z}: {ov} pairs of place names overlap')
            sizes = pg.evaluate("()=>[...new Set([...document.querySelectorAll('#mapwrap svg .loc text')].map(e=>e.style.fontSize))]")
            if len(sizes) != 1: fails.append(f'zoom {z}: place names at {len(sizes)} different sizes {sizes}')
        pg.click('#tab-you')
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
        # Actions you can't take sit below the ones you can (mobile step 3), wherever you look.
        pg.click('#tab-map')
        for _ in range(12):
            loc = random.choice(pg.eval_on_selector_all('.loc', 'els=>els.map(e=>e.dataset.id)'))
            pg.eval_on_selector(f'.loc[data-id="{loc}"]', 'e=>e.dispatchEvent(new MouseEvent("click",{bubbles:true}))')
            if random.random() < .5 and pg.query_selector('#panel .pchip'): pg.click('#panel .pchip')
            late = pg.evaluate("""()=>{const g=[];document.querySelectorAll('#panel .acts button.act').forEach(b=>{if(!b.classList.contains('crewact'))g.push([]);g[g.length-1].push(!b.disabled)});
              let dead=false,n=0;for(const x of g){const live=x.some(Boolean);if(live&&dead)n++;if(!live)dead=true}return n}""")
            if late: fails.append(f'{late} usable actions below the ones you can\'t take at {loc}')
            if pg.query_selector('#backBtn'): pg.click('#backBtn')
        # A thumb that lands 21 px off a place, with nothing else near, still goes there (mobile step 3: 48 px targets).
        pg.click('#tab-map'); pg.evaluate("window.scrollTo(0,0)")
        spot = pg.evaluate("""()=>{const top=document.getElementById('psheet').getBoundingClientRect().top;
          const P=[...document.querySelectorAll('#map .loc')].map(g=>{const r=g.querySelector('.hit').getBoundingClientRect();return {id:g.dataset.id,x:r.left+r.width/2,y:r.top+r.height/2}});
          const p=P.find(p=>p.id!==window.__manor.S.sel&&p.x>40&&p.y+21<top-10&&P.every(q=>q===p||Math.hypot(q.x-p.x,q.y-p.y)>70));return p||null}""")
        if not spot: fails.append('no place to test a near-miss tap on')
        else:
            pg.mouse.click(spot['x'], spot['y'] + 21)
            got = pg.evaluate('window.__manor.S.sel')
            if got != spot['id']: fails.append(f"a tap 21px from {spot['id']} went to {got}")
        # Every tip line in an outcome looks the same, however many there are (it used to colour only the last).
        cols = pg.evaluate("""()=>{const u=document.createElement('ul');u.className='outcome';u.innerHTML='<li>c</li><li class="tip">a</li><li class="tip">b</li>';
          document.getElementById('panel').append(u);const c=[...u.querySelectorAll('li.tip')].map(e=>getComputedStyle(e).color);u.remove();return c}""")
        if len(cols) < 2 or len(set(cols)) != 1: fails.append(f'tip lines in an outcome differ: {cols}')
        # Tabs (docs/mobile.md): each shows its own panes and only them; the bar shows on a phone, not on a wide screen.
        # Switching tab or opening the menu is a view: the game and its commands stay exactly as they were.
        before = pg.evaluate("()=>JSON.stringify(window.__manor.S)+localStorage.getItem('manor-phase0-v1-commands')")
        for t in TABS:
            pg.click('#tab-' + t)
            shown = pg.evaluate("()=>[...document.querySelectorAll('[data-pane]')].filter(e=>e.offsetParent).map(e=>e.dataset.pane)")
            if not shown or set(shown) != {t}: fails.append(f'tab {t} shows panes {shown}')
            if pg.get_attribute('#tab-' + t, 'aria-current') != 'page': fails.append(f'tab {t} is not marked current')
        if pg.is_visible('#playtest'): fails.append('Playtest shows outside the menu')
        pg.click('#menuBtn')
        if not pg.is_visible('#newGame'): fails.append('the menu does not open Playtest')
        pg.keyboard.press('Escape')
        if pg.is_visible('#playtest'): fails.append('Escape does not close the menu')
        pg.click('#tab-map')
        after = pg.evaluate("()=>JSON.stringify(window.__manor.S)+localStorage.getItem('manor-phase0-v1-commands')")
        if before != after: fails.append('switching tabs or opening the menu changed the game')
        # The place sheet (mobile step 2): a place opens it, its grip raises and lowers it, a tap on the map puts it
        # away, and it stays above the tab bar. Also only a view.
        at = lambda: pg.evaluate("document.body.dataset.sheet")
        tapmap = lambda sel: pg.eval_on_selector(sel, 'e=>e.dispatchEvent(new MouseEvent("click",{bubbles:true}))')
        tapmap('#map'); s1 = at()
        tapmap('.loc'); s2 = at()
        pg.click('#grip'); s3 = at(); pg.click('#grip'); s4 = at()
        if [s1, s2, s3, s4] != ['closed', 'peek', 'full', 'peek']: fails.append(f'sheet: map tap, place, grip, grip gave {[s1, s2, s3, s4]}')
        gap = pg.evaluate("document.getElementById('daybar').getBoundingClientRect().top-document.getElementById('psheet').getBoundingClientRect().bottom")
        if abs(gap) > 1: fails.append(f'the sheet does not sit on the day bar ({gap}px)')
        pg.click('#grip'); pg.wait_for_timeout(300)
        top = pg.evaluate("document.getElementById('psheet').getBoundingClientRect().top-document.querySelector('.statbar').getBoundingClientRect().bottom")
        if abs(top) > 1: fails.append(f'raised, the sheet should meet the status bar ({top}px)')
        pg.click('#grip')
        # A wide screen (step 6): one screen with no page scroll. The map fills the left at full height, the place panel
        # is docked on the right with End the day in view, then the tabs (no Map tab: Map shows as Today) and one tab's
        # cards. From 1200px wide the panel gets its own full-height column and the tabs and cards sit beside it.
        # A wheel zoom keeps the place under the pointer, however the map is fitted in its box.
        for vw, vh in [(1100, 760), (1280, 800), (1920, 1000)]:
            pg.set_viewport_size({'width': vw, 'height': vh}); pg.wait_for_timeout(200)
            pg.evaluate("window.__manor.render()")
            at = f'{vw}x{vh}: '
            if pg.evaluate("document.scrollingElement.scrollHeight-innerHeight") > 1: fails.append(at + 'the page scrolls')
            if not pg.is_visible('#tab-today') or pg.is_visible('#tab-map'): fails.append(at + 'the tabs should show, without Map')
            box = lambda s: pg.evaluate(f"(()=>{{const r=document.querySelector('{s}').getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]}})()")
            m, p, t, lg = box('#mapwrap'), box('#psheet'), box('#tabs'), box('.logs')
            if vw < 1200 and not (m[2] < p[0] and p[3] <= t[1] + 1 and t[3] <= lg[1] + 1): fails.append(at + f'not map | panel over tabs over cards: {m} {p} {t} {lg}')
            if vw >= 1200 and not (m[2] < p[0] and p[2] < t[0] and t[3] <= lg[1] + 1 and p[3] - p[1] > vh * 0.75): fails.append(at + f'not map | full-height panel | tabs over cards: {m} {p} {t} {lg}')
            if m[3] - m[1] < vh - 120: fails.append(at + f'the map is {m[3] - m[1]:.0f}px tall, not full height')
            if not pg.evaluate("(()=>{const b=document.getElementById('endBtn').getBoundingClientRect(),s=document.querySelector('.statbar').getBoundingClientRect();return b.height>0&&b.top>=s.top&&b.bottom<=s.bottom})()"): fails.append(at + 'End the day should be in the status bar')
            pg.click('#tab-crew'); pg.wait_for_timeout(100)
            panes = pg.evaluate("[...new Set([...document.querySelectorAll('.logs [data-pane]')].filter(e=>e.offsetParent).map(e=>e.dataset.pane))]")
            if panes != ['crew']: fails.append(at + f'the Crew tab shows {panes}')
            pg.click('#tab-today')
            c = pg.evaluate("(()=>{const r=document.querySelector('.loc .dot').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()")
            pg.mouse.move(c[0], c[1])
            for _ in range(3): pg.mouse.wheel(0, -200); pg.wait_for_timeout(60)
            pg.wait_for_timeout(250)
            c2 = pg.evaluate("(()=>{const r=document.querySelector('.loc .dot').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()")
            if abs(c2[0] - c[0]) + abs(c2[1] - c[1]) > 3: fails.append(at + f'zooming moved the place under the pointer by {c2[0] - c[0]:.0f},{c2[1] - c[1]:.0f}px')
            pg.evaluate("(()=>{const M=window.__manor;M.S.zoom=1;M.S.pan=null;M.render()})()")
        # Standing (backlog 47): a step up waits behind the night's report and shows once it closes; loyal faces get a rim.
        pg.evaluate("(()=>{const M=window.__manor,S=M.S;document.getElementById('modal').classList.remove('open');S.report=null;S.event=null;S.stage=0;M.render();S.stage=3})()")
        was = pg.evaluate("document.documentElement.dataset.stage")
        pg.click('#endBtn'); pg.wait_for_timeout(300)
        behind = pg.evaluate("document.documentElement.dataset.stage")
        for _ in range(12):
            if not pg.evaluate("document.getElementById('modal').classList.contains('open')"): break
            if not pg.is_visible('#closeR'):  # a story waiting after the report: set it aside, it isn't under test
                pg.evaluate("(()=>{const M=window.__manor;M.S.event=null;document.getElementById('modal').classList.remove('open');M.render()})()"); pg.wait_for_timeout(250); continue
            pg.click('#closeR'); pg.wait_for_timeout(250)
        after = pg.evaluate("document.documentElement.dataset.stage")
        if was != '0' or behind != '0' or after != '3': fails.append(f'a step up should wait for the report to close: {[was, behind, after]}')
        rim = pg.evaluate("(()=>{const M=window.__manor,S=M.S;S.npc.jaz.met=true;S.npc.jaz.crew=1;S.sel='ferndale';if(!S.seen.includes(S.sel))S.seen.push(S.sel);M.render();const r=!!document.querySelector('.pchip[data-p=jaz] .toonbox.loyal');S.npc.jaz.crew=0;M.render();return r})()")
        if not rim: fails.append('a loyal face should have its rim')
        # The day never ends by itself: after the last action you see how it went, then end the day yourself.
        last = pg.evaluate("""(()=>{const M=window.__manor,S=M.S,d=S.day;document.getElementById('modal').classList.remove('open');
          S.report=null;S.event=null;S.slot=2;S.sel='high';S.person=null;M.render();
          const b=[...document.querySelectorAll('#panel .act')].find(x=>!x.disabled);if(!b)return {none:true};b.click();
          return {day:S.day===d,open:document.getElementById('modal').classList.contains('open'),
            due:document.getElementById('endBtn').classList.contains('due'),bug:!!document.getElementById('bugCopy')}})()""")
        if last.get('none'): fails.append('no action to take on the High Street')
        elif not last['day'] or last['open']: fails.append(f'the last action should not end the day by itself: {last}')
        elif not last['due']: fails.append(f'with the day done, End the day should stand out: {last}')
        if not last.get('bug', True): fails.append('the menu should offer to copy the game for a bug report')
        # The day bar only says your crew can work if someone is free and you can call them.
        bar = pg.evaluate("""(()=>{const M=window.__manor,S=M.S;S.report=null;S.event=null;S.slot=3;
          S.handset=1;S.credit=S.day+5;Object.assign(S.npc.jaz,{met:true,crew:1,used:S.day});M.render();const t=document.querySelector('.pips span').textContent;
          S.npc.jaz.used=-1;M.render();return [t,document.querySelector('.pips span').textContent]})()""")
        if bar != ['Day done', 'Your crew can still work']: fails.append(f'the day bar should only offer crew who can work: {bar}')
        # A crew member's name in the Crew list opens their page, wherever they are.
        seen = pg.evaluate("""(()=>{const M=window.__manor,S=M.S;S.sel='high';S.person=null;M.render();
          const b=document.querySelector('button[data-crew=jaz]');if(!b)return 'no link';b.click();return [S.person,S.sel!=='high']})()""")
        if seen != ['jaz', True]: fails.append(f'tapping a crew name should open their page: {seen}')
        # The copy carries the saved game itself, so a game begun on an older version can still be looked into.
        got = pg.evaluate("""(async()=>{let t='';Object.defineProperty(navigator,'clipboard',{value:{writeText:s=>{t=s;return Promise.resolve()}}});
          document.getElementById('bugCopy').click();await new Promise(r=>setTimeout(r,50));
          try{const j=JSON.parse(t);return {save:!!(j.save&&j.save.day===window.__manor.S.day&&j.save.facts),replay:!!(j.replay&&j.replay.cmds)}}catch(e){return {err:t.slice(0,80)}}})()""")
        if not (got.get('save') and got.get('replay')): fails.append(f'the bug report should hold the save and the replay: {got}')
        b.close()
    return fails
if __name__ == '__main__':
    f = run(); print('\n'.join('FAIL ' + x for x in f) or 'UI smoke passed'); sys.exit(1 if f else 0)
