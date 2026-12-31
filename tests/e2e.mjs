// Próba generalna w przeglądarce: node tests/e2e.mjs <ścieżka playwright> <katalog zrzutów> <partia|uklad>
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)(process.argv[2]); const out = process.argv[3];
const URL_ = 'http://127.0.0.1:8765/';
const browser = await chromium.launch({ channel: 'chrome' }), ctx = await browser.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true, deviceScaleFactor: 1 });
let page = await ctx.newPage(); const problems = [], hosts = new Set();
const watch = p => { p.on('pageerror', e => problems.push('ERR ' + e.message)); p.on('console', m => problems.push(m.type() + ' ' + m.text())); p.on('request', r => hosts.add(new URL(r.url()).host)); };
watch(page);
const wait = ms => page.waitForTimeout(ms);
const tap = async (a, d = {}) => { const s = `[data-a="${a}"]` + Object.entries(d).map(([k, v]) => `[data-${k}="${v}"]`).join(''); await page.locator(s).first().click({ timeout: 4000 }); await wait(300); };
const text = () => page.locator('#app').innerText();
const has = async t => assert.ok((await text()).toLowerCase().includes(t.toLowerCase()), `brak „${t}” w:\n${await text()}`);
const hasNot = async t => assert.ok(!(await text()).includes(t), `niechciane „${t}”`);
const shot = n => page.screenshot({ path: `${out}/${n}.png` });
const open = async () => { await tap('unlock'); await tap('open'); };
const seat = i => page.locator(`.seat[data-id="p${i}"]`).click().then(() => wait(120));
const noSecrets = async () => { const h = await page.content(); for (const r of ['Szkarłatna', 'Jasnowidz', 'Pijak', 'Trucic', 'Grabarz', 'Fałszywy']) assert.ok(!h.includes(r), 'sekret w DOM: ' + r); };

await page.goto(URL_); await page.waitForFunction(() => document.querySelectorAll('.offline.okay').length === 2, null, { timeout: 15000 }); await shot('01-start');
if (process.argv[4] !== 'uklad') {
await tap('new'); const names = ['Ania', 'Kuba', 'Ola', 'Bartek', 'Magda', 'Jan', 'Iga', 'Leon'];
for (let i = 0; i < 8; i++) await page.locator('[data-name]').nth(i).fill(names[i]);
await page.locator('[data-name]').nth(0).focus(); await page.keyboard.press('Tab');
assert.equal(await page.evaluate(() => document.activeElement.value), 'Kuba', 'Tab idzie do następnego imienia'); assert.equal(await page.locator('.ms').nth(1).innerText(), '2\nKuba'); assert.equal(await page.locator('.ms.on').innerText(), '2\nKuba'); await page.locator('.ms').nth(4).click(); assert.equal(await page.evaluate(() => document.activeElement.value), 'Magda'); await shot('02-miejsca'); await tap('move', { id: 'p2', v: 1 }); assert.equal(await page.locator('.ms').nth(2).innerText(), '3\nKuba'); await tap('move', { id: 'p2', v: -1 }); await tap('phase', { v: 'roles' }); await tap('preset'); await shot('03-sklad');
await tap('phase', { v: 'bag' });
for (const r of ['chef', 'empath', 'fortuneteller', 'undertaker', 'virgin', 'investigator', 'scarletwoman', 'imp']) await tap('bagtok', { v: r });
await shot('04-woreczek'); await tap('phase', { v: 'read' }); await tap('phase', { v: 'assign' });
const toks = ['chef', 'scarletwoman', 'investigator', 'fortuneteller', 'empath', 'imp', 'virgin', 'undertaker'];
for (let i = 0; i < 3; i++) await tap('assign', { v: toks[i] });
await page.reload(); await page.waitForSelector('.curtain'); await noSecrets(); await shot('05-zaslona'); await open(); await has('Miejsce 4 z 8'); await shot('06-zetony');
for (let i = 3; i < 8; i++) await tap('assign', { v: toks[i] });
await tap('phase', { v: 'check' }); await has('Podpowiedź do tego składu'); await has('Ola · Pijak · myśli, że to Detektyw'); await seat(1); await shot('07-kontrola'); await tap('begin');
// Noc I
await has('Słudzy poznają Demona'); await tap('cards'); await has('TO JEST DEMON'); await noSecrets(); await tap('nextcard'); await noSecrets(); await open(); await tap('skip');
await tap('cards'); await tap('nextcard'); await has('Praczka'); await has('Możesz bezpiecznie podawać się za jedną z nich'); await shot('08-blefy'); await tap('nextcard'); await open(); await tap('skip');
await has('To Pijak'); while (await page.locator('.panel .chip.on').count()) { await page.locator('.panel .chip.on').first().click(); await wait(120); } await seat(1); await seat(8); await page.locator('select').selectOption('poisoner'); await wait(100); await shot('09-pijak'); await tap('infodone');
await has('Kucharz'); await tap('cards'); assert.equal((await text()).trim(), '0'); await tap('nextcard'); await open(); await tap('infodone');
await has('Złych: 1'); await tap('infodone');
await seat(1); await seat(7); await has('fałszywy trop'); await shot('10-jasnowidz'); await tap('cards'); assert.equal((await text()).trim(), 'TAK'); await shot('11-tak'); await noSecrets();
await page.reload(); await page.waitForSelector('.curtain'); await open(); await has('fałszywy trop'); await tap('infodone');
await tap('dawn'); await has('nikt nie zginął'); await tap('startday'); await tap('opennoms'); await shot('12-nominacje');
// Dzień I: Dziewica, cofnięcie, ponowienie
await seat(8); await seat(7); await has('Dziewica'); await tap('nominate'); await has('Leon'); await has('Dzień zamknięty');
await tap('askundo'); await tap('undo'); await has('Zatwierdź egzekucję'); await tap('nominate'); await tap('startnight');
// Noc II
await has('Czart (Demon)'); await seat(6); await has('Szkarłatna Dama: Kuba'); await shot('13-atak'); await tap('attack'); await has('Nowy Czart');
await tap('market'); await noSecrets(); await has('żyje 7'); await shot('14-rynek-noc'); await tap('curtain'); await open();
await tap('cards'); await has('Imp'); await tap('nextcard'); await open(); await tap('skip');
await has('Bartek i Iga'); await has('Złych: 0'); await tap('infodone'); await seat(2); await seat(7); await has('Kuba jest Demonem'); await tap('infodone'); await tap('dawn'); await has('Jan'); await tap('startday');
// Dzień II
await tap('opennoms'); await seat(1); await seat(3); await tap('nominate'); for (const v of [1, 4, 8]) await tap('vote', { id: 'p' + v }); await shot('15-glosowanie'); await tap('count'); await has('Prowadzi Ola');
await seat(7); await seat(4); await tap('nominate'); assert.ok(await page.locator('[data-a="vote"][data-id="p8"]').isDisabled()); for (const v of [7, 2, 5]) await tap('vote', { id: 'p' + v }); await tap('count'); await has('Remis po 3');
await seat(5); await seat(2); await tap('nominate'); for (const v of [1, 3, 4, 5]) await tap('vote', { id: 'p' + v }); await tap('count'); await tap('askclose'); await has('Kuba'); await tap('close', { id: 'p2' });
await has('Dobro zwycięża?'); await shot('16-wygrana'); await tap('win'); await tap('cards'); await has('DOBRO ZWYCIĘŻA'); await tap('nextcard'); await open(); await tap('reveal'); await tap('doreveal'); await shot('17-postacie'); await tap('curtain');
await open(); await tap('sheet', { v: 'history' }); await shot('18-historia');
// Nowa gra z ekranu startowego, ci sami gracze
await tap('sheet', { v: '' }); await tap('curtain'); await tap('unlock'); await shot('19-odblokowana'); await tap('exit'); await tap('asknew'); await shot('19-nowa'); await tap('noconfirm'); await tap('resume'); await open(); await has('Dobro zwycięża');
// Zimny start bez sieci
await ctx.setOffline(true); await page.close(); page = await ctx.newPage(); watch(page); await page.goto(URL_); await page.waitForSelector('.curtain'); await open(); await has('Dobro zwycięża');
await tap('sheet', { v: 'guide' }); await page.locator('[data-search]').fill('zolnierz'); assert.equal(await page.locator('.rc:not([hidden])').count(), 1);
await tap('sheet', { v: '' }); await tap('asknew'); await tap('again'); assert.equal(await page.locator('[data-name]').nth(7).inputValue(), 'Leon'); await page.reload(); await page.waitForSelector('.curtain'); await open(); assert.equal(await page.locator('[data-name]').nth(0).inputValue(), 'Ania'); await tap('phase', { v: 'roles' }); await has('0 z 5');
} else {
// 15 graczy z długimi imionami, różne rozmiary
await tap('new');
for (let i = 0; i < 7; i++) await tap('addp');
for (let i = 0; i < 15; i++) await page.locator('[data-name]').nth(i).fill(i % 3 ? 'Aleksandra-Maria' : 'Aleksander Wielki');
for (const [w, h] of [[1024, 768], [768, 1024]]) { await page.setViewportSize({ width: w, height: h }); await wait(100); await page.locator('.mini').scrollIntoViewIfNeeded(); await shot(`21-krag-${w}`);
  assert.equal(await page.evaluate(() => { const b = [...document.querySelectorAll('.ms')].map(e => e.getBoundingClientRect()); let c = 0; b.forEach((p, i) => b.slice(i + 1).forEach(q => { if (p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1) c++; })); return c; }), 0, 'podgląd: nachodzenie'); }
await page.setViewportSize({ width: 1180, height: 820 }); await tap('phase', { v: 'roles' }); await tap('preset'); await has('Baron pozwala zagrać bez Szpiega'); await shot('22-sklad15'); await page.locator('select').first().selectOption('virgin'); await wait(400); await tap('phase', { v: 'bag' });
for (let i = 0; i < 15; i++) { await page.locator('.tok').nth(i).click(); await wait(30); }
await tap('phase', { v: 'read' }); await tap('phase', { v: 'assign' }); for (let i = 0; i < 15; i++) { await page.locator('.tok:not([disabled]):not(.taken)').first().click(); await wait(280); }
for (const v of ['read', 'bag', 'roles']) await tap('phase', { v }); await tap('askpreset'); await has('Wpisane żetony graczy zostaną usunięte'); await tap('noconfirm'); for (const v of ['bag', 'read', 'assign']) await tap('phase', { v });
await tap('phase', { v: 'check' }); await page.locator('.chip').first().click(); await wait(200); await tap('begin');
for (const [w, h] of [[1024, 768], [1180, 820], [820, 1180], [768, 1024]]) {
  await page.setViewportSize({ width: w, height: h }); await wait(100); await shot(`20-n15-${w}x${h}`);
  const over = await page.evaluate(() => { const b = [...document.querySelectorAll('.seat,.hub')].map(e => [e.innerText.slice(0, 5), e.getBoundingClientRect()]); const r = []; for (let i = 0; i < b.length; i++) { const s = document.querySelector('section').getBoundingClientRect(), x = b[i][1]; if (x.left < 0 || x.top < s.top - 1 || x.bottom > s.bottom + 1 || x.right > s.right + 1) r.push('poza ' + b[i][0]); for (let j = i + 1; j < b.length; j++) { const p = b[i][1], q = b[j][1]; const hub = [i, j].find(k => b[k][0].startsWith('Noc')); if (hub !== undefined) { const c = b[hub][1], o = hub === i ? q : p, cx = c.left + c.width / 2, cy = c.top + c.height / 2; if (Math.hypot(Math.max(o.left - cx, 0, cx - o.right), Math.max(o.top - cy, 0, cy - o.bottom)) < c.width / 2 - 4) r.push('zegar x ' + b[hub === i ? j : i][0]); continue; } if (p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1) r.push(b[i][0] + 'x' + b[j][0]); } } return r; });
  console.log(w + 'x' + h, 'nachodzenie:', over.length ? over.join(', ') : 'brak');
}
}
console.log('hosty:', [...hosts].join()); console.log('konsola:', problems.length ? problems.join('\n') : 'czysto'); console.log('PRÓBA OK');
await browser.close();
