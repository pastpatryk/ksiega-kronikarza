// Reguły Trouble Brewing. Czyste funkcje na zwykłym obiekcie stanu, bez DOM i bez losowania.
import content from './content.js';

export const ROLES = content.roles;
export const ROLE_IDS = Object.keys(ROLES);
export const typeOf = id => ROLES[id].type;
export const ofType = t => ROLE_IDS.filter(id => typeOf(id) === t);
export const isEvilRole = id => typeOf(id) === 'minion' || typeOf(id) === 'demon';

export const COUNTS = {
  5: [3, 0, 1, 1], 6: [3, 1, 1, 1], 7: [5, 0, 1, 1], 8: [5, 1, 1, 1], 9: [5, 2, 1, 1],
  10: [7, 0, 2, 1], 11: [7, 1, 2, 1], 12: [7, 2, 2, 1], 13: [9, 0, 3, 1], 14: [9, 1, 3, 1], 15: [9, 2, 3, 1],
};
const TYPES = ['townsfolk', 'outsider', 'minion', 'demon'];

// Składy na pierwszą rozgrywkę. Role są już po zmianie Barona. why = opis, tip = tylko dla Kronikarza.
export const PRESETS = {
  5: { roles: ["chef", "empath", "soldier", "poisoner", "imp"], drunkAs: null, bluffs: [],
    why: "Kucharz daje pierwszy trop, Empatka sprawdza sąsiadów, a Żołnierz może przetrwać noc.",
    tip: "Źli się nie znają. Nie pokazuj Czartowi blefów. Gdy Truciciel zatruje Żołnierza, ochrona przestaje działać." },
  6: { roles: ["washerwoman", "empath", "soldier", "drunk", "scarletwoman", "imp"], drunkAs: "chef", bluffs: [],
    why: "Praczka ma z kim porozmawiać od rana. Pijak dostaje jedną liczbę, więc łatwo poprowadzić jego pozorną zdolność.",
    tip: "Praczce pokaż np. Żołnierza i wskaż Żołnierza oraz inną osobę. Pijakowi jako Kucharzowi możesz pokazać 1 zamiast 0 lub 0 zamiast 1. Pomiń poznanie zła i blefy." },
  7: { roles: ["washerwoman", "chef", "empath", "undertaker", "soldier", "scarletwoman", "imp"], drunkAs: null, bluffs: ["monk", "ravenkeeper", "fortuneteller"],
    why: "Najprostszy start dla większej grupy. Dwa tropy na początek, później Empatka i Grabarz. Bez zatrucia i Pijaka.",
    tip: "Praczce pokaż np. żeton Kucharza, a potem Kucharza i drugą osobę. Nie ujawniaj grupie, że w tym składzie informacje są wiarygodne." },
  8: { roles: ["chef", "empath", "fortuneteller", "undertaker", "virgin", "drunk", "scarletwoman", "imp"], drunkAs: "investigator", bluffs: ["washerwoman", "monk", "soldier"],
    why: "Zestaw z instrukcji. Dużo tematów do rozmowy, a Szkarłatna Dama daje złu szansę po wczesnej stracie Czarta.",
    tip: "Pijakowi jako Detektywowi możesz wskazać dwóch dobrych i pokazać Truciciela. Taki Detektyw nie wywoła egzekucji przy nominacji Dziewicy. Ustaw fałszywy trop." },
  9: { roles: ["washerwoman", "empath", "fortuneteller", "undertaker", "monk", "drunk", "butler", "scarletwoman", "imp"], drunkAs: "chef", bluffs: ["soldier", "ravenkeeper", "investigator"],
    why: "Mnich chroni, Lokaj obserwuje głosowanie, a Pijak wprowadza jedną niepewną liczbę.",
    tip: "Pijak dostaje żeton Kucharza. Wyjaśnij Lokajowi prywatnie, że chodzi o głos jego pana w tym samym głosowaniu." },
  10: { roles: ["washerwoman", "chef", "empath", "fortuneteller", "undertaker", "monk", "slayer", "poisoner", "scarletwoman", "imp"], drunkAs: null, bluffs: ["soldier", "ravenkeeper", "mayor"],
    why: "Dwóch Sług wprowadza zatrucie i sukcesję. Pogromca ma okazję do publicznego działania.",
    tip: "Najpierw rozstrzygnij truciznę. Przy strzale Pogromcy sprawdź stan obu stron i możliwość przejęcia roli przez Damę." },
  11: { roles: ["washerwoman", "chef", "empath", "fortuneteller", "undertaker", "monk", "virgin", "butler", "poisoner", "scarletwoman", "imp"], drunkAs: null, bluffs: ["soldier", "ravenkeeper", "slayer"],
    why: "Lokaj wprowadza prostą zależność między graczami. Jedynym źródłem zatrucia jest Truciciel.",
    tip: "Sprawdź pierwszą nominację Dziewicy przed głosowaniem. Lokaj jest Odmieńcem, więc sam jej nie aktywuje." },
  12: { roles: ["washerwoman", "librarian", "chef", "empath", "fortuneteller", "undertaker", "monk", "drunk", "butler", "poisoner", "scarletwoman", "imp"], drunkAs: "soldier", bluffs: ["ravenkeeper", "slayer", "mayor"],
    why: "Bibliotekarka może ujawnić istnienie Pijaka. Pozorny Żołnierz nie wymaga dodatkowego budzenia.",
    tip: "Bibliotekarce możesz pokazać Pijaka oraz wskazać osobę z żetonem Żołnierza i drugiego gracza. Pijak nie jest chroniony przed Czartem." },
  13: { roles: ["washerwoman", "librarian", "chef", "empath", "fortuneteller", "undertaker", "monk", "drunk", "butler", "poisoner", "scarletwoman", "baron", "imp"], drunkAs: "soldier", bluffs: ["ravenkeeper", "investigator", "slayer"],
    why: "Baron dodaje dwóch Odmieńców. Po przygotowaniu nie wymaga obsługi nocnej, a w grze nie ma Szpiega.",
    tip: "Bazowo jest 9 Mieszczan i 0 Odmieńców. Po Baronie jest 7 i 2. Żeton Żołnierza należy do Pijaka." },
  14: { roles: ["washerwoman", "librarian", "chef", "empath", "fortuneteller", "undertaker", "ravenkeeper", "drunk", "butler", "saint", "poisoner", "scarletwoman", "baron", "imp"], drunkAs: "soldier", bluffs: ["monk", "investigator", "slayer"],
    why: "Krukarz daje dobrym trop po nocnej śmierci. Święty wprowadza ryzyko przy egzekucji.",
    tip: "Bibliotekarce możesz pokazać Świętego. Przy jego egzekucji sprawdź, czy był zatruty. Krukarza obudź tylko po śmierci nocą." },
  15: { roles: ["washerwoman", "librarian", "chef", "empath", "fortuneteller", "undertaker", "monk", "drunk", "butler", "recluse", "saint", "poisoner", "scarletwoman", "baron", "imp"], drunkAs: "soldier", bluffs: ["ravenkeeper", "investigator", "slayer"],
    why: "Baron pozwala zagrać bez Szpiega. W zamian występują wszyscy czterej Odmieńcy. To najbardziej wymagający skład na tej liście.",
    tip: "Na początek potraktuj Pustelnika zgodnie z prawdziwą drużyną. Przy kolejnych sprawdzeniach rozstrzygaj jego zdolność osobno. Nie dodawaj kolejnych Odmieńców." },
};

// Składy na rewanż: inne postacie i blefy niż w pierwszej grze, także bez Szpiega.
export const REMATCH = {
  5: { roles: ["washerwoman", "fortuneteller", "ravenkeeper", "scarletwoman", "imp"], drunkAs: null, bluffs: [],
    why: "Jasnowidz szuka Czarta co noc, a Krukarz może coś odkryć po śmierci.",
    tip: "Źli się nie znają, pomiń blefy. Dama przejmie rolę Czarta tylko wtedy, gdy tuż przed jego śmiercią żyje jeszcze cała piątka." },
  6: { roles: ["investigator", "fortuneteller", "undertaker", "saint", "poisoner", "imp"], drunkAs: null, bluffs: [],
    why: "Detektyw od razu ma podejrzanych, a Święty sprawia, że każda egzekucja jest ryzykiem.",
    tip: "Pomiń poznanie zła i blefy. Egzekucja Świętego kończy grę zwycięstwem zła, chyba że był zatruty." },
  7: { roles: ["investigator", "fortuneteller", "monk", "ravenkeeper", "virgin", "poisoner", "imp"], drunkAs: null, bluffs: ["chef", "soldier", "undertaker"],
    why: "Zupełnie inni Mieszczanie niż za pierwszym razem i Truciciel, który psuje informacje.",
    tip: "Co noc najpierw rozstrzygnij truciznę. Zatruty Mnich nie chroni, a zatruta Dziewica nie wywoła egzekucji." },
  8: { roles: ["washerwoman", "empath", "monk", "ravenkeeper", "slayer", "saint", "poisoner", "imp"], drunkAs: null, bluffs: ["chef", "soldier", "undertaker"],
    why: "Pogromca może zakończyć grę jednym strzałem, a Święty musi przekonać innych, że lepiej go nie ruszać.",
    tip: "Zdolność Pogromcy działa raz, także gdy chybi. Zatruty Pogromca nie zabije Czarta, ale strzał i tak przepada." },
  9: { roles: ["investigator", "chef", "fortuneteller", "ravenkeeper", "virgin", "saint", "recluse", "poisoner", "imp"], drunkAs: null, bluffs: ["washerwoman", "monk", "soldier"],
    why: "Pustelnik może wyglądać na złego, więc tropy przestają być oczywiste.",
    tip: "Pustelnika możesz pokazać jako złego Detektywowi, Kucharzowi i Jasnowidzowi. Nie musisz robić tego za każdym razem." },
  10: { roles: ["librarian", "investigator", "empath", "fortuneteller", "virgin", "drunk", "saint", "poisoner", "baron", "imp"], drunkAs: "slayer", bluffs: ["washerwoman", "chef", "soldier"],
    why: "Baron dodaje dwóch Odmieńców. Jest o co się spierać już od pierwszego dnia.",
    tip: "Po Baronie jest 5 Mieszczan i 2 Odmieńców. Żeton Pogromcy należy do Pijaka, więc jego strzał nigdy nie zabije." },
  11: { roles: ["librarian", "investigator", "empath", "undertaker", "ravenkeeper", "slayer", "soldier", "drunk", "poisoner", "scarletwoman", "imp"], drunkAs: "chef", bluffs: ["washerwoman", "monk", "mayor"],
    why: "Bibliotekarka szuka Pijaka, a Pogromca i Żołnierz mają okazję zaskoczyć Czarta.",
    tip: "Żeton Kucharza należy do Pijaka, więc jego liczba może być fałszywa. Zatruty Żołnierz nie jest chroniony." },
  12: { roles: ["investigator", "chef", "fortuneteller", "undertaker", "ravenkeeper", "virgin", "slayer", "recluse", "saint", "poisoner", "scarletwoman", "imp"], drunkAs: null, bluffs: ["washerwoman", "monk", "soldier"],
    why: "Pustelnik myli tropy, Święty utrudnia egzekucje, a Pogromca ma jeden strzał.",
    tip: "Jeśli Pogromca strzeli do Pustelnika, możesz uznać go za Demona. Wtedy Pustelnik ginie, ale gra toczy się dalej." },
  13: { roles: ["investigator", "chef", "empath", "fortuneteller", "ravenkeeper", "virgin", "slayer", "recluse", "saint", "poisoner", "scarletwoman", "baron", "imp"], drunkAs: null, bluffs: ["washerwoman", "monk", "soldier"],
    why: "Baron znowu dodaje dwóch Odmieńców, ale tym razem są to Pustelnik i Święty.",
    tip: "Po Baronie jest 7 Mieszczan i 2 Odmieńców. Pustelnik może wyglądać na złego w odpowiedzi Empatki i Kucharza." },
  14: { roles: ["investigator", "chef", "fortuneteller", "undertaker", "monk", "virgin", "slayer", "drunk", "butler", "recluse", "poisoner", "scarletwoman", "baron", "imp"], drunkAs: "ravenkeeper", bluffs: ["washerwoman", "soldier", "mayor"],
    why: "Pijak myśli, że jest Krukarzem, a Pustelnik miesza w tropach.",
    tip: "Jeśli Pijak zginie w nocy, obudź go jak Krukarza. Możesz pokazać mu fałszywą postać." },
  15: { roles: ["investigator", "chef", "fortuneteller", "undertaker", "ravenkeeper", "virgin", "slayer", "drunk", "butler", "recluse", "saint", "poisoner", "scarletwoman", "baron", "imp"], drunkAs: "washerwoman", bluffs: ["monk", "soldier", "mayor"],
    why: "Wszyscy Odmieńcy zostają w grze, ale połowa Mieszczan jest nowa. Nadal bez Szpiega.",
    tip: "Żeton Praczki należy do Pijaka, więc możesz wskazać mu dowolną parę. Pustelnika rozstrzygaj osobno przy każdym sprawdzeniu." },
};

// ---------- Przygotowanie ----------
export function newGame(id) {
  return {
    schema: 1, id, rev: 0, phase: 'seats', night: 0, day: 0, rot: 0,
    players: [], nextPid: 1, roles: [], drunkAs: null, bluffs: [], bag: [], assignAt: 0,
    redHerring: null, poison: null, protect: null, master: null, notify: [],
    virginUsed: false, slayerUsed: [], lastExec: null, done: [], draft: {},
    noms: [], execution: null, pendingWin: null, winDismissed: null, winner: null, winReason: null,
    shown: 0, log: [],
  };
}
export function addPlayer(s, name = '') {
  s.players.push({ id: 'p' + s.nextPid++, name, token: null, role: null, initialRole: null, perceived: null,
    alive: true, publicAlive: true, deadVote: true, died: null });
}
export const player = (s, id) => s.players.find(p => p.id === id);
export const seatNo = (s, id) => s.players.findIndex(p => p.id === id) + 1;
export const nameOf = (s, id) => { const p = player(s, id); return p ? (p.name || 'Miejsce ' + seatNo(s, id)) : '—'; };

export function requiredCounts(n, roles) {
  const c = COUNTS[n]; if (!c) return null;
  return roles.includes('baron') ? [c[0] - 2, c[1] + 2, c[2], c[3]] : [...c];
}
export const actualCounts = roles => TYPES.map(t => roles.filter(r => typeOf(r) === t).length);
export const bagTokens = s => s.roles.map(r => r === 'drunk' ? s.drunkAs : r);

const GEN = { townsfolk: ['Mieszczanina', 'Mieszczan'], outsider: ['Odmieńca', 'Odmieńców'], minion: ['Sługi', 'Sług'], demon: ['Czarta', 'Czartów'] };
export function setupErrors(s) {
  const n = s.players.length, e = [], req = requiredCounts(n, s.roles);
  if (!req) return ['Potrzeba od 5 do 15 graczy.'];
  const act = actualCounts(s.roles), baron = s.roles.includes('baron') ? ' (z Baronem)' : '';
  TYPES.forEach((t, i) => {
    const d = req[i] - act[i], w = GEN[t][Math.abs(d) === 1 ? 0 : 1];
    if (d > 0) e.push(`Brakuje ${d} ${w}${baron}.`);
    if (d < 0) e.push(`Za dużo o ${-d} ${w}${baron}.`);
  });
  if (new Set(s.roles).size !== s.roles.length) e.push('Postać się powtarza.');
  if (s.roles.includes('drunk')) {
    if (!s.drunkAs) e.push('Wybierz żeton Mieszczanina dla Pijaka.');
    else if (typeOf(s.drunkAs) !== 'townsfolk' || s.roles.includes(s.drunkAs)) e.push('Żeton Pijaka musi być niewykorzystanym Mieszczaninem.');
  }
  if (n >= 7) {
    if (s.bluffs.length !== 3) e.push('Wybierz trzy blefy dla Demona.');
    if (s.bluffs.some(b => !bluffPool(s).includes(b))) e.push('Blef nie może być postacią w grze ani żetonem Pijaka.');
  }
  return e;
}
export const bluffPool = s => ROLE_IDS.filter(r => !isEvilRole(r) && !s.roles.includes(r) && !(s.roles.includes('drunk') && r === s.drunkAs));
export function suggestBluffs(s) {
  const order = ['washerwoman', 'monk', 'soldier', 'chef', 'librarian', 'virgin', 'investigator', 'ravenkeeper', 'slayer', 'mayor', 'undertaker', 'empath', 'fortuneteller', 'saint', 'recluse', 'butler'];
  const pool = bluffPool(s);
  return order.filter(r => pool.includes(r)).slice(0, 3);
}
export const offered = s => (s.set === 'rematch' ? REMATCH : PRESETS)[s.players.length];
export function activePreset(s) { // gotowy skład, dopóki nikt go nie zmienił
  const key = r => [...r].sort().join();
  return [PRESETS, REMATCH].map(x => x[s.players.length]).find(p => p && key(p.roles) === key(s.roles) && (p.drunkAs || null) === (s.drunkAs || null)) || null;
}
export function applyPreset(s) {
  const p = offered(s); if (!p) return;
  s.roles = [...p.roles]; s.drunkAs = p.drunkAs || null; s.bluffs = [...p.bluffs]; clearAssign(s);
}
export function clearAssign(s) {
  s.bag = []; s.assignAt = 0; s.redHerring = null;
  s.players.forEach(p => { p.token = p.role = p.initialRole = p.perceived = null; });
}
export function assignToken(s, pid, token) {
  const p = player(s, pid), owner = s.players.find(x => x.token === token && x.id !== pid);
  const set = (pl, t) => {
    pl.token = t;
    const drunk = t && s.roles.includes('drunk') && t === s.drunkAs;
    pl.role = pl.initialRole = drunk ? 'drunk' : t;
    pl.perceived = drunk ? t : null;
  };
  if (owner) set(owner, p.token); // zamiana żetonów
  set(p, token);
  if (s.redHerring && player(s, s.redHerring).role && isEvil(player(s, s.redHerring))) s.redHerring = null;
}
export function drawTokens(s, rnd) { // losowanie na iPadzie; rnd(n) zwraca liczbę od 0 do n-1
  const t = bagTokens(s); clearAssign(s);
  for (let i = t.length - 1; i > 0; i--) { const j = rnd(i + 1); [t[i], t[j]] = [t[j], t[i]]; }
  s.players.forEach((p, i) => assignToken(s, p.id, t[i])); s.drawAt = 0;
}
export function assignErrors(s) {
  const e = [], missing = s.players.filter(p => !p.token).length;
  if (missing) e.push(`Miejsca bez żetonów: ${missing}. Wróć do wpisywania.`);
  const a = s.players.map(p => p.token).filter(Boolean).sort().join(), b = bagTokens(s).sort().join();
  if (!missing && a !== b) e.push('Przypisane żetony nie zgadzają się z woreczkiem.');
  if (!missing && s.roles.includes('fortuneteller') && !s.redHerring) e.push('Wybierz fałszywy trop Jasnowidza.');
  return e;
}

// ---------- Stan i zdolności ----------
export const isEvil = p => isEvilRole(p.role);
export const alive = s => s.players.filter(p => p.alive);
export const poisoned = (s, p) => !!s.poison && s.poison.target === p.id;
export const works = (s, p) => p.role !== 'drunk' && !poisoned(s, p);
export const acting = p => p.perceived || p.role; // jak prowadzić gracza w nocy
export const log = (s, text) => s.log.push({ when: whenLabel(s), text });
export function whenLabel(s) {
  if (['night', 'dawn'].includes(s.phase)) return (s.phase === 'dawn' ? 'Świt ' : 'Noc ') + roman(s.night);
  if (['day', 'noms', 'dusk'].includes(s.phase)) return 'Dzień ' + roman(s.day);
  return s.phase === 'end' ? 'Koniec' : 'Przygotowanie';
}
export function roman(n) {
  let r = ''; for (const [v, t] of [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (n >= v) { r += t; n -= v; } return r || '0';
}

function setRole(s, p, role) {
  p.role = role; p.perceived = null;
  if (s.poison && s.poison.by === p.id && role !== 'poisoner') s.poison = null;
}
export const minionsAlive = s => s.players.filter(p => p.alive && typeOf(p.role) === 'minion');
export function scarletHeir(s, aliveBefore) {
  return aliveBefore >= 5 ? s.players.find(p => p.alive && p.role === 'scarletwoman' && works(s, p)) : undefined;
}

// Śmierć ze wszystkimi skutkami. source: demon | execution | slayer | manual
export function die(s, pid, source, heirId = null) {
  const p = player(s, pid); if (!p || !p.alive) return false;
  const before = alive(s).length, role = p.role, wasWorking = works(s, p);
  p.alive = false; p.deadVote = true;
  const atNight = s.phase === 'night' || s.phase === 'dawn';
  p.died = { source, phase: s.phase, night: s.night, day: s.day, role };
  if (!atNight) p.publicAlive = false;
  log(s, `${nameOf(s, pid)} ginie (${{ demon: 'atak Demona', execution: 'egzekucja', slayer: 'Pogromca', manual: 'wpis Kronikarza' }[source]}).`);
  if (role === 'imp') {
    const lady = scarletHeir(s, before);
    const chosen = source === 'demon' ? minionsAlive(s).find(m => m.id === heirId) : null;
    const heir = lady || chosen;
    if (heir) {
      log(s, `${nameOf(s, heir.id)} (${ROLES[heir.role].pl}) zostaje Czartem.`);
      setRole(s, heir, 'imp'); s.notify.push(heir.id);
    }
  }
  if (s.poison && s.poison.by === pid) s.poison = null;
  if (s.master && s.master.by === pid) s.master = null;
  if (source === 'execution' && role === 'saint' && wasWorking) s.pendingWin = { team: 'evil', reason: 'Święty zginął w wyniku egzekucji.' };
  else checkWin(s);
  return true;
}
export function checkWin(s) {
  if (s.winner) return;
  
  const a = alive(s), demon = a.some(p => p.role === 'imp');
  if (!demon) s.pendingWin = { team: 'good', reason: 'Demon nie żyje i nikt nie przejął jego roli.' };
  else if (a.length <= 2) s.pendingWin = { team: 'evil', reason: 'Przy życiu zostały dwie osoby, w tym Demon.' };
  else s.pendingWin = null;
}

// ---------- Noc ----------
export const FIRST_NIGHT = ['minioninfo', 'demoninfo', 'poisoner', 'spy', 'washerwoman', 'librarian', 'investigator', 'chef', 'empath', 'fortuneteller', 'butler'];
export const OTHER_NIGHT = ['poisoner', 'monk', 'spy', 'notify', 'imp', 'notify2', 'ravenkeeper', 'undertaker', 'empath', 'fortuneteller', 'butler'];

export function startNight(s) {
  s.night++; s.phase = 'night'; s.done = []; s.draft = {};
  s.poison = null; s.protect = null; s.master = null; s.execution = null;
}
function stepFor(s, key) {
  if (s.done.includes(key)) return null;
  if (key === 'minioninfo' || key === 'demoninfo') return s.players.length >= 7 ? { key } : null;
  if (key === 'notify' || key === 'notify2') { const id = s.notify.find(x => player(s, x).alive); return id ? { key, pid: id } : null; }
  const p = s.players.find(x => acting(x) === key && (key === 'ravenkeeper'
    ? !x.alive && x.died && x.died.phase === 'night' && x.died.night === s.night : x.alive));
  if (!p) return null;
  if (key === 'undertaker' && !s.lastExec) return null;
  return { key, pid: p.id };
}
export const nightOrder = s => s.night === 1 ? FIRST_NIGHT : OTHER_NIGHT;
export function currentStep(s) {
  // Kolejka tylko do przodu: po ukończonym kroku nie wracamy do wcześniejszych.
  const order = nightOrder(s), last = Math.max(-1, ...s.done.map(k => order.indexOf(k)));
  for (let i = last + 1; i < order.length; i++) { const st = stepFor(s, order[i]); if (st) return st; }
  return null;
}
export const upcoming = s => {
  const order = nightOrder(s), last = Math.max(-1, ...s.done.map(k => order.indexOf(k)));
  return order.slice(last + 1).map(k => stepFor(s, k)).filter(Boolean);
};

export function finishStep(s, note) {
  const st = currentStep(s); if (!st) return;
  if (note) log(s, note);
  if (st.key.startsWith('notify')) s.notify = s.notify.filter(x => x !== st.pid);
  s.done.push(st.key); s.draft = {};
}

// Podgląd ataku. Nie zmienia stanu.
export function attackPreview(s, impId, targetId) {
  const imp = player(s, impId), t = player(s, targetId);
  if (!t.alive) return { dies: false, why: 'Cel już nie żyje.' };
  if (!works(s, imp)) return { dies: false, why: 'Czart jest zatruty, atak nie działa.' };
  const shield = shielded(s, t);
  if (shield) return { dies: false, why: shield };
  if (t.role === 'mayor' && works(s, t)) return { dies: true, mayor: true, why: 'Burmistrz: możesz wskazać inną ofiarę.' };
  return { dies: true, self: t.id === imp.id, why: t.id === imp.id ? 'Czart zabija siebie.' : 'Atak się udaje.' };
}
export function shielded(s, t) {
  if (s.protect && s.protect.target === t.id) {
    const m = player(s, s.protect.by);
    if (m.alive && works(s, m)) return 'Mnich chroni ten cel.';
  }
  if (t.role === 'soldier' && works(s, t)) return 'Żołnierz jest odporny na Demona.';
  return null;
}
// Kto może przejąć rolę po samobójstwie Czarta
export function heirs(s) {
  const lady = scarletHeir(s, alive(s).length);
  return lady ? { forced: lady.id, options: [lady] } : { forced: null, options: minionsAlive(s) };
}
export function attack(s, impId, targetId, { substitute = null, heir = null } = {}) {
  const pre = attackPreview(s, impId, targetId);
  if (!pre.dies) return false;
  let victim = targetId;
  if (pre.mayor && substitute && substitute !== targetId) {
    const x = player(s, substitute);
    if (!x.alive || shielded(s, x)) return false;
    victim = substitute;
  }
  return die(s, victim, 'demon', heir);
}

// ---------- Informacje ----------
// Dobry Pustelnik i zły Szpieg mogą być potraktowani inaczej, o ile ich zdolność działa (także po śmierci).
const ambiguous = (s, p) => (p.role === 'recluse' || p.role === 'spy') && works(s, p);
function variants(s, fn) {
  const amb = s.players.filter(p => ambiguous(s, p)), out = new Set();
  for (let m = 0; m < 1 << amb.length; m++) {
    const flip = new Set(amb.filter((_, i) => m >> i & 1).map(p => p.id));
    out.add(fn(p => flip.has(p.id) ? !isEvil(p) : isEvil(p)));
  }
  return [...out].sort((a, b) => a - b);
}
const chefCount = (s, ev) => s.players.filter((p, i) => ev(p) && ev(s.players[(i + 1) % s.players.length])).length;
export const chef = s => ({ base: chefCount(s, isEvil), legal: variants(s, ev => chefCount(s, ev)) });

export function livingNeighbours(s, pid) {
  const n = s.players.length, i = s.players.findIndex(p => p.id === pid), find = d => {
    for (let k = 1; k < n; k++) { const p = s.players[(i + d * k + n * k) % n]; if (p.alive) return p; } return null;
  };
  return [find(-1), find(1)].filter(Boolean);
}
export function empath(s, pid) {
  const ns = livingNeighbours(s, pid), f = ev => ns.filter(ev).length;
  return { base: f(isEvil), legal: variants(s, f), neighbours: ns.map(p => p.id) };
}
export function fortune(s, picks) {
  const ps = picks.map(id => player(s, id)), demon = ps.find(p => p.role === 'imp'), red = picks.includes(s.redHerring);
  const base = !!demon || red, recluse = ps.find(p => p.role === 'recluse' && works(s, p));
  const why = demon ? `${nameOf(s, demon.id)} jest Demonem.` : red ? `${nameOf(s, s.redHerring)} to fałszywy trop.`
    : recluse ? `${nameOf(s, recluse.id)} jest Pustelnikiem, możesz pokazać „tak”.` : 'Żadna z tych osób nie jest Demonem.';
  return { base, legal: base ? [true] : recluse ? [false, true] : [false], why };
}
// Jakie postacie wolno pokazać o danym graczu
export function legalRolesFor(s, p, role = p.role) {
  const l = [role];
  if (role === 'recluse' && works(s, p)) l.push(...ofType('minion'), ...ofType('demon'));
  if (role === 'spy' && works(s, p)) l.push(...ofType('townsfolk'), ...ofType('outsider'));
  return l;
}
export const PAIR_TYPE = { washerwoman: 'townsfolk', librarian: 'outsider', investigator: 'minion' };
export function pairLegal(s, key, picks, role) {
  const t = PAIR_TYPE[key];
  if (role === 'none') return key === 'librarian' && !s.players.some(p => typeOf(p.role) === 'outsider' && !(p.role === 'recluse' && works(s, p)));
  if (!role || picks.length !== 2 || typeOf(role) !== t) return false;
  return picks.some(id => legalRolesFor(s, player(s, id)).includes(role));
}
export function hash(str) { let h = 7; for (const c of str) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }
// Propozycja pary. Stała dla danej partii, Kronikarz może ją zmienić.
export const truePair = (s, key, pid, variant) => suggestPair(s, key, pid, { variant, truth: true });
export function suggestPair(s, key, pid, { fake = false, variant = 0, truth = false } = {}) {
  const t = PAIR_TYPE[key], me = player(s, pid), others = s.players.filter(p => p.id !== pid), h = hash(s.id + key + (variant || ''));
  const pick = (arr, k) => arr[(h >>> k) % arr.length];
  if ((works(s, me) || truth) && !fake) {
    const match = others.filter(p => typeOf(p.role) === t);
    if (!match.length) {
      if (key === 'librarian') return { picks: [], role: 'none' };
      const spy = others.find(p => key === 'washerwoman' && p.role === 'spy') || others.find(p => key === 'investigator' && p.role === 'recluse');
      if (!spy) return { picks: [], role: null };
      return { picks: [spy.id, pick(others.filter(p => p !== spy), 2).id], role: ofType(t)[0] };
    }
    const real = pick(match, 0), decoy = pick(others.filter(p => p !== real), 3);
    return { picks: [real.id, decoy.id].sort((a, b) => seatNo(s, a) - seatNo(s, b)), role: real.role };
  }
  // Zdolność nie działa: dwie dobre osoby i postać, której nie ma w grze
  const good = others.filter(p => !isEvil(p)), a = pick(good, 1), b = pick(good.filter(p => p !== a), 4);
  const absent = ofType(t).filter(r => !s.roles.includes(r) && r !== me.token && r !== 'baron'), real = absent.length ? absent : ofType(t).filter(r => r !== a.role && r !== b.role);
  return { picks: [a.id, b.id].sort((x, y) => seatNo(s, x) - seatNo(s, y)), role: real[h % real.length] };
}

// ---------- Świt i dzień ----------
export const nightDeaths = s => s.players.filter(p => !p.alive && p.publicAlive);
export function startDay(s) {
  s.players.forEach(p => { p.publicAlive = p.alive; });
  s.day = s.night; s.phase = 'day'; s.lastExec = null; s.noms = []; s.execution = null; s.draft = {}; s.protect = null;
}
export const threshold = s => Math.ceil(alive(s).length / 2);
export const canNominate = (s, p) => p.alive && !s.noms.some(n => n.by === p.id);
export const canBeNominated = (s, p) => !s.noms.some(n => n.target === p.id);
export function voteOrder(s, targetId) {
  const i = s.players.findIndex(p => p.id === targetId), n = s.players.length;
  return Array.from({ length: n }, (_, k) => s.players[(i + 1 + k) % n]);
}
export const canVote = p => p.alive || p.deadVote;

// Sprawdza Dziewicę: 'no' | 'yes' | 'ask' (Szpieg)
export function virginCheck(s, byId, targetId) {
  const v = player(s, targetId), by = player(s, byId);
  if (v.role !== 'virgin' || s.virginUsed || !v.alive || !works(s, v)) return 'no';
  if (typeOf(by.role) === 'townsfolk') return 'yes';
  return by.role === 'spy' && works(s, by) ? 'ask' : 'no';
}
export function nominate(s, byId, targetId, virginTriggers) {
  const nom = { by: byId, target: targetId, votes: null, count: 0, threshold: threshold(s), status: 'open' };
  s.noms.push(nom);
  log(s, `${nameOf(s, byId)} nominuje: ${nameOf(s, targetId)}.`);
  if (player(s, targetId).role === 'virgin') s.virginUsed = true;
  if (virginTriggers) { nom.status = 'virgin'; execute(s, byId); }
  s.draft = {};
}
export const openNom = s => s.noms.find(n => n.status === 'open');
export function countVotes(s, voterIds) {
  const nom = openNom(s); if (!nom) return;
  const valid = voterIds.filter(id => canVote(player(s, id)));
  nom.votes = valid; nom.count = valid.length; nom.threshold = threshold(s); nom.status = 'counted';
  nom.dead = valid.filter(id => !player(s, id).alive);
  nom.dead.forEach(id => { player(s, id).deadVote = false; });
  log(s, `Głosy na ${nameOf(s, nom.target)}: ${nom.count} (próg ${nom.threshold}). ${valid.map(id => nameOf(s, id)).join(', ')}`);
  s.draft = {};
}
export function standing(s) {
  const c = s.noms.filter(n => n.status === 'counted' && n.count >= n.threshold);
  const top = Math.max(0, ...c.map(n => n.count)), at = c.filter(n => n.count === top);
  return { top, leader: at.length === 1 ? at[0].target : null, tie: at.length > 1, need: Math.max(threshold(s), top + 1) };
}
export function butlerWarning(s, voters) {
  if (!s.master) return null;
  const b = player(s, s.master.by);
  if (!b.alive || b.role !== 'butler' || !works(s, b) || !voters.includes(b.id) || voters.includes(s.master.target)) return null;
  return `${nameOf(s, b.id)} to Lokaj, a jego pan (${nameOf(s, s.master.target)}) nie głosuje.`;
}
export function execute(s, pid) {
  const p = player(s, pid), role = p.role, died = p.alive;
  s.execution = { pid, died };
  if (died) { die(s, pid, 'execution'); s.lastExec = { pid, role }; }
  else log(s, `Egzekucja zmarłej osoby: ${nameOf(s, pid)}. Nikt nowy nie ginie.`);
}
// Zamyka dzień. pid = stracona osoba albo null.
export function endDay(s, pid) {
  if (pid && !s.execution) execute(s, pid);
  if (!s.execution) {
    log(s, 'Dzień bez egzekucji.');
    const a = alive(s), m = a.find(p => p.role === 'mayor' && works(s, p));
    if (!s.pendingWin && a.length === 3 && m) s.pendingWin = { team: 'good', reason: 'Burmistrz żyje, zostały 3 osoby i nie było egzekucji.' };
  }
}
export function slayerCheck(s, byId, targetId) {
  const by = player(s, byId), t = player(s, targetId);
  if (by.role !== 'slayer' || !by.alive || !works(s, by) || s.slayerUsed.includes(byId) || !t.alive) return 'no';
  if (t.role === 'imp') return 'yes';
  return t.role === 'recluse' && works(s, t) ? 'ask' : 'no';
}
export function slay(s, byId, targetId, hit) {
  log(s, `${nameOf(s, byId)} używa zdolności Pogromcy: ${nameOf(s, targetId)}. ${hit ? 'Trafienie.' : 'Nic się nie dzieje.'}`);
  if (acting(player(s, byId)) === 'slayer' && !s.slayerUsed.includes(byId)) s.slayerUsed.push(byId);
  if (hit) die(s, targetId, 'slayer');
}

// ---------- Korekty ----------
export function correctRole(s, pid, role) {
  const p = player(s, pid);
  log(s, `Korekta: ${nameOf(s, pid)} to teraz ${ROLES[role].pl}.`);
  setRole(s, p, role);
  if (role === 'drunk') p.perceived = p.token && typeOf(p.token) === 'townsfolk' ? p.token : null;
  checkWin(s);
}
export function revive(s, pid) {
  const p = player(s, pid); p.alive = p.publicAlive = true; p.died = null; p.deadVote = true;
  if (s.lastExec && s.lastExec.pid === pid) s.lastExec = null;
  log(s, `Korekta: ${nameOf(s, pid)} żyje.`); s.pendingWin = null; checkWin(s);
}
export function markers(s, p) {
  const m = [];
  if (p.perceived) m.push('Pijak');
  if (poisoned(s, p)) m.push('Zatruty');
  if (s.protect && s.protect.target === p.id) m.push('Chroniony');
  if (s.redHerring === p.id) m.push('Fałszywy trop');
  if (s.master && s.master.target === p.id) m.push('Pan Lokaja');
  if (p.role === 'virgin' && s.virginUsed || s.slayerUsed.includes(p.id)) m.push('Zużyta zdolność');
  return m;
}

// ---------- Dane dla ekranów graczy. Wyłącznie dozwolone pola. ----------
export function publicView(s) {
  return {
    title: s.day && ['day', 'noms', 'dusk'].includes(s.phase) ? 'Dzień ' + roman(s.day) : 'Rynek',
    players: s.players.map((p, i) => ({ name: p.name || 'Miejsce ' + (i + 1), alive: p.publicAlive, vote: p.publicAlive || p.deadVote })),
    votes: ['day', 'noms', 'dusk'].includes(s.phase) ? s.noms.filter(n => n.status === 'counted').map(n => ({ name: nameOf(s, n.target), count: n.count, threshold: n.threshold })) : [],
  };
}
export function spyView(s) {
  return { players: s.players.map((p, i) => ({ name: p.name || 'Miejsce ' + (i + 1), role: p.role, seenAs: p.perceived, alive: p.alive, marks: markers(s, p) })) };
}
// Zatruty Szpieg: dwie dobre osoby zamienione miejscami w Księdze, bez śladu po jego zatruciu. Stan gry się nie zmienia.
export function spySwap(s, spyId) {
  const good = s.players.filter(p => p.id !== spyId && !isEvil(p)), h = hash(s.id + 'spy');
  const a = good[h % good.length], rest = good.filter(p => p !== a);
  return [a.id, rest[(h >>> 4) % rest.length].id];
}
export function spyFake(s, spyId) {
  const v = spyView(s), at = id => v.players[seatNo(s, id) - 1], [a, b] = spySwap(s, spyId).map(at);
  for (const k of ['role', 'seenAs', 'marks']) [a[k], b[k]] = [b[k], a[k]];
  const me = at(spyId);
  if (me.marks.includes('Zatruty')) { me.marks = me.marks.filter(m => m !== 'Zatruty'); a.marks = [...a.marks, 'Zatruty']; }
  return v;
}
