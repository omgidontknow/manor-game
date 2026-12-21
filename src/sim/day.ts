// What people tell you at the end of the day. Police knowledge reaches you through them.
// One piece of street talk is generated every night, whether or not it reaches you, so the dice don't depend on
// what you hear. Anything it tells you about what the police know only counts once you've actually heard it.
import { T } from '../tuning.ts';
import { LOCS } from '../content/places.ts';
import { GOSSIP } from '../content/gossip.ts';
import { NPCS } from '../content/people.ts';
import { N, S, short } from '../state.ts';
import { ARREST_AT, UI, WARN_AT, chance, factText, log, money, pick, soldRecently, strength } from '../core.ts';
import { trueTalk } from '../reveal.ts';
import { knowFace } from './police.ts';
import { remember } from './memory.ts';
import { npcDay } from './people.ts';
import { arDay, archesWordDay } from './arches.ts';
import { revealDay } from './city.ts';
import { foldTips, oppDay, ordersDay } from './tips.ts';
import { standingDay } from './standing.ts';
import { deliverNews } from './news.ts';
import { bossDay } from './boss.ts';
import { home, homeDay, homeLoc, homeWordDay, homelessNight } from './home.ts';
import { burnerDay, lineDay, payoutDay, wageOf } from './money.ts';
import { askDay, textDay } from './character.ts';
import { firmDay } from './novaks.ts';
import { racketDay } from './own.ts';
import { pickEvent } from './stories.ts';
import { vanDay } from './kostas.ts';
import type { News, Said } from '../types.ts';

function wordOnStreet() {
  const f = S.facts,
    hidden = Object.keys(f).filter(k => !f[k].known),
    str = strength(),
    said = (who: string, t: string, m?: Partial<News>): [string, string, Partial<News>] => [
      who,
      t,
      Object.assign({ direct: 1, w: 0.5, until: S.day, about: null }, m || {})
    ];
  if (f.hoodie && !f.hoodie.known && chance(0.6))
    return said('Sully', "PC Reid was asking me about someone in a grey hoodie. That's not you, is it?", {
      w: 1.5,
      reveal: 'hoodie'
    });
  if (str >= WARN_AT && chance(0.7))
    return said(
      ...pick<[string, string]>([
        ['Jaz', 'Someone in a suit was asking about you on the estate today. Be careful.'],
        ['Taz', "Pike reckons CID have got a name. Didn't say whose. Didn't have to."]
      ]),
      { w: 1.5 }
    );
  if (hidden.length && chance(0.25)) {
    const k = pick(hidden);
    return said('Sully', `Heard Pike talking. They know this: ${factText(k).toLowerCase()}.`, { w: 1.5, reveal: k });
  }
  const hot = Object.keys(S.area).filter(k => S.area[k] >= 4);
  if (hot.length && chance(0.5)) {
    const k = pick(hot);
    return said('Taz', `${LOCS[k].n}'s crawling with police. Someone's been taking the mick there.`);
  }
  if (soldRecently('phone') >= 3 && chance(0.5))
    return said('Bernie', "Everyone's bringing me phones. Too many. Prices are going to drop.");
  const g = trueTalk(GOSSIP);
  return g.length ? said(...pick(g)) : null;
}

function endDay() {
  const rentDay = S.day % T.money.rentEvery === 0,
    rent = rentDay && home() ? home().rent : 0,
    costs = rent,
    land: Said[] = [],
    lord = home() ? home().landlord : 'Your landlord';
  S.cash -= costs;
  S.spent += costs;
  if (rentDay)
    Object.keys(NPCS)
      .filter(id => N(id).crew)
      .forEach(id => {
        const wg = wageOf(id);
        if (S.cash >= wg) {
          S.cash -= wg;
          S.spent += wg;
          remember(id, 'you-pay-me-on-time', 1, 'money', { t: 0.5 });
        } else {
          remember(id, 'you-didnt-pay-me', 2, 'talk', { t: -2 });
          land.push([short(id), `Where's my ${money(wg)}? I don't work for free.`]);
        }
      });
  if (S.cash < 0) {
    S.debt += -S.cash;
    log(`You were ${money(-S.cash)} short on tonight's rent. It's been added to what you owe the landlord.`, 'bad');
    S.cash = 0;
  } else if (S.debt > 0) {
    const p = Math.min(S.cash, S.debt);
    S.cash -= p;
    S.debt -= p;
    S.repaid = (S.repaid || 0) + p;
    log(`Paid ${money(p)} off what you owe the landlord.`);
  }
  if (S.debt > 0) {
    S.arrears++;
    if (S.arrears === 1) land.push([lord, "Rent's short. I want the rest by the end of the week."]);
    else if (S.arrears === 4 && !S.locked) land.push([lord, 'Three more days. Then I change the locks.']);
    else if (S.arrears >= 7 && !S.locked) {
      S.locked = true;
      land.push([lord, 'Locks are changed. You get back in when I get my money.']);
    }
  } else {
    S.arrears = 0;
    if (S.locked) {
      S.locked = false;
      land.push([lord, "Paid up. Here's your new key."]);
    }
  }
  const out = S.locked || !home(),
    nh = homelessNight(out, land),
    sofa = nh !== 'rough';
  let arrest: { seized: number; items: number; sol: boolean } | null = null;
  if (strength() >= ARREST_AT) {
    const sol = S.solicitor > S.day,
      seized = Math.round(S.cash / (sol ? 4 : 2)),
      items = S.goods.length + S.supply;
    S.cash -= seized;
    S.goods = [];
    S.supply = 0;
    Object.keys(S.facts).forEach(k => {
      S.facts[k].w = Math.floor(S.facts[k].w / 2);
      S.facts[k].known = true;
      if (S.facts[k].w <= 0) delete S.facts[k];
    });
    S.att = 8;
    knowFace('reid', 3);
    knowFace('webb', 3);
    S.attB = S.attB || {};
    S.attB.kf = Math.max(S.attB.kf || 0, 8);
    arrest = { seized, items, sol };
    S.addr = Math.max(S.addr || 0, T.home.arrestAddress);
  }
  const news = land.map((l): Said => [l[0], l[1], { must: 1 }]).concat(npcDay());
  arDay(news);
  archesWordDay(news);
  homeWordDay(news);
  firmDay(news);
  racketDay(news);
  bossDay(news);
  revealDay(news);
  oppDay(news);
  standingDay(news);
  homeDay(news);
  vanDay(news);
  payoutDay(news);
  lineDay(news, arrest);
  burnerDay(news);
  ordersDay(news);
  askDay(news);
  textDay(news);
  {
    const w = wordOnStreet();
    if (w) news.push(w);
  }
  const word = deliverNews(news);
  S.report = {
    day: S.day,
    start: S.start,
    end: S.cash,
    earned: S.earned,
    spent: S.spent,
    repaid: S.repaid || 0,
    rent,
    debt: S.debt,
    lines: foldTips(S.today.slice()),
    word,
    goods: S.goods.length,
    // What the unsold goods are worth: the same value each "should pay about" line gave when you got them.
    worth: S.goods.reduce((a, g) => a + g.v, 0),
    arrest
  };
  S.att = Math.max(0, S.att - 1 - (S.low ? 2 : 0));
  S.attB = S.attB || {};
  for (const b in S.attB) S.attB[b] = Math.max(0, S.attB[b] - 0.8 - (S.low ? 1.5 : 0));
  Object.keys(S.area).forEach(k => {
    S.area[k] = Math.max(0, S.area[k] - 1);
  });
  (S.diary = S.diary || []).unshift({
    day: S.report.day,
    lines: S.report.lines.map(l => ({ t: l.t, c: l.c, v: l.v })),
    word: S.report.word,
    earned: Math.round(S.report.earned),
    spent: Math.round(S.report.spent),
    repaid: Math.round(S.report.repaid || 0),
    debt: Math.round(S.debt),
    end: Math.round(S.report.end),
    arrest: !!S.report.arrest
  });
  S.diary = S.diary.slice(0, 90);
  S.soldEver = (S.soldEver || 0) + (S.sold || 0);
  S.day++;
  S.slot = Math.min(2, (arrest && !arrest.sol ? 1 : 0) + (nh === 'rough' ? 1 : 0));
  S.today = [];
  S.start = S.cash;
  S.earned = 0;
  S.spent = 0;
  S.sold = 0;
  S.repaid = 0;
  S.low = false;
  S.loc = S.sel = homeLoc() || 'ferndale';
  S.person = null;
  S.hist = S.hist.filter(h => S.day - h.d < 7);
  S.sales = S.sales.filter(x => S.day - x.d < 7);
  S.event = pickEvent();
  UI.dayEnded();
}
export { wordOnStreet, endDay };
