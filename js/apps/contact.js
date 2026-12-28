"use strict";

(() => {
  const form = document.querySelector("#contact-form");
  const message = form.elements.message;
  const count = document.querySelector("#contact-count");
  const dialog = document.querySelector("#contact-confirm");
  const panel = document.querySelector("#contact");
  const policy = document.querySelector("#contact-policy");
  const status = document.querySelector("#contact-status");
  const fields = ["name", "email", "company", "subject", "message"]
    .map(name => form.elements.namedItem(name));
  const send = form.querySelector('button[type="submit"]');
  const clear = document.querySelector("#contact-clear");
  const widget = document.querySelector("#contact-turnstile");
  const check = document.querySelector("#contact-check");
  const verify = document.querySelector("#contact-verify");
  let widgetId;
  let token = "";
  let sending = false;
  let nextSend = 0;
  const requiredHints = {
    email: "Podaj adres e-mail do odpowiedzi.",
    subject: "Wpisz temat wiadomości.",
    message: "Wpisz treść wiadomości.",
  };
  let checked = false;

  // Ta sama treść jest dostępna w eksploratorze i terminalu, bez ładowania Turnstile.
  const body = policy.querySelector(".privacy-text");
  const fallback = body.querySelector("a");
  async function loadPolicy() {
    const path = systemFiles.privacyForLanguage();
    fallback.href = "./system" + path;
    fallback.textContent = tr("Otwórz politykę prywatności w pliku Markdown","Open the privacy policy in Markdown");
    if (body.dataset.path !== path) body.replaceChildren(fallback);
    if (!policy.open || body.dataset.path === path) return;
    try {
      const text = await systemFiles.read(path);
      if (path !== systemFiles.privacyForLanguage()) return;
      body.replaceChildren(renderMarkdown(text));
      body.dataset.path = path;
    } catch { /* The direct file link stays available. */ }
  }
  policy.addEventListener("toggle",loadPolicy);
  window.addEventListener("localechange",()=>{
    if (!body.contains(fallback)) delete body.dataset.path;
    loadPolicy();
  });

  function fieldError(field) {
    const value = field.value.trim();
    if (!value) return field.required ? requiredHints[field.name] : "";
    if (value.length < field.minLength) return `Minimalna liczba znaków to ${field.minLength}.`;
    if (field.value.length > field.maxLength) return `Limit znaków wynosi ${field.maxLength}.`;
    if (field.type === "email") {
      const [local, domain] = value.split("@");
      if (field.validity.typeMismatch || !domain?.includes(".") ||
          local.startsWith(".") || local.endsWith(".") || local.includes("..")) {
        return "Sprawdź adres e-mail, np. jan@example.com.";
      }
    }
    return "";
  }

  function showError(field, error) {
    const hint = document.getElementById("contact-error-" + field.name);
    hint.textContent = error;
    field.setAttribute("aria-invalid", String(Boolean(error)));
  }

  for (const field of fields) {
    const hint = document.createElement("span");
    hint.id = "contact-error-" + field.name;
    hint.className = "contact-error";
    field.after(hint);
    field.setAttribute("aria-describedby", [field.getAttribute("aria-describedby"), hint.id].filter(Boolean).join(" "));
    field.addEventListener("input", () => {
      status.textContent = "";
      if (checked) showError(field, fieldError(field));
    });
  }

  function updateButton() {
    const seconds = Math.ceil((nextSend - Date.now()) / 1000);
    send.disabled = sending || seconds > 0 || !token;
    send.textContent = sending ? "Wysyłanie…" : seconds > 0 ? `Wyślij za ${seconds} s` : "Wyślij";
  }

  function verificationFailed() {
    token = "";
    check.textContent = "Weryfikacja nie powiodła się. Sprawdź połączenie i ustawienia blokowania skryptów.";
    verify.textContent = "Ponów weryfikację";
    verify.hidden = false;
    updateButton();
    return true;
  }

  function renderWidget() {
    try {
      widgetId = window.turnstile.render(widget, {
        sitekey: widget.dataset.sitekey,
        size: form.clientWidth < 345 ? "compact" : "normal",
        language: os.lang,
        retry: "never",
        "response-field": false,
        callback(value) {
          token = value;
          check.textContent = "";
          verify.hidden = true;
          updateButton();
        },
        "expired-callback"() {
          token = "";
          check.textContent = "Odświeżanie weryfikacji…";
          updateButton();
        },
        "timeout-callback": verificationFailed,
        "error-callback": verificationFailed,
      });
    } catch {
      verificationFailed();
    }
  }

  function startVerification() {
    token = "";
    verify.hidden = true;
    check.textContent = "Weryfikacja Cloudflare…";
    updateButton();
    if (widgetId !== undefined) {
      window.turnstile.reset(widgetId);
      return;
    }
    if (window.turnstile) {
      renderWidget();
      return;
    }
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.onload = renderWidget;
    script.onerror = () => {
      script.remove();
      verificationFailed();
    };
    document.head.append(script);
  }

  verify.addEventListener("click", startVerification);

  function finishVerification() {
    token = "";
    if (widgetId !== undefined) window.turnstile.remove(widgetId);
    widgetId = undefined;
    check.textContent = "";
    verify.textContent = "Uruchom weryfikację";
    verify.hidden = false;
    updateButton();
  }

  function report(text, error = false) {
    if(error)desktopUI.notify("Nie potwierdzono wysyłki formularza.","Form submission was not confirmed.");
    status.classList.toggle("has-errors", error);
    status.textContent = text;
    status.scrollIntoView({ block: "nearest" });
  }

  function clearFields() {
    form.reset();
    checked = false;
    for (const field of fields) showError(field, "");
    updateCount();
  }

  function submissionError(code) {
    switch (code) {
      case 400:
      case 422: return "Sprawdź dane i ponów weryfikację formularza.";
      case 403: return "Serwer odrzucił zgłoszenie. Ponów weryfikację.";
      case 404: return "Formularz jest obecnie niedostępny.";
      case 429: return "Zbyt wiele zgłoszeń. Spróbuj ponownie później.";
      default: return "Serwer nie potwierdził przyjęcia wiadomości. Spróbuj ponownie później.";
    }
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (sending || Date.now() < nextSend || !token) return;
    checked = true;
    const invalid = fields.filter(field => {
      const error = fieldError(field);
      showError(field, error);
      return Boolean(error);
    });
    status.classList.toggle("has-errors", invalid.length > 0);
    if (invalid.length) {
      status.textContent = "Liczba pól do poprawy: " + invalid.length + ".";
      invalid[0].focus();
      invalid[0].scrollIntoView({ block: "center" });
      return;
    }
    // Wysyłamy tylko pola kontaktowe, pole antyspamowe i jednorazowy token.
    const data = new FormData();
    data.set("_gotcha", form.elements.namedItem("_gotcha").value);
    for (const field of fields) {
      const value = field.value.trim();
      if (value) data.set(field.name, value);
    }
    data.set("cf-turnstile-response", token);
    sending = true;
    clear.disabled = true;
    for (const field of fields) field.readOnly = true;
    form.setAttribute("aria-busy", "true");
    updateButton();
    report("Wysyłanie wiadomości…");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(form.getAttribute("action"), {
        method: "POST",
        credentials: "omit",
        headers: { Accept: "application/json" },
        body: data,
        signal: controller.signal,
        redirect: "error",
      });
      if (!response.ok) {
        report(submissionError(response.status), true);
        return;
      }
      clearFields();
      desktopUI.notify("Formspree przyjęło wiadomość.","Formspree received your message.");
      report("Formspree przyjęło wiadomość. Dziękuję za kontakt!");
      nextSend = Date.now() + 60000;
      const timer = setInterval(() => {
        updateButton();
        if (Date.now() >= nextSend) clearInterval(timer);
      }, 1000);
    } catch {
      report(controller.signal.aborted
        ? "Upłynął czas oczekiwania. Nie udało się potwierdzić przyjęcia wiadomości."
        : "Nie udało się potwierdzić wysyłki. Sprawdź połączenie z internetem.", true);
    } finally {
      clearTimeout(timeout);
      sending = false;
      clear.disabled = false;
      for (const field of fields) field.readOnly = false;
      form.removeAttribute("aria-busy");
      // Token Turnstile jest jednorazowy, również po utracie odpowiedzi.
      finishVerification();
    }
  });

  function centerDialog() {
    if (!dialog.open) return;
    const box = panel.getBoundingClientRect();
    dialog.style.left = clamp(box.left + (box.width - dialog.offsetWidth) / 2, 0, innerWidth - dialog.offsetWidth) + "px";
    dialog.style.top = clamp(box.top + (box.height - dialog.offsetHeight) / 2, 0, innerHeight - dialog.offsetHeight) + "px";
  }

  function updateCount() {
    count.textContent = message.value.length + " / " + message.maxLength;
  }

  message.addEventListener("input", updateCount);
  clear.addEventListener("click", () => {
    dialog.returnValue = "";
    dialog.showModal();
    centerDialog();
  });
  window.addEventListener("resize", centerDialog);
  dialog.addEventListener("keydown", event => {
    // Escape zamyka tylko potwierdzenie, bez zamykania aplikacji.
    if (event.key === "Escape") event.stopPropagation();
  });
  dialog.addEventListener("close", () => {
    if (dialog.returnValue !== "clear") return;
    clearFields();
    report("Formularz wyczyszczony.");
  });
  updateCount();
})();
