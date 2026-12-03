// Line icons (24px, stroke) for hero cards and card grids, matching the live site's
// Elementor icon style. Chosen by keyword in the card title.
import { h } from 'hastscript';

const P = {
  search: ['M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14z', 'M20 20l-4.3-4.3'],
  pointer: ['M9 9l10 4-4 1.6L13.4 19z', 'M5 3v2', 'M3 5h2', 'M8 4.5l-1.2 1.2', 'M4.5 8l1.2-1.2'],
  users: ['M9 11a3.5 3.5 0 1 0 0-7a3.5 3.5 0 0 0 0 7z', 'M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6', 'M16 4.5a3.5 3.5 0 0 1 0 6.5', 'M18 14.5c1.8.8 3 2.6 3 5.5'],
  dollar: ['M12 2a10 10 0 1 0 0 20a10 10 0 0 0 0-20z', 'M15 8.5c-.6-1-1.7-1.5-3-1.5c-1.7 0-3 .9-3 2.3c0 3.2 6 1.8 6 5c0 1.4-1.3 2.4-3 2.4c-1.4 0-2.6-.6-3.1-1.6', 'M12 5.5v1.5', 'M12 17v1.5'],
  pin: ['M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z', 'M12 7a2.5 2.5 0 1 0 0 5a2.5 2.5 0 0 0 0-5z'],
  chart: ['M3 3v18h18', 'M7 15l4-4 3 3 5-6'],
  wrench: ['M14.5 6.5a4 4 0 0 0 5 5l-8.8 8.8a2.1 2.1 0 0 1-3-3l8.8-8.8a4 4 0 0 0-2-2z'],
  pen: ['M4 20h4L19 9l-4-4L4 16z', 'M13 7l4 4'],
  layers: ['M12 3l9 5-9 5-9-5 9-5z', 'M3 13l9 5 9-5'],
  browser: ['M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z', 'M3 9h18', 'M6 6.5h.01', 'M8.5 6.5h.01', 'M10 13l-2 2 2 2', 'M14 13l2 2-2 2'],
  bag: ['M6 7h12l1 13H5z', 'M9 7V6a3 3 0 0 1 6 0v1'],
  star: ['M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z'],
  message: ['M4 5h16v11H9l-5 4z'],
  megaphone: ['M3 10v4h3l7 4V6L6 10z', 'M17 9a4 4 0 0 1 0 6'],
  image: ['M4 4h16v16H4z', 'M4 16l5-5 4 4 3-3 4 4', 'M15 8.5a1 1 0 1 0 0 .1'],
  truck: ['M3 6h11v10H3z', 'M14 10h4l3 3v3h-7z', 'M7 19a1.5 1.5 0 1 0 0-3a1.5 1.5 0 0 0 0 3z', 'M17 19a1.5 1.5 0 1 0 0-3a1.5 1.5 0 0 0 0 3z'],
  wind: ['M3 9h11a3 3 0 1 0-3-3', 'M3 15h15a3 3 0 1 1-3 3', 'M3 12h7'],
  hardhat: ['M4 16a8 8 0 0 1 16 0', 'M2 16h20v3H2z', 'M10 8V5h4v3'],
  target: ['M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z', 'M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8z', 'M12 11.5v1'],
  dumbbell: ['M6 7v10', 'M3 9v6', 'M18 7v10', 'M21 9v6', 'M6 12h12'],
  paw: ['M12 13c-3 0-5 3-5 5s2 2 5 2 5 0 5-2-2-5-5-5z', 'M6 8.5a1.6 2 0 1 0 0 .1', 'M10 5.5a1.6 2 0 1 0 0 .1', 'M14 5.5a1.6 2 0 1 0 0 .1', 'M18 8.5a1.6 2 0 1 0 0 .1'],
  check: ['M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z', 'M8 12l3 3 5-6'],
};

const RULES = [
  [/search|seo$|organic|rank/i, 'search'], [/direction|click/i, 'pointer'], [/customer|team|partner|people/i, 'users'],
  [/revenue|sales|price|cost|\$|money|value/i, 'dollar'], [/hyperlocal|local|map|location/i, 'pin'],
  [/^build$/i, 'layers'], [/website|web |site|development|build/i, 'browser'], [/content|copy|writing|blog/i, 'pen'], [/ecommerce|menu|store|shop|order/i, 'bag'],
  [/review|reputation|rating/i, 'star'], [/sms|loyalty|text|message/i, 'message'], [/paid|ads|advertis|lsa/i, 'megaphone'],
  [/waste|dumpster|junk|rental/i, 'truck'], [/radon|air/i, 'wind'], [/concrete|contractor|construction/i, 'hardhat'],
  [/firearm|ffl|gun/i, 'target'], [/fitness|gym/i, 'dumbbell'], [/pet|dog|k9/i, 'paw'], [/report|data|track|measure|growth/i, 'chart'],
  [/image|photo|creative/i, 'image'],
];

export function iconFor(text) {
  const hit = RULES.find(([re]) => re.test(text));
  return hit ? hit[1] : 'check';
}

export function icon(name) {
  return h('svg', { className: ['ico'], viewBox: '0 0 24 24', width: 24, height: 24, fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', ariaHidden: 'true' },
    (P[name] || P.check).map((d) => h('path', { d })));
}
