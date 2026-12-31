// Muzyka w tle: noc i dzień. Pliki mają własną pamięć, więc aktualizacja aplikacji nie pobiera ich ponownie.
const CACHE = 'muzyka-1', FILES = { dzien: 'muzyka/dzien.mp3', noc: 'muzyka/noc.mp3' };
const NIGHT = ['night'], DAY = ['dawn', 'day', 'noms', 'dusk', 'end'];
const el = {}; let want = null;
export const music = { on: true, ready: false, failed: false };
try { music.on = localStorage.getItem('muzyka') !== 'nie'; } catch { /* tylko ustawienie */ }
export const trackFor = phase => NIGHT.includes(phase) ? 'noc' : DAY.includes(phase) ? 'dzien' : null;
export function play(track) { // wołane przy każdym rysowaniu i dotknięciu; iPad pozwala zacząć dopiero po dotknięciu
  want = music.on ? track : null;
  for (const k in el) if (k !== want && !el[k].paused) el[k].pause();
  if (want && el[want] && el[want].paused) el[want].play().catch(() => { /* następne dotknięcie spróbuje znowu */ });
}
export const retry = () => play(want);
export function toggle(track) {
  music.on = !music.on; try { localStorage.setItem('muzyka', music.on ? 'tak' : 'nie'); } catch { /* tylko ustawienie */ }
  play(track);
}
export async function load() {
  music.failed = false;
  try {
    const c = await caches.open(CACHE);
    for (const k in FILES) {
      if (el[k]) continue;
      let r = await c.match(FILES[k]);
      if (!r) { const n = await fetch(FILES[k]); if (n.status !== 200) throw new Error('muzyka'); await c.put(FILES[k], n); r = await c.match(FILES[k]); }
      const a = document.createElement('audio'); a.id = 'm-' + k; a.loop = true; a.preload = 'auto'; a.src = URL.createObjectURL(await r.blob());
      document.body.append(a); el[k] = a;
    }
    music.ready = true;
  } catch { music.failed = true; }
  retry();
}
