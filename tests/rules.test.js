import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/rules.js';

const mk = (roles, drunkAs) => { // stan gotowy do gry; roles w kolejności miejsc
  const s = R.newGame('t'); roles.forEach((_, i) => R.addPlayer(s, 'G' + (i + 1)));
  s.roles = [...roles]; s.drunkAs = drunkAs || null;
  roles.forEach((r, i) => R.assignToken(s, 'p' + (i + 1), r === 'drunk' ? drunkAs : r));
  return s;
};
const night = (s, n) => { while (s.night < n) R.startNight(s); s.phase = 'night'; };
const day = s => { s.phase = 'dawn'; R.startDay(s); s.phase = 'noms'; };
const P = R.player;

test('gotowe zestawy 5-15 są poprawne', () => {
  for (let n = 5; n <= 15; n++) {
    const s = R.newGame('x'); for (let i = 0; i < n; i++) R.addPlayer(s);
    R.applyPreset(s);
    assert.deepEqual(R.setupErrors(s), [], 'n=' + n);
    assert.equal(new Set(R.bagTokens(s)).size, n);
    const p = R.activePreset(s); assert.ok(p.why && p.tip); assert.ok(!s.roles.includes('spy')); assert.equal(s.bluffs.length, n < 7 ? 0 : 3);
    s.roles = s.roles.slice(1); assert.equal(R.activePreset(s), null);
  }
});
test('rewanż ma poprawny, wyraźnie inny skład', () => {
  for (let n = 5; n <= 15; n++) {
    const s = R.newGame('x'); for (let i = 0; i < n; i++) R.addPlayer(s); s.set = 'rematch'; R.applyPreset(s);
    assert.deepEqual(R.setupErrors(s), [], 'n=' + n); assert.equal(R.activePreset(s), R.REMATCH[n]); assert.equal(s.bluffs.length, n < 7 ? 0 : 3);
    assert.ok(s.bluffs.every(b => R.bluffPool(s).includes(b)), 'blefy n=' + n);
    const t = R.bagTokens(s); assert.equal(new Set(t).size, n); assert.ok(!t.includes('spy'));
    const f = R.newGame('y'); for (let i = 0; i < n; i++) R.addPlayer(f); R.applyPreset(f); const old = R.bagTokens(f);
    assert.ok(t.filter(r => !old.includes(r)).length >= 3, 'za mało zmian n=' + n);
  }
});
test('losowanie na iPadzie rozdaje cały woreczek, równo i z Pijakiem', () => {
  const s = R.newGame('x'); for (let i = 0; i < 8; i++) R.addPlayer(s); R.applyPreset(s); const bag = R.bagTokens(s).sort(), hits = {};
  let x = 1; const rnd = n => { x = (x * 1103515245 + 12345) >>> 0; return Math.floor(x / 2 ** 32 * n); };
  for (let k = 0; k < 8000; k++) {
    R.drawTokens(s, rnd); assert.deepEqual(s.players.map(p => p.token).sort(), bag);
    const d = s.players.find(p => p.role === 'drunk'); assert.equal(d.perceived, 'investigator'); assert.equal(d.token, 'investigator');
    const i = s.players.findIndex(p => p.token === 'imp'); hits[i] = (hits[i] || 0) + 1;
  }
  for (let i = 0; i < 8; i++) assert.ok(hits[i] > 850 && hits[i] < 1150, JSON.stringify(hits));
});
test('Baron zmienia skład raz, dla każdej liczebności', () => {
  for (let n = 5; n <= 15; n++) {
    const c = R.requiredCounts(n, []), b = R.requiredCounts(n, ['baron']);
    assert.deepEqual(b, [c[0] - 2, c[1] + 2, c[2], c[3]]); assert.equal(b.reduce((x, y) => x + y), n);
  }
  const s = R.newGame('x'); for (let i = 0; i < 7; i++) R.addPlayer(s);
  s.roles = ['chef', 'empath', 'monk', 'virgin', 'soldier', 'baron', 'imp'];
  assert.ok(R.setupErrors(s).some(e => /Brakuje 2 Odmieńców \(z Baronem\)/.test(e)));
  s.roles = ['chef', 'empath', 'monk', 'saint', 'butler', 'baron', 'imp']; s.bluffs = R.suggestBluffs(s);
  assert.deepEqual(R.setupErrors(s), []);
});
test('Pijak: żeton nie może się powtórzyć ani być blefem', () => {
  const s = R.newGame('x'); for (let i = 0; i < 8; i++) R.addPlayer(s); R.applyPreset(s);
  assert.ok(!R.bagTokens(s).includes('drunk')); assert.ok(!R.bluffPool(s).includes('investigator'));
  s.drunkAs = 'chef'; assert.ok(R.setupErrors(s).some(e => /niewykorzystanym/.test(e)));
});
test('zamiana żetonów przenosi rolę Pijaka', () => {
  const s = mk(['drunk', 'chef', 'empath', 'poisoner', 'imp'], 'monk');
  R.assignToken(s, 'p1', 'chef');
  assert.equal(P(s, 'p1').role, 'chef'); assert.equal(P(s, 'p1').perceived, null);
  assert.equal(P(s, 'p2').role, 'drunk'); assert.equal(P(s, 'p2').perceived, 'monk');
});
test('5-6 graczy: zło się nie poznaje', () => {
  const s = mk(['chef', 'empath', 'monk', 'poisoner', 'imp']); night(s, 1);
  assert.equal(R.currentStep(s).key, 'poisoner');
});

test('Kucharz: pary przez zamknięcie kręgu', () => {
  const s = mk(['imp', 'poisoner', 'chef', 'empath', 'monk', 'virgin', 'slayer', 'soldier', 'mayor', 'scarletwoman']);
  assert.equal(R.chef(s).base, 2);
});
test('Kucharz i Pustelnik: dozwolone oba wyniki', () => {
  const s = mk(['imp', 'recluse', 'chef', 'empath', 'poisoner']);
  assert.equal(R.chef(s).base, 1); assert.deepEqual(R.chef(s).legal, [1, 2]);
});
test('Jasnowidz: siebie, zmarły Demon, Pustelnik, fałszywy trop', () => {
  const s = mk(['fortuneteller', 'recluse', 'chef', 'poisoner', 'imp']); s.redHerring = 'p3';
  assert.equal(R.fortune(s, ['p1', 'p4']).base, false);
  assert.equal(R.fortune(s, ['p1', 'p3']).base, true);
  P(s, 'p5').alive = false; assert.equal(R.fortune(s, ['p4', 'p5']).base, true);
  assert.deepEqual(R.fortune(s, ['p1', 'p2']).legal, [false, true]);
});
test('Bibliotekarka: zero bez Odmieńców, Pijak jest Odmieńcem', () => {
  const s = mk(['librarian', 'empath', 'monk', 'poisoner', 'imp']);
  assert.equal(R.suggestPair(s, 'librarian', 'p1').role, 'none'); assert.ok(R.pairLegal(s, 'librarian', [], 'none'));
  const d = mk(['librarian', 'drunk', 'monk', 'chef', 'poisoner', 'imp'], 'empath');
  assert.ok(!R.pairLegal(d, 'librarian', [], 'none')); assert.ok(R.pairLegal(d, 'librarian', ['p2', 'p3'], 'drunk'));
});
test('proponowana para jest prawdziwa, gdy zdolność działa', () => {
  for (const id of ['a', 'b', 'c', 'd']) for (const k of ['washerwoman', 'librarian', 'investigator']) {
    const s = mk([k, 'chef', 'butler', 'monk', 'empath', 'poisoner', 'imp']); s.id = id;
    const g = R.suggestPair(s, k, 'p1'); assert.ok(R.pairLegal(s, k, g.picks, g.role)); assert.notEqual(g.picks[0], g.picks[1]);
  }
});

test('Mnich, Żołnierz, zmarły cel, zatrucia', () => {
  const s = mk(['monk', 'soldier', 'chef', 'empath', 'virgin', 'poisoner', 'imp']); night(s, 2);
  s.protect = { by: 'p1', target: 'p3' };
  assert.equal(R.attack(s, 'p7', 'p3'), false); assert.equal(R.attack(s, 'p7', 'p2'), false);
  s.poison = { by: 'p6', target: 'p1' }; assert.equal(R.attack(s, 'p7', 'p3'), true);
  assert.equal(R.attack(s, 'p7', 'p3'), false);
  s.poison = { by: 'p6', target: 'p7' }; assert.equal(R.attack(s, 'p7', 'p4'), false);
  s.poison = { by: 'p6', target: 'p2' }; assert.equal(R.attack(s, 'p7', 'p2'), true);
  assert.ok(P(s, 'p2').publicAlive, 'zgon nocny niejawny przed świtem');
});
test('Pijak nie chroni, nie uruchamia Dziewicy, nie trafia jako Pogromca', () => {
  const m = mk(['drunk', 'virgin', 'chef', 'empath', 'slayer', 'poisoner', 'imp'], 'monk'); night(m, 2);
  assert.equal(R.attack(m, 'p7', 'p3'), true);
  day(m); assert.equal(R.virginCheck(m, 'p1', 'p2'), 'no'); R.nominate(m, 'p1', 'p2', false); assert.ok(m.virginUsed);
  const v = mk(['drunk', 'chef', 'empath', 'poisoner', 'imp', 'monk'], 'virgin'); day(v);
  assert.equal(R.virginCheck(v, 'p2', 'p1'), 'no');
  const d = mk(['drunk', 'chef', 'empath', 'poisoner', 'imp', 'monk'], 'slayer'); day(d);
  assert.equal(R.slayerCheck(d, 'p1', 'p5'), 'no');
});
test('Krukarz: noc tak, egzekucja nie', () => {
  const s = mk(['ravenkeeper', 'chef', 'empath', 'virgin', 'monk', 'poisoner', 'imp']); night(s, 2);
  s.done = ['poisoner', 'monk', 'imp']; R.attack(s, 'p7', 'p1'); assert.equal(R.currentStep(s).key, 'ravenkeeper');
  const e = mk(['ravenkeeper', 'chef', 'empath', 'virgin', 'monk', 'poisoner', 'imp']); night(e, 1); day(e);
  R.endDay(e, 'p1'); R.startNight(e); e.done = ['poisoner', 'monk', 'imp']; assert.notEqual(R.currentStep(e).key, 'ravenkeeper');
});
test('Święty: tylko aktywny i tylko egzekucja', () => {
  const base = ['saint', 'chef', 'empath', 'monk', 'virgin', 'poisoner', 'imp'];
  let s = mk(base); day(s); R.endDay(s, 'p1'); assert.equal(s.pendingWin.team, 'evil');
  s = mk(base); day(s); s.poison = { by: 'p6', target: 'p1' }; R.endDay(s, 'p1'); assert.equal(s.pendingWin, null);
  s = mk(base); night(s, 2); R.attack(s, 'p7', 'p1'); assert.equal(s.pendingWin, null);
});
test('Burmistrz: wygrana i zastępstwo', () => {
  const base = ['mayor', 'chef', 'empath', 'monk', 'soldier', 'poisoner', 'imp'];
  let s = mk(base); ['p2', 'p3', 'p4', 'p5'].forEach(id => { P(s, id).alive = false; }); day(s);
  R.endDay(s, null); assert.equal(s.pendingWin.team, 'good');
  s = mk(base); ['p2', 'p3', 'p4', 'p5'].forEach(id => { P(s, id).alive = false; }); day(s); s.poison = { by: 'p6', target: 'p1' };
  R.endDay(s, null); assert.equal(s.pendingWin, null);
  s = mk(base); night(s, 2); assert.equal(R.attack(s, 'p7', 'p1', { substitute: 'p5' }), false); assert.ok(P(s, 'p1').alive);
  assert.ok(R.attack(s, 'p7', 'p1', { substitute: 'p2' })); assert.ok(P(s, 'p1').alive && !P(s, 'p2').alive);
});
test('Pogromca: trafienie, pudło, zatrucie, Pustelnik', () => {
  const base = ['slayer', 'recluse', 'empath', 'monk', 'chef', 'poisoner', 'imp'];
  let s = mk(base); day(s); assert.equal(R.slayerCheck(s, 'p1', 'p7'), 'yes'); assert.equal(R.slayerCheck(s, 'p1', 'p2'), 'ask');
  assert.equal(R.slayerCheck(s, 'p3', 'p7'), 'no');
  R.slay(s, 'p1', 'p3', false); assert.equal(R.slayerCheck(s, 'p1', 'p7'), 'no');
  s = mk(base); day(s); s.poison = { by: 'p6', target: 'p1' }; assert.equal(R.slayerCheck(s, 'p1', 'p7'), 'no');
  s = mk(base); day(s); R.slay(s, 'p1', 'p7', true); assert.equal(s.pendingWin.team, 'good'); assert.equal(s.lastExec, null);
});
test('Szkarłatna Dama: 5 żywych tak, 4 nie, zatruta nie', () => {
  const b = ['chef', 'empath', 'monk', 'scarletwoman', 'imp'];
  let s = mk(b); day(s); R.endDay(s, 'p5'); assert.equal(P(s, 'p4').role, 'imp'); assert.equal(s.pendingWin, null); assert.deepEqual(s.notify, ['p4']);
  s = mk(b); P(s, 'p1').alive = false; day(s); R.endDay(s, 'p5'); assert.equal(s.pendingWin.team, 'good');
  s = mk(b); day(s); s.poison = { by: 'x', target: 'p4' }; R.endDay(s, 'p5'); assert.equal(s.pendingWin.team, 'good');
});
test('samobójstwo Czarta: Sługa przejmuje poniżej 5, bez Sług wygrywa dobro', () => {
  let s = mk(['chef', 'empath', 'monk', 'poisoner', 'imp']); P(s, 'p1').alive = false; night(s, 2);
  assert.equal(R.heirs(s).options.length, 1); s.poison = { by: 'p4', target: 'p2' };
  R.attack(s, 'p5', 'p5', { heir: 'p4' }); assert.equal(P(s, 'p4').role, 'imp'); assert.equal(s.poison, null); assert.equal(s.pendingWin, null);
  s = mk(['chef', 'empath', 'monk', 'poisoner', 'imp']); P(s, 'p4').alive = false; night(s, 2);
  R.attack(s, 'p5', 'p5'); assert.equal(s.pendingWin.team, 'good');
});
test('śmierć Truciciela kończy zatrucie; zło wygrywa przy dwóch żywych', () => {
  const s = mk(['chef', 'empath', 'monk', 'poisoner', 'imp']); night(s, 2); s.poison = { by: 'p4', target: 'p1' };
  R.die(s, 'p4', 'manual'); assert.equal(s.poison, null); R.die(s, 'p1', 'manual'); assert.equal(s.pendingWin, null);
  R.die(s, 'p2', 'manual'); assert.equal(s.pendingWin.team, 'evil');
});
test('głosy: remis, próg, głos pośmiertny, Lokaj', () => {
  const s = mk(['butler', 'chef', 'empath', 'monk', 'virgin', 'soldier', 'poisoner', 'imp']); R.die(s, 'p3', 'manual'); day(s);
  assert.equal(R.threshold(s), 4);
  R.nominate(s, 'p2', 'p4', false); R.countVotes(s, ['p1', 'p2', 'p3', 'p5']); assert.equal(R.standing(s).leader, 'p4');
  assert.equal(P(s, 'p3').deadVote, false);
  R.nominate(s, 'p4', 'p6', false); R.countVotes(s, ['p1', 'p2', 'p4', 'p5', 'p3']);
  assert.equal(s.noms[1].count, 4, 'drugi głos zmarłego odrzucony');
  assert.deepEqual([R.standing(s).leader, R.standing(s).tie, R.standing(s).need], [null, true, 5]);
  assert.ok(!R.canNominate(s, P(s, 'p2')) && !R.canBeNominated(s, P(s, 'p4')) && !R.canNominate(s, P(s, 'p3')) && R.canBeNominated(s, P(s, 'p3')));
  s.master = { by: 'p1', target: 'p2' }; assert.ok(R.butlerWarning(s, ['p1'])); assert.equal(R.butlerWarning(s, ['p1', 'p2']), null);
  assert.deepEqual(R.voteOrder(s, 'p7').map(p => p.id), ['p8', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7']);
});
test('egzekucja zmarłego to nie nowy zgon', () => {
  const s = mk(['undertaker', 'chef', 'empath', 'saint', 'monk', 'poisoner', 'imp']); P(s, 'p4').alive = false; day(s);
  R.endDay(s, 'p4'); assert.equal(s.lastExec, null); assert.equal(s.pendingWin, null);
});
test('ekran publiczny nie zawiera ról ani nocnych zgonów', () => {
  const s = mk(['chef', 'empath', 'monk', 'virgin', 'soldier', 'poisoner', 'imp']); night(s, 2); R.attack(s, 'p7', 'p1');
  const v = R.publicView(s), j = JSON.stringify(v);
  assert.ok(v.players.every(p => p.alive)); for (const r of R.ROLE_IDS) assert.ok(!j.includes(`"${r}"`)); assert.ok(!/role|evil/.test(j));
});

test('próba generalna z PRD', () => {
  const s = R.newGame('proba'); ['Ania', 'Kuba', 'Ola', 'Bartek', 'Magda', 'Jan', 'Iga', 'Leon'].forEach(n => R.addPlayer(s, n));
  R.applyPreset(s); const [ania, kuba, ola, bartek, magda, jan, iga, leon] = s.players.map(p => p.id);
  ['chef', 'scarletwoman', 'investigator', 'fortuneteller', 'empath', 'imp', 'virgin', 'undertaker'].forEach((t, i) => R.assignToken(s, 'p' + (i + 1), t));
  s.redHerring = ania; assert.deepEqual(R.assignErrors(s), []); assert.equal(P(s, ola).role, 'drunk');
  R.startNight(s); const seen = []; while (R.currentStep(s)) { seen.push(R.currentStep(s).key); R.finishStep(s); }
  assert.deepEqual(seen, ['minioninfo', 'demoninfo', 'investigator', 'chef', 'empath', 'fortuneteller']);
  assert.equal(R.chef(s).base, 0); assert.equal(R.empath(s, magda).base, 1); assert.ok(R.fortune(s, [ania, iga]).base);
  assert.equal(R.nightDeaths(s).length, 0); day(s);
  assert.equal(R.virginCheck(s, ola, iga), 'no'); assert.equal(R.virginCheck(s, leon, iga), 'yes');
  R.nominate(s, leon, iga, true); R.endDay(s, null); assert.ok(!P(s, leon).alive && P(s, leon).deadVote);
  R.startNight(s); assert.equal(R.currentStep(s).key, 'imp'); assert.equal(R.heirs(s).forced, kuba);
  R.finishStep(s); R.attack(s, jan, jan); assert.equal(P(s, kuba).role, 'imp');
  const rest = []; while (R.currentStep(s)) { rest.push(R.currentStep(s).key); R.finishStep(s); }
  assert.deepEqual(rest, ['notify2', 'empath', 'fortuneteller']);
  assert.equal(R.empath(s, magda).base, 0); assert.ok(R.fortune(s, [kuba, iga]).base);
  assert.deepEqual(R.nightDeaths(s).map(p => p.name), ['Jan']); day(s); assert.equal(R.threshold(s), 3);
  R.nominate(s, ania, ola, false); R.countVotes(s, [ania, bartek, leon]);
  R.nominate(s, iga, bartek, false); R.countVotes(s, [iga, kuba, magda, leon]); assert.ok(R.standing(s).tie);
  R.nominate(s, magda, kuba, false); R.countVotes(s, [ania, ola, bartek, magda]); assert.equal(R.standing(s).leader, kuba);
  R.endDay(s, kuba); assert.equal(s.pendingWin.team, 'good');
});
