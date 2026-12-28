# Portfolio Szymona Harciarka

Portfolio działa jak pulpit Linuksa w przeglądarce. Te same pliki można otworzyć ikoną na pulpicie, znaleźć w eksploratorze lub odczytać poleceniem `cat`. Plan kolejnych czterech etapów jest w [PLAN.md](PLAN.md).

## Od czego zacząć

Otwórz katalog repozytorium w VS Code i wyświetl `index.html` przez podgląd HTTP. Strona korzysta z HTML, CSS i zwykłego JavaScriptu. Na GitHub Pages publikowany jest katalog główny z `index.html` i `.nojekyll`. Adresy zasobów są względne, żeby strona działała również pod ścieżką projektu.

| Miejsce | Co tam znajdziesz |
| --- | --- |
| [index.html](index.html) | Pulpit, pasek zadań, szablon kontrolek i sekcje poszczególnych okien. |
| [js/core/](js/core/) | `windows.js` zarządza oknami i paskiem zadań. `desktop-grid.js` rozmieszcza skróty. `filesystem.js` pobiera listy katalogów i treść plików. `ui.js` zawiera wspólne ikony i funkcje interfejsu. |
| [js/apps/](js/apps/) | Zachowanie konkretnych aplikacji. Eksplorator otwiera też dokument „O mnie”, Projekty formatują Markdown, a terminal interpretuje wpisane polecenia. |
| [assets/](assets/) | Układ w `css/style.css`, tapety i palety motywów w `css/themes.css`, symbole w `icons.svg`. Obrazy są pogrupowane w `wallpapers/`. |
| [system/home/guest/Desktop/](system/home/guest/Desktop/) | Treści pulpitu, w tym pliki umiejętności, katalog `experience/` na Markdown i skróty `.desktop`. |
| [data/](data/) | Generowany indeks `tree.json` oraz edytowana ręcznie lista opisów projektów i ich aliasów w `filesystem.json`. |

## Jak plik trafia na pulpit

1. Dodaj plik do `system/home/guest/Desktop/`. Dokument dodany do `Desktop/experience/` pojawi się wewnątrz tego folderu. Pliki `.gitkeep` pozwalają zachować puste katalogi w Git i są pomijane przez indeks.
2. Po dodaniu, przeniesieniu, usunięciu lub zmianie nazwy pliku uruchom w katalogu repozytorium `node scripts/index-system.mjs`. Podczas pracy nad wieloma plikami możesz użyć `node scripts/index-system.mjs --watch`. Sama zmiana tekstu istniejącego dokumentu nie wymaga przebudowy indeksu.
3. Dołącz do tego samego commita pliki i zmieniony `data/tree.json`. Po odświeżeniu eksplorator oraz terminal widzą identyczny katalog.

Po kliknięciu ikony eksplorator odczytuje wpis z indeksu. Dla katalogu pokazuje listę dzieci, dla pliku tekstowego pobiera zawartość z `system/`, a dla skrótu szuka okna wskazanego przez `URL=#...`. Zębatka `settings` otwiera wybór motywu. Jego zapisem i zmianą pozy Capri zarządza `js/apps/settings.js`. Trzy gotowe sylwetki leżą w `assets/wallpapers/cyberpunk/poses/`.

Opisy aplikacji Projekty leżą w [system/home/guest/projects/](system/home/guest/projects/). Aby dodać projekt do tej aplikacji, wpisz jego nazwę wyświetlaną i źródłowy plik Markdown w `data/filesystem.json`, a następnie odśwież indeks.
