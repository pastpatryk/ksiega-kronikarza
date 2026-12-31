// Generuje js/content.js z tabel i tekstów PRD: node tools/content.mjs <PRD.md>
import fs from 'node:fs';
const md = fs.readFileSync(process.argv[2], 'utf8');
const lines = md.split('\n');
const roles = {}, byPl = {};
let type = null;
const types = { 'Mieszczanie': 'townsfolk', 'Odmieńcy': 'outsider', 'Słudzy': 'minion', 'Demon': 'demon' };
for (const l of lines) {
  const h = l.match(/^#### (\S+) ·/); if (h) type = types[h[1]];
  const m = l.match(/^\| `(\w+)` \| \*\*(.+?)\*\* \| (.+?) \| (.+) \|$/);
  if (m) { roles[m[1]] = { id: m[1], pl: m[2], en: m[3], type, text: m[4].replace(/\\\*/g, '*') }; byPl[m[2]] = m[1]; }
}
const s7 = md.slice(md.indexOf('## 7.'), md.indexOf('## 8.')).split('\n');
for (const l of s7) {
  const m = l.match(/^\| (.+?) \| (.+) \|$/);
  if (m && byPl[m[1]]) roles[byPl[m[1]]].guide = m[2].replace(' Patrz sekcja 5.', '').replace(' z sekcji 5', ' (3 żywych, dzień bez egzekucji)').replace(' w sekcji 5', ' przed innymi Sługami');
}
const quote = (from, to) => {
  const part = md.slice(md.indexOf(from), md.indexOf(to)).split('\n').filter(l => l.startsWith('>')).map(l => l.replace(/^> ?/, ''));
  return part.join('\n').split(/\n\s*\n/).map(x => x.replace(/^„|”\.?$/g, '').trim()).filter(Boolean);
};
const out = { roles, intro: quote('### 9.1', '### 9.2'), noms: quote('### 9.3', '### 9.4') };
if (Object.keys(roles).length !== 22 || Object.values(roles).some(r => !r.guide || !r.text || !r.type)) throw new Error('niepełne dane');
fs.writeFileSync(new URL('../js/content.js', import.meta.url), '// Wygenerowane z PRD przez tools/content.mjs\nexport default ' + JSON.stringify(out, null, 1) + ';\n');
console.log(Object.keys(roles).join(' '), '\n', out.intro.length, out.noms.length);
