// Muzyka w tle: node tests/e2e-muzyka.mjs <ścieżka playwright> <katalog zrzutów>
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)(process.argv[2]); const out = process.argv[3];
const browser = await chromium.launch({ channel: 'chrome' }), ctx = await browser.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true });
let page = await ctx.newPage(); const problems = [], got = []; const watch = p => { p.on('pageerror', e => problems.push(e.message)); p.on('console', m => problems.push(m.text())); p.on('request', r => { if (r.url().includes('.mp3')) got.push(r.url()); }); }; watch(page);
const wait = ms => page.waitForTimeout(ms);
const tap = async (a, d = {}) => { await page.locator(`[data-a="${a}"]` + Object.entries(d).map(([k, v]) => `[data-${k}="${v}"]`).join('')).first().click({ timeout: 4000 }); await wait(300); };
const playing = async () => { // gra naprawdę: czas utworu płynie
  const t = () => page.evaluate(() => [...document.querySelectorAll('audio')].map(a => [a.id, a.paused, a.currentTime])); const a = await t(); await wait(500); const b = await t();
  return b.filter((x, i) => !x[1] && x[2] > a[i][2]).map(x => x[0]).join();
};
const ready = () => page.waitForFunction(() => document.querySelectorAll('audio').length === 2, null, { timeout: 15000 });
const open = async () => { await tap('unlock'); await tap('open'); };
await page.goto('http://127.0.0.1:8765/'); await page.waitForFunction(() => document.querySelectorAll('.offline.okay').length === 2, null, { timeout: 15000 }); await page.screenshot({ path: `${out}/40-start.png` });
await tap('new'); assert.equal(await playing(), '', 'przygotowanie jest ciche');
await tap('phase', { v: 'roles' }); await tap('preset'); await tap('phase', { v: 'bag' }); await tap('mode', { v: '1' }); await tap('phase', { v: 'read' }); await tap('draw');
for (let i = 0; i < 8; i++) { const b = await page.locator('[data-hold="peek"]').boundingBox(); await page.mouse.move(b.x + 40, b.y + 20); await page.mouse.down(); await wait(700); await page.mouse.up(); await wait(500); await tap('drawnext'); }
const b = await page.locator('[data-hold]').boundingBox(); await page.mouse.move(b.x + 40, b.y + 20); await page.mouse.down(); await wait(700); await page.mouse.up(); await wait(600); assert.equal(await playing(), '');
await tap('begin'); assert.equal(await playing(), 'm-noc'); await page.screenshot({ path: `${out}/41-muzyka.png` });
await tap('cards'); assert.equal(await playing(), 'm-noc', 'gra też przy karcie'); await tap('nextcard'); assert.equal(await playing(), 'm-noc', 'i pod zasłoną'); await page.screenshot({ path: `${out}/42-zaslona.png` });
await tap('music'); assert.equal(await playing(), '', 'wyłączanie na zasłonie'); assert.ok(await page.locator('.curtain').count()); await tap('music'); await open(); await tap('market'); await page.screenshot({ path: `${out}/43-rynek.png` }); await tap('music'); assert.equal(await playing(), '', 'wyłączanie na Rynku'); await tap('music'); await tap('curtain'); await open();
await tap('music'); assert.equal(await playing(), ''); await tap('skip'); assert.equal(await playing(), '', 'wyłączona zostaje wyłączona'); await tap('music'); assert.equal(await playing(), 'm-noc');
for (let i = 0; i < 15 && !await page.locator('[data-a="dawn"]').count(); i++) {
  if (await page.locator('[data-a="infodone"]:not([disabled])').count()) await tap('infodone');
  else if (await page.locator('[data-a="skip"]').count()) await tap('skip');
  else for (const k of [1, 2]) { await page.locator(`.seat[data-id="p${k}"]`).click(); await wait(300); }
}
await tap('dawn'); assert.equal(await playing(), 'm-dzien', 'świt włącza dzień'); await tap('startday'); assert.equal(await playing(), 'm-dzien');
// Bez sieci, po ponownym otwarciu: muzyka rusza po pierwszym dotknięciu
await ctx.setOffline(true); await page.close(); page = await ctx.newPage(); watch(page); const before = got.length; await page.goto('http://127.0.0.1:8765/'); await page.waitForSelector('.curtain'); await ready(); await open(); assert.equal(await playing(), 'm-dzien'); assert.equal(got.length, before, 'pliki z pamięci');
await tap('curtain'); await tap('unlock'); await tap('exit'); assert.equal(await playing(), '', 'ekran startowy jest cichy');
await browser.close(); assert.equal(got.filter(u => u.includes('noc')).length <= 2, true); assert.deepEqual(problems, []); console.log('MUZYKA OK');
