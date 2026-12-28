# Plan rozwoju pulpitu

Punktem wyjścia są działające okna, terminal, eksplorator i zębatka `settings`. Kolejne etapy można odbierać osobno. GitHub Pages publikuje statyczne zasoby, więc stan pulpitu obsługuje przeglądarka, a wysyłkę formularza obsłuży Formspree. [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) · [Formspree dla formularzy HTML](https://formspree.io/html/)

## 1. Ustawienia motywów

- [x] Podłączyć skrót `settings` do okna ze wspólnymi kontrolkami minimalizacji, maksymalizacji i zamykania.
- [x] Dodać gotowe motywy Kali, Matrix, Amber i Cyberpunk. Każdy zestaw określa tapetę oraz kolory okien, paska, zaznaczeń i terminala. Cyberpunk zmienia pozę Capri przy kolejnych aktywacjach.
- [x] Zapamiętać wybrany motyw lokalnie. Domyślny motyw to Kali. Hannah Montana jest tymczasowo dostępna w ustawieniach do oceny wizualnej.

**Odbiór.** Zmień motyw przy otwartym terminalu, sprawdź czytelność historii, odśwież stronę i wróć do Kali z poziomu ustawień.

## 2. Formularz kontaktowy

- [ ] Dodać okno Kontakt z adresem do odpowiedzi, wiadomością, przyciskiem wysyłki i alternatywnym linkiem e-mail. Do uruchomienia potrzebne będą docelowy adres odbiorcy oraz identyfikator formularza w Formspree.
- [ ] Wysłać formularz z przeglądarki do publicznego adresu formularza metodą POST. Konfigurację odbiorcy i zabezpieczenia antyspamowe utrzymywać po stronie usługi.
- [ ] Sprawdzać wymagane pola, format e-mail i długość wiadomości. W trakcie wysyłki zablokować ponowne kliknięcie. Wyświetlić wynik w oknie i zachować wpisaną treść po błędzie sieci lub odrzuceniu przez usługę.

**Odbiór.** Wiadomość próbna z opublikowanej strony trafia do wskazanej skrzynki. Sukces pojawia się po potwierdzeniu przyjęcia przez usługę. Użytkownik może poprawić formularz lub ponowić nieudaną wysyłkę.

## 3. Easter eggi, zasilanie i użytkownicy

- [ ] Najpierw przygotować stany wirtualnego pulpitu: wyłączony, wybór profilu i aktywna sesja. Dodać wyłączenie, ponowne włączenie i wylogowanie. Po wylogowaniu wraca ekran wyboru użytkownika.
- [ ] Dodać inne fikcyjne profile obok `guest`. Pokazywać aktywną nazwę w terminalu i menu oraz rozdzielić historię sesji i ustawienia poszczególnych profili. Wszystkie publikowane treści pozostają publiczne.
- [ ] Przygotować demonstracyjne zapełnienie drzewa folderów. Eksplorator i terminal powinny widzieć tę samą, ograniczoną liczbę tymczasowych wpisów. W wirtualnym `/var/log/` pokazać kolejność zdarzeń.
- [ ] Easter egg „forkbomb” przedstawić jako sekwencję gotowych komunikatów i przejście do ekranu wyłączenia. Ponowne włączenie przywraca zwykły pulpit. Efekt działa wyłącznie w interfejsie, ze stałym limitem wpisów i czasu animacji.
- [ ] Dodać sposób odkrycia ukrytego motywu Hannah Montana i powrotu do standardowego wyglądu.

**Odbiór.** Przejdź kolejno przez zmianę użytkownika, wirtualne zapełnienie katalogów, logi, symulowane wyłączenie i ponowne włączenie. Po powrocie prawdziwe pliki portfolio są dostępne, a kolejne uruchomienie efektu nie powiela poprzednich wpisów.

## 4. Testy bezpieczeństwa i odbiór wydania

- [ ] Sprawdzić defensywnie renderowanie treści. Tekst przypominający znaczniki HTML w pliku, poleceniu lub logu ma pozostać tekstem. Linki w opisach projektów powinny korzystać z obsługiwanych schematów HTTP i HTTPS.
- [ ] Przejrzeć publiczne zasoby pod kątem sekretów i prywatnych danych. Sprawdzić, czy wysyłka formularza trafia do skonfigurowanej usługi, a treść wiadomości omija lokalną historię, logi i pamięć ustawień.
- [ ] Sprawdzić działanie po zablokowaniu pamięci przeglądarki i przy niepoprawnych zapisanych preferencjach. Potwierdzić limity symulacji oraz możliwość powrotu do pulpitu.
- [ ] Na ścieżce projektu GitHub Pages sprawdzić ładowanie ikon, tapet, indeksu i plików. Na telefonie i z klawiaturą przejść od otwarcia portfolio do przeczytania projektu i kontaktu.

**Odbiór.** Przy każdym scenariuszu zapisać wynik, przeglądarkę i ewentualny błąd. Po poprawce powtórzyć dany scenariusz na wersji przeznaczonej do publikacji.
