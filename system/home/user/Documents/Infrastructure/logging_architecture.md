# LOG-04 / Pochodzenie zapisów

Zegary zsynchronizowano z ntp-01. Wszystkie eksporty obejmują 17 XI 2026 UTC. To wyciągi według zakresu sprawy, więc brak rekordu poza zakresem nie rozstrzyga o aktywności.

- access.log jest eksportem CSV z acs-sector-07. Rejestruje czytnik i identyfikator karty. Wyjście z budynku i wylogowanie to osobne zdarzenia.
- vpn.log zawiera po jednym obiekcie JSON na zdarzenie bramy. Numer tunelu jest lokalny. Certyfikat i karta są opisane tym samym identyfikatorem pracownika w rejestrze IAM.
- auth.log zawiera wpisy SSH, PAM i IAM. Zestawiaj PID z nazwą hosta i czasem. sudo otwiera kontekst użytkownika uprzywilejowanego.
- syslog obejmuje zarządzanie konfiguracją, stan usług i zgłoszenia agenta ochrony stacji. Domyślna polityka serwera archiwum wymaga klucza. Wyjątki czasowe zapisuje configd.
- firewall.log zawiera rekordy przepływów, a revisions.csv pochodzi z systemu obiegu dokumentów. Filtruj po numerze sprawy.

## Awaria lokalnego audytu

log-mirror-01 w DC-02 odbiera strumienie z bramy pośredniczącej, sejfu poświadczeń, systemu zmian, serwera plików, konsoli, monitora usług, proxy i agenta EDR. Zatrzymanie auditd na AR01 powoduje lukę na tym serwerze. Pozostałe źródła wysyłają własne zdarzenia niezależnie od niego. Nazwa „lustro” pochodzi sprzed rozbudowy.

W odizolowanej kopii MINI SIEM pokazuje źródło i numer wiersza. Dla SSH pola user i src pochodzą z treści komunikatu, a dla PAM pole actor oznacza inicjatora zmiany kontekstu. Normalizacja nie uzupełnia brakujących danych. Zachowaj oryginalny wpis do weryfikacji.
