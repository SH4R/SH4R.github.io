# NET / karta dyżurnego · wydanie 6

W eksporcie zastąpiono adresy zewnętrzne i część adresów firmowych zakresami dokumentacyjnymi. Ten sam zamiennik oznacza ten sam adres we wszystkich załącznikach.

- 192.0.2.0/24 obejmuje m.in. urządzenia administracji i magazyn kopii 192.0.2.8.
- 10.7.44.0/24 należy do zarządu. Stanowisko w pokoju 913 na dziewiątym piętrze wychodzi do bramy VPN przez NAT 198.51.100.77. Adres NAT może obsługiwać wielu pracowników.
- 10.8.0.0/24 to pula adresów tuneli. Pole peer oznacza adres sprzed zestawienia tunelu, ip to adres przydzielony do czasu rozłączenia. Szukaj go po stronie serwera i firewalla. Konsole zarządu mają rezerwacje adresów tuneli, dlatego wyjątek może wejść w życie jeszcze przed połączeniem.
- 10.7.2.0/24 obejmuje serwery plików i archiwum. Zapora rejestruje również przepływy między strefami.
- 203.0.113.0/24 reprezentuje publiczne adresy spoza organizacji. Lista zaakceptowanych prób znajduje się w zgłoszeniach sieciowych.

Przepływ może kończyć się znacznie później niż logowanie. Czas na zaporze oznacza zakończenie przepływu. bytes_out liczy bajty od src do dst. Jednostka MiB to 1 048 576 bajtów. Sam licznik nie określa zawartości transmisji.
