// Ikony sterowania (siatka 24) i zegar z ilustrowaną tarczą.
const ICONS = {
  undo: '<path d="M8 5 4 9l4 4M4 9h10a5.500 5.500 0 0 1 0 11h-3"/>',
  people: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c0-4 2.700-6.500 6.500-6.500s6.500 2.500 6.500 6.500M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14c2.200.8 3.500 2.900 3.500 6"/>',
  book: '<path d="M12 6.500C10 5 7 4.500 3.500 5v13.500c3.500-.5 6.500 0 8.500 1.500 2-1.500 5-2 8.500-1.500V5C17 4.500 14 5 12 6.500zM12 6.500V20"/>',
  history: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5.200l3.500 2"/>',
  ring: '<circle cx="12" cy="4.500" r="1.800"/><circle cx="19" cy="9.500" r="1.800"/><circle cx="16.500" cy="18" r="1.800"/><circle cx="7.500" cy="18" r="1.800"/><circle cx="5" cy="9.500" r="1.800"/>',
  shade: '<path d="M4 4l16 16M9.500 6.200A9.600 9.600 0 0 1 12 6c6 0 9.500 6 9.500 6a17 17 0 0 1-3 3.600M6 8.300A16.500 16.500 0 0 0 2.500 12S6 18 12 18c1.300 0 2.500-.3 3.600-.7M10 10a2.900 2.900 0 0 0 4 4"/>',
  rotate: '<path d="M19.500 12a7.500 7.500 0 1 1-2.300-5.400L20 9.300M20 4.500v4.800h-4.800"/>',
  up: '<path d="M12 19V5.500M6.500 11 12 5.500l5.500 5.500"/>', down: '<path d="M12 5v13.500M6.500 13l5.500 5.500 5.500-5.500"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>', check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>',
  dead: '<path d="M12 3.500v17M7 8.500h10"/>', exit: '<path d="M14 5 7 12l7 7"/>', swap: '<path d="M4 8.500h14M14.500 5 18 8.500 14.500 12M20 15.500H6M9.500 12 6 15.500 9.500 19"/>',
};
export const icon = k => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>`;

// Tarcza to ilustracja 1254 × 1254 z osią wskazówek w punkcie 618, 633. Wersję dzienną lub nocną wybiera CSS.
const svg = (cls, body) => `<svg class="${cls}" viewBox="0 0 1254 1254" aria-hidden="true"><g transform="translate(618 633)">${body}</g></svg>`;
export const AXIS = [618 / 1254, 633 / 1254];
export const face = '<div class="face"></div>';
export function hands(date) { // prawdziwa godzina, bez żadnych danych z gry
  const m = date.getMinutes(), h = date.getHours() % 12 + m / 60;
  return svg('hands', `<g transform="rotate(${h * 30})"><path class="hh" d="M0-274-22-207-9-215-8-192Q-70-154-9-115L-6 44-16 66 0 95 16 66 6 44 9-115Q70-154 8-192L9-215 22-207ZM0-178Q-33-154 0-130Q33-154 0-178Z" fill-rule="evenodd"/></g>
    <g transform="rotate(${m * 6})"><path class="mh" d="M0-335-18-267-6-275-5-230-14-213-5-196-6 67-14 80 0 112 14 80 6 67 5-196 14-213 5-230 6-275 18-267Z"/></g><circle r="23" class="ax"/><circle r="10" class="ay"/>`);
}
export const clock = date => `<div class="clock">${face}${hands(date)}</div>`;
export const needle = svg('needle', '<path d="M0-590-30-478-11-490-9-446-22-424-9-402-8-352H8L9-402 22-424 9-446 11-490 30-478Z"/>');
