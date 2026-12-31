import content from './content.js';
import * as R from './rules.js';
import * as C from './coach.js';
import * as store from './store.js';
import { icon, clock, hands, face, needle, AXIS } from './icons.js';
import { glyph } from './medallions.js';
import { rich, playerText } from './text.js';
import * as M from './music.js';

const { ROLES } = R;
const app = document.getElementById('app');
let S = null, U = [], saveError = false, lastCommit = 0;
const ui = { view: 'start', sheet: null, confirm: null, cards: [], card: 0, unlock: false, guide: null, offline: null, update: null, tool: null, hidePw: false, peek: false };

// ---------- Pomocnicze ----------
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const plural = (n, a, b, c) => n === 1 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? b : c;
const votes = n => `${n} ${plural(n, 'głos', 'głosy', 'głosów')}`;
const btn = (a, label, cls = '', data = {}, off = false) =>
  `<button type="button" class="b ${cls}" data-a="${a}"${Object.entries(data).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('')}${off ? ' disabled' : ''}${cls === 'sq' ? ' tabindex="-1"' : ''}>${label}</button>`;
const nm = id => esc(R.nameOf(S, id));
const pl = r => ROLES[r].pl;
const TYPE_PL = { townsfolk: 'Mieszczanie', outsider: 'Odmieńcy', minion: 'Słudzy', demon: 'Demon' };
const team = r => R.isEvilRole(r) ? 'evil' : 'good';
const norm = s => s.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const disc = (role, cls = team(role)) => `<span class="disc ${cls}">${role ? glyph(role) : ''}</span>`;
const dead = icon('dead');
const tool = (a, ic, label, data = {}, off = false, cls = '') => `<button type="button" class="tool ${cls}" data-a="${a}"${data.v ? ` data-v="${data.v}"` : ''}${off ? ' disabled' : ''}>${icon(ic)}${label}</button>`;

// ---------- Zapis ----------
const guard = p => p.then(() => { if (saveError) { saveError = false; render(); } }, () => { saveError = true; render(); });
function commit(label, fn) {
  const prev = S, next = structuredClone(S);
  fn(next); next.rev++;
  const rec = { key: next.rev, label, state: prev };
  S = next; U.push(rec); lastCommit = Date.now();
  guard(store.save(S, rec)); render();
}
let timer;
function draft(fn, quiet) { // szkic: zapis bez wpisu do cofania
  fn(S); clearTimeout(timer); const st = S;
  timer = setTimeout(() => { if (S === st) guard(store.save(S)); }, quiet ? 250 : 0);
  if (!quiet) render();
}
function undo() {
  const rec = U.pop(); if (!rec) return;
  const now = S; clearTimeout(timer); S = rec.state;
  S.note = now.note; S.players.forEach(p => { const x = now.players.find(y => y.id === p.id); if (x) p.note = x.note; }); // cofanie nie rusza notatek
  guard(store.undone(S, rec.key));
}

// ---------- Krąg ----------
function circle(pickable) {
  const n = S.players.length, step = S.phase === 'night' && R.currentStep(S), picks = pickedIds();
  const nom = ['day', 'noms'].includes(S.phase) && R.openNom(S), at = step ? step.pid : nom ? nom.target : ['day', 'noms'].includes(S.phase) ? S.draft.target || S.draft.by : null;
  const seats = S.players.map((p, i) => {
    const off = pickable && !pickable(p), marks = R.markers(S, p).filter(m => m !== 'Pijak' || p.role !== 'drunk');
    const cls = ['seat', p.role ? team(p.role) : '', p.alive ? '' : 'dead', picks.includes(p.id) ? 'picked' : '', off ? 'off' : '', step && step.pid === p.id ? 'now' : ''].join(' ');
    return `<button type="button" class="${cls}" style="${place(i + S.rot, n)}" data-a="seat" data-id="${p.id}"${at === p.id ? ' data-at="1"' : ''} aria-label="${esc(p.name)} miejsce ${i + 1}">
      ${disc(p.role, p.role ? team(p.role) : 'none')}<b><span class="no">${i + 1}</span>${nm(p.id)}</b>
      ${p.role ? `<i>${pl(p.role)}</i>` : ''}
      ${!p.alive ? `<em>${dead}${p.publicAlive ? 'tej nocy' : p.deadVote ? 'ma głos' : 'bez głosu'}</em>` : ''}
      ${marks.length ? `<small>${marks.join(' · ')}</small>` : ''}</button>`;
  }).join('');
  return `<div class="circle ${size(n)}">${orbit(n, S.rot)}${hub(S.phase === 'check' ? 'Krąg' : R.whenLabel(S), S.phase === 'check' ? `${n} graczy` : `Żyje ${R.alive(S).length} z ${n}${['day', 'noms'].includes(S.phase) ? `<b>Próg głosów · ${R.threshold(S)}</b>` : ''}`, needle)}${seats}</div>`;
}
const place = (i, n) => { const a = (i % n) / n * 2 * Math.PI; return `--x:${Math.sin(a).toFixed(4)};--y:${(-Math.cos(a)).toFixed(4)}`; };
const size = n => 'n' + (n > 12 ? 'xl' : n > 9 ? 'l' : 'm');
const hub = (title, text, hand = '') => `<div class="hub">${face}${hand}<div class="hubtext"><strong>${title}</strong>${text ? `<s></s><span>${text}</span>` : ''}</div></div>`;
const orbit = (n, rot = 0) => `<div class="orbit"></div>${Array.from({ length: n }, (_, i) => `<u style="${place(i + rot + .5, n)}"></u>`).join('')}`;
const corners = '<i class="cor"></i><i class="cor"></i><i class="cor"></i><i class="cor"></i>';
let angle = 0;
function aim(jump) { // wskazówka celuje w osobę, której dotyczy bieżąca czynność
  const n = app.querySelector('.needle'), t = app.querySelector('[data-at]'); if (!n || !t) return;
  const h = n.closest('.hub').getBoundingClientRect(), b = t.querySelector('.disc').getBoundingClientRect();
  const to = Math.atan2(b.left + b.width / 2 - h.left - h.width * AXIS[0], h.top + h.height * AXIS[1] - b.top - b.height / 2) * 180 / Math.PI;
  n.classList.add('live'); n.style.setProperty('--a', angle + 'deg');
  angle += ((to - angle) % 360 + 540) % 360 - 180;
  if (!jump) n.getBoundingClientRect();
  n.style.setProperty('--a', angle + 'deg');
}
window.addEventListener('resize', () => aim(true));
const pickedIds = () => { const d = S.draft || {}; return [...(d.picks || []), d.by, d.target, ...(d.votes || [])].filter(Boolean); };
const chips = (list, sel, action, off = () => false) => `<div class="chips">${list.map(p => btn(action, `<span class="no">${R.seatNo(S, p.id)}</span> ${nm(p.id)}${p.alive ? '' : dead}`, sel.includes(p.id) ? 'chip on' : 'chip', { id: p.id }, off(p))).join('')}</div>`;

// ---------- Kroki nocy ----------
const PICKS = { poisoner: 1, monk: 1, butler: 1, imp: 1, ravenkeeper: 1, fortuneteller: 2, washerwoman: 2, librarian: 2, investigator: 2 };
const PAIRS = ['washerwoman', 'librarian', 'investigator'];
const ROLE_SHOW = ['undertaker', 'ravenkeeper'];
function ensureDraft() {
  if (!S || S.phase !== 'night') return;
  const st = R.currentStep(S); if (!st || S.draft.key === st.key) return;
  const d = { key: st.key, picks: [], answer: null };
  if (PAIRS.includes(st.key)) { const g = R.suggestPair(S, st.key, st.pid); d.picks = g.picks; d.answer = g.role; }
  S.draft = d;
}
const pickOk = st => p => PICKS[st.key] && !(['monk', 'butler', ...PAIRS].includes(st.key) && p.id === st.pid);
const info = st => { const r = C.reading(S, st, S.draft.picks); return r && { ...r, answer: S.draft.answer ?? r.answer }; };
const roleSelect = (action, val, list, none) => `<select data-c="${action}"><option value="">Wybierz postać…</option>${none ? `<option value="none"${val === 'none' ? ' selected' : ''}>0, brak Odmieńców</option>` : ''}${
  ['townsfolk', 'outsider', 'minion', 'demon'].map(t => { const l = list.filter(r => R.typeOf(r) === t); return l.length ? `<optgroup label="${TYPE_PL[t]}">${l.map(r => `<option value="${r}"${val === r ? ' selected' : ''}>${pl(r)} · ${ROLES[r].en}</option>`).join('')}</optgroup>` : ''; }).join('')}</select>`;
const sec = (t, html, cls = '') => `<div class="sec ${cls}"><h4>${t}</h4>${html}</div>`;
const para = t => `<p>${esc(t)}</p>`;
function lesson(c) { return sec('Co robi ta postać?', para(c.what)) + sec('Kto podejmuje decyzję?', para(c.decides)) + sec('Co mam zrobić?', `<ol>${c.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>`); }
const tip = c => sec('Co mam pokazać?', `<p class="big">${esc(c.show)}</p>`, 'tip') + sec('Dlaczego właśnie to?', para(c.why) + (c.fact ? `<p class="note">${esc(c.fact)}</p>` : '') + (c.legalNote ? `<p class="note">${esc(c.legalNote)}</p>` : ''));
const alt = (c, open) => `<details class="alt"${open ? ' open' : ''}><summary>${c.altTitle}</summary>${para(c.alt)}</details>`;
const head = (role, title, sub = '') => `<header class="ph">${role ? disc(role) : ''}<div><h2>${title}</h2>${sub}</div></header>`;
const act = (...b) => `<div class="act">${b.join('')}</div>`;
function nightPanel() {
  const st = R.currentStep(S);
  if (!st) return `<h2>Świt</h2><p>To już wszyscy. Odczekaj chwilę, żeby nikt nie zgadł, kto działał ostatni.</p>${act(btn('dawn', 'Przejdź do świtu', 'main'))}`;
  const d = S.draft, c = C.coach(S, st, d), rest = R.upcoming(S).slice(1), next = `<p class="next">Potem: ${rest.length ? rest.map(x => stepName(x)).join(', ') : 'świt'}</p>`;
  const done = btn('skip', 'Gotowe, uśpij i dalej');
  if (st.key === 'minioninfo') return `${head('imp', 'Słudzy poznają Demona')}${lesson(c)}${tip(c)}${alt(c)}${next}${act(btn('cards', 'Pokaż graczowi', 'main', { k: 'minion' }), done)}`;
  if (st.key === 'demoninfo') return `${head('imp', 'Demon poznaje Sługi')}${lesson(c)}${tip(c)}<details><summary>Zmień blefy (${S.bluffs.length} z 3)</summary><div class="chips">${R.bluffPool(S).map(r => btn('bluff', pl(r), S.bluffs.includes(r) ? 'chip on' : 'chip', { v: r }, S.bluffs.length >= 3 && !S.bluffs.includes(r))).join('')}</div></details>
    ${alt(c)}${next}${act(btn('cards', 'Pokaż graczowi', 'main', { k: 'demon' }, S.bluffs.length !== 3), done)}`;
  const p = R.player(S, st.pid), ok = R.works(S, p);
  if (st.key.startsWith('notify')) return `${head('imp', 'Nowy Czart (Demon)')}${lesson(c)}${tip(c)}${alt(c)}${next}${act(btn('cards', 'Pokaż graczowi', 'main', { k: 'newimp' }), done)}`;
  let h = head(st.key, `${pl(st.key)}${st.key === 'imp' ? ' (Demon)' : ''} <small>${ROLES[st.key].en}</small>`, `<p class="wake">Obudź: <b>${nm(p.id)}</b>, miejsce ${R.seatNo(S, p.id)}</p>`);
  if (!ok) h += `<p class="warn">${p.role === 'drunk' ? `To Pijak. Prowadź jak postać ${pl(st.key)} i nie zdradzaj tego.` : 'Ta osoba jest zatruta.'} Zdolność nie działa.</p>`;
  h += lesson(c);
  const full = d.picks.length === PICKS[st.key], pickers = PICKS[st.key] ? chips(S.players, d.picks, 'seat', x => !pickOk(st)(x)) : '';
  if (['poisoner', 'monk', 'butler'].includes(st.key)) return h + sec('Kogo wskazuje gracz?', pickers) + tip(c) + alt(c, !ok) + next + act(btn('pickdone', full ? `Zatwierdź: ${nm(d.picks[0])}` : 'Wskaż osobę', 'main', {}, !full), btn('skip', 'Pomiń bez wyboru', 'ghost'));
  if (st.key === 'imp') {
    h += sec('Kogo wskazuje gracz?', pickers); let ready = full, label = 'Wskaż osobę';
    if (full) {
      const pre = R.attackPreview(S, p.id, d.picks[0]), { sub, heir } = attackPlan(); let effect = `<p>${esc(pre.why)}${pre.dies ? '' : ' Nikt nie ginie.'}</p>`;
      if (pre.mayor) effect += `<p class="note">Propozycja: ${sub === C.suggestSubstitute(S, d.picks[0]).id ? '' : '(zmieniona przez ciebie) '}${esc(C.suggestSubstitute(S, d.picks[0]).why)}</p><label>Kto ginie?</label>${chips(S.players.filter(x => x.alive), [sub || d.picks[0]], 'sub')}`;
      const victim = sub || d.picks[0];
      if (pre.dies && victim === p.id) {
        const x = R.heirs(S);
        if (x.forced) effect += `<p>Rolę przejmie Szkarłatna Dama: <b>${nm(x.forced)}</b>.</p>`;
        else if (x.options.length) effect += `<label>Kto zostaje nowym Czartem?</label>${chips(x.options, [heir], 'heir')}<p class="note">Propozycja: ${esc(C.suggestHeir(S).why)}</p>`;
        else effect += '<p class="warn">Nie ma żywego Sługi. Dobro wygra.</p>';
      }
      const blocked = !pre.dies || sub && R.shielded(S, R.player(S, sub));
      if (pre.dies && blocked) effect += '<p>Ta osoba jest chroniona, więc nikt nie ginie.</p>';
      label = blocked ? 'Zatwierdź: nikt nie ginie' : `Zatwierdź: ginie ${nm(victim)}`;
      h += sec('Skutek ataku', effect, 'tip');
    }
    return h + tip(c) + alt(c, !ok) + next + act(btn('attack', label, 'main', {}, !ready), btn('skip', 'Pomiń bez ataku', 'ghost'));
  }
  if (st.key === 'spy') return h + tip(c) + alt(c, !ok) + next + act(btn('spy', ok ? 'Pokaż Księgę Szpiegowi' : 'Pokaż zmienioną Księgę', 'main', { v: ok ? '' : 'fake' }), ok ? '' : btn('spy', 'Pokaż prawdziwą'), done);
  let legal = true, ready = true, change = '';
  if (PAIRS.includes(st.key)) {
    ready = d.answer === 'none' || !!d.answer && full; legal = R.pairLegal(S, st.key, d.picks, d.answer);
    change = `${btn('another', icon('swap') + 'Zaproponuj inną parę', 'small')}${ok ? '' : btn('another', 'Zaproponuj prawdziwą', 'small', { v: 'true' })}<label>Pokazana postać</label>${roleSelect('answer', d.answer, R.ofType(R.PAIR_TYPE[st.key]), st.key === 'librarian')}<label>Wskazane osoby</label>${pickers}`;
  } else {
    if (pickers) h += sec(`Kogo wskazuje gracz? ${d.picks.length} z ${PICKS[st.key]}`, pickers);
    const r = info(st); ready = !!r;
    if (r) {
      const v0 = r.answer; legal = r.legal.includes(v0);
      if (ROLE_SHOW.includes(st.key)) change = `${v0 === r.truth ? '' : btn('ansrole', `Pokaż prawdę: ${pl(r.truth)}`, 'small', { v: r.truth })}${roleSelect('answer', v0, R.ROLE_IDS)}`;
      else change = `<div class="seg">${(st.key === 'fortuneteller' ? [true, false] : st.key === 'empath' ? [0, 1, 2] : [0, 1, 2, 3, 4]).map(v => btn('ans', C.answerLabel(v), v0 === v ? 'on' : '', { v })).join('')}</div>${r.truth === v0 || ok ? '' : `<p class="note">Prawda to „${C.answerLabel(r.truth)}”. Też możesz ją pokazać.</p>`}`;
    }
  }
  h += tip(c);
  if (ready && ok) h += legal ? `<p class="okay">${icon('check')}Zgodne z zasadami</p>` : '<p class="warn">Ta zdolność działa, więc odpowiedź musi być zgodna z zasadami. Zmień ją.</p>';
  if (change) h += sec('Zmień propozycję (decyzja należy do ciebie)', change);
  return h + alt(c, !ok) + next + act(btn('cards', 'Pokaż graczowi', 'main', { k: 'info' }, !ready), btn('infodone', 'Przekazano, uśpij i dalej', '', {}, !ready));
}
function attackPlan() { // propozycja, dopóki Kronikarz nie wybierze inaczej
  const d = S.draft, t = d.picks[0], st = R.currentStep(S), pre = R.attackPreview(S, st.pid, t);
  const sub = pre.mayor ? d.sub === undefined || d.sub === null ? C.suggestSubstitute(S, t).id : d.sub === t ? null : d.sub : null;
  return { sub, heir: pre.dies && (sub || t) === st.pid ? d.heir || C.suggestHeir(S).id : null };
}
const stepName = x => ({ minioninfo: 'Słudzy', demoninfo: 'Demon', notify: 'nowy Czart', notify2: 'nowy Czart' }[x.key] || `${pl(x.key)} (${nm(x.pid)})`);
function answerOf(st) { return PAIRS.includes(st.key) ? S.draft.answer : info(st).answer; }
function answerText(st) { return C.answerLabel(answerOf(st)); }
function makeCards(k) { // tylko dozwolone pola
  const role = id => ({ pl: pl(id), en: ROLES[id].en, art: glyph(id) });
  if (k === 'minion') return [{ title: 'TO JEST DEMON' }];
  if (k === 'demon') return [{ title: S.players.filter(p => R.typeOf(p.role) === 'minion').length > 1 ? 'OTO TWOI SŁUDZY' : 'OTO TWÓJ SŁUGA' }, { title: 'TYCH POSTACI NIE MA W GRZE', sub: 'Możesz bezpiecznie podawać się za jedną z nich.', roles: S.bluffs.map(role) }];
  if (k === 'newimp') return [{ title: 'TWOJA NOWA POSTAĆ', roles: [role('imp')] }];
  if (k.startsWith('who:')) { const p = R.player(S, k.slice(4)); return [{ title: 'TWOJA POSTAĆ', roles: [role(p.perceived || p.role)] }]; }
  if (k === 'winner') return [{ title: S.winner === 'good' ? 'DOBRO ZWYCIĘŻA' : 'ZŁO ZWYCIĘŻA' }];
  const st = R.currentStep(S), a = answerOf(st);
  if (a && ROLES[a]) return [{ title: PAIRS.includes(st.key) ? 'JEDNA Z TYCH DWÓCH OSÓB TO' : 'TA OSOBA TO', roles: [role(a)] }];
  return [{ big: answerText(st) }];
}

// ---------- Dzień ----------
function readBlock(paras, open) { return `<details${open ? ' open' : ''}><summary>Przeczytaj graczom</summary>${paras.map(p => `<p class="read">${esc(p)}</p>`).join('')}</details>`; }
const nomsText = () => {
  const n = R.alive(S).length, t = R.threshold(S);
  return content.noms.map(p => p.replace(/Dziś żyje….*?głosów\./, `Przy życiu ${plural(n, 'pozostała', 'pozostały', 'pozostało')} ${n} ${plural(n, 'osoba', 'osoby', 'osób')}. Do egzekucji potrzeba co najmniej ${t} ${plural(t, 'głosu', 'głosów', 'głosów')}.`));
};
function dawnText() {
  const d = R.nightDeaths(S).map(p => p.name || R.nameOf(S, p.id));
  return d.length ? `Otwórzcie oczy. Tej nocy żegnamy: ${d.join(', ')}.` : 'Otwórzcie oczy. Tej nocy nikt nie zginął.';
}
const facts = l => `<ul class="facts">${l.map(x => `<li>${disc(x.role)}<span>${rich(x.text)}</span></li>`).join('')}</ul>`;
function talkPanel() {
  const b = C.dayBrief(S), t = S.talkFrom;
  return `<div class="talk"><h2>Rozmowy</h2>${t ? `<div class="time"><b data-from="${t}">${since(t)}</b><span>od ${new Date(t).toLocaleTimeString('pl', { hour: '2-digit', minute: '2-digit' })}</span></div>` : ''}</div>
    ${sec('Co teraz?', para(b.advice), 'tip')}
    ${b.day.length ? sec('Zdolności działające w dzień', facts(b.day)) : ''}
    ${sec('Aktywne efekty', b.effects.length ? facts(b.effects) : '<p class="note">Nikt nie jest zatruty ani pijany.</p>')}
    ${sec('Ostatnia noc', para(b.deaths))}
    ${b.night.length ? `<details><summary>Przebieg nocy (${b.night.length})</summary><ul class="facts plain">${b.night.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>` : ''}`;
}
function dayPanel() {
  const d = S.draft;
  if (S.phase === 'dawn') return `<h2>Świt</h2><p class="read">${esc(dawnText())}</p><p class="note">Nie zdradzaj przyczyn ani ról.</p>${act(btn('startday', 'Ogłoszono, zacznij dzień', 'main'))}`;
  if (S.phase === 'dusk') {
    const x = S.execution;
    return `<h2>Dzień zamknięty</h2><p class="read">${x ? x.died ? `Egzekucja. Żegnamy: ${nm(x.pid)}.` : `Egzekucja zmarłej osoby: ${nm(x.pid)}.` : 'Dziś nie było egzekucji.'} Zapada noc. Wszyscy zamykają oczy.</p>${act(btn('startnight', `Rozpocznij noc ${R.roman(S.night + 1)}`, 'main'))}`;
  }
  if (d.slayer) {
    const by = d.by, t = d.target, chk = by && t ? R.slayerCheck(S, by, t) : null;
    return `${head('slayer', 'Strzał Pogromcy')}<p>${!by ? 'Kto ogłasza, że jest Pogromcą?' : !t ? 'Kogo wskazuje?' : `${nm(by)} wskazuje: ${nm(t)}`}</p>
      ${!t ? chips(S.players, [by].filter(Boolean), 'seat', x => !dayPick(x)) : ''}
      ${chk ? sec('Dlaczego?', para(C.slayerWhy(S, by, t))) : para('Zdolność działa raz na grę. Strzelić może każdy, także blefując. Decyduje gracz, a ty ogłaszasz tylko skutek.')}
      ${chk === 'yes' ? sec('Co mam powiedzieć?', `<p class="read">${nm(t)} ginie.</p>`, 'tip') + btn('slay', 'Zatwierdź trafienie', 'main', { v: 1 }) : ''}
      ${chk === 'no' || chk === 'ask' ? sec('Co mam powiedzieć?', '<p class="read">Nic się nie dzieje.</p><p class="note">Nie tłumacz dlaczego.</p>', 'tip') + btn('slay', 'Nic się nie dzieje', 'main', { v: '' }) : ''}
      ${chk === 'ask' ? btn('slay', 'Wolę, żeby Pustelnik zginął', '', { v: 1 }) : ''}
      ${btn('cleardraft', 'Anuluj', 'ghost')}`;
  }
  const st = R.standing(S), stand = `<p class="stand">${st.leader ? `Prowadzi <b>${nm(st.leader)}</b>, ${votes(st.top)}. Do objęcia prowadzenia: ${st.need}.` : st.tie ? `Remis po ${votes(st.top)}. Nikt nie prowadzi. Kolejna osoba potrzebuje ${st.need}.` : `Nikt nie prowadzi. Potrzeba ${votes(st.need)}.`}</p>`;
  if (S.phase === 'day') return `${talkPanel()}${act(btn('opennoms', 'Otwórz nominacje', 'main'), btn('slayer', 'Pogromca'), btn('askclose', 'Zamknij dzień bez nominacji', 'ghost'))}`;
  const nom = R.openNom(S);
  if (nom) {
    const v = d.votes || [], order = R.voteOrder(S, nom.target), warn = R.butlerWarning(S, v);
    return `<h2>Głosowanie: ${nm(nom.target)}</h2><p>Najpierw krótka obrona. Potem licz po kolei i zaznaczaj podniesione ręce.</p>
      <div class="tally"><b>${v.length}</b><div><span class="pips">${Array.from({ length: Math.max(st.need, order.filter(R.canVote).length) }, (_, i) => `<s class="${i < v.length ? 'f' : ''} ${i + 1 === st.need ? 'k' : ''}"></s>`).join('')}</span><span>próg ${R.threshold(S)} · do prowadzenia ${st.need}</span></div></div>
      <div class="chips votes">${order.map(p => btn('vote', `<span class="no">${R.seatNo(S, p.id)}</span> ${nm(p.id)}${p.alive ? '' : `${dead}<small>${p.deadVote ? 'ostatni głos' : 'bez głosu'}</small>`}`, v.includes(p.id) ? 'chip on' : 'chip', { id: p.id }, !R.canVote(p))).join('')}</div>
      ${warn ? `<p class="warn">${warn} Nie mów tego głośno.</p>` : ''}${act(btn('count', `Zatwierdź ${votes(v.length)}`, 'main'))}`;
  }
  let h = `<h2>Nominacje</h2>${readBlock(nomsText(), S.day === 1 && !S.noms.length)}${stand}`;
  if (d.by && d.target) {
    const c = R.virginCheck(S, d.by, d.target);
    h += `<p><b>${nm(d.by)}</b> nominuje: <b>${nm(d.target)}</b></p>`;
    if (c === 'yes') h += `<p class="warn">Dziewica. Natychmiastowa egzekucja: ${nm(d.by)}. Bez głosowania.</p>${para(C.virginWhy(S, d.by, d.target))}${btn('nominate', 'Zatwierdź egzekucję', 'main', { v: 1 })}`;
    else if (c === 'ask') h += `<p class="warn">${esc(C.virginWhy(S, d.by, d.target))}</p>${btn('nominate', 'Tak, egzekucja Szpiega', 'main', { v: 1 })}${btn('nominate', 'Nie, głosujemy', '', { v: '' })}`;
    else h += (C.virginWhy(S, d.by, d.target) ? `<p class="note">${esc(C.virginWhy(S, d.by, d.target))}</p>` : '') + btn('nominate', 'Obrona i głosowanie', 'main', { v: '' });
    return h + btn('cleardraft', 'Zmień wybór', 'ghost');
  }
  h += `<label>${d.by ? `${nm(d.by)} nominuje… kogo?` : 'Kto nominuje?'}</label>${chips(S.players, [d.by].filter(Boolean), 'seat', x => !dayPick(x))}`;
  if (d.by) h += btn('cleardraft', 'Zmień nominującego', 'ghost');
  const done = S.noms.filter(n => n.status === 'counted');
  if (done.length) h += `<ul class="noms">${done.map(n => `<li><b>${nm(n.target)}</b> <b>${n.count}</b> / próg ${n.threshold}</li>`).join('')}</ul>`;
  return h + act(btn('askclose', 'Zamknij dzień'), btn('slayer', 'Pogromca'));
}
function dayPick(p) {
  const d = S.draft;
  if (d.slayer) return !d.by ? p.alive : !d.target;
  if (S.phase !== 'noms' || R.openNom(S)) return false;
  return !d.by ? R.canNominate(S, p) : !d.target && R.canBeNominated(S, p);
}

// ---------- Widoki przygotowania ----------
const STEPS = [['seats', 'Miejsca'], ['roles', 'Skład'], ['bag', 'Woreczek'], ['read', 'Tekst'], ['assign', 'Żetony'], ['check', 'Kontrola']];
const stepLabel = (k, t) => S.digital && k === 'bag' ? 'Losowanie' : t;
const setupTop = () => `<header class="top"><div class="title">Przygotowanie</div><nav class="steps">${STEPS.map(([k, t], i) => S.digital && k === 'assign' ? '' : `<span class="${S.phase === k ? 'on' : i < STEPS.findIndex(x => x[0] === S.phase) ? 'past' : ''}">${stepLabel(k, t)}</span>`).join('')}</nav>${tool('sheet', 'book', 'Poradnik', { v: 'guide' })}${tool('curtain', 'shade', 'Zasłoń', {}, false, 'shade')}</header>`;
const errs = e => e.length ? `<ul class="errs">${e.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
const miniRing = () => { // podgląd kręgu: ta sama kolejność i kierunek co w grze
  const n = S.players.length;
  return `<div class="minihead"><h3>Czy wszyscy tak siedzą?</h3><p>Widok z góry, zgodnie z ruchem wskazówek zegara. Dotknij osoby, żeby poprawić imię.</p></div><div class="mini${n > 12 ? ' xl' : ''}"><div class="orbit"></div>${face}${S.players.map((p, i) => `<button type="button" tabindex="-1" class="ms" style="${place(i, n)}" data-a="toname" data-id="${p.id}" aria-label="Popraw imię, miejsce ${i + 1}"><span>${i + 1}</span><b data-mini="${p.id}">${esc(p.name)}</b></button>`).join('')}</div>`;
};
const presetTip = () => { const p = R.activePreset(S); return p ? `<div class="sec tip hint"><h4>Podpowiedź do tego składu</h4><p>${esc(p.tip)}</p></div>` : ''; };
function setupView() {
  const n = S.players.length; let main = '', foot = '';
  const nav = (back, label, next, off) => `${back ? btn('phase', 'Wstecz', '', { v: back }) : btn('exit', 'Wyjdź')}${btn('phase', label, 'main', { v: next }, off)}`;
  if (S.phase === 'seats') {
    main = `<h1>Kto siedzi w kręgu?</h1><p class="lead">Wpisz imiona zgodnie z ruchem wskazówek zegara. Bez siebie.</p><ol class="names">${S.players.map((p, i) =>
      `<li><span class="no">${i + 1}</span><input data-name="${p.id}" value="${esc(p.name)}" placeholder="Imię" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="next" aria-label="Imię, miejsce ${i + 1}">${btn('move', icon('up'), 'sq', { id: p.id, v: -1 }, i === 0)}${btn('move', icon('down'), 'sq', { id: p.id, v: 1 }, i === n - 1)}${btn('delp', icon('close'), 'sq', { id: p.id }, n <= 5)}</li>`).join('')}</ol><div>${btn('addp', icon('plus') + 'Dodaj miejsce', '', {}, n >= 15)}</div>${miniRing()}`;
    foot = `<span class="count">${n} graczy</span>` + nav(null, 'Dalej: skład', 'roles', n < 5);
  } else if (S.phase === 'roles') {
    const req = R.requiredCounts(n, S.roles), act = R.actualCounts(S.roles), e = R.setupErrors(S);
    const group = (t, i) => `<section><h3 class="${i > 1 ? 'evil' : 'good'}">${TYPE_PL[t]} <span class="${act[i] === req[i] ? '' : 'bad'}">${act[i]} z ${req[i]}</span></h3><div class="roles">${R.ofType(t).map(r => btn('role', `${disc(r)}<span><b>${pl(r)}</b><small>${ROLES[r].en}</small></span>`, 'role' + (S.roles.includes(r) ? ' on' : ''), { v: r })).join('')}</div></section>`;
    main = `<div class="wrap"><div><h1>Skład dla ${n} graczy</h1><div class="seg set">${[['first', 'Pierwsza gra'], ['rematch', 'Rewanż']].map(([k, t]) => btn('set', t, (S.set || 'first') === k ? 'on' : '', { v: k })).join('')}</div><p class="lead">${esc(R.offered(S) ? R.offered(S).why : '')}</p></div>${R.activePreset(S) === R.offered(S) ? '' : btn(S.players.some(p => p.token) ? 'askpreset' : 'preset', 'Użyj tego składu')}</div>${presetTip()}${errs(e)}
      <div class="cast">${group('townsfolk', 0)}<div class="col">${group('outsider', 1)}${group('minion', 2)}${group('demon', 3)}</div></div>
      ${S.roles.includes('drunk') ? `<div class="extra"><h3>Jaki żeton dostanie Pijak?</h3>${roleSelect('drunkAs', S.drunkAs, R.ofType('townsfolk').filter(r => !S.roles.includes(r)))}</div>` : ''}
      <div class="extra">${n >= 7 ? `<h3>Blefy dla Demona: ${S.bluffs.length} z 3</h3><div class="chips">${R.bluffPool(S).map(r => btn('bluff', pl(r), S.bluffs.includes(r) ? 'chip on' : 'chip', { v: r }, S.bluffs.length >= 3 && !S.bluffs.includes(r))).join('')}</div>${btn('autobluff', 'Zaproponuj blefy', 'small')}` : '<p class="note">Przy 5-6 graczach źli się nie poznają i nie ma blefów.</p>'}</div>`;
    foot = nav('seats', S.digital ? 'Dalej: losowanie' : 'Dalej: woreczek', 'bag', e.length > 0);
  } else if (S.phase === 'bag') {
    const t = R.bagTokens(S).sort((a, b) => R.ROLE_IDS.indexOf(a) - R.ROLE_IDS.indexOf(b));
    const mode = `<div class="seg set">${[['', 'Żetony z woreczka'], ['1', 'Losowanie na iPadzie']].map(([k, t]) => btn(S.players.some(p => p.token) ? 'askmode' : 'mode', t, !!S.digital === !!k ? 'on' : '', { v: k }, !!S.digital === !!k)).join('')}</div>`;
    if (S.digital) {
      main = `<h1>Losowanie na iPadzie</h1>${mode}<div class="how"><p class="lead">Nie potrzebujesz żetonów ani woreczka. iPad potasuje postacie z wybranego składu.</p><ol><li>Podaj iPada osobie z miejsca 1. Dalej krąży zgodnie z ruchem wskazówek zegara.</li><li>Każdy przytrzymuje przycisk ze swoim imieniem i czyta, kim jest.</li><li>Zasłania ekran i podaje iPada dalej. Następna osoba nie zobaczy poprzedniej postaci.</li><li>Na końcu iPad wraca do ciebie, a krąg jest już wypełniony.</li></ol></div>`;
      foot = `<span class="count">${n} graczy</span>` + nav('roles', 'Dalej: tekst', 'read');
    } else {
    main = `<h1>Włóż do woreczka</h1>${mode}<p class="lead">Odhaczaj żetony, gdy je wkładasz. ${S.roles.includes('drunk') ? 'Żeton Pijaka zostaje poza woreczkiem.' : ''}</p><div class="tokens">${t.map(r => btn('bagtok', `${disc(r)}<b>${pl(r)}</b><small>${ROLES[r].en}</small>`, `tok ${S.bag.includes(r) ? 'on' : ''}`, { v: r })).join('')}</div>`;
    foot = `<span class="count">${S.bag.length} z ${n}</span>` + nav('roles', 'Woreczek gotowy', 'read', S.bag.length !== n);
    }
  } else if (S.phase === 'read') {
    main = `<div class="reading"><h1>Przeczytaj graczom</h1><p class="lead">${S.digital ? 'Potem iPad krąży po kręgu.' : 'Potem każdy losuje jeden żeton z woreczka.'}</p>${(S.digital ? content.intro.map(digitalText) : content.intro).map(p => `<p class="read">${esc(p)}</p>`).join('')}</div>`;
    foot = !S.digital ? nav('bag', 'Wszyscy wylosowali', 'assign') : btn('phase', 'Wstecz', '', { v: 'bag' }) + (S.players.every(p => p.token) ? btn('askdraw', 'Losuj od nowa') + btn('phase', 'Sprawdź krąg', 'main', { v: 'check' }) : btn('draw', 'Zacznij losowanie', 'main'));
  } else if (S.phase === 'assign') {
    const cur = S.players[S.assignAt], left = S.players.filter(p => !p.token).length;
    main = `<h1>Miejsce ${S.assignAt + 1} z ${n} · ${nm(cur.id)}</h1><p class="lead">Odbierz żeton i wybierz to, co na nim widzisz.${cur.token ? ` Teraz: <b>${pl(cur.token)}</b>. Wybór zajętego żetonu zamieni go między graczami.` : ''}</p>
      <div class="tokens">${R.bagTokens(S).sort((a, b) => R.ROLE_IDS.indexOf(a) - R.ROLE_IDS.indexOf(b)).map(r => { const o = S.players.find(p => p.token === r); return btn('assign', `${disc(r)}<b>${pl(r)}</b><small>${ROLES[r].en}</small>${o ? `<em>${nm(o.id)}</em>` : ''}`, `tok ${o && o.id === cur.id ? 'on' : o ? 'taken' : ''}`, { v: r }, !!o && (o.id === cur.id || !cur.token)); }).join('')}</div>
      <div class="extra"><label>Popraw miejsce</label>${chips(S.players, [cur.id], 'goto')}</div>`;
    foot = `<span class="count">Zostało: ${left}</span>` + nav('read', 'Sprawdź krąg', 'check', left > 0);
  } else {
    const e = R.assignErrors(S), ft = S.roles.includes('fortuneteller');
    return `<div class="book">${setupTop()}<main class="split"><section>${corners}${circle()}</section><aside class="panel"><h2>Sprawdź po kolei</h2><p>${S.digital ? 'Postacie rozlosował iPad. Sprawdź, czy imiona zgadzają się z miejscami.' : 'Czy każde miejsce ma właściwy żeton?'}</p>${presetTip()}
      ${S.players.filter(p => p.perceived).map(p => `<p class="note">${nm(p.id)} · Pijak · myśli, że to ${pl(p.perceived)}</p>`).join('')}
      ${ft ? `<label>Fałszywy trop Jasnowidza (dobry gracz)</label>${chips(S.players.filter(p => !R.isEvil(p)), [S.redHerring].filter(Boolean), 'seat')}<p class="note">Jasnowidz przy tej osobie zawsze usłyszy „tak”. ${S.redHerring === (C.suggestRedHerring(S) || {}).id ? 'Propozycja: ' + esc(C.suggestRedHerring(S).why) : 'To twój wybór.'}</p>` : ''}${errs(e)}
      <div class="row2">${S.digital ? '' : btn('phase', 'Popraw żetony', 'small', { v: 'assign' })}${btn('phase', 'Popraw miejsca', 'small', { v: 'seats' })}</div>${act(btn('begin', 'Rozpocznij noc I', 'main', {}, e.length > 0))}</aside></main></div>`;
  }
  return `<div class="book">${setupTop()}<main class="page">${main}</main><footer class="foot">${foot}</footer></div>`;
}

const digitalText = p => p.replace('każdy wylosuje żeton. Niebiescy,', 'każdy wylosuje postać na iPadzie. Dobrzy,').replace('Czerwoni,', 'Źli,').replace('Nie pokazujcie nikomu żetonu. Zbiorę je za chwilę obrazkiem w dół.', 'Nie pokazujcie nikomu ekranu. Potem zasłońcie go i podajcie iPada dalej.');
function drawView() { // iPad jest w rękach graczy: tylko imię albo własna postać tej osoby
  const p = S.players[S.drawAt], wrap = (cls, h) => `<div class="show draw ${cls}"><span class="dia a"></span><span class="dia z"></span>${h}</div>`;
  if (!p) return wrap('', `<span class="ct">Wszyscy mają postacie</span><p>Oddajcie iPada Kronikarzowi.</p><button type="button" class="b main" data-hold="drawdone">Kronikarz: przytrzymaj</button>`);
  if (!ui.peek) return wrap('', `<p>Miejsce ${S.drawAt + 1} z ${S.players.length}</p><span class="ct">${nm(p.id)}</span><p>Weź iPada tak, żeby nikt inny nie widział ekranu.</p><button type="button" class="b main" data-hold="peek">Przytrzymaj, żeby zobaczyć postać</button>${btn('askabort', 'Przerwij losowanie', 'ghost')}`);
  const r = p.token, t = playerText(ROLES[r].text.replace('ci żeton', 'ci postać')); // Pijak widzi swój pozorny żeton
  return wrap('mineonly', `<p>${nm(p.id)}, twoja postać to</p><span class="cr"><span class="disc">${glyph(r)}</span>${pl(r)}<small>${ROLES[r].en}</small></span><p class="side">${r === 'imp' ? 'Jesteś Demonem. ' : ''}Grasz po stronie ${R.isEvilRole(r) ? 'zła' : 'dobra'}.</p><p class="abil">${esc(t.main[0])}</p>${t.example ? `<p class="abil ex"><span>Przykład</span> ${esc(t.example)}</p>` : ''}${t.main.slice(1).map(x => `<p class="abil">${esc(x)}</p>`).join('')}${ROLES[r].text.includes('*') ? '<p class="star">* Oprócz pierwszej nocy.</p>' : ''}${btn('drawnext', 'Zasłoń i podaj dalej', 'main')}`);
}
const noteBox = (id, v, ph) => `<textarea data-note="${id}" rows="2" maxlength="600" placeholder="${ph}" aria-label="Notatka">${esc(v)}</textarea>`;

// ---------- Główne widoki ----------
function bookView() {
  if (S.phase === 'draw') return drawView();
  if (STEPS.some(([k]) => k === S.phase)) return setupView();
  const st = S.phase === 'night' && R.currentStep(S), pickable = S.phase === 'night' ? (st && PICKS[st.key] ? pickOk(st) : null) : (S.draft.slayer || S.phase === 'noms' && !R.openNom(S)) ? dayPick : null;
  const w = S.pendingWin && JSON.stringify(S.pendingWin) !== S.winDismissed ? S.pendingWin : null;
  const panel = S.phase === 'end' ? `<div class="end"><h2>${S.winner === 'good' ? 'Dobro zwycięża' : 'Zło zwycięża'}</h2></div><p>${esc(S.winReason)}</p>${btn('cards', 'Pokaż zwycięzców', 'main', { k: 'winner' })}${btn('reveal', 'Pokaż postacie wszystkim')}${btn('sheet', 'Historia', '', { v: 'history' })}${btn('asknew', 'Nowa gra')}${btn('askdelete', 'Usuń zakończoną partię', 'ghost')}`
    : S.phase === 'night' ? nightPanel() : dayPanel();
  return `<div class="book"><header class="top"><div class="title">${R.whenLabel(S)}</div><nav>
    ${tool('askundo', 'undo', 'Cofnij', {}, !U.length)}${tool('sheet', 'people', 'Gracze', { v: 'players' })}${tool('sheet', 'note', 'Notatki', { v: 'notes' })}${tool('sheet', 'book', 'Poradnik', { v: 'guide' })}${tool('sheet', 'history', 'Historia', { v: 'history' })}${tool('market', 'ring', 'Rynek')}${tool('curtain', 'shade', 'Zasłoń', {}, false, 'shade')}</nav></header>
    <main class="split"><section>${corners}${circle(pickable)}${btn('rotate', icon('rotate') + 'Obróć', 'small rot')}${musicBtn()}</section><aside class="panel">
    ${w ? `<div class="win"><b>${w.team === 'good' ? 'Dobro zwycięża' : 'Zło zwycięża'}?</b><p>${esc(w.reason)}</p>${btn('win', 'Zakończ grę', 'main')}${btn('nowin', 'Graj dalej', '')}</div>` : ''}${panel}</aside></main></div>`;
}
function ring(players, inner) {
  const n = players.length;
  return `<div class="arena"><div class="circle pub ${size(n)}">${orbit(n)}${inner}${players.map((p, i) => `<div class="seat ${p.cls || ''}" style="${place(i, n)}">${p.art}<b>${esc(p.name)}</b>${p.html || ''}</div>`).join('')}</div></div>`;
}
function marketView() {
  const v = R.publicView(S), living = v.players.filter(p => p.alive).length;
  return `<div class="public">${ring(v.players.map((p, i) => ({ name: p.name, art: `<span class="disc">${i + 1}</span>`, cls: p.alive ? 'plain' : 'plain dead', html: p.alive ? '<i>żyje</i>' : `<i>${dead} ${p.vote ? 'ma głos' : 'bez głosu'}</i>` })), hub(v.title, `Żyje ${living} z ${v.players.length}`))}
    <div class="strip">${v.votes.map(x => `<span>${esc(x.name)}: <b>${votes(x.count)}</b> (próg ${x.threshold})</span>`).join('')}${musicBtn()}${btn('curtain', icon('shade') + 'Zasłoń')}</div></div>`;
}
function spyShow(title, fake) {
  const v = fake ? R.spyFake(S, R.currentStep(S).pid) : R.spyView(S);
  return `<div class="public">${ring(v.players.map(p => ({ name: p.name, art: disc(p.role), cls: (p.alive ? '' : 'dead ') + team(p.role), html: `<i>${pl(p.role)}${p.alive ? '' : ' ' + dead}</i>${p.marks.length ? `<small>${p.marks.join(' · ')}</small>` : ''}` })), hub(title, ''))}<div class="strip">${musicBtn()}${btn('curtain', icon('shade') + 'Zasłoń')}</div></div>`;
}
function cardView() {
  const c = ui.cards[ui.card];
  return `<button type="button" class="show" data-a="nextcard"><span class="dia a"></span><span class="dia z"></span>${c.title ? `<span class="ct">${c.title}</span>` : ''}${c.big ? `<span class="cb">${c.big}</span>` : ''}${c.roles ? `<span class="crs${c.roles.length === 1 ? ' one' : ''}">${c.roles.map(r => `<span class="cr"><span class="disc">${r.art}</span>${r.pl}<small>${r.en}</small></span>`).join('')}</span>` : ''}${c.sub ? `<span class="cs">${c.sub}</span>` : ''}</button>`;
}
const musicBtn = () => S && M.trackFor(S.phase) ? btn('music', icon(M.music.on ? 'sound' : 'mute') + (M.music.on ? 'Muzyka' : 'Bez muzyki'), 'small rot mus') : '';
const curtainView = () => `<div class="curtain">${clock(new Date())}${musicBtn()}<div class="cbtn">${ui.unlock ? btn('open', 'Otwórz Księgę', 'main') + btn('curtain', 'Zostaw zasłonę', 'ghost') + btn('exit', 'Ekran startowy', 'ghost') : `<button type="button" class="b hold" data-hold="1" data-a="unlock">Przytrzymaj, żeby otworzyć</button>`}</div></div>`;
function startView() {
  const off = ui.offline === true ? icon('check') + 'Gotowe do gry bez internetu' : ui.offline === false ? 'Pobieranie plików. Nie wyłączaj internetu.' : 'Tryb offline niedostępny w tej przeglądarce';
  return `<div class="start">${clock(new Date())}<h1>Księga Kronikarza</h1><p class="sub">Trouble Brewing · 5-15 graczy</p>
    ${S ? btn('resume', 'Wznów grę', 'main') : ''}${btn(S ? 'asknew' : 'new', 'Nowa gra', S ? '' : 'main')}${btn('sheet', 'Poradnik', '', { v: 'guide' })}
    <p class="offline ${ui.offline ? 'okay' : ''}">${off}</p><p class="offline ${M.music.ready ? 'okay' : ''}">${M.music.ready ? icon('check') + 'Muzyka pobrana' : M.music.failed ? 'Muzyka niepobrana. Otwórz aplikację z internetem.' : 'Pobieranie muzyki.'}</p>${ui.update ? btn('update', 'Zainstaluj nową wersję', 'small') : ''}
    ${navigator.standalone === false ? '<p class="note">W Safari wybierz Udostępnij, potem „Do ekranu początkowego”, i uruchamiaj Księgę z ikony.</p>' : ''}</div>`;
}

// ---------- Panele boczne ----------
function sheetView() {
  const v = ui.sheet; let t = '', b = '';
  if (v === 'guide') {
    t = 'Poradnik'; b = `<input class="search" data-search="1" placeholder="Szukaj po polsku lub angielsku" autocomplete="off" autocorrect="off">${R.ROLE_IDS.map(r => roleCard(r)).join('')}<p class="note credit">Muzyka: „Medieval Market” i „Village of the Damned”, Tabletop Audio (tabletopaudio.com), licencja CC BY-NC-ND 4.0.</p>`;
  } else if (v === 'history') {
    t = 'Historia'; b = `<ol class="log">${[...S.log].reverse().map(l => `<li><b>${l.when}</b> ${esc(l.text)}</li>`).join('') || '<li>Jeszcze pusto.</li>'}</ol>`;
  } else if (v === 'notes') {
    t = 'Notatki'; b = `<p>Widzisz je tylko ty. Zapisują się same, a cofanie ich nie zmienia.</p><label>Ogólne</label>${noteBox('all', S.note, 'Na co uważać, co dopowiedzieć po grze')}${S.players.map((p, i) => `<label class="nl">${i + 1} ${nm(p.id)} <i class="${team(p.role)}">${pl(p.role)}</i></label>${noteBox(p.id, p.note, 'Za kogo się podaje, co już wie')}`).join('')}`;
  } else if (v === 'players') {
    t = 'Gracze'; b = `<p>Dotknij osoby, żeby zobaczyć szczegóły albo poprawić stan.</p><div class="plist">${S.players.map((p, i) => btn('sheet', `${disc(p.role)}<span><b><span class="no">${i + 1}</span> ${nm(p.id)}</b><i class="${team(p.role)}">${pl(p.role)}${p.alive ? '' : ` ${dead} nie żyje`}</i><small>${R.markers(S, p).join(' · ')}</small>${p.note ? `<small class="pn">${esc(p.note)}</small>` : ''}</span>`, 'row', { v: 'p:' + p.id })).join('')}</div>`;
  } else {
    const p = R.player(S, v.slice(2)), ok = R.works(S, p), live = S.phase !== 'end' && S.phase !== 'check';
    t = `${nm(p.id)} · miejsce ${R.seatNo(S, p.id)}`;
    b = `<div class="who">${disc(p.role)}<p><b class="${team(p.role)}">${pl(p.role)}</b> (${ROLES[p.role].en}) · ${team(p.role) === 'evil' ? 'zło' : 'dobro'}<br>Wylosowany żeton: ${pl(p.token)}${p.perceived ? ' · myśli, że to jego postać' : ''}<br>
      ${p.alive ? 'Żyje' : `Nie żyje${p.deadVote ? ', ma jeden głos' : ', głos zużyty'}`} · Zdolność: ${ok ? p.alive ? 'działa' : 'zwykle nie działa po śmierci' : p.role === 'drunk' ? 'nie działa (Pijak)' : 'nie działa (zatrucie)'}<br>${R.markers(S, p).join(' · ')}</p></div>
      <label>Notatka</label>${noteBox(p.id, p.note, 'Za kogo się podaje, co już wie')}
      ${S.phase !== 'end' ? btn('cards', 'Pokaż tej osobie jej postać', 'small', { k: 'who:' + p.id }) : ''}
      ${live ? `<h3>Korekta Kronikarza</h3><div class="row2">${p.alive ? btn('kill', 'Odnotuj śmierć', '', { id: p.id }) : btn('revive', 'Przywróć życie', '', { id: p.id }) + btn('dv', p.deadVote ? 'Zabierz głos pośmiertny' : 'Oddaj głos pośmiertny', '', { id: p.id })}${btn('poison', R.poisoned(S, p) ? 'Usuń zatrucie' : 'Oznacz jako zatrute', '', { id: p.id })}</div>
      <label>Zmień postać</label>${roleSelect('crole:' + p.id, p.role, R.ROLE_IDS)}<label>Popraw imię</label><input data-name="${p.id}" value="${esc(p.name)}" autocomplete="off">` : ''}
      ${[...new Set([p.role, p.perceived].filter(Boolean))].map(r => roleCard(r, true)).join('')}`;
  }
  return `<div class="sheet"><div class="sbox"><header class="top"><div class="title">${t}</div>${btn('sheet', icon('close') + 'Zamknij', 'small', { v: '' })}</header><div class="sbody">${b}</div></div></div>`;
}
const roleCard = (r, open) => `<details class="rc" data-k="${esc(norm(pl(r) + ' ' + ROLES[r].en))}"${open || ui.guide === r ? ' open' : ''}><summary>${disc(r)}<span class="${team(r)}">${pl(r)} <small>${ROLES[r].en} · ${TYPE_PL[R.typeOf(r)]}</small></span></summary>${roleText(r)}</details>`;
function roleText(r) {
  const t = playerText(ROLES[r].text);
  return `<div class="card"><h4>Czyta gracz</h4><p>${rich(t.main[0])}</p>${t.example ? `<p class="ex"><span>Przykład</span> ${rich(t.example)}</p>` : ''}${t.main.slice(1).map(x => `<p>${rich(x)}</p>`).join('')}</div><div class="mine"><h4>Robi Kronikarz</h4><p>${rich(ROLES[r].guide)}</p></div>`;
}
const confirmView = () => `<div class="sheet mid"><div class="cbox"><p>${ui.confirm.text}</p>${ui.confirm.buttons.map(([a, l, c, d]) => btn(a, l, c, d)).join('')}${btn('noconfirm', 'Anuluj', 'ghost')}</div></div>`;

// ---------- Rysowanie ----------
let lastView = '';
function render() {
  ensureDraft();
  const v = ui.view, key = v + (S ? S.phase + (S.draft.key || '') + S.assignAt : '') + ui.sheet;
  const keep = key === lastView ? [...app.querySelectorAll('.panel,.page,.sbody')].map(e => e.scrollTop) : null; lastView = key;
  let h = v === 'start' ? startView() : v === 'curtain' ? curtainView() : v === 'card' ? cardView() : v === 'market' ? marketView() : v === 'spy' ? spyShow('Księga', ui.fake) : v === 'reveal' ? spyShow('Koniec gry') : bookView();
  if (['start', 'book'].includes(v)) { if (ui.sheet) h += sheetView(); if (ui.confirm) h += confirmView(); }
  if (saveError) h += `<div class="toast">Nie udało się zapisać ostatniej zmiany. Zostaw aplikację otwartą. ${btn('retry', 'Spróbuj ponownie', 'small')}</div>`;
  document.body.dataset.theme = S && ['day', 'noms', 'dusk', 'end', 'seats', 'roles', 'bag', 'read', 'assign', 'check'].includes(S.phase) && ['book', 'market'].includes(v) ? 'light' : 'dark';
  app.innerHTML = h; aim(); M.play(v !== 'start' && S ? M.trackFor(S.phase) : null);
  if (keep) app.querySelectorAll('.panel,.page,.sbody').forEach((e, i) => { if (keep[i]) e.scrollTop = keep[i]; });
}
const go = (view, extra = {}) => { Object.assign(ui, { view, sheet: null, confirm: null, unlock: false, cards: [], card: 0, peek: false }, extra); render(); };
const showing = (view, extra) => { S.shown++; guard(store.save(S)); go(view, extra); };
const ask = (text, buttons) => { ui.confirm = { text, buttons }; render(); };

// ---------- Akcje ----------
const toggle = (arr, x, max) => arr.includes(x) ? arr.filter(y => y !== x) : arr.length >= max ? max === 1 ? [x] : [...arr.slice(1), x] : [...arr, x];
const endPhase = s => { s.phase = 'dusk'; s.draft = {}; };
const A = {
  curtain: () => go('curtain'), unlock: () => { ui.unlock = true; render(); }, open: () => go('book'), resume: () => go('curtain'), exit: () => go('start'),
  new: () => { S = R.newGame('g' + Date.now()); for (let i = 0; i < 8; i++) R.addPlayer(S); U = []; guard(store.clear().then(() => store.save(S))); go('book'); },
  asknew: () => ask('Rozpocząć nową grę? Obecna partia i jej historia zostaną usunięte.', [['again', 'Ci sami gracze', 'main'], ['new', 'Nowi gracze', '']]),
  again: () => { const old = S, played = old.log.length > 0; S = R.newGame('g' + Date.now()); old.players.forEach(p => R.addPlayer(S, p.name)); S.digital = old.digital; S.set = played ? old.set === 'rematch' ? 'first' : 'rematch' : old.set; U = []; guard(store.clear().then(() => store.save(S))); go('book'); },
  askdelete: () => ask('Usunąć partię z iPada razem z imionami i historią?', [['delete', 'Usuń', 'main']]),
  delete: () => { S = null; U = []; guard(store.clear()); go('start'); },
  noconfirm: () => { ui.confirm = null; render(); }, sheet: d => { ui.sheet = d.v || null; render(); },
  retry: () => guard(store.save(S, U[U.length - 1])), update: () => ui.update && ui.update.postMessage('update'),
  phase: d => commit('Zmiana kroku przygotowania', s => {
    s.phase = d.v; s.draft = {};
    if (d.v === 'assign') { const i = s.players.findIndex(p => !p.token); if (i >= 0) s.assignAt = i; }
    if (d.v === 'check' && s.roles.includes('fortuneteller') && !s.redHerring) s.redHerring = (C.suggestRedHerring(s) || {}).id || null;
  }),
  addp: () => commit('Dodanie miejsca', s => { R.addPlayer(s); R.clearAssign(s); }),
  delp: d => commit('Usunięcie miejsca', s => { s.players = s.players.filter(p => p.id !== d.id); R.clearAssign(s); }),
  move: d => commit('Zmiana kolejności', s => { const i = s.players.findIndex(p => p.id === d.id), [p] = s.players.splice(i, 1); s.players.splice(i + +d.v, 0, p); }),
  askpreset: () => ask('Użyć gotowego składu? Wpisane żetony graczy zostaną usunięte.', [['preset', 'Użyj tego składu', 'main']]),
  preset: () => { ui.confirm = null; commit('Gotowy zestaw', s => R.applyPreset(s)); },
  set: d => draft(s => { s.set = d.v; }),
  askmode: d => ask('Zmienić sposób losowania? Rozdane postacie zostaną usunięte.', [['mode', 'Zmień', 'main', { v: d.v }]]),
  mode: d => { ui.confirm = null; commit('Sposób losowania', s => { s.digital = !!d.v; R.clearAssign(s); }); },
  askdraw: () => ask('Losować od nowa? Wszyscy dostaną nowe postacie.', [['draw', 'Losuj od nowa', 'main']]),
  draw: () => { ui.confirm = null; ui.peek = false; commit('Losowanie postaci', s => { R.drawTokens(s, n => Math.floor(crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32 * n)); s.phase = 'draw'; }); },
  peek: () => { ui.peek = true; render(); },
  drawnext: () => { ui.peek = false; commit('Podanie iPada dalej', s => { s.drawAt++; }); },
  drawdone: () => A.phase({ v: 'check' }),
  askabort: () => ask('Przerwać losowanie? Decyzja należy do Kronikarza. Rozdane postacie zostaną usunięte.', [['abort', 'Przerwij', 'main']]),
  abort: () => { ui.confirm = null; commit('Przerwanie losowania', s => { R.clearAssign(s); s.phase = 'read'; }); },
  role: d => commit('Zmiana składu', s => {
    s.roles = toggle(s.roles, d.v, 99); if (!s.roles.includes('drunk') || s.roles.includes(s.drunkAs)) s.drunkAs = null;
    s.bluffs = s.bluffs.filter(b => R.bluffPool(s).includes(b)); R.clearAssign(s);
  }),
  bluff: d => commit('Zmiana blefów', s => { s.bluffs = toggle(s.bluffs, d.v, 3); }),
  autobluff: () => commit('Propozycja blefów', s => { s.bluffs = R.suggestBluffs(s); }),
  bagtok: d => draft(s => { s.bag = toggle(s.bag, d.v, 99); }),
  assign: d => commit('Wpisanie żetonu', s => {
    R.assignToken(s, s.players[s.assignAt].id, d.v);
    const n = s.players.length; for (let k = 1; k < n; k++) { const i = (s.assignAt + k) % n; if (!s.players[i].token) { s.assignAt = i; break; } }
  }),
  toname: d => { const e = app.querySelector(`[data-name="${d.id}"]`); if (e) { e.focus(); e.select(); } },
  goto: d => draft(s => { s.assignAt = s.players.findIndex(p => p.id === d.id); }),
  begin: () => commit('Początek gry', s => { R.log(s, 'Gra rozpoczęta.'); R.startNight(s); }),
  music: () => { M.toggle(M.trackFor(S.phase)); render(); },
  rotate: () => draft(s => { s.rot = (s.rot + 1) % s.players.length; }),
  seat: d => {
    const p = R.player(S, d.id), x = S.draft;
    if (S.phase === 'check') { if (S.roles.includes('fortuneteller') && !R.isEvil(p)) draft(s => { s.redHerring = d.id; }); return; }
    if (S.phase === 'night') {
      const st = R.currentStep(S);
      if (st && PICKS[st.key] && pickOk(st)(p)) return draft(s => { s.draft.picks = toggle(x.picks, d.id, PICKS[st.key]); if (!PAIRS.includes(st.key)) s.draft.answer = null; s.draft.sub = s.draft.heir = null; });
    } else if (['day', 'noms'].includes(S.phase)) {
      if (R.openNom(S)) return A.vote(d);
      if (dayPick(p)) return draft(s => { if (!s.draft.by) s.draft.by = d.id; else s.draft.target = d.id; });
      if (x.slayer || x.by) return;
    }
    ui.sheet = 'p:' + d.id; render();
  },
  sub: d => draft(s => { s.draft.sub = d.id; s.draft.heir = null; }), heir: d => draft(s => { s.draft.heir = d.id; }),
  ans: d => draft(s => { s.draft.answer = d.v === 'true' ? true : d.v === 'false' ? false : +d.v; }),
  ansrole: d => draft(s => { s.draft.answer = d.v; }),
  another: d => draft(s => {
    const st = R.currentStep(s), x = s.draft, old = JSON.stringify([x.picks, x.answer]);
    for (let k = 0; k < 12; k++) {
      x.variant = (x.variant || 0) + 1; const g = d.v ? R.truePair(s, st.key, st.pid, x.variant) : R.suggestPair(s, st.key, st.pid, { variant: x.variant });
      x.picks = g.picks; x.answer = g.role; if (JSON.stringify([x.picks, x.answer]) !== old) break;
    }
  }),
  skip: () => { const n = stepName(R.currentStep(S)); commit(n, s => R.finishStep(s)); },
  pickdone: () => {
    const st = R.currentStep(S), t = S.draft.picks[0], p = R.player(S, st.pid), ok = R.works(S, p);
    commit(stepName(st), s => {
      R.finishStep(s, `${pl(st.key)}, ${R.nameOf(S, st.pid)}: ${R.nameOf(S, t)}${ok ? '' : ' (bez skutku)'}`);
      if (p.role === 'poisoner' && st.key === 'poisoner') s.poison = { by: p.id, target: t };
      if (p.role === 'monk') s.protect = { by: p.id, target: t };
      if (p.role === 'butler') s.master = { by: p.id, target: t };
    });
  },
  attack: () => {
    const st = R.currentStep(S), t = S.draft.picks[0], { sub, heir } = attackPlan();
    commit('Atak Czarta', s => { R.finishStep(s, `Czart, ${R.nameOf(S, st.pid)}, atakuje: ${R.nameOf(S, t)}`); if (!R.attack(s, st.pid, t, { substitute: sub, heir })) R.log(s, 'Atak bez skutku.'); });
  },
  infodone: () => { const st = R.currentStep(S), who = S.draft.picks.map(id => R.nameOf(S, id)).join(', '); commit(stepName(st), s => R.finishStep(s, `${pl(st.key)}, ${R.nameOf(S, st.pid)}${who ? ': ' + who : ''} → ${answerText(st)}`)); },
  cards: d => showing('card', { cards: makeCards(d.k) }),
  nextcard: () => { if (ui.card < ui.cards.length - 1) { ui.card++; render(); } else go('curtain'); },
  spy: d => showing('spy', { fake: !!d.v }), market: () => go('market'),
  reveal: () => ask('Pokazać wszystkim postacie i znaczniki?', [['doreveal', 'Pokaż', 'main']]), doreveal: () => go('reveal'),
  dawn: () => commit('Przejście do świtu', s => { s.phase = 'dawn'; s.draft = {}; }),
  startday: () => commit('Ogłoszenie świtu', s => { const d = R.nightDeaths(s).map(p => R.nameOf(s, p.id)); R.log(s, d.length ? 'Ogłoszono zgony: ' + d.join(', ') : 'Nikt nie zginął.'); R.startDay(s); s.talkFrom = Date.now(); }),
  opennoms: () => commit('Otwarcie nominacji', s => { s.phase = 'noms'; s.draft = {}; }),
  slayer: () => draft(s => { s.draft = { slayer: true }; }), cleardraft: () => draft(s => { s.draft = {}; }),
  slay: d => commit('Strzał Pogromcy', s => { const { by, target } = s.draft; R.slay(s, by, target, !!d.v); s.draft = {}; }),
  nominate: d => commit('Nominacja', s => { const { by, target } = s.draft; R.nominate(s, by, target, !!d.v); if (d.v) { R.endDay(s, null); endPhase(s); } }),
  vote: d => { if (R.canVote(R.player(S, d.id))) draft(s => { s.draft.votes = toggle(s.draft.votes || [], d.id, 99); }); },
  count: () => commit('Wynik głosowania', s => R.countVotes(s, R.voteOrder(s, R.openNom(s).target).map(p => p.id).filter(id => (s.draft.votes || []).includes(id)))),
  askclose: () => {
    const st = R.standing(S), l = st.leader;
    const why = `<br><br><small>${esc(C.closeWhy(S, l))}</small>`;
    ask((l ? `Zamknąć dzień? Najwięcej głosów: <b>${nm(l)}</b> (${st.top}).` : st.tie ? 'Remis na pierwszym miejscu. Zamknąć dzień bez egzekucji?' : 'Nikt nie osiągnął progu. Zamknąć dzień bez egzekucji?') + why,
      l ? [['close', `Egzekucja: ${nm(l)}`, 'main', { id: l }], ['close', 'Bez egzekucji (korekta)', '', { id: '' }]] : [['close', 'Zamknij dzień', 'main', { id: '' }]]);
  },
  close: d => { ui.confirm = null; commit('Zamknięcie dnia', s => { R.endDay(s, d.id || null); endPhase(s); }); },
  startnight: () => commit('Początek nocy', s => R.startNight(s)),
  win: () => commit('Koniec gry', s => { s.winner = s.pendingWin.team; s.winReason = s.pendingWin.reason; s.phase = 'end'; s.draft = {}; R.log(s, `${s.winner === 'good' ? 'Dobro' : 'Zło'} zwycięża. ${s.winReason}`); }),
  nowin: () => commit('Gra toczy się dalej', s => { s.winDismissed = JSON.stringify(s.pendingWin); }),
  askundo: () => { const r = U[U.length - 1]; if (r) ask(`Cofnąć: <b>${esc(r.label)}</b> i wszystkie skutki tej czynności?${S.shown > r.state.shown ? '<br><br>Możesz cofnąć zapis, ale gracz mógł już zobaczyć odpowiedź.' : ''}`, [['undo', 'Cofnij', 'main']]); },
  undo: () => { ui.confirm = null; undo(); render(); },
  kill: d => {
    const p = R.player(S, d.id), before = R.alive(S).length;
    ask(`Odnotować śmierć: <b>${nm(d.id)}</b>?${p.role === 'imp' && R.scarletHeir(S, before) ? ' Rolę Czarta przejmie Szkarłatna Dama.' : ''}`, [['dokill', 'Odnotuj śmierć', 'main', { id: d.id }]]);
  },
  dokill: d => { ui.confirm = null; commit('Odnotowanie śmierci', s => { R.die(s, d.id, 'manual'); s.draft = {}; }); },
  revive: d => commit('Przywrócenie życia', s => { R.revive(s, d.id); s.draft = {}; }),
  dv: d => commit('Korekta głosu pośmiertnego', s => { const p = R.player(s, d.id); p.deadVote = !p.deadVote; }),
  poison: d => commit('Korekta zatrucia', s => { const p = R.player(s, d.id), by = s.players.find(x => x.role === 'poisoner'); s.poison = R.poisoned(s, p) ? null : { by: by ? by.id : null, target: d.id }; R.log(s, `Korekta: ${R.nameOf(s, d.id)} ${s.poison ? 'zatrucie' : 'bez zatrucia'}.`); s.draft = {}; }),
};
app.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  if (b.dataset.hold && e.detail && held) { held = false; return; }
  if (Date.now() - lastCommit < 250) return; // podwójne dotknięcie
  const fn = A[b.dataset.a]; if (fn) fn(b.dataset);
});
app.addEventListener('change', e => {
  const c = e.target.dataset.c; if (!c) return; const v = e.target.value;
  if (c === 'answer') draft(s => { s.draft.answer = v || null; if (v === 'none') s.draft.picks = []; });
  else if (c === 'drunkAs') commit('Żeton Pijaka', s => { s.drunkAs = v || null; s.bluffs = s.bluffs.filter(b => b !== v); R.clearAssign(s); });
  else if (c.startsWith('crole:') && v) commit('Korekta postaci', s => { R.correctRole(s, c.slice(6), v); s.draft = {}; });
});
const markMini = id => app.querySelectorAll('.ms').forEach(x => x.classList.toggle('on', x.dataset.id === id));
app.addEventListener('focusin', e => { if (e.target.dataset.name) markMini(e.target.dataset.name); });
app.addEventListener('focusout', e => { if (e.target.dataset.name) markMini(null); });
app.addEventListener('input', e => {
  const t = e.target, m = t.dataset.name && app.querySelector(`[data-mini="${t.dataset.name}"]`); if (m) m.textContent = t.value.trimStart().slice(0, 24);
  if (t.dataset.name) draft(s => { R.player(s, t.dataset.name).name = t.value.trimStart().slice(0, 24); }, true);
  if (t.dataset.note) draft(s => { (t.dataset.note === 'all' ? s : R.player(s, t.dataset.note)).note = t.value.slice(0, 600); }, true);
  if (t.dataset.search) { const q = norm(t.value.trim()); app.querySelectorAll('.rc').forEach(x => { x.hidden = !x.dataset.k.includes(q); }); }
});
app.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.dataset.name) { const l = [...app.querySelectorAll('[data-name]')], n = l[l.indexOf(e.target) + 1]; n ? n.focus() : e.target.blur(); }
});
// Przytrzymanie otwiera od razu, zwykłe dotknięcie prowadzi przez dwa kroki.
let held = false, holdT;
app.addEventListener('pointerdown', e => { held = false; const h = e.target.closest('[data-hold]'); if (h) holdT = setTimeout(() => { held = true; (A[h.dataset.hold] || A.open)(h.dataset); lastCommit = Date.now() + 300; }, 600); });
['pointerup', 'pointercancel'].forEach(t => window.addEventListener(t, () => clearTimeout(holdT)));
window.addEventListener('contextmenu', e => { if (e.target.closest('button')) e.preventDefault(); });

// ---------- Start ----------
setInterval(() => { const c = app.querySelector('.curtain .clock,.start .clock'); if (c) c.querySelector('.hands').outerHTML = hands(new Date()); }, 30000);
const since = t => { const x = Math.max(0, Math.floor((Date.now() - t) / 1000)); return `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`; };
setInterval(() => { const e = app.querySelector('[data-from]'); if (e) e.textContent = since(+e.dataset.from); }, 1000);
let lock; const wake = async () => { try { lock = await navigator.wakeLock.request('screen'); } catch { /* opcjonalne */ } };
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { clearTimeout(timer); clearTimeout(holdT); if (S) { guard(store.save(S)); if (ui.view !== 'start') go('curtain'); } } else wake();
});
document.addEventListener('pointerdown', wake, { once: true });
['pointerup', 'touchend', 'click'].forEach(t => document.addEventListener(t, M.retry));
M.load().then(() => { if (ui.view === 'start' && !ui.sheet && !ui.confirm) render(); });
async function offline() {
  if (!('serviceWorker' in navigator)) return;
  ui.offline = false;
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('message', e => { if ('offline' in e.data) { ui.offline = e.data.offline; if (ui.view === 'start' && !ui.sheet) render(); } });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) location.reload(); else navigator.serviceWorker.controller.postMessage('check'); });
  try {
    const reg = await navigator.serviceWorker.register('sw.js');
    const see = w => { if (w && navigator.serviceWorker.controller) { ui.update = w; if (ui.view === 'start') render(); } };
    see(reg.waiting); reg.addEventListener('updatefound', () => { const w = reg.installing; w.addEventListener('statechange', () => { if (w.state === 'installed') see(w); }); });
    (await navigator.serviceWorker.ready).active.postMessage('check');
  } catch { if (!had) ui.offline = null; if (ui.view === 'start') render(); }
}
(async () => {
  try { const r = await store.load(); S = r.state; U = r.undo; } catch { saveError = true; }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if (S) go('curtain'); else render();
  offline();
})();
