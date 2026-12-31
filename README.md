# Księga Kronikarza

Prywatny pomocnik prowadzącego Trouble Brewing na iPada, 5-15 graczy. Nieoficjalny projekt fanowski. Nie losuje i nie przydziela ról. Imiona i przebieg gry zostają na urządzeniu.

## Przed imprezą
1. Otwórz stronę w Safari na iPadzie.
2. Udostępnij → „Do ekranu początkowego”. Uruchom Księgę z nowej ikony, jeszcze z internetem.
3. Poczekaj na „✓ Gotowe do gry bez internetu”.
4. Włącz tryb samolotowy, zamknij aplikację, otwórz ją z ikony i przejdź krótką próbę.
5. Naładuj iPada. Zmniejsz jasność i wyłącz powiadomienia.

## Na miejscu
1. Wpisz imiona zgodnie z ruchem wskazówek zegara i wybierz skład.
2. Włóż do woreczka dokładnie te żetony, które pokazuje lista.
3. Przeczytaj tekst, rozdaj żetony z woreczka, zbierz je i wpisz.
4. Dalej prowadzi Cię prawy panel. „Zasłoń” ukrywa wszystko. Zasłonę otwiera przytrzymanie przycisku.

## Gdy coś pójdzie nie tak
- Pomyłka: „Cofnij” cofa ostatnią czynność ze wszystkimi skutkami, można wielokrotnie.
- Inna decyzja: „Gracze” → osoba → korekta śmierci, głosu, zatrucia, postaci lub imienia.
- Aplikacja się zamknęła: otwórz ją z ikony. Partia czeka pod zasłoną.
- Nie usuwaj danych Safari ani ikony w trakcie gry, bo to może skasować partię.

## Decyzje Kronikarza
Informacje przy Pijaku i zatruciu, traktowanie Szpiega i Pustelnika, zastępstwo Burmistrza, następca Czarta i zakończenie gry. Aplikacja tylko podpowiada.

## Po imprezie
Ekran końca gry → „Usuń zakończoną partię”.

## Ograniczenia
Nie otwieraj Księgi w dwóch kartach naraz. Zasłona chroni przed przypadkowym podejrzeniem, nie szyfruje danych.

## Testy
`npm test`, a próba w przeglądarce: `python3 -m http.server 8765`, potem `node tests/e2e.mjs <ścieżka playwright> <katalog zrzutów> partia` (oraz `uklad`).

## Główne założenie: asystent

Kronikarz ma móc poprowadzić całą grę bez czytania almanachu. Każda kolejka w nocy odpowiada więc na te same pytania: co robi postać, kto decyduje, co zrobić krok po kroku, co dokładnie pokazać, dlaczego właśnie to i co zmienia zatrucie lub Pijak (z konkretną alternatywą). Propozycję zawsze można zmienić. Teksty i propozycje są w `js/coach.js`, a testy w `tests/coach.test.js` pilnują, żeby żadna kolejka nie miała luk.
