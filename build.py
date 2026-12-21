"""Build Manor: src/ → dist/manor.html (the game) and dist/sim.js (rules only, for tests)."""
import os, sys
SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src')
RULES = ['tuning.js',
  'content/places.js', 'content/gossip.js', 'content/facts.js', 'content/people.js', 'content/looks.js',
  'content/world.js', 'content/tips.js', 'content/mapart.js', 'content/jobs.js', 'content/homes.js', 'content/money.js', 'content/memories.js', 'content/events.js', 'content/voices.js', 'content/asks.js', 'content/boroughs.js', 'content/novaks.js', 'content/rackets.js', 'content/lines.js',
  'core.js', 'reveal.js',
  'sim/police.js', 'sim/memory.js', 'sim/people.js', 'sim/jobs.js', 'sim/arches.js', 'sim/firm.js', 'sim/firms.js',
  'sim/city.js', 'sim/tips.js', 'sim/standing.js', 'sim/news.js', 'sim/boss.js', 'sim/home.js', 'sim/money.js', 'sim/character.js', 'sim/day.js', 'sim/turn.js', 'sim/save.js', 'sim/verbs.js', 'sim/novaks.js', 'sim/own.js', 'sim/stories.js', 'sim/kostas.js', 'sim/speech.js']
UI = ['ui/platform.js', 'ui/toon.js', 'ui/voice.js', 'ui/events.js', 'ui/report.js', 'ui/map.js',
  'ui/render.js', 'ui/controller.js', 'ui/input.js', 'boot.js']
def read(f): return open(os.path.join(SRC, f), encoding='utf-8').read()
def js(files): return '\n'.join(f'// ==== {f} ====\n' + read(f) for f in files)
def build():
    out = os.path.join(os.path.dirname(SRC), 'dist'); os.makedirs(out, exist_ok=True)
    html = read('shell.html').replace('/*JS*/', js(RULES + UI))
    open(os.path.join(out, 'manor.html'), 'w', encoding='utf-8').write(html)
    # Rules only, wrapped so tests can drive the game with no screen.
    sim = ('module.exports=function(){\nlet window={};\n' + js(RULES) +
      '\nreturn{get S(){return S},set S(v){S=v},fresh,loadState,takeAction,endDay,actsFor,pacts,chooseEvent,dayOver,'
      'NPCS,LOCS,EVENTS,closeness,HOMES,HOME_ACTS,lintAction,STORIES,lintStory,MEMS,memLine,memText,isBoss,members,takeOver,playerCoup,coupOdds,home,homeLoc,homeLoad,ACTS,FAVOURS,RELS,INTEL,LOOK,OPPS,COMMUNITIES,CORNERS,T,N,mood,regard,aw,fam,present,locOf,visit,takeAction,runJob,quitCrew,setAudit,TEXTS,memText,isBoss,cornerOf,succession,regard,whereToSell,SELL_TO,crewOf,belongs,CREWS,CORNER_LOC,FIRMS,firmMembers,firmOf,firmIsYours,firmSucceed,installBoss,RACKETS,REPEATS,ASKS,ORDERS,reps,tipsAllowed,speak,recallSaid,CROWD,CROWDS,inferCrowd,VOICES,BANK,OWN,AROUND,crowdOf,dayAhead,dayAgo,weekdayOf,dateShort,dateLong,carried,weekday,vanActs,noticeLead,vanDay,archesWordDay,tipSaid,OPPS,dayDone,crewCanWork,homelessNight,memTop,foldTips,racketActs,racketOf,ownsFirm,installArches,firmsYouControl,EVENTS,strength,reach,UI}};\n')
    open(os.path.join(out, 'sim.js'), 'w', encoding='utf-8').write(sim)
    return out
if __name__ == '__main__': print('built', build())
