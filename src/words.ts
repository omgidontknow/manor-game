// Words for numbers and days: pure, so both the rules and the telling layer can use them.
const money = (n: number) => '£' + Math.round(n);
// The calendar: day 1 is Monday 3 March. Players see dates, never day numbers.
const CAL_START = Date.UTC(2025, 2, 3),
  DAYN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  MONN = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December'
  ];
const dateOf = (d: number) => new Date(CAL_START + (d - 1) * 864e5);
const dateShort = (d: number) => {
  const t = dateOf(d);
  return `${DAYN[t.getUTCDay()].slice(0, 3)} ${t.getUTCDate()} ${MONN[t.getUTCMonth()].slice(0, 3)}`;
};
const dateLong = (d: number) => {
  const t = dateOf(d);
  return `${DAYN[t.getUTCDay()]} ${t.getUTCDate()} ${MONN[t.getUTCMonth()]}`;
};
const weekdayOf = (d: number) => DAYN[dateOf(d).getUTCDay()];
const ordinal = (n: number) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
// A past day as people say it: "earlier", "yesterday", "on Monday" this week, "last Monday", "a couple of weeks back",
// "earlier this month", "back in March". Vaguer the further back it is, the way people remember. day: when it's said.
const daysAgo = (day: number, d: number) => {
  const n = day - d,
    t = dateOf(d),
    now = dateOf(day),
    w = weekdayOf(d);
  if (n <= 0) return 'earlier today';
  if (n === 1) return 'yesterday';
  const sameWeek = n < now.getUTCDay() || (now.getUTCDay() === 0 && n < 7);
  if (n < 7) return sameWeek ? `on ${w}` : `last ${w}`;
  if (n < 14) return `last ${w}`;
  if (n < 21) return 'a couple of weeks back';
  if (t.getUTCMonth() === now.getUTCMonth()) return 'earlier this month';
  return `back in ${MONN[t.getUTCMonth()]}`;
};
// How long something has been known, roughly, as someone would say it: "since yesterday", "since last Tuesday",
// "for a couple of weeks", "since March".
const heldSince = (day: number, d: number) => {
  const a = daysAgo(day, d);
  if (a === 'a couple of weeks back') return 'for a couple of weeks';
  return 'since ' + a.replace(/^on /, '').replace(/^back in /, '');
};
// A thing by name: "the phone", "the laptop".
const theItem = (g: { n: string; k: string }) =>
  g.k === 'phone' ? 'the phone' : `the ${g.n.charAt(0).toLowerCase() + g.n.slice(1)}`;
export { heldSince, theItem, money, CAL_START, DAYN, MONN, dateOf, dateShort, dateLong, weekdayOf, ordinal, daysAgo };
