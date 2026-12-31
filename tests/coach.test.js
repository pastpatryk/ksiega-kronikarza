import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/rules.js';
import * as C from '../js/coach.js';

const mk = (roles, drunkAs) => {
  const s = R.newGame('t'); roles.forEach((_, i) => R.addPlayer(s, 'G' + (i + 1)));
  s.roles = [...roles]; s.drunkAs = drunkAs || null;
  roles.forEach((r, i) => R.assignToken(s, 'p' + (i + 1), r === 'drunk' ? drunkAs : r));
  s.bluffs = R.suggestBluffs(s); s.redHerring = roles.includes('fortuneteller') ? C.suggestRedHerring(s).id : null; return s;
};
const PICKS = { poisoner: 1, monk: 1, butler: 1, imp: 1, ravenkeeper: 1, fortuneteller: 2 };
function complete(s, st, d, where) {
  const c = C.coach(s, st, d);
  for (const k of ['what', 'decides', 'show', 'why', 'altTitle', 'alt']) {
    assert.ok(c[k] && c[k].length > 3 || k === 'show' && c[k], `${where}: puste ${k}`);
    assert.ok(!/undefined|null|NaN|\[object|—/.test(c[k]), `${where}: ${k}: ${c[k]}`);
  }
  assert.ok(c.steps.length >= 3 && c.steps.every(x => x && !/undefined|null/.test(x)), where); return c;
}

const CASTS = [...Object.values(R.PRESETS), ...Object.values(R.REMATCH), // i składy z postaciami spoza gotowych zestawów
  { roles: ['fortuneteller', 'empath', 'ravenkeeper', 'spy', 'imp'] },
  { roles: ['washerwoman', 'investigator', 'chef', 'empath', 'fortuneteller', 'undertaker', 'ravenkeeper', 'slayer', 'virgin', 'poisoner', 'spy', 'scarletwoman', 'imp'] },
  { roles: ['washerwoman', 'investigator', 'chef', 'empath', 'fortuneteller', 'undertaker', 'ravenkeeper', 'slayer', 'virgin', 'drunk', 'butler', 'poisoner', 'spy', 'scarletwoman', 'imp'], drunkAs: 'librarian' }];
test('każda kolejka we wszystkich zestawach ma komplet odpowiedzi, także przy zatruciu', () => {
  const seen = new Set();
  for (const cast of CASTS) for (let seed = 0; seed < 25; seed++) {
    const n = cast.roles.length, roles = [...cast.roles]; let x = seed * 7919 + n;
    for (let i = roles.length - 1; i > 0; i--) { x = (x * 1103515245 + 12345) >>> 0; const j = (x >>> 8) % (i + 1); [roles[i], roles[j]] = [roles[j], roles[i]]; }
    const s = mk(roles, cast.drunkAs); s.id = 'g' + seed;
    for (const nr of [1, 2]) {
      while (s.night < nr) R.startNight(s);
      s.phase = 'night'; const victim = s.players[seed % n]; if (nr === 2) s.lastExec = { pid: victim.id, role: victim.role };
      for (const key of R.nightOrder(s)) {
        if (key.startsWith('notify')) { complete(s, { key, pid: s.players[0].id }, {}, key); continue; }
        if (key.endsWith('info')) { if (n >= 7) complete(s, { key }, {}, key); continue; }
        const p = s.players.find(q => R.acting(q) === key); if (!p) continue;
        for (const sick of [false, true]) {
          s.poison = sick ? { by: null, target: p.id } : null; const st = { key, pid: p.id }, where = `${key} n=${n} seed=${seed} zatr=${sick}`; seen.add(key);
          const others = s.players.filter(q => q.id !== p.id), picks = PICKS[key] ? [others[seed % others.length].id, others[(seed + 1) % others.length].id].slice(0, PICKS[key]) : [];
          complete(s, st, { picks: [] }, where);
          if (R.PAIR_TYPE[key]) {
            const g = R.suggestPair(s, key, p.id); if (g.role) complete(s, st, { picks: g.picks, answer: g.role }, where);
            if (R.works(s, p) && g.role) assert.ok(R.pairLegal(s, key, g.picks, g.role), where);
            const f = R.suggestPair(s, key, p.id, { fake: true }); assert.ok(f.picks.every(id => R.player(s, id).role !== f.role), where + ' fałsz jest prawdą');
          } else {
            complete(s, st, { picks }, where); const r = C.reading(s, st, picks);
            if (r && R.works(s, p)) { assert.ok(r.legal.includes(r.answer), where); assert.equal(r.answer, r.base); }
            if (r && p.role !== 'drunk') assert.notEqual(r.fake, r.truth, where);
          }
        }
        s.poison = null;
      }
    }
  }
  for (const k of [...R.FIRST_NIGHT, ...R.OTHER_NIGHT]) if (!/info|notify/.test(k)) assert.ok(seen.has(k), 'nie sprawdzono: ' + k);
});
test('Empatka: konkretna liczba i konkretna fałszywa alternatywa', () => {
  const s = mk(['empath', 'poisoner', 'chef', 'monk', 'imp']); R.startNight(s); const st = { key: 'empath', pid: 'p1' };
  let c = C.coach(s, st, { picks: [] }); assert.equal(c.show, '2'); assert.match(c.alt, /„2” pokaż „0”/);
  s.poison = { by: 'p2', target: 'p1' }; c = C.coach(s, st, { picks: [] }); assert.equal(c.show, '0'); assert.match(c.decides, /^Ty/);
});
test('Pijak jako Jasnowidz nie słyszy „tak” co noc', () => {
  const s = mk(['drunk', 'chef', 'empath', 'monk', 'virgin', 'poisoner', 'soldier', 'imp'], 'fortuneteller'); R.startNight(s); let yes = 0, all = 0;
  for (let a = 2; a <= 7; a++) for (let b = a + 1; b <= 7; b++) { all++; yes += C.reading(s, { key: 'fortuneteller', pid: 'p1' }, ['p' + a, 'p' + b]).answer; }
  assert.ok(yes > 0 && yes < all / 2);
  assert.equal(C.reading(s, { key: 'fortuneteller', pid: 'p1' }, ['p8', 'p2']).answer, false);
});
test('zatruty Szpieg: zmieniona Księga nie zdradza zatrucia i nie rusza gry', () => {
  const s = mk(['spy', 'chef', 'empath', 'monk', 'virgin', 'poisoner', 'imp']); R.startNight(s); s.poison = { by: 'p6', target: 'p1' };
  const before = JSON.stringify(s), v = R.spyFake(s, 'p1');
  assert.ok(!v.players[0].marks.includes('Zatruty')); assert.notDeepEqual(v.players.map(p => p.role), s.players.map(p => p.role));
  assert.deepEqual(v.players.map(p => p.role).sort(), s.players.map(p => p.role).sort()); assert.equal(v.players[6].role, 'imp'); assert.equal(JSON.stringify(s), before);
});
test('Burmistrz i następca Czarta: propozycja jest dozwolona', () => {
  const s = mk(['mayor', 'washerwoman', 'empath', 'monk', 'poisoner', 'imp', 'spy']); R.startNight(s); R.startNight(s);
  assert.equal(C.suggestSubstitute(s, 'p1').id, 'p2');
  s.protect = { by: 'p4', target: 'p2' }; assert.equal(C.suggestSubstitute(s, 'p1').id, null);
  assert.equal(C.suggestHeir(s).id, 'p7');
});
test('dzień: przyczyny i skutki', () => {
  const s = mk(['saint', 'virgin', 'slayer', 'chef', 'monk', 'scarletwoman', 'imp']); s.phase = 'noms'; s.day = 1;
  assert.match(C.closeWhy(s, 'p1'), /wygrywa zło/); assert.match(C.closeWhy(s, 'p7'), /Szkarłatna Dama/);
  assert.match(C.slayerWhy(s, 'p4', 'p7'), /blef/); assert.match(C.slayerWhy(s, 'p3', 'p4'), /nie jest Demonem/);
  assert.match(C.virginWhy(s, 'p1', 'p2'), /nie jest Mieszczaninem/); assert.equal(C.virginWhy(s, 'p1', 'p4'), '');
});

import { rich, playerText } from '../js/text.js';
import { drawn, glyph } from '../js/medallions.js';
test('panel Rozmowy i opis postaci są kompletne dla każdego składu', () => {
  for (let n = 5; n <= 15; n++) {
    const s = R.newGame('d' + n); for (let i = 0; i < n; i++) R.addPlayer(s, 'G' + i); R.applyPreset(s);
    R.bagTokens(s).forEach((r, i) => R.assignToken(s, s.players[i].id, r)); R.startNight(s); s.poison = { by: null, target: s.players[0].id }; R.startDay(s);
    const b = C.dayBrief(s); assert.ok(b.advice && b.deaths && b.effects.some(x => x.text.includes('zatrucie')));
    assert.ok(![b.advice, ...b.day.map(x => x.text), ...b.effects.map(x => x.text)].join().includes('undefined'));
  }
  assert.equal(drawn.length, 22); for (const r of R.ROLE_IDS) assert.ok(drawn.includes(r) && glyph(r).length > 900);
  assert.match(rich('Każdej nocy* wybierz. Demon i Mieszczanin, Sługi.'), /<i>Każdej nocy\*<\/i>.*evil">Demon<.*good">Mieszczanin<.*evil">Sługi</);
  assert.equal(playerText(R.ROLES.librarian.text).main.length, 2); assert.ok(playerText(R.ROLES.washerwoman.text).example.startsWith('Jedno z nich'));
});
