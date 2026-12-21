import { LOOK } from '../content/looks.ts';
import { MOODBG, mood } from '../reveal.ts';
import type { NpcId } from '../types.ts';
import { S } from '../current.ts';

function toon(id: NpcId, size: number) {
  const L = LOOK[id];
  if (!L) return '';
  const m = mood(S, id),
    x = L.x,
    has2 = (k: string) => x.includes(k),
    hc = L.hc,
    s = L.s;
  const hair =
    {
      short: `<path d="M20 25C19 12 45 12 44 25C42 18 22 18 20 25Z" fill="${hc}"/>`,
      buzz: `<path d="M20.5 24C21 14 43 14 43.5 24C40 19 24 19 20.5 24Z" fill="${hc}" opacity=".85"/>`,
      fade: `<path d="M21 22C22 12 42 12 43 22C40 17 24 17 21 22Z" fill="${hc}"/><path d="M20.5 26V22M43.5 26V22" stroke="${hc}" stroke-width="1.5" opacity=".5"/>`,
      bald: '<ellipse cx="28" cy="17" rx="4" ry="2" fill="#fff" opacity=".35"/>',
      balding: `<path d="M20 29C18 21 22 19 24 23ZM44 29C46 21 42 19 40 23Z" fill="${hc}"/>`,
      bun: `<circle cx="32" cy="11" r="5" fill="${hc}"/><path d="M20 26C19 12 45 12 44 26C42 17 22 17 20 26Z" fill="${hc}"/>`,
      curly: `<g fill="${hc}">${[20, 24, 28, 32, 36, 40, 44].map((cx, i) => `<circle cx="${cx}" cy="${i % 2 ? 15 : 17}" r="4.5"/>`).join('')}</g>`,
      twists: `<path d="M20 25C19 11 45 11 44 25C42 17 22 17 20 25Z" fill="${hc}"/><g stroke="${hc}" stroke-width="2" stroke-linecap="round">${[22, 26, 30, 34, 38, 42].map(cx => `<path d="M${cx} 15V9"/>`).join('')}</g>`,
      ponytail: `<path d="M42 19C54 22 52 42 47 46C47 36 47 29 42 24Z" fill="${hc}"/><path d="M20 26C19 12 45 12 44 26C42 17 22 17 20 26Z" fill="${hc}"/>`,
      perm: `<g fill="${hc}">${[
        [19, 22],
        [22, 15],
        [28, 12],
        [34, 12],
        [40, 15],
        [45, 22],
        [18, 29],
        [46, 29]
      ]
        .map(([a, b]) => `<circle cx="${a}" cy="${b}" r="5"/>`)
        .join('')}</g>`,
      messy: `<path d="M19 26C18 13 46 13 45 26L42 18L39 22L36 16L32 21L28 15L25 21L22 17Z" fill="${hc}"/>`,
      side: `<path d="M20 25C19 12 45 12 44 25C40 15 28 15 20 25Z" fill="${hc}"/><path d="M22 20C28 14 36 14 42 18" stroke="${hc}" stroke-width="3" fill="none"/>`
    }[L.h] || '';
  const angry = m === 'Hostile',
    scared = m === 'Scared of you',
    wary = ['Wary', 'Contemptuous'].includes(m),
    happy = ['Warm', 'Friendly', 'Loyal'].includes(m);
  const brows = angry
    ? '<path d="M24 23.5L30 26M34 26L40 23.5"/>'
    : scared
      ? '<path d="M24 25L30 23M34 23L40 25"/>'
      : wary
        ? '<path d="M24 25.5H30M34 25.5H40"/>'
        : '<path d="M24 24.5Q27 23 30 24.5M34 24.5Q37 23 40 24.5"/>';
  const mouth = happy
    ? '<path d="M27 35Q32 40 37 35" fill="none"/>'
    : angry
      ? '<path d="M27 37.5Q32 33 37 37.5" fill="none"/>'
      : scared
        ? '<ellipse cx="32" cy="36.5" rx="2.2" ry="2.8" fill="#3a2020"/>'
        : m === 'Contemptuous'
          ? '<path d="M28 36.5Q33 37 37 34" fill="none"/>'
          : '<path d="M28 36H36"/>';
  const eyes = scared
    ? '<circle cx="27" cy="29" r="2.6" fill="#fff"/><circle cx="37" cy="29" r="2.6" fill="#fff"/><circle cx="27" cy="29" r="1.4" fill="#222"/><circle cx="37" cy="29" r="1.4" fill="#222"/>'
    : `<circle cx="27" cy="29" r="1.7" fill="#222"/><circle cx="37" cy="29" r="1.7" fill="#222"/>`;
  const body = has2('thick')
    ? 'M4 64C6 46 18 42 32 42C46 42 58 46 60 64Z'
    : 'M8 64C10 48 20 44 32 44C44 44 54 48 56 64Z';
  let ex = '';
  if (has2('hood'))
    ex += `<path d="M14 64C14 50 18 42 22 40L24 46C20 50 20 56 20 64ZM50 64C50 50 46 42 42 40L40 46C44 50 44 56 44 64Z" fill="${L.c}" opacity=".85"/>`;
  if (has2('collar')) ex += '<path d="M26 44L32 51L38 44" fill="none" stroke="#fff" stroke-width="2" opacity=".8"/>';
  if (has2('tie'))
    ex +=
      '<path d="M30 46H34L33.5 49L35 60L32 63L29 60L30.5 49Z" fill="#7f1d1d"/><path d="M26 44L32 50L38 44" fill="none" stroke="#fff" stroke-width="2"/>';
  if (has2('zip')) ex += '<path d="M32 46V64" stroke="#000" stroke-opacity=".35" stroke-width="1.2"/>';
  if (has2('apron')) ex += '<rect x="24" y="48" width="16" height="16" fill="#fff" stroke="#ccc"/>';
  if (has2('chain')) ex += '<path d="M24 45Q32 54 40 45" fill="none" stroke="#e8c14a" stroke-width="1.6"/>';
  if (has2('hivis'))
    ex +=
      '<path d="M14 64L20 47L26 46L28 64ZM50 64L44 47L38 46L36 64Z" fill="#d9f20a" opacity=".9"/><path d="M17 58H27M37 58H47" stroke="#cfd4da" stroke-width="2"/>';
  if (has2('tattoo')) ex += '<path d="M28 39q2 2 0 4M36 39q-2 2 0 4" stroke="#2b4a6b" stroke-width="1" fill="none"/>';
  let fx = '';
  if (has2('stubble'))
    fx += `<ellipse cx="32" cy="37" rx="9" ry="5.5" fill="${hc === '#bdbdbd' ? '#777' : '#3a2a1a'}" opacity=".18"/>`;
  if (has2('beard'))
    fx += `<path d="M21 31C22 42 28 45 32 45C36 45 42 42 43 31C40 38 36 39 32 39C28 39 24 38 21 31Z" fill="${hc}"/>`;
  if (has2('moustache')) fx += `<path d="M27 33.5Q32 31 37 33.5Q32 34.5 27 33.5Z" fill="${hc}"/>`;
  if (has2('scar')) fx += '<path d="M39 24L42 31" stroke="#a0524a" stroke-width="1.2"/>';
  if (has2('glasses'))
    fx +=
      '<g fill="none" stroke="#333" stroke-width="1.2"><circle cx="27" cy="29" r="3.6"/><circle cx="37" cy="29" r="3.6"/><path d="M30.6 29H33.4"/></g>';
  if (has2('earrings'))
    fx += '<circle cx="20" cy="33" r="1.4" fill="#e8c14a"/><circle cx="44" cy="33" r="1.4" fill="#e8c14a"/>';
  if (has2('greying')) fx += '<path d="M20.5 24C21 14 43 14 43.5 24" stroke="#bbb" stroke-width="1" fill="none"/>';
  if (has2('shades')) fx += '<path d="M22 17H30V19.5H22ZM34 17H42V19.5H34Z" fill="#222"/>';
  if (has2('cap'))
    fx += `<path d="M19 21C19 10 45 10 45 21Z" fill="${L.cap}"/><path d="M19 21H50Q48 24 44 23H19Z" fill="${L.cap}"/>`;
  if (has2('police'))
    fx +=
      '<path d="M18 19C18 11 46 11 46 19Z" fill="#111827"/><rect x="17" y="18" width="30" height="3.5" fill="#e5e7eb"/><rect x="17" y="18" width="30" height="3.5" fill="url(#chk)" opacity=".9"/><circle cx="32" cy="14.5" r="2" fill="#cbd5e1"/>';
  const young = has2('young') ? ' transform="translate(32 30) scale(.94) translate(-32 -30)"' : '';
  return `<svg class="toon" viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><defs><pattern id="chk" width="4" height="3.5" patternUnits="userSpaceOnUse"><rect width="2" height="3.5" fill="#111827"/></pattern></defs>
   <rect width="64" height="64" fill="${MOODBG[m] || '#d9d6cc'}"/>
   <path d="${body}" fill="${L.c}"/>${ex}
   <g${young}><rect x="28" y="37" width="8" height="8" fill="${s}"/><circle cx="20" cy="29" r="3" fill="${s}"/><circle cx="44" cy="29" r="3" fill="${s}"/>
   <ellipse cx="32" cy="28" rx="12" ry="14" fill="${s}"/>${hair}${eyes}
   <g stroke="#2a1f1a" stroke-width="1.6" stroke-linecap="round" fill="none">${brows}${mouth}</g>${fx}</g></svg>`;
}
export { toon };
