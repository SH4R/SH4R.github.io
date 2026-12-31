## Windows
Podstawy administracji systemem Windows, konfiguracja TCP/IP oraz diagnostyka DNS i DHCP. Gdy stacja ma adres z zakresu 169.254.0.0/16, sprawdzam, czy otrzymała dzierżawę DHCP.

### Active Directory · wiedza teoretyczna
Rozumiem rolę domeny, jednostek organizacyjnych (OU) i grup zabezpieczeń. Potrafię wyjaśnić, dlaczego poprawne uwierzytelnienie w domenie nie gwarantuje dostępu do folderu. O tym decydują uprawnienia sprawdzane podczas autoryzacji.

### PowerShell
Filtruję obiekty przez `Where-Object`, sortuję je przez `Sort-Object` i wybieram właściwości za pomocą `Select-Object`. Do przeszukiwania tekstu używam `Select-String`.

Pięć procesów z największym zestawem roboczym pamięci, z rozmiarem w bajtach

```
Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 5 ProcessName, WorkingSet64
```
