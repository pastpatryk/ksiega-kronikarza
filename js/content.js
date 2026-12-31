// Wygenerowane z PRD przez tools/content.mjs
export default {
 "roles": {
  "washerwoman": {
   "id": "washerwoman",
   "pl": "Praczka",
   "en": "Washerwoman",
   "type": "townsfolk",
   "text": "Pierwszej nocy Kronikarz wskazuje dwóch graczy i pokazuje ci żeton Mieszczanina. Przykład • Jedno z nich jest Mnichem. Nie wiesz, czy to Ania, czy Bartek.",
   "guide": "Noc I. Przygotuj parę różnych osób i konkretną postać Mieszczanina pasującą do jednej z nich. Pokaż obu graczy oraz nazwę postaci bez wskazywania, do kogo należy. Szpieg może liczyć się jako Mieszczanin."
  },
  "librarian": {
   "id": "librarian",
   "pl": "Bibliotekarka",
   "en": "Librarian",
   "type": "townsfolk",
   "text": "Pierwszej nocy Kronikarz wskazuje dwóch graczy i pokazuje ci żeton Odmieńca. Przykład • Jedno z nich jest Pijakiem. Nie wiesz, czy to Ania, czy Bartek. Jeśli zamiast tego widzisz zero, w grze nie ma Odmieńców.",
   "guide": "Analogicznie z Odmieńcem. Gdy brak Odmieńców, pokaż 0, bez pary. Pijak jest Odmieńcem mimo żetonu. Uwzględnij decyzje o Szpiegu i Pustelniku."
  },
  "investigator": {
   "id": "investigator",
   "pl": "Detektyw",
   "en": "Investigator",
   "type": "townsfolk",
   "text": "Pierwszej nocy Kronikarz wskazuje dwóch graczy i pokazuje ci żeton Sługi. Przykład • Jedno z nich jest Trucicielem. Nie wiesz, czy to Ania, czy Bartek.",
   "guide": "Analogicznie ze Sługą. Pustelnik może liczyć się jako konkretny Sługa. Pijak z tym żetonem może dostać parę i nazwę, które nie odpowiadają składowi."
  },
  "chef": {
   "id": "chef",
   "pl": "Kucharz",
   "en": "Chef",
   "type": "townsfolk",
   "text": "Pierwszej nocy dowiadujesz się, ile par złych graczy siedzi obok siebie. Trzech złych z rzędu to dwie pary.",
   "guide": "Noc I. Policz krawędzie kręgu łączące dwóch złych, w tym ostatnie miejsce z pierwszym, każdą raz. Trzy osoby z rzędu to dwie pary. Pokaż liczbę, bez nazw. Rozstrzygaj możliwe wyjątki dla danej pary."
  },
  "empath": {
   "id": "empath",
   "pl": "Empatka",
   "en": "Empath",
   "type": "townsfolk",
   "text": "Każdej nocy poznajesz liczbę złych graczy wśród twoich sąsiadów (0, 1 lub 2). Liczą się najbliższe żywe osoby po twojej lewej i prawej stronie.",
   "guide": "Co noc po ataku znajdź pierwszą żywą osobę z lewej i prawej, pomijając zmarłych. Wynik 0–2. Zgon tej nocy ma znaczenie, choć grupa jeszcze o nim nie wie."
  },
  "fortuneteller": {
   "id": "fortuneteller",
   "pl": "Jasnowidz",
   "en": "Fortune Teller",
   "type": "townsfolk",
   "text": "Każdej nocy wybierz dwóch graczy. Kronikarz pokaże, czy któryś z nich jest Demonem. Przy jednym z dobrych graczy też zawsze dostajesz „tak”. Nie wiesz, przy którym.",
   "guide": "Ustal jednego dobrego gracza jako stały fałszywy trop, także samego Jasnowidza. Każdej nocy dwie różne osoby, wolno wybrać siebie i zmarłych. „Tak” za Demona, także zmarłego, albo fałszywy trop. Pustelnik może zostać uznany za Demona. Nie ujawniaj źródła odpowiedzi."
  },
  "undertaker": {
   "id": "undertaker",
   "pl": "Grabarz",
   "en": "Undertaker",
   "type": "townsfolk",
   "text": "Każdej nocy* poznajesz postać gracza, który zginął w wyniku egzekucji poprzedniego dnia. Jeśli nikt tak nie zginął, Kronikarz cię nie budzi.",
   "guide": "Tylko po dniu, w którym ktoś faktycznie zginął przez egzekucję. Pokaż postać z chwili śmierci, także Pijaka zamiast jego żetonu, z możliwymi wyjątkami Szpiega i Pustelnika. Sam zgon dzienny nie wystarcza."
  },
  "monk": {
   "id": "monk",
   "pl": "Mnich",
   "en": "Monk",
   "type": "townsfolk",
   "text": "Każdej nocy* wybierz innego gracza. Tej nocy chronisz go przed atakiem Demona.",
   "guide": "Od nocy II wybiera inną osobę. Ochrona tylko przed Demonem do świtu. Brak ponownego ataku po trafieniu chronionego. Nie ujawniaj przyczyny."
  },
  "ravenkeeper": {
   "id": "ravenkeeper",
   "pl": "Krukarz",
   "en": "Ravenkeeper",
   "type": "townsfolk",
   "text": "Jeśli zginiesz w nocy, Kronikarz cię obudzi. Wybierz dowolnego gracza, żywego lub martwego, a poznasz jego postać.",
   "guide": "Wyjątek po śmierci nocnej. Obudź po zgonie, pozwól wybrać dowolnego gracza, pokaż postać. Nie budź po egzekucji. Zatrucie może zafałszować odpowiedź."
  },
  "virgin": {
   "id": "virgin",
   "pl": "Dziewica",
   "en": "Virgin",
   "type": "townsfolk",
   "text": "Jeśli jako pierwszy nominuje cię Mieszczanin, to on zostaje natychmiast stracony bez głosowania. Po pierwszej nominacji tracisz zdolność, niezależnie od wyniku.",
   "guide": "Pierwsza nominacja w grze zużywa szansę nawet przy zatruciu lub nieodpowiednim nominującym. Jeśli działa i nominuje Mieszczanin, natychmiastowa egzekucja nominującego bez głosowania, koniec dnia. Szpieg może się liczyć, Pijak nie."
  },
  "slayer": {
   "id": "slayer",
   "pl": "Pogromca",
   "en": "Slayer",
   "type": "townsfolk",
   "text": "Raz na grę, w ciągu dnia, możesz ogłosić przy wszystkich, że używasz zdolności Pogromcy, i wskazać gracza. Jeśli jest Demonem, natychmiast ginie.",
   "guide": "Odróżnij publiczne użycie zdolności od podejrzenia. Każdy może blefować. Aktywnego Pogromcę rozlicz raz, także przy pudle lub zatruciu. Trafiony żywy Demon ginie, możliwy wyjątek Pustelnika. To nie egzekucja. Przy braku skutku nie zdradzaj dlaczego."
  },
  "soldier": {
   "id": "soldier",
   "pl": "Żołnierz",
   "en": "Soldier",
   "type": "townsfolk",
   "text": "Demon nie może cię zabić. Nadal możesz zginąć w wyniku egzekucji.",
   "guide": "Bez pobudki. Gdy zdolność działa, atak Czarta nie zabija. Egzekucja nadal możliwa. Zatrucie odbiera ochronę."
  },
  "mayor": {
   "id": "mayor",
   "pl": "Burmistrz",
   "en": "Mayor",
   "type": "townsfolk",
   "text": "Jeśli dzień kończy się bez egzekucji i żyją tylko 3 osoby, w tym ty, wygrywa dobro. Jeśli masz zginąć w nocy, Kronikarz może zdecydować, że zginie ktoś inny.",
   "guide": "Przy zagrożeniu śmiercią nocą zapytaj Kronikarza o zastępstwo. Sprawdź ochronę nowej ofiary, nie twórz pętli. Osobno sprawdź warunek zwycięstwa (3 żywych, dzień bez egzekucji)."
  },
  "butler": {
   "id": "butler",
   "pl": "Lokaj",
   "en": "Butler",
   "type": "outsider",
   "text": "Każdej nocy wybierz innego gracza na swojego pana. Nazajutrz możesz głosować za egzekucją tylko wtedy, gdy twój pan też głosuje za nią.",
   "guide": "Co noc wybiera inną osobę, może tę samą co wcześniej. Ograniczenie dotyczy tego samego głosowania następnego dnia. Nie sygnalizuj grupie błędu Lokaja."
  },
  "drunk": {
   "id": "drunk",
   "pl": "Pijak",
   "en": "Drunk",
   "type": "outsider",
   "text": "Zamiast żetonu Pijaka dostajesz żeton Mieszczanina i myślisz, że nim jesteś. Nie masz jego zdolności. Kronikarz udaje, że działa, i może podawać fałszywe informacje.",
   "guide": "Nie wie, że nim jest. Budź i prowadź według żetonu, symuluj informację lub wybór, bez działania pozornej zdolności. Nie nadawaj prawdziwej ochrony, zabójstwa ani efektu Dziewicy. Nie pokazuj tajnego oznaczenia Pijak tej osobie."
  },
  "recluse": {
   "id": "recluse",
   "pl": "Pustelnik",
   "en": "Recluse",
   "type": "outsider",
   "text": "Grasz po stronie dobra. Nawet po śmierci Kronikarz może cię potraktować jak złego gracza, Sługę lub Demona. Twoja drużyna się nie zmienia.",
   "guide": "Faktycznie dobry Odmieniec. Może liczyć się jako zły, konkretny Sługa lub Demon, także po śmierci. Może zginąć od Pogromcy bez końca gry. Nie uzyskuje cudzych zdolności."
  },
  "saint": {
   "id": "saint",
   "pl": "Święty",
   "en": "Saint",
   "type": "outsider",
   "text": "Jeśli zginiesz w wyniku egzekucji, twoja drużyna natychmiast przegrywa. Śmierć w nocy nie ma takiego skutku.",
   "guide": "Sprawdź aktywność w chwili śmierci przez egzekucję. Sama nominacja, śmierć w nocy lub zatrucie wykluczają ten warunek porażki."
  },
  "poisoner": {
   "id": "poisoner",
   "pl": "Truciciel",
   "en": "Poisoner",
   "type": "minion",
   "text": "Każdej nocy wybierz gracza. Do końca następnego dnia jest zatruty. Jego zdolność nie działa, a informacje od Kronikarza mogą być fałszywe.",
   "guide": "Co noc wybiera jednego gracza. Utrzymuj cel, czas i źródło. Osoba zatruta nadal może wykonywać pozorne czynności i otrzymywać informacje. Jednorazowe użycie w zatruciu przepada. Po śmierci lub zmianie postaci Truciciela usuń jego trwający efekt."
  },
  "spy": {
   "id": "spy",
   "pl": "Szpieg",
   "en": "Spy",
   "type": "minion",
   "text": "Każdej nocy w Księdze Kronikarza widzisz postacie i znaczniki graczy. Nawet po śmierci Kronikarz może cię uznać za dobrego gracza, Mieszczanina lub Odmieńca.",
   "guide": "Co noc pokaż kontrolowany widok Księgi. Może zostać potraktowany jako dobry, konkretny Mieszczanin lub Odmieniec, także po śmierci. Nie daje mu to cudzej zdolności. Rozstrzygaj oddzielnie przy każdej interakcji."
  },
  "scarletwoman": {
   "id": "scarletwoman",
   "pl": "Szkarłatna Dama",
   "en": "Scarlet Woman",
   "type": "minion",
   "text": "Gdy Demon ginie, a tuż przed śmiercią żyło co najmniej pięciu graczy (wliczając Demona), stajesz się Czartem i przejmujesz jego zdolność.",
   "guide": "Próg licz przed śmiercią Demona. Jeśli działa i żyje, przemiana jest obowiązkowa. Uwzględnij porę powiadomienia i pierwszeństwo przed innymi Sługami."
  },
  "baron": {
   "id": "baron",
   "pl": "Baron",
   "en": "Baron",
   "type": "minion",
   "text": "Podczas przygotowania gry Kronikarz zastępuje dwóch Mieszczan dwoma dodatkowymi Odmieńcami.",
   "guide": "Modyfikuje prawdziwy skład wyłącznie podczas przygotowania. Nie budź z powodu zdolności. Nie cofaj zamiany w czasie gry."
  },
  "imp": {
   "id": "imp",
   "pl": "Czart",
   "en": "Imp",
   "type": "demon",
   "text": "Każdej nocy* wybierz gracza, którego chcesz zabić. Możesz wskazać siebie. Jeśli zabijesz siebie, jeden z żyjących Sług zostaje nowym Czartem.",
   "guide": "Pierwszej nocy nie zabija. Później wolno wskazać siebie, inną osobę lub zmarłego. Przy braku skutku nie ponawiaj ataku. Sam wybór siebie nie powoduje sukcesji, dopóki rzeczywiście nie zginie od własnej działającej zdolności."
  }
 },
 "intro": [
  "O świcie na wskazówce zegara na wieży odnaleziono ciało miejskiego Kronikarza. Po tarczy spływa krew.",
  "Tym Kronikarzem byłem ja.",
  "Na szczęście moja śmierć nie zwalnia mnie z obowiązku prowadzenia kroniki. A mam przeczucie, że w najbliższych dniach będzie o czym pisać.",
  "Za chwilę każdy wylosuje żeton. Niebiescy, spróbujcie odkryć, kto jest Demonem, i go zabić. Demonem w tej grze jest Czart. Czerwoni, chrońcie Demona, aż zostanie przy życiu z jedną osobą. Wszyscy możecie blefować. Nawet jeśli zginiecie, dalej gracie i wygrywacie ze swoją drużyną.",
  "Sprawdźcie po cichu, kim jesteście. Wystarczy przeczytać opis swojej postaci. Nie pokazujcie nikomu żetonu. Zbiorę je za chwilę obrazkiem w dół.",
  "W nocy zamknijcie oczy. Jeśli dwa razy dotknę cię w ramię, otwórz oczy. Jeśli masz kogoś wybrać, pokaż palcem. Kiedy zasłonię oczy, zamknij swoje. Rano będzie czas na rozmowy. Głosowanie pokażę wam później. O wszystko możecie mnie zapytać na osobności"
 ],
 "noms": [
  "Nominacja to propozycja egzekucji. Tylko żywi mogą nominować, raz dziennie. Każdą osobę można nominować raz dziennie. Powiedzcie, kogo podejrzewacie i dlaczego. Potem dam tej osobie chwilę na obronę. Jeśli chcecie jej egzekucji, trzymajcie rękę w górze, kiedy będę was mijał.",
  "Żywi mogą głosować za każdym razem. Zmarli mają jeden głos do końca gry. Dziś żyje… [podaj liczbę graczy], więc potrzeba co najmniej… [podaj próg] głosów. Wyrok zapadnie na koniec dnia, jeśli jedna osoba osiągnie próg i zdobędzie więcej głosów niż każda inna. Kto chce kogoś nominować?"
 ]
};
