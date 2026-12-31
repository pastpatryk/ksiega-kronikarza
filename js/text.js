// Skład tekstu jak w druku Gracze-Kronika: kolor drużyny przy nazwach, kursywa przy porze działania, osobny przykład.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const GOOD = 'Praczk|Bibliotekar|Detektyw|Kuchar|Empat|Jasnowidz|Grabarz|Mnich|Krukarz|Dziewic|Pogromc|Żołnierz|Burmistrz|Lokaj|Pijak|Pustelni|Święt|Mieszcza|Odmie[ńn]';
const EVIL = 'Truciciel|Szpieg|Szkarłatn\\p{L}* Dam|Baron|Czar[tc]|Słu[dg]|Sług|Demon';
const NAMES = new RegExp(`(^|[^\\p{L}])((?:(${GOOD})|(?:${EVIL}))\\p{L}*)`, 'gu');
const WHEN = /^(Każdej nocy\*?|Pierwszej nocy|Raz na grę, w ciągu dnia,|Jeśli zginiesz w nocy,|Podczas przygotowania gry|Co noc|Noc I\.|Nie budź\.)/;
export const rich = t => esc(t).replace(WHEN, '<i>$1</i>').replace(NAMES, (m, pre, w, g) => `${pre}<b class="${g ? 'good' : 'evil'}">${w}</b>`);
export function playerText(t) { // [zasada, przykład, dopisek]
  const m = t.match(/^(.*?)\s*Przykład • (.*?Bartek\.)\s*(.*)$/);
  return m ? { main: [m[1], m[3]].filter(Boolean), example: m[2] } : { main: [t], example: null };
}
