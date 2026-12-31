// Asystent Kronikarza: dla każdego kroku mówi, co robi postać, kto decyduje, co zrobić, co pokazać i dlaczego.
// Czyste funkcje, zwykły tekst (widok sam go zabezpiecza).
import * as R from './rules.js';

const pl = r => R.ROLES[r].pl;
const PAIRS = Object.keys(R.PAIR_TYPE);
const at = (s, id) => `${R.nameOf(s, id)} (${R.seatNo(s, id)})`;
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' i ' + a.at(-1);
const pickBy = (arr, h) => arr[h % arr.length];
export const answerLabel = a => a === true ? 'TAK' : a === false ? 'NIE' : a === 'none' ? '0' : typeof a === 'number' ? String(a) : a ? pl(a) : '';

const EXCEPTION = { recluse: 'Pustelnik może liczyć się jako zły', spy: 'Szpieg może liczyć się jako dobry' };
function exceptions(s) {
  return s.players.filter(p => EXCEPTION[p.role] && R.works(s, p)).map(p => `${EXCEPTION[p.role]} (${R.nameOf(s, p.id)})`).join(', ');
}

// Fałszywa postać dla Grabarza i Krukarza: dobry wygląda na Sługę, zły na dobrego.
export function falseRole(s, real) {
  if (!R.isEvilRole(real)) return ['poisoner', 'scarletwoman', 'spy', 'baron'].find(r => !s.roles.includes(r));
  return s.bluffs[0] || R.suggestBluffs(s)[0] || 'butler';
}

// Odpowiedź kroku informacyjnego: prawdziwa i ta na wypadek zatrucia lub Pijaka, obie z uzasadnieniem.
export function reading(s, st, picks) {
  const me = R.player(s, st.pid), works = R.works(s, me);
  let r = null;
  if (st.key === 'chef') {
    const n = s.players.length, c = R.chef(s);
    const pairs = s.players.map((p, i) => [p, s.players[(i + 1) % n]]).filter(([a, b]) => R.isEvil(a) && R.isEvil(b));
    r = { ...c, truth: c.base, fact: `Par złych sąsiadów: ${c.base}.`,
      truthWhy: pairs.length ? `Obok siebie siedzą źli: ${pairs.map(([a, b]) => `${R.nameOf(s, a.id)} i ${R.nameOf(s, b.id)}`).join('; ')}.` : 'Nigdzie w kręgu dwie złe osoby nie siedzą obok siebie.',
      fake: c.base ? 0 : 1, fakeWhy: c.base ? 'Zero ukrywa złych, którzy siedzą obok siebie, i brzmi zupełnie zwyczajnie.' : 'Jedynka sugeruje parę złych, której nie ma, i brzmi wiarygodnie. Większa liczba wzbudziłaby podejrzenia.' };
  } else if (st.key === 'empath') {
    const e = R.empath(s, st.pid), evil = e.neighbours.filter(id => R.isEvil(R.player(s, id)));
    r = { ...e, truth: e.base, fact: `Żywi sąsiedzi: ${list(e.neighbours.map(id => R.nameOf(s, id)))}. Złych: ${e.base}.`,
      truthWhy: evil.length ? `Zło: ${list(evil.map(id => R.nameOf(s, id)))}. Zmarłych pomijamy, liczy się najbliższa żywa osoba z każdej strony.` : 'Obie najbliższe żywe osoby są dobre. Zmarłych pomijamy.',
      fake: e.base ? 0 : 1, fakeWhy: e.base ? 'Zero odsuwa podejrzenia od złych sąsiadów.' : 'Jedynka rzuca podejrzenie na dobrych sąsiadów, ale nie mówi, na którego.' };
  } else if (st.key === 'fortuneteller') {
    if (picks.length < 2) return null;
    const f = R.fortune(s, picks), demon = picks.some(id => R.player(s, id).role === 'imp');
    r = { ...f, truth: f.base, fact: f.why, truthWhy: f.base ? (demon ? 'Demon jest wśród wskazanych, nawet jeśli już nie żyje.' : 'Fałszywy trop zawsze daje „tak”. To celowa pułapka zapisana w zasadach.') : 'Nie ma tu ani Demona, ani fałszywego tropu.' };
    if (f.base) Object.assign(r, { fake: false, fakeWhy: demon ? '„Nie” chroni Demona i kieruje podejrzenia gdzie indziej.' : '„Nie” zmienia odpowiedź, którą ta osoba dostałaby przy działającej zdolności.' });
    else if (me.role === 'drunk') { // stały udawany trop, inaczej Pijak słyszałby „tak” co noc
      const good = s.players.filter(p => !R.isEvil(p) && p.id !== me.id), trop = pickBy(good, R.hash(s.id + 'trop'));
      const yes = picks.includes(trop.id);
      Object.assign(r, { fake: yes, fakeWhy: yes ? `Udajemy, że stały fałszywy trop to ${R.nameOf(s, trop.id)}. Dzięki temu odpowiedzi z różnych nocy do siebie pasują.` : 'To prawda, i dobrze. Gdyby Pijak słyszał „tak” co noc, szybko odkryłby, że zdolność nie działa.' });
    } else Object.assign(r, { fake: true, fakeWhy: '„Tak” rzuca podejrzenie na dwie osoby, które nie są Demonem.' });
  } else if (st.key === 'undertaker' || st.key === 'ravenkeeper') {
    const id = st.key === 'undertaker' ? s.lastExec.pid : picks[0]; if (!id) return null;
    const p = R.player(s, id), real = st.key === 'undertaker' ? s.lastExec.role : p.role, fake = falseRole(s, real);
    r = { base: real, truth: real, legal: R.legalRolesFor(s, p, real), fact: `${R.nameOf(s, id)}: ${pl(real)}.`,
      truthWhy: real === 'drunk' ? `Pokazujesz prawdziwą postać, czyli Pijaka, a nie żeton (${p.token ? pl(p.token) : 'Mieszczanin'}).` : st.key === 'undertaker' ? 'To postać, którą ta osoba miała w chwili egzekucji.' : 'To prawdziwa postać wskazanej osoby, żywej lub martwej.',
      fake, fakeWhy: R.isEvilRole(real) ? 'Zła osoba wygląda wtedy na dobrą. Tej postaci nie ma w grze, więc nikt nie zaprzeczy.' : 'Dobra osoba wygląda wtedy na Sługę. Tej postaci nie ma w grze.' };
  }
  if (!r) return null;
  const extra = r.legal.filter(x => x !== r.truth), ex = extra.length ? exceptions(s) : '';
  r.legalNote = works && ex ? `Zasady pozwalają też na inną odpowiedź${extra.length < 4 ? ` (${extra.map(answerLabel).join(', ')})` : ''}: ${ex}. Prawda jest najprostsza na pierwszy raz.` : '';
  r.works = works; r.answer = works ? r.truth : r.fake;
  return r;
}

// Kogo zabić zamiast Burmistrza. null = ginie Burmistrz.
export function suggestSubstitute(s, targetId) {
  const spent = ['washerwoman', 'librarian', 'investigator', 'chef', 'drunk', 'butler', 'recluse', 'saint'];
  const p = s.players.filter(x => x.alive && x.id !== targetId && !R.isEvil(x) && !R.shielded(s, x))
    .map(x => [spent.includes(x.role) ? spent.indexOf(x.role) : x.role === 'virgin' && s.virginUsed || s.slayerUsed.includes(x.id) ? 3 : 99, x]).sort((a, b) => a[0] - b[0])[0];
  return p && p[0] < 99
    ? { id: p[1].id, why: `Burmistrz przeżywa i liczy się w finale, a ${R.nameOf(s, p[1].id)} (${pl(p[1].role)}) nie dostaje już nowych informacji, więc strata jest mała.` }
    : { id: null, why: 'Każda inna dobra osoba ma jeszcze zdolność, która przyda się grupie. Najprościej, gdy ginie Burmistrz.' };
}
const HEIR = { baron: 'jego zdolność zadziałała już przed grą, więc zło nic nie traci', scarletwoman: 'nie może teraz przejąć roli Demona własną zdolnością, więc zło niewiele traci', spy: 'przestanie widzieć Księgę, ale zna już postacie wszystkich', poisoner: 'to jedyna możliwość, choć zło traci zatrucia' };
export function suggestHeir(s) {
  const { forced, options } = R.heirs(s);
  if (forced) return { id: forced, why: 'Szkarłatna Dama ma pierwszeństwo, gdy żyje co najmniej 5 osób.' };
  const p = Object.keys(HEIR).map(r => options.find(x => x.role === r)).find(Boolean);
  return p ? { id: p.id, why: `${pl(p.role)}: ${HEIR[p.role]}.` } : { id: null, why: '' };
}
export function suggestRedHerring(s) {
  const order = ['saint', 'butler', 'recluse', 'drunk', 'soldier', 'monk', 'mayor', 'ravenkeeper', 'chef', 'washerwoman', 'librarian', 'investigator', 'undertaker', 'empath', 'slayer', 'virgin', 'fortuneteller'];
  const p = order.map(r => s.players.find(x => x.role === r)).find(Boolean); if (!p) return null;
  return { id: p.id, why: `${R.nameOf(s, p.id)} (${pl(p.role)}): tę postać trudno szybko potwierdzić, więc „tak” Jasnowidza będzie wyglądać groźnie. Trop zostaje ten sam do końca gry.` };
}

const BLUFF = {
  washerwoman: 'jedna informacja z nocy I, łatwo ją zmyślić', librarian: 'jedna informacja z nocy I', investigator: 'pozwala rzucić podejrzenie na dwie osoby',
  chef: 'wystarczy wymyślić jedną liczbę', empath: 'trzeba co noc zmyślać liczbę', fortuneteller: 'trzeba co noc zmyślać odpowiedź', undertaker: 'pozwala kłamać o straconych',
  monk: 'tłumaczy noc, w której nikt nie zginął', soldier: 'tłumaczy, czemu Demon nie atakuje tej osoby', ravenkeeper: 'nic nie trzeba zmyślać przed śmiercią',
  virgin: 'zniechęca do nominacji, ale łatwo to sprawdzić', slayer: 'może spudłować i dalej udawać', mayor: 'tłumaczy, czemu ta osoba chce dożyć końca',
  butler: 'mało kto się tym interesuje', drunk: 'trudny blef, nikt nie wie, że jest Pijakiem', recluse: 'tłumaczy, czemu inni widzą w tej osobie zło', saint: 'zniechęca do egzekucji',
};

const CARD = 'Naciśnij „Pokaż graczowi” i obróć iPada. Po odczytaniu dotknij karty, a włączy się zasłona.';
const SLEEP = 'Daj znak, żeby ta osoba zamknęła oczy.';
const WHAT = {
  poisoner: 'Co noc zatruwa jedną osobę do końca następnego dnia. Zdolność tej osoby wtedy nie działa.',
  monk: 'Od nocy II co noc chroni inną osobę przed atakiem Demona.',
  butler: 'Co noc wybiera pana. Jutro może głosować tylko wtedy, gdy głosuje też pan.',
  imp: 'Od nocy II co noc zabija jedną osobę. Może zabić siebie, a wtedy żywy Sługa zostaje Czartem.',
  spy: 'Co noc ogląda Księgę: postacie i znaczniki wszystkich.',
  washerwoman: 'W nocy I dowiaduje się, że jedna z dwóch osób jest konkretnym Mieszczaninem.',
  librarian: 'W nocy I dowiaduje się, że jedna z dwóch osób jest konkretnym Odmieńcem, albo że Odmieńców nie ma.',
  investigator: 'W nocy I dowiaduje się, że jedna z dwóch osób jest konkretnym Sługą.',
  chef: 'W nocy I poznaje liczbę par złych osób, które siedzą obok siebie.',
  empath: 'Co noc poznaje liczbę złych wśród dwóch najbliższych żywych sąsiadów.',
  fortuneteller: 'Co noc wskazuje dwie osoby i dowiaduje się, czy jest wśród nich Demon.',
  undertaker: 'Poznaje postać osoby straconej w ciągu dnia.',
  ravenkeeper: 'Ginie tej nocy, więc raz budzi się i poznaje postać jednej osoby.',
};
const RULES = 'Nikt. Wynik zależy od układu gry, a ja go liczę.';
const YOU = 'Ty. Zdolność nie działa, więc możesz pokazać fałsz albo prawdę.';

// { what, decides, steps, show, why, altTitle, alt }
export function coach(s, st, d = {}) {
  const picks = d.picks || [], minions = s.players.filter(p => R.typeOf(p.role) === 'minion'), imp = s.players.find(p => p.role === 'imp' && p.alive) || s.players.find(p => p.role === 'imp');
  if (st.key === 'minioninfo') return {
    what: `${minions.length > 1 ? 'Słudzy dowiadują' : 'Sługa dowiaduje'} się, kto jest Demonem. To element zasad, a nie zdolność.`, decides: 'Nikt. Zawsze pokazujesz prawdę.',
    steps: [`Obudź: ${list(minions.map(p => at(s, p.id)))}.`, ...(minions.length > 1 ? ['Poczekaj, aż na siebie spojrzą.'] : []), CARD, `Wskaż palcem Demona: ${at(s, imp.id)}.`, 'Daj znak, żeby zamknęli oczy.'],
    show: `Karta „To jest Demon”, potem wskaż: ${at(s, imp.id)}`, why: 'Zło jest w mniejszości, więc od początku zna swoich. Nie zdradzaj, jakie postacie mają inni Słudzy.',
    altTitle: 'Czy zatrucie coś zmienia?', alt: 'Nie. Truciciel działa dopiero później, a przedstawienie się zła nie jest zdolnością.',
  };
  if (st.key === 'demoninfo') return {
    what: 'Demon poznaje Sługi i trzy dobre postacie, których nie ma w grze. Może je bezpiecznie udawać.', decides: 'Ty wybierasz blefy. Sługi pokazujesz zgodnie z prawdą.',
    steps: [`Obudź: ${at(s, imp.id)}.`, 'Naciśnij „Pokaż graczowi” i obróć iPada.', `Wskaż palcem: ${list(minions.map(p => at(s, p.id)))}.`, 'Dotknij karty. Zobaczy trzy blefy.', 'Dotknij jeszcze raz, a włączy się zasłona. ' + SLEEP],
    show: `Blefy: ${s.bluffs.map(pl).join(', ')}`, why: s.bluffs.map(b => `${pl(b)}: ${BLUFF[b]}`).join('. ') + '.',
    altTitle: 'Czy zatrucie coś zmienia?', alt: 'Nie. Blefy zawsze są prawdziwe: tych postaci naprawdę nie ma w grze.',
  };
  const p = R.player(s, st.pid), ok = R.works(s, p), who = at(s, st.pid), name = id => R.nameOf(s, id), wake = `Obudź: ${who}.`;
  if (st.key.startsWith('notify')) return {
    what: 'Ta osoba przejęła rolę Demona i musi się o tym dowiedzieć.', decides: 'Nikt. Przemiana już nastąpiła.', steps: [wake, CARD, SLEEP], show: 'Nowa postać: Czart',
    why: st.key === 'notify2' ? 'Poprzedni Czart zabił siebie przed chwilą. Atak tej nocy już się odbył, więc nowy Czart zabija dopiero od następnej.' : 'Przemiana nastąpiła w dzień. Za chwilę obudzisz tę osobę jeszcze raz, już jako Czarta, żeby wybrała ofiarę.',
    altTitle: 'Czy zatrucie coś zmienia?', alt: 'Nie. Nową postać zawsze pokazujesz zgodnie z prawdą.',
  };
  const c = { what: WHAT[st.key] };
  if (['poisoner', 'monk', 'butler'].includes(st.key)) {
    const t = picks[0], x = t && R.player(s, t);
    c.decides = 'Gracz. Ty tylko zapisujesz wybór.';
    c.steps = [wake, { poisoner: 'Niech wskaże palcem jedną osobę. Może wskazać każdego.', monk: 'Niech wskaże palcem jedną osobę, ale nie siebie.', butler: 'Niech wskaże palcem swojego pana, ale nie siebie.' }[st.key], 'Zaznacz tę osobę poniżej, kiwnij głową i zatwierdź.', SLEEP];
    c.show = 'Niczego. Kiwnij głową na znak, że rozumiesz wybór.';
    c.why = 'Gracz nie dowiaduje się, czy zdolność zadziałała.';
    if (x) c.why = {
      poisoner: () => `Od teraz zatrucie: ${name(t)} (${pl(x.role)}). Będę to uwzględniać do końca jutrzejszego dnia i podpowiem fałszywą odpowiedź.`,
      monk: () => ok ? `Jeśli Czart zaatakuje tej nocy: ${name(t)}, nikt nie zginie.` : `Ochrona nie zadziała. Jeśli Czart zaatakuje: ${name(t)}, ta osoba zginie.`,
      butler: () => ok ? `Jutro, gdy Lokaj podniesie rękę, a ${name(t)} nie, pokażę ci ostrzeżenie.` : 'Zdolność nie działa, więc jutro głos tej osoby liczy się normalnie.',
    }[st.key]();
    c.alt = { poisoner: 'Nic. Truciciel działa pierwszy, więc nikt nie zdąży go zatruć przed wyborem.', monk: `Zrób dokładnie to samo i zapisz wybór. ${t ? `Różnica: atak na tę osobę (${name(t)}) by ją zabił.` : 'Różnica: ochrona by nie zadziałała.'} Nie zdradzaj tego graczowi.`, butler: 'Zrób dokładnie to samo. Różnica: jutro wolno głosować także bez pana. Nie mów o tym.' }[st.key];
  } else if (st.key === 'imp') {
    c.decides = 'Gracz wybiera ofiarę. Ty decydujesz tylko w wyjątkach: przy Burmistrzu i przy wyborze nowego Czarta.';
    c.steps = [wake, 'Niech wskaże palcem jedną osobę. Może wskazać siebie albo kogoś zmarłego.', 'Zaznacz tę osobę poniżej i sprawdź skutek.', 'Kiwnij głową, zatwierdź i uśpij. Nie mów, czy atak się udał.'];
    c.show = 'Niczego. Zgon ogłosisz dopiero o świcie.';
    c.why = 'Jeśli nikt nie ginie, Czart nie wybiera ponownie. Nie zdradzaj przyczyny, nawet jemu.';
    c.alt = 'Zatruty Czart wybiera normalnie, ale nikt nie ginie. Rano powiedz tylko: „Tej nocy nikt nie zginął”.';
  } else if (st.key === 'spy') {
    c.decides = ok ? 'Nikt. Szpieg widzi prawdę.' : YOU;
    c.steps = [wake, ok ? 'Naciśnij „Pokaż Księgę” i obróć iPada.' : 'Naciśnij „Pokaż zmienioną Księgę” i obróć iPada.', 'Daj około pół minuty. Potem naciśnij „Zasłoń”.', SLEEP];
    const [a, b] = R.spySwap(s, st.pid).map(id => R.player(s, id)), swap = `${name(a.id)} jako ${pl(b.role)}, a ${name(b.id)} jako ${pl(a.role)}`;
    c.show = ok ? 'Prawdziwa Księga' : `Zmieniona Księga: ${swap}. Bez informacji, że Szpieg jest zatruty.`;
    c.why = ok ? 'Szpieg wie wszystko, dlatego zło jest silniejsze. Zobaczy tylko krąg, bez moich podpowiedzi i historii.' : 'Zamiana dwóch dobrych osób jest wiarygodna i może zmylić zło. Prawdziwy krąg pokazałby Szpiegowi, że jest zatruty.';
    c.alt = `Pokaż zmienioną Księgę: ${swap}.`;
  } else if (PAIRS.includes(st.key)) {
    const T = { washerwoman: 'Mieszczanin', librarian: 'Odmieniec', investigator: 'Sługa' }[st.key], role = d.answer, fake = R.suggestPair(s, st.key, st.pid, { fake: true });
    c.decides = ok ? 'Ty wybierasz osoby i postać, ale informacja musi być prawdziwa. Propozycja jest gotowa.' : YOU;
    c.steps = role === 'none' ? [wake, CARD, SLEEP] : [wake, CARD, `Wskaż palcem obie osoby${picks.length === 2 ? ': ' + list(picks.map(id => at(s, id))) : ''}. Nie zdradzaj, o którą chodzi.`, SLEEP];
    c.show = role === 'none' ? '0, czyli brak Odmieńców' : role && picks.length === 2 ? `${pl(role)}: ${list(picks.map(id => at(s, id)))}` : 'Wybierz postać i dwie osoby';
    const hit = role && role !== 'none' ? picks.filter(id => R.player(s, id).role === role) : [], other = picks.filter(id => !hit.includes(id));
    if (role === 'none') c.why = ok ? 'W grze nie ma żadnego Odmieńca.' : 'Fałszywe zero sugeruje, że nikt nie jest Odmieńcem.';
    else if (role && picks.length === 2) {
      if (hit.length) c.why = `${name(hit[0])} to naprawdę ${pl(role)}. ${name(other[0])} (${pl(R.player(s, other[0]).role)}) jest dla zmyłki.${ok ? '' : ' To prawda, choć zdolność nie działa.'}`;
      else if (ok) { const odd = picks.find(id => R.legalRolesFor(s, R.player(s, id)).includes(role)); c.why = odd ? `${name(odd)} to ${pl(R.player(s, odd).role)}. Ta postać może liczyć się jako ${T}, więc to dozwolone.` : 'Żadna z tych osób nie pasuje do tej postaci. Zmień wybór.'; }
      else c.why = `Obie osoby są kimś innym: ${picks.map(id => `${name(id)} to ${pl(R.player(s, id).role)}`).join(', ')}. ${s.roles.includes(role) ? 'Pokazana postać jest w grze, ale to nie one.' : 'Pokazanej postaci nie ma w grze, więc nikt nie zaprzeczy.'}`;
    } else c.why = 'Potrzebna jest postać i dokładnie dwie osoby.';
    c.alt = `Na przykład ${pl(fake.role)}: ${list(fake.picks.map(id => at(s, id)))}. Żadna z tych osób nią nie jest.`;
  } else {
    const r = reading(s, st, picks), a = r && (d.answer ?? r.answer), choose = st.key === 'fortuneteller' || st.key === 'ravenkeeper';
    c.decides = (choose ? `Gracz wskazuje ${st.key === 'fortuneteller' ? 'dwie osoby' : 'jedną osobę'}. ` : '') + (ok ? choose ? 'Odpowiedź wynika z zasad.' : RULES : YOU);
    c.steps = [wake, ...(choose ? [st.key === 'fortuneteller' ? 'Niech wskaże palcem dwie różne osoby. Może wskazać siebie i zmarłych.' : 'Niech wskaże palcem dowolną osobę, także zmarłą.', 'Zaznacz wybór poniżej.'] : []), CARD, SLEEP];
    c.show = r ? answerLabel(a) : 'Odpowiedź pojawi się po zaznaczeniu wyboru gracza.';
    c.why = !r ? 'Najpierw potrzebuję wyboru gracza.' : a === r.truth && (ok || r.truth !== r.fake) ? r.truthWhy + (ok ? '' : ' To prawda, choć zdolność nie działa.') : a === r.fake ? r.fakeWhy : r.legal.includes(a) ? 'To dozwolony wyjątek.' : 'To twój wybór, inny niż propozycja.';
    c.fact = r ? r.fact : ''; c.legalNote = r ? r.legalNote : '';
    c.alt = r ? `Zamiast „${answerLabel(r.truth)}” pokaż „${answerLabel(r.fake)}”. ${r.fakeWhy}` : 'Odpowiedź mogłaby być fałszywa. Konkretną podam po zaznaczeniu wyboru.';
  }
  c.altTitle = ok ? 'A gdyby ta osoba była zatruta lub była Pijakiem?' : p.role === 'drunk' ? 'Co zmienia to, że ta osoba jest Pijakiem?' : 'Co zmienia zatrucie?';
  if (st.key === 'imp' || st.key === 'poisoner' || st.key === 'spy') c.altTitle = ok ? 'A gdyby ta osoba była zatruta?' : c.altTitle;
  if (!ok) c.alt = `${p.role === 'drunk' ? `Pijak myśli, że jego postać to ${pl(st.key)}, i nie może się dowiedzieć, że tak nie jest. Zachowuj się tak samo jak zwykle.` : 'Trwa do końca następnego dnia. Ta osoba o tym nie wie, więc zachowuj się tak samo jak zwykle.'} ${
    ['poisoner', 'monk', 'butler', 'imp'].includes(st.key) ? 'Wybór przyjmij, ale nie będzie miał skutku.' : 'Informacja może być fałszywa, ale nie musi. Ta na ekranie to moja propozycja.'}`;
  return c;
}

// ---------- Dzień ----------
const dull = (s, p) => p.role === 'drunk' ? 'to Pijak, więc zdolność nie istnieje' : 'ta osoba jest zatruta';
export function slayerWhy(s, byId, targetId) {
  const by = R.player(s, byId), t = R.player(s, targetId), chk = R.slayerCheck(s, byId, targetId);
  if (chk === 'yes') return 'Prawdziwy Pogromca trafił w Demona. Demon ginie od razu. To nie jest egzekucja, więc dzień trwa dalej.';
  if (chk === 'ask') return 'Wskazana osoba to Pustelnik, który może liczyć się jako Demon. Proponuję „Nic się nie dzieje”: gdyby zginęła, a gra trwała dalej, grupa mogłaby uznać, że Demon ma następcę.';
  if (R.acting(by) !== 'slayer') return 'To blef: ta osoba nie jest Pogromcą. Każdemu wolno tak blefować.';
  if (s.slayerUsed.includes(byId)) return 'Ta osoba już wykorzystała swój jedyny strzał.';
  if (!R.works(s, by)) return `Strzał przepada, bo ${dull(s, by)}.`;
  return t.alive ? 'Prawdziwy Pogromca, ale wskazana osoba nie jest Demonem. Strzał jest zużyty.' : 'Wskazana osoba już nie żyje. Strzał jest zużyty.';
}
export function virginWhy(s, byId, targetId) {
  const v = R.player(s, targetId), by = R.player(s, byId);
  if (R.acting(v) !== 'virgin') return '';
  const chk = R.virginCheck(s, byId, targetId);
  if (chk === 'yes') return 'To pierwsza nominacja Dziewicy, a nominuje Mieszczanin. Osoba nominująca ginie od razu i dzień się kończy.';
  if (chk === 'ask') return 'Dziewicę nominuje Szpieg, który może liczyć się jako Mieszczanin. Proponuję „Tak”: grupa uzna, że zginął Mieszczanin, i zaufa fałszywemu tropowi.';
  const why = !v.alive ? 'Dziewica nie żyje' : s.virginUsed && v.role === 'virgin' ? 'to nie jest jej pierwsza nominacja' : !R.works(s, v) ? dull(s, v) : by.role === 'drunk' ? 'nominuje Pijak, a on liczy się jako Odmieniec' : 'osoba nominująca nie jest Mieszczaninem';
  return `Dziewica: nic się nie dzieje, bo ${why}. Nie tłumacz tego graczom, przejdź zwyczajnie do obrony i głosowania.`;
}
export function closeWhy(s, pid) { // skutek zamknięcia dnia
  if (pid) {
    const p = R.player(s, pid);
    if (!p.alive) return 'Ta osoba już nie żyje, więc nikt nowy nie ginie.';
    if (p.role === 'saint') return R.works(s, p) ? 'Uwaga, to Święty. Po tej egzekucji od razu wygrywa zło. Nie ostrzegaj graczy.' : 'To Święty, ale jest zatruty, więc gra toczy się dalej.';
    if (p.role === 'imp') { const h = R.scarletHeir(s, R.alive(s).length); return h ? `To Demon, ale jego rolę przejmie Szkarłatna Dama: ${R.nameOf(s, h.id)}. Gra toczy się dalej. Nie mów, że zginął Demon.` : 'To Demon. Po tej egzekucji wygrywa dobro.'; }
    return R.alive(s).length <= 3 ? 'Po tej egzekucji zostaną dwie żywe osoby, w tym Demon, więc wygra zło.' : 'Demon żyje, więc gra toczy się dalej. Nie zdradzaj, kim była ta osoba.';
  }
  const m = R.alive(s).find(p => p.role === 'mayor');
  if (m && R.alive(s).length === 3) return R.works(s, m) ? 'Żyją trzy osoby, w tym Burmistrz. Bez egzekucji wygrywa dobro.' : 'Burmistrz żyje, ale jest zatruty, więc to jeszcze nie wygrana.';
  return 'Nikt nie ginie. Grabarz nie obudzi się tej nocy.';
}

// Panel „Rozmowy”: wszystko, co Kronikarz powinien mieć pod ręką w dzień.
export function dayBrief(s) {
  const n = R.alive(s).length, name = p => R.nameOf(s, p.id), who = r => s.players.find(p => p.role === r && p.alive), ok = p => R.works(s, p), night = 'Noc ' + R.roman(s.night);
  const mayor = who('mayor'), butler = who('butler'), dead = s.players.filter(p => !p.alive && p.died && p.died.phase === 'night' && p.died.night === s.night);
  const effects = [], day = [], off = p => ok(p) ? '' : ' Dziś nie działa (zatrucie).';
  for (const p of s.players) {
    if (p.alive && R.poisoned(s, p)) effects.push({ role: p.role, text: `${name(p)} (${pl(p.role)}): zatrucie do zmroku. Zdolność nie działa.` });
    if (p.alive && p.perceived) effects.push({ role: 'drunk', text: `${name(p)}: Pijak, myśli, że to ${pl(p.perceived)}.${p.perceived === 'slayer' && !s.slayerUsed.includes(p.id) ? ' Strzał nic nie da.' : p.perceived === 'virgin' ? ' Nominacja nic nie wywoła.' : ''}` });
  }
  const add = (r, t) => { const p = who(r); if (p) day.push({ role: r, text: `${pl(r)}, ${name(p)}. ${t}${off(p)}` }); };
  const slayer = who('slayer'), master = s.master && R.player(s, s.master.target);
  if (!s.virginUsed) add('virgin', 'Jeśli jako pierwszy nominuje ją Mieszczanin, nominujący od razu ginie.');
  if (slayer && !s.slayerUsed.includes(slayer.id)) add('slayer', 'Raz na grę może publicznie wskazać osobę. Demon wtedy ginie.');
  add('saint', 'Egzekucja tej osoby oznacza zwycięstwo zła.');
  if (butler) add('butler', master ? `Może głosować tylko wtedy, gdy głosuje ${name(master)}.` : 'Nie ma dziś wybranego pana.');
  if (mayor && n <= 4) add('mayor', n === 3 ? 'Dzień bez egzekucji oznacza dziś zwycięstwo dobra.' : 'Gdy zostaną 3 osoby, dzień bez egzekucji da zwycięstwo dobru.');
  if (n >= 5) add('scarletwoman', 'Jeśli Demon dziś zginie, a przed jego śmiercią żyje co najmniej 5 osób, przejmie jego rolę.');
  const advice = n <= 3 ? `Finał. Jeśli Demon przeżyje ten dzień, najbliższy atak może zakończyć grę.${mayor && ok(mayor) ? ' Pamiętaj o Burmistrzu.' : ''} Daj graczom więcej czasu i przypomnij zmarłym o ostatnim głosie.`
    : n === 4 ? 'Finał jest blisko. Po błędnej egzekucji nocny atak może zakończyć grę. Daj czas na podsumowanie wszystkich tropów.'
    : s.day === 1 ? 'Pierwszy dzień. Zachęć do rozmów w parach i małych grupach. Zwykle wystarczy od 5 do 10 minut. Potem zawołaj wszystkich na nominacje.'
    : 'Zapytaj, czyje historie się nie zgadzają. Gdy rozmowy przygasną, zwykle po 5 do 10 minutach, zawołaj wszystkich na nominacje.';
  return { advice, deaths: dead.length ? `${dead.length > 1 ? 'Ofiary' : 'Ofiara'}: ${dead.map(name).join(', ')}.` : 'Nikt nie zginął.', night: s.log.filter(l => l.when === night).map(l => l.text), effects, day };
}
