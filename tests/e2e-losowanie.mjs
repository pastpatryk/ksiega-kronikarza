// Losowanie na iPadzie, notatki i rewanż: node tests/e2e-losowanie.mjs <ścieżka playwright> <katalog zrzutów>
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)(process.argv[2]); const out = process.argv[3];
const R = await import('../js/rules.js');
const browser = await chromium.launch({ channel: 'chrome' }), ctx = await browser.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true });
const page = await ctx.newPage(), problems = []; page.on('pageerror', e => problems.push(e.message)); page.on('console', m => problems.push(m.text()));
const wait = ms => page.waitForTimeout(ms), shot = n => page.screenshot({ path: `${out}/${n}.png` });
const tap = async (a, d = {}) => { await page.locator(`[data-a="${a}"]` + Object.entries(d).map(([k, v]) => `[data-${k}="${v}"]`).join('')).first().click({ timeout: 4000 }); await wait(300); };
const text = () => page.locator('#app').innerText(), has = async t => assert.ok((await text()).toLowerCase().includes(t.toLowerCase()), `brak „${t}” w:\n${await text()}`);
const hold = async h => { const b = await page.locator(`[data-hold="${h}"]`).boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await wait(750); await page.mouse.up(); await wait(550); };
const found = async () => { const h = await page.locator('#app').innerHTML(); return R.ROLE_IDS.filter(r => h.includes(R.ROLES[r].pl) || h.includes(R.ROLES[r].en)); };
const open = async () => { await tap('unlock'); await tap('open'); };
const names = ['Ania', 'Kuba', 'Ola', 'Bartek', 'Magda', 'Jan', 'Iga', 'Leon'];
await page.goto('http://127.0.0.1:8765/'); await page.waitForSelector('[data-a="new"]'); await tap('new');
for (let i = 0; i < 8; i++) await page.locator('[data-name]').nth(i).fill(names[i]);
await tap('phase', { v: 'roles' }); await tap('preset'); await tap('phase', { v: 'bag' }); await shot('30-woreczek'); await tap('mode', { v: '1' }); await shot('31-losowanie');
await tap('phase', { v: 'read' }); await has('Dobrzy, spróbujcie'); await has('Demonem w tej grze jest Czart. Źli, chrońcie'); assert.ok(!/żeton|Niebiescy|Czerwoni/.test(await text())); await tap('draw');
const seen = [];
for (let i = 0; i < 8; i++) {
  await has(names[i]); assert.deepEqual(await found(), [], 'ekran podawania zdradza postać');
  if (!i) { await shot('32-podaj'); await page.locator('[data-hold="peek"]').click(); await wait(300); assert.deepEqual(await found(), [], 'krótkie dotknięcie nie odsłania'); }
  await hold('peek'); const t = await page.locator('.cr').innerText(), r = R.ROLE_IDS.find(x => t.includes(R.ROLES[x].pl)); seen.push(r); assert.ok(!t.includes('Pijak'));
  await has('Grasz po stronie ' + (R.isEvilRole(r) ? 'zła' : 'dobra')); if (r === 'investigator') { await has('pokazuje ci postać Sługi'); await has('Jedno z nich jest Trucicielem. Nie wiesz, czy to Ania, czy Bartek.'); await shot('33-postac-detektyw'); }
  assert.equal((await text()).includes('Jesteś Demonem'), r === 'imp'); if (r === 'imp') await shot('33-postac-czart');
  assert.equal((await text()).includes('Oprócz pierwszej nocy'), ['imp', 'undertaker'].includes(r));
  if (r === 'fortuneteller' || i === 1) await shot('33-postac' + (i === 1 ? '' : '-jasnowidz'));
  if (i === 2) { await page.reload(); await page.waitForSelector('.curtain'); assert.deepEqual(await found(), []); await open(); await has('Ola'); assert.deepEqual(await found(), [], 'po odświeżeniu'); await hold('peek'); assert.ok((await page.locator('.cr').innerText()).includes(R.ROLES[r].pl)); }
  await tap('drawnext');
}
assert.deepEqual([...seen].sort(), ['chef', 'empath', 'fortuneteller', 'undertaker', 'virgin', 'investigator', 'scarletwoman', 'imp'].sort());
await has('Oddajcie iPada'); assert.deepEqual(await found(), []); await hold('drawdone'); await has('Sprawdź po kolei'); await shot('34-kontrola');
for (let i = 0; i < 8; i++) assert.ok((await page.locator(`.seat[data-id="p${i + 1}"]`).innerText()).includes(seen[i] === 'investigator' ? 'Pijak' : R.ROLES[seen[i]].pl));
assert.equal(await page.locator('[data-a="phase"][data-v="assign"]').count(), 0); await tap('begin');
// Notatki: zapis, odświeżenie, cofanie, brak na ekranach publicznych
await tap('sheet', { v: 'notes' }); await page.locator('[data-note="all"]').fill('Sprawdzić remis'); await page.locator('[data-note="p2"]').fill('Podaje się za <b>Mnicha</b>'); await wait(400); await shot('35-notatki');
await page.reload(); await page.waitForSelector('.curtain'); await open(); await tap('sheet', { v: 'players' }); await has('Podaje się za <b>Mnicha</b>'); await shot('36-gracze');
await tap('sheet', { v: 'p:p2' }); assert.equal(await page.locator('[data-note="p2"]').inputValue(), 'Podaje się za <b>Mnicha</b>');
await tap('cards', { k: 'who:p2' }); await has(R.ROLES[seen[1]].pl); assert.ok(!(await page.content()).includes('Podaje się')); await tap('nextcard'); await open();
await tap('skip'); await tap('sheet', { v: 'notes' }); await page.locator('[data-note="p3"]').fill('po kroku'); await wait(400); await tap('sheet', { v: '' }); await tap('askundo'); await tap('undo');
await tap('sheet', { v: 'notes' }); assert.equal(await page.locator('[data-note="p3"]').inputValue(), 'po kroku'); assert.equal(await page.locator('[data-note="all"]').inputValue(), 'Sprawdzić remis'); await tap('sheet', { v: '' });
await tap('market'); assert.ok(!/Podaje się|po kroku/.test(await page.content())); await tap('curtain');
for (const [w, h] of [[768, 1024], [1024, 768]]) { await page.setViewportSize({ width: w, height: h }); if (w === 768) await open(); await wait(150); assert.equal(await page.evaluate(() => { const n = document.querySelector('.top'); return n.scrollWidth <= n.clientWidth + 1 && [...n.querySelectorAll('.tool')].every(e => e.getBoundingClientRect().right <= innerWidth); }), true, 'pasek mieści się ' + w); await shot('37-pasek-' + w); }
// Rewanż
await tap('curtain'); await tap('unlock'); await tap('exit'); await tap('asknew'); await tap('again'); await tap('phase', { v: 'roles' }); assert.ok((await page.locator('.seg.set .on').innerText()).includes('Rewanż')); await shot('38-rewanz-start'); await tap('preset'); await has('Zdolność Pogromcy działa raz'); await shot('39-rewanz');
await tap('phase', { v: 'bag' }); await has('Losowanie na iPadzie'); await tap('phase', { v: 'read' }); await tap('draw'); await tap('askabort'); await tap('abort'); await has('Zacznij losowanie');
await browser.close(); assert.deepEqual(problems, []); console.log('LOSOWANIE OK');
