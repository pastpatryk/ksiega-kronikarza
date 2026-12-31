// Asystent w przeglądarce: node tests/e2e-asystent.mjs <ścieżka playwright> <katalog zrzutów>
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import * as R from '../js/rules.js';
const { chromium } = createRequire(import.meta.url)(process.argv[2]), out = process.argv[3];
const mk = (roles, drunkAs) => { const s = R.newGame('t'); roles.forEach((_, i) => R.addPlayer(s, ['Ania', 'Kuba', 'Ola', 'Bartek', 'Magda', 'Jan', 'Iga', 'Leon', 'Ewa', 'Piotr'][i])); s.roles = roles; s.drunkAs = drunkAs; roles.forEach((r, i) => R.assignToken(s, 'p' + (i + 1), r === 'drunk' ? drunkAs : r)); s.bluffs = R.suggestBluffs(s); R.startNight(s); return s; };
const b = await chromium.launch({ channel: 'chrome' }), ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true }), page = await ctx.newPage(), bad = [];
page.on('pageerror', e => bad.push(e.message)); page.on('console', m => bad.push(m.text()));
await page.goto('http://127.0.0.1:8765/'); await page.waitForSelector('.offline');
const text = () => page.locator('#app').innerText(), tap = async (s, i = 0) => { await page.locator(s).nth(i).click({ timeout: 4000 }); await page.waitForTimeout(280); };
const has = async (...t) => { const x = (await text()).toLowerCase(); for (const y of t) assert.ok(x.includes(y.toLowerCase()), `brak „${y}” w:\n${x}`); };
const load = async s => { await page.evaluate(async st => { const m = await import('./js/store.js'); await m.clear(); await m.save(st); }, s); await page.reload(); await page.waitForSelector('.curtain'); await tap('[data-a=unlock]'); await tap('[data-a=open]'); };
const Q = ['Co robi ta postać?', 'Kto podejmuje decyzję?', 'Co mam zrobić?', 'Co mam pokazać?', 'Dlaczego właśnie to?'];
const shot = n => page.screenshot({ path: `${out}/${n}.png` }), seat = i => tap(`.seat[data-id=p${i}]`);
const main = () => page.locator('.act .main').isVisible();

// Zatruta Empatka: fałsz proponowany, prawda do wyboru
let s = mk(['empath', 'poisoner', 'chef', 'monk', 'virgin', 'soldier', 'imp']); s.done = ['chef']; s.poison = { by: 'p2', target: 'p1' };
await load(s); await has(...Q, 'zatruta', 'Co zmienia zatrucie?', 'Zmień propozycję', 'Prawda to „2”'); assert.ok(await main()); await shot('30-empatka-zatruta');
await tap('.seg .b', 2); await has('To prawda, choć zdolność nie działa'); await tap('[data-a=cards]'); assert.equal((await text()).trim(), '2');
// Praczka: inna para, fałszywy wybór blokowany ostrzeżeniem
s = mk(['washerwoman', 'poisoner', 'chef', 'monk', 'virgin', 'soldier', 'imp']); s.done = ['spy'];
await load(s); await has(...Q, 'dla zmyłki', 'Zgodne z zasadami'); const big = await page.locator('.big').innerText(); await tap('[data-a=another]'); assert.notEqual(await page.locator('.big').innerText(), big); await has('Zgodne z zasadami'); await shot('31-praczka');
await tap('.alt summary'); await has('Na przykład');
// Demon i zmiana blefów
s = mk(['washerwoman', 'poisoner', 'chef', 'monk', 'virgin', 'soldier', 'imp']); s.done = ['minioninfo'];
await load(s); await has(...Q, 'Zmień blefy'); await shot('32-demon'); await tap('details summary'); await tap('details .chip.on'); assert.ok(await page.locator('.act .main').isDisabled());
// Zatruty Szpieg
s = mk(['spy', 'poisoner', 'chef', 'monk', 'virgin', 'soldier', 'mayor', 'empath', 'slayer', 'imp']); s.done = ['poisoner']; s.poison = { by: 'p2', target: 'p1' };
await load(s); await has(...Q, 'Zmieniona Księga'); await tap('[data-a=spy][data-v=fake]'); assert.ok(!(await page.locator('.seat').first().innerText()).includes('Zatruty')); await shot('33-szpieg');
// Burmistrz i samobójstwo Czarta
s = mk(['mayor', 'poisoner', 'chef', 'monk', 'virgin', 'soldier', 'imp']); R.startNight(s); s.done = ['monk'];
await load(s); await has(...Q); await seat(1); await has('Zatwierdź: ginie Ola'); await shot('34-burmistrz'); await tap('[data-a=sub][data-id=p1]'); await has('Zatwierdź: ginie Ania'); await tap('[data-a=sub][data-id=p6]'); await has('nikt nie ginie');
await seat(7); await has('nowym Czartem', 'Zatwierdź: ginie Iga'); await tap('[data-a=attack]'); await has('Nowy Czart', 'Kuba', ...Q);
// Dzień: Święty, Pogromca
s = mk(['saint', 'poisoner', 'chef', 'slayer', 'virgin', 'soldier', 'imp']); s.phase = 'dawn'; R.startDay(s); s.phase = 'noms'; R.nominate(s, 'p3', 'p1', false); R.countVotes(s, ['p2', 'p3', 'p4', 'p7']);
await load(s); await tap('[data-a=askclose]'); await has('wygrywa zło'); await shot('35-swiety'); await tap('[data-a=noconfirm]'); await tap('[data-a=slayer]'); await seat(3); await seat(7); await has('blef', 'Nic się nie dzieje'); await shot('36-pogromca');
for (const [w, h] of [[1024, 768], [820, 1180]]) { await page.setViewportSize({ width: w, height: h }); s = mk(['empath', 'poisoner', 'chef', 'monk', 'virgin', 'soldier', 'imp']); s.done = ['chef']; await load(s); assert.ok(await main()); await shot(`37-${w}`); }
console.log('konsola:', bad.join('\n') || 'czysto'); console.log('ASYSTENT OK'); await b.close();
