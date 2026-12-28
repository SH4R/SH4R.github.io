# ACHERON SYSTEMS · IR-17

**Raport zamknięcia incydentu 0xDEAD**  
17 XI 2026 · rewizja 3 · 22:24 UTC · CLOSED  
Klasyfikacja P1 / utrata poufności · INTERNAL RESTRICTED  
Autor i zatwierdzający — Victor Hale, Security Director (VH-01)

## 1. Streszczenie dla zarządu

Podczas wieczornej zmiany odnotowano transfer 842 MiB danych do odbiorcy spoza organizacji. Zestawienie rejestru sesji z licznikiem ruchu przypisuje operację administratorowi sh4r. W chwili zamknięcia nie odnotowano kolejnego transferu na ten adres.

## 2. Zakres badania

Przeglądem objęto konto SH-17, przypisany mu laptop A17, serwer srv-archive-01 oraz ruch wychodzący przez fw-edge-01. Okno analizy obejmuje 21:40–22:10 UTC. Za urządzenie źródłowe przyjęto stanowisko wskazane w karcie wyposażenia pracownika. Identyfikację oparto na ewidencji z godziny 08:00.

## 3. Chronologia

- 21:41:02 i 21:41:05 — odrzucenie dwóch prób uwierzytelnienia.
- 21:41:09 — poprawne uwierzytelnienie konta sh4r na serwerze archiwum.
- 21:42:11 — otwarcie sesji uprzywilejowanej.
- 21:46:08 — zakończenie transmisji do 203.0.113.81 przez TCP/443.
- 21:52:54 — zamknięcie sesji SSH.
- 22:10:00 — zawieszenie konta w katalogu tożsamości.

## 4. Ustalenia techniczne

Serwer zarejestrował użycie poprawnego hasła. Uprawnienia konta pozwalały na odczyt zbiorów objętych incydentem. W wyciągu zapory widnieje 882 900 992 bajtów ruchu wychodzącego. Adres odbiorcy nie występuje w rejestrze magazynów kopii zapasowych.

Laptop A17 zabezpieczono w depozycie. W ostatnim dostępnym zestawieniu EDR dla tego urządzenia nie stwierdzono aktywnych zagrożeń. Odstąpiono od dodatkowego obrazu dysku na podstawie wyniku kontroli.

## 5. Przyczyna i wpływ

Zdarzenie zakwalifikowano jako świadome nadużycie uprawnień przez pracownika. Zakres ujawnienia oszacowano na podstawie wolumenu transmisji. Treści strumienia TLS nie odtworzono. Nie ustalono liczby osób, których dane mogły opuścić organizację.

## 6. Reakcja i odtworzenie

Wstrzymano dostęp właściciela konta. O 22:15 przywrócono usługę audytu. Niedostępność archiwum od 21:51 obsługuje zespół ciągłości działania w osobnym zgłoszeniu BC-31. Zdarzenie to uznano za niezależną awarię. Zalecono przegląd dostępu administratorów do eksportów.

## 7. Decyzja

Przyjmuję, że pracownik sh4r osobiście dokonał eksportu z laptopa A17. Nie stwierdzono ingerencji osób trzecich. Sprawę przekazano do działu kadr. Dalsza analiza techniczna nie jest wymagana.

## 8. Wykaz załączników

- A · wyciąg uwierzytelniania AR01, identyfikator procesu 18421 oraz sesja sudo.
- B · zestawienie przepływu wychodzącego, adres odbiorcy i liczniki.

Historia wersji pozostaje w systemie obiegu dokumentów. Wydruk kontrolowany, egzemplarz 02.  
VH-01 · podpis w rejestrze DMS · 22:24:00 UTC
