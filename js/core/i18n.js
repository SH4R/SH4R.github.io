"use strict";

const uiLabel = (() => {
  const pairs = `Zamknij akta|Close case
Aplikacje|Applications
Menu aplikacji|Application menu
Pasek zadań|Taskbar
Czas lokalny|Local time
Pulpit portfolio|Portfolio desktop
Pliki na pulpicie|Desktop files
Ustawienia|Settings
Motyw pulpitu|Desktop theme
Zamknij ustawienia|Close settings
Doświadczenie i certyfikaty.txt|Experience and certificates.txt
Umiejętności|Skills
Repozytorium GitHub|GitHub Repository
O mnie|About me
O mnie.txt|About me.txt
Zamknij okno O mnie|Close About me
Kontakt|Contact
Zamknij kontakt|Close contact
Nowa wiadomość|New message
Blokada ekranu zachowuje szkic. Na wspólnym urządzeniu wyczyść formularz lub wyloguj się po zakończeniu pracy.|Locking the screen keeps your draft. On a shared device, clear the form or log out when you finish.
Skorzystaj z formularza lub napisz bezpośrednio na|Use the form or email me directly at
Imię i nazwisko (opcjonalnie)|Full name (optional)
Adres e-mail|Email address
Firma (opcjonalnie)|Company (optional)
Temat|Subject
Wiadomość|Message
Aby wysłać wiadomość przez Formspree, uruchom weryfikację Cloudflare Turnstile. Cloudflare otrzyma m.in. Twój adres IP i informacje o przeglądarce.|Start Cloudflare Turnstile verification to send a message through Formspree. Cloudflare receives your IP address and browser information, among other data.
Uruchom weryfikację|Start verification
Administratorem danych jest Szymon Harciarek. Przetwarzam dane, żeby odpowiedzieć na wiadomość i chronić formularz przed spamem (art. 6 ust. 1 lit. f RODO).|Szymon Harciarek is the data controller. I process your data to reply to messages and protect the form from spam (Article 6(1)(f) GDPR).
Jak przetwarzam Twoje dane (RODO)|How I process your data (GDPR)
Otwórz politykę prywatności w pliku Markdown|Open the privacy policy in Markdown
Wyczyść|Clear
Wyślij|Send
Wyczyścić formularz?|Clear the form?
Usuniesz treść wszystkich pól. Tej operacji nie można cofnąć.|This will clear all fields. You cannot undo this action.
Anuluj|Cancel
Projekty|Projects
Zamknij okno Projekty|Close projects
← Wstecz|← Back
Eksplorator|File manager
Eksplorator plików|File explorer
Zamknij eksplorator|Close file explorer
Nawigacja po katalogach|Directory navigation
Wstecz|Back
Katalog wyżej|Up one level
Katalog domowy|Home directory
Miejsca|Places
Dom|Home
Pulpit|Desktop
System plików|File system
Zamknij terminal|Close terminal
Wpisz|Type
, aby zobaczyć polecenia.| to see available commands.
Polecenie terminala|Terminal command
Minimalizuj|Minimize
Maksymalizuj|Maximize
Przywróć rozmiar|Restore size
Przeciągnij, aby zmienić rozmiar|Drag to resize
Prywatność|Privacy
Ukryte pliki|Hidden files
Spróbuj ponownie|Try again
Wczytywanie…|Loading…
Ten katalog jest pusty.|This directory is empty.
Ten folder jest pusty.|This folder is empty.
Pobierz plik|Download file
Odczytywanie katalogu…|Reading directory…
Odczytywanie pliku…|Reading file…
Otwórz stronę przez localhost lub GitHub Pages, aby wczytać katalog.|Open the site on localhost or GitHub Pages to load the directory.
Nie udało się odczytać katalogu projektów.|Could not read the projects directory.
Nie udało się odczytać pliku.|Could not read the file.
Podaj adres e-mail do odpowiedzi.|Enter an email address for my reply.
Wpisz temat wiadomości.|Enter a subject.
Wpisz treść wiadomości.|Enter a message.
Sprawdź adres e-mail, np. jan@example.com.|Check your email address, e.g. jan@example.com.
Formularz wyczyszczony.|Form cleared.
Wysyłanie…|Sending…
Weryfikacja nie powiodła się. Sprawdź połączenie i ustawienia blokowania skryptów.|Verification failed. Check your connection and script blocker settings.
Ponów weryfikację|Retry verification
Odświeżanie weryfikacji…|Refreshing verification…
Weryfikacja Cloudflare…|Cloudflare verification…
Sprawdź dane i ponów weryfikację formularza.|Check your details and verify the form again.
Serwer odrzucił zgłoszenie. Ponów weryfikację.|The server rejected the submission. Please verify again.
Formularz jest obecnie niedostępny.|The form is currently unavailable.
Zbyt wiele zgłoszeń. Spróbuj ponownie później.|Too many submissions. Try again later.
Serwer nie potwierdził przyjęcia wiadomości. Spróbuj ponownie później.|The server did not confirm receipt. Try again later.
Wysyłanie wiadomości…|Sending message…
Formspree przyjęło wiadomość. Dziękuję za kontakt!|Formspree received your message. Thank you for getting in touch!
Upłynął czas oczekiwania. Nie udało się potwierdzić przyjęcia wiadomości.|The request timed out. Receipt could not be confirmed.
Nie udało się potwierdzić wysyłki. Sprawdź połączenie z internetem.|Could not confirm submission. Check your internet connection.`.split("\n").map(line=>line.split("|"));
  const en = new Map(pairs);
  const pl = new Map(pairs.map(([a,b])=>[b.trim(),a]));
  const patterns = [
    ["Minimalna liczba znaków to ", "Minimum characters: "],
    ["Limit znaków wynosi ", "Maximum characters: "],
    ["Wyślij za ", "Send in "],
    ["Liczba pól do poprawy: ", "Fields to correct: "],
    ["Liczba elementów: ", "Items: "]
  ];
  return text=>{
    const key=text.trim();
    const label=(os.lang==="pl"?pl:en).get(key);
    if(label) return text.replace(key,label).replace(/^  /," ");
    for(const pair of patterns){
      const [from,to]=os.lang==="pl"?[pair[1],pair[0]]:pair;
      if(text.startsWith(from))return to+text.slice(from.length);
    }
    return text;
  };
})();

(() => {
  // Translate only interface nodes. Leave files, terminal output and form values alone.
  const excluded="#case-body,#portfolio-card,#notification-list,#desktop-toast,#file-properties pre,#about-content,#project-content article,#project-content pre,.project-file,.privacy-text article,#explorer-content pre,.explorer-entry,#shell-log > div:not(.shell-hint),#contact-turnstile";
  function translate(node){
    if(node.nodeType===Node.TEXT_NODE){
      if(node.data.trim() && !node.parentElement?.closest(excluded)){
        const value=uiLabel(node.data);
        if(value!==node.data)node.data=value;
      }
    }else if(node.nodeType===Node.ELEMENT_NODE && !node.matches(excluded)){
      for(const key of ["aria-label","title"]){
        if(node.hasAttribute(key))node.setAttribute(key,uiLabel(node.getAttribute(key)));
      }
      node.childNodes.forEach(translate);
    }
  }
  function refresh(){
    document.documentElement.lang=os.lang;
    const lang=document.querySelector("#lang-switch");
    lang.textContent=os.lang.toUpperCase();
    lang.title=tr("Zmień język","Switch language");
    document.querySelector("#session-power").title=tr("Zasilanie","Power");
    translate(document.body);
    for(const task of document.querySelectorAll("#tasks button"))task.title=task.textContent.trim();
    document.querySelector(".start summary").title=tr("Aplikacje","Applications");
  }
  const observer=new MutationObserver(records=>{
    for(const record of records)record.addedNodes.forEach(translate);
  });
  for(const node of document.querySelectorAll("#contact,#project-content,#explorer-content,#explorer-status")){
    observer.observe(node,{subtree:true,childList:true});
  }
  window.addEventListener("localechange",refresh);
  refresh();
})();
