const DRAFT_STORAGE_KEY = "hicret-contact-draft";
const MESSAGES_STORAGE_KEY = "hicret-messages";
const MESSAGE_LIMIT = 500;
const SVG_NS = "http://www.w3.org/2000/svg";

const contactForm = document.getElementById("contact-form");
const contactNameInput = document.getElementById("contact-name");
const contactEmailInput = document.getElementById("contact-email");
const contactPhoneInput = document.getElementById("contact-phone");
const contactSubjectSelect = document.getElementById("contact-subject");
const contactMessageInput = document.getElementById("contact-message");
const messageCount = document.getElementById("message-count");
const draftStatus = document.getElementById("draft-status");
const contactFeedback = document.getElementById("contact-feedback");
const mascot = document.getElementById("mascot");

const MASCOT_LINES = {
  idle: "Merhaba! Sana nasıl yardımcı olabiliriz?",
  "contact-name": "Önce tanışalım, adın ne?",
  "contact-email": "Sana hangi adresten dönelim?",
  "contact-phone": "Telefon isteğe bağlı, istersen boş bırak.",
  "contact-subject": "Ne hakkında konuşacağız?",
  "contact-message": "Dinliyorum…",
  tooLong: "Biraz kısaltman lazım, sığmayacak!",
  error: "Birkaç yeri düzeltmemiz lazım.",
  success: "Mesajın elimde, teşekkürler!"
};

const draftTimeFormatter = new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit" });

let mascotBubble = null;
let mascotEyes = null;
let draftTimer = null;
let moodTimer = null;

const contactFieldRules = [
  { input: contactNameInput, error: document.getElementById("contact-name-error"), validate: validateContactName },
  { input: contactEmailInput, error: document.getElementById("contact-email-error"), validate: validateContactEmail },
  { input: contactPhoneInput, error: document.getElementById("contact-phone-error"), validate: validateOptionalPhone },
  { input: contactSubjectSelect, error: document.getElementById("contact-subject-error"), validate: validateSubject },
  { input: contactMessageInput, error: document.getElementById("contact-message-error"), validate: validateMessage }
];

function validateContactName(input) {
  const value = input.value.trim();
  if (value === "") {
    return "Adını yaz.";
  }
  if (value.length < 2) {
    return "Ad en az 2 harf olmalı.";
  }
  if (!/^[\p{L}\s.'-]+$/u.test(value)) {
    return "Ad yalnızca harflerden oluşmalı.";
  }
  return "";
}

function validateContactEmail(input) {
  const value = input.value.trim();
  if (value === "") {
    return "E-posta adresini yaz.";
  }
  if (input.validity.typeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
    return "Geçerli bir e-posta yaz (ornek@mail.com).";
  }
  return "";
}

function validateOptionalPhone(input) {
  if (input.value.trim() === "") {
    return "";
  }
  if (input.validity.patternMismatch || !/^0?5\d{9}$/.test(input.value.replace(/\s/g, ""))) {
    return "Telefonu 05xx xxx xx xx biçiminde yaz ya da boş bırak.";
  }
  return "";
}

function validateSubject(select) {
  return select.value === "" ? "Bir konu seç." : "";
}

function validateMessage(textarea) {
  const length = textarea.value.trim().length;
  if (length === 0) {
    return "Mesajını yaz.";
  }
  if (length < 10) {
    return `Mesaj en az 10 karakter olmalı (şu an ${length}).`;
  }
  if (textarea.value.length > MESSAGE_LIMIT) {
    return `Mesaj en fazla ${MESSAGE_LIMIT} karakter olabilir.`;
  }
  return "";
}

function createSvgElement(tagName, attributes) {
  const element = document.createElementNS(SVG_NS, tagName);
  Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
  return element;
}

function buildMascot() {
  const svg = createSvgElement("svg", { viewBox: "0 0 120 120", class: "mascot-face" });

  const head = createSvgElement("circle", { cx: "60", cy: "64", r: "44", class: "mascot-skin" });
  const hair = createSvgElement("path", { d: "M18 54 Q20 16 60 16 Q100 16 102 54 Q88 34 60 34 Q32 34 18 54 Z", class: "mascot-hair" });
  const leftBrow = createSvgElement("path", { d: "M34 48 Q42 43 50 47", class: "mascot-brow" });
  const rightBrow = createSvgElement("path", { d: "M70 47 Q78 43 86 48", class: "mascot-brow" });

  const eyes = createSvgElement("g", { class: "mascot-eyes" });
  [42, 78].forEach((x) => {
    eyes.append(createSvgElement("circle", { cx: String(x), cy: "58", r: "8", class: "mascot-eye" }));
  });
  const pupils = createSvgElement("g", { class: "mascot-pupils" });
  [42, 78].forEach((x) => {
    pupils.append(createSvgElement("circle", { cx: String(x), cy: "59", r: "3.6", class: "mascot-pupil" }));
  });
  eyes.append(pupils);

  const happyEyes = createSvgElement("g", { class: "mascot-happy-eyes" });
  happyEyes.append(
    createSvgElement("path", { d: "M35 60 Q42 52 49 60", class: "mascot-brow" }),
    createSvgElement("path", { d: "M71 60 Q78 52 85 60", class: "mascot-brow" })
  );

  const mustache = createSvgElement("path", {
    d: "M60 78 Q50 70 38 76 Q30 80 26 74 Q30 88 44 84 Q54 82 60 80 Q66 82 76 84 Q90 88 94 74 Q90 80 82 76 Q70 70 60 78 Z",
    class: "mascot-mustache"
  });

  const mouths = createSvgElement("g", { class: "mascot-mouths" });
  mouths.append(
    createSvgElement("path", { d: "M50 92 Q60 96 70 92", class: "mascot-mouth mouth-neutral" }),
    createSvgElement("path", { d: "M46 90 Q60 104 74 90", class: "mascot-mouth mouth-happy" }),
    createSvgElement("path", { d: "M50 97 Q60 89 70 97", class: "mascot-mouth mouth-sad" })
  );

  svg.append(head, hair, leftBrow, rightBrow, eyes, happyEyes, mustache, mouths);

  mascotBubble = createElement("p", { className: "mascot-bubble", text: MASCOT_LINES.idle });
  mascotEyes = pupils;
  mascot.replaceChildren(svg, mascotBubble);
}

function setMascotLine(text) {
  if (mascotBubble.textContent !== text) {
    mascotBubble.textContent = text;
  }
}

function setMascotMood(mood, durationMs = 0) {
  window.clearTimeout(moodTimer);
  mascot.classList.remove("is-happy", "is-sad");
  if (mood) {
    mascot.classList.add(`is-${mood}`);
  }
  if (durationMs > 0) {
    moodTimer = window.setTimeout(() => mascot.classList.remove(`is-${mood}`), durationMs);
  }
}

function lookAt(xRatio, yOffset = 0) {
  const clampedRatio = Math.min(Math.max(xRatio, 0), 1);
  const x = (clampedRatio - 0.5) * 8;
  mascotEyes.style.transform = `translate(${x.toFixed(1)}px, ${yOffset}px)`;
}

function followTyping(field) {
  if (field instanceof HTMLSelectElement) {
    lookAt(0.5, 3);
    return;
  }
  const caret = field.selectionStart ?? field.value.length;
  const visibleCharacters = field instanceof HTMLTextAreaElement ? 60 : 40;
  lookAt((caret % visibleCharacters) / visibleCharacters, field instanceof HTMLTextAreaElement ? 2 : 1);
}

function greetByName() {
  const firstName = contactNameInput.value.trim().split(/\s+/)[0];
  if (firstName && !validateContactName(contactNameInput)) {
    setMascotLine(`Memnun oldum, ${firstName}!`);
  }
}

function handleFieldFocus(event) {
  const field = event.target;
  setMascotLine(MASCOT_LINES[field.id] || MASCOT_LINES.idle);
  followTyping(field);
}

function handleFieldBlur(event) {
  const rule = contactFieldRules.find((item) => item.input === event.target);
  if (rule && (rule.input.value.trim() !== "" || rule.input.getAttribute("aria-invalid") === "true")) {
    setFieldError(rule.input, rule.error, rule.validate(rule.input));
  }
  if (event.target === contactNameInput) {
    greetByName();
  }
  lookAt(0.5);
}

function handleFieldInput(event) {
  const field = event.target;
  const rule = contactFieldRules.find((item) => item.input === field);
  if (rule && field.getAttribute("aria-invalid") === "true") {
    setFieldError(field, rule.error, rule.validate(field));
  }
  if (field !== contactSubjectSelect) {
    followTyping(field);
  }
  scheduleDraftSave();
}

function updateMessageCount() {
  const length = contactMessageInput.value.length;
  messageCount.textContent = `${length} / ${MESSAGE_LIMIT}`;
  messageCount.classList.toggle("is-near-limit", length >= MESSAGE_LIMIT * 0.9);

  if (document.activeElement === contactMessageInput) {
    setMascotLine(length >= MESSAGE_LIMIT * 0.9 ? MASCOT_LINES.tooLong : MASCOT_LINES["contact-message"]);
  }
}

function readFormValues() {
  return {
    name: contactNameInput.value,
    email: contactEmailInput.value,
    phone: contactPhoneInput.value,
    subject: contactSubjectSelect.value,
    message: contactMessageInput.value
  };
}

function hasAnyValue(values) {
  return Object.values(values).some((value) => value.trim() !== "");
}

function showDraftStatus(message) {
  const clearButton = createElement("button", {
    className: "text-button",
    text: "Taslağı sil",
    attributes: { type: "button" }
  });
  clearButton.addEventListener("click", clearDraftAndForm);
  draftStatus.replaceChildren(createElement("span", { text: message }), clearButton);
}

function saveDraft() {
  const values = readFormValues();
  if (!hasAnyValue(values)) {
    removeStorage(DRAFT_STORAGE_KEY);
    draftStatus.replaceChildren();
    return;
  }
  if (writeJsonStorage(DRAFT_STORAGE_KEY, values)) {
    showDraftStatus(`Taslak bu cihaza kaydedildi · ${draftTimeFormatter.format(new Date())}`);
  }
}

function scheduleDraftSave() {
  window.clearTimeout(draftTimer);
  draftTimer = window.setTimeout(saveDraft, 500);
}

function restoreDraft() {
  const draft = readJsonStorage(DRAFT_STORAGE_KEY, null);
  if (!draft || typeof draft !== "object") {
    return;
  }

  const fieldMap = {
    name: contactNameInput,
    email: contactEmailInput,
    phone: contactPhoneInput,
    subject: contactSubjectSelect,
    message: contactMessageInput
  };
  Object.entries(fieldMap).forEach(([key, field]) => {
    if (typeof draft[key] === "string") {
      field.value = draft[key];
    }
  });

  if (contactSubjectSelect.selectedIndex === -1) {
    contactSubjectSelect.value = "";
  }
  if (hasAnyValue(readFormValues())) {
    showDraftStatus("Yarım kalan mesajın geri yüklendi.");
  }
}

function removeStorage(key) {
  try {
    window.localStorage.removeItem(key);
  } catch (error) {
    return false;
  }
  return true;
}

function resetContactForm() {
  contactForm.reset();
  contactFieldRules.forEach((rule) => setFieldError(rule.input, rule.error, ""));
  updateMessageCount();
}

function clearDraftAndForm() {
  window.clearTimeout(draftTimer);
  removeStorage(DRAFT_STORAGE_KEY);
  resetContactForm();
  draftStatus.replaceChildren();
  contactFeedback.textContent = "";
  contactFeedback.className = "form-feedback";
  setMascotLine(MASCOT_LINES.idle);
  contactNameInput.focus();
}

function handleContactSubmit(event) {
  event.preventDefault();

  const invalidFields = [];
  contactFieldRules.forEach((rule) => {
    const message = rule.validate(rule.input);
    setFieldError(rule.input, rule.error, message);
    if (message) {
      invalidFields.push(rule.input);
    }
  });

  if (invalidFields.length > 0) {
    contactFeedback.className = "form-feedback is-error";
    contactFeedback.textContent = "Mesaj gönderilemedi. İşaretli alanları kontrol et.";
    setMascotMood("sad", 2400);
    setMascotLine(MASCOT_LINES.error);
    invalidFields[0].focus();
    return;
  }

  const values = readFormValues();
  const messages = readJsonStorage(MESSAGES_STORAGE_KEY, []);
  const savedMessages = Array.isArray(messages) ? messages : [];
  const newMessage = {
    name: values.name.trim(),
    email: values.email.trim(),
    phone: values.phone.trim(),
    subject: values.subject,
    subjectLabel: contactSubjectSelect.selectedOptions[0].textContent,
    message: values.message.trim(),
    createdAt: new Date().toISOString()
  };

  if (!writeJsonStorage(MESSAGES_STORAGE_KEY, [...savedMessages, newMessage])) {
    contactFeedback.className = "form-feedback is-error";
    contactFeedback.textContent = "Mesaj kaydedilemedi. Tarayıcın yerel depolamaya izin vermiyor olabilir.";
    return;
  }

  window.clearTimeout(draftTimer);
  removeStorage(DRAFT_STORAGE_KEY);
  draftStatus.replaceChildren();
  resetContactForm();

  const firstName = newMessage.name.split(/\s+/)[0];
  contactFeedback.className = "form-feedback is-success";
  contactFeedback.textContent = `Teşekkürler ${firstName}, mesajın alındı. Konu: ${newMessage.subjectLabel}.`;
  setMascotMood("happy", 3200);
  setMascotLine(MASCOT_LINES.success);
}

contactForm.noValidate = true;
buildMascot();
restoreDraft();
updateMessageCount();

contactFieldRules.forEach((rule) => {
  rule.input.setAttribute("aria-describedby", rule.input === contactMessageInput ? `message-count ${rule.error.id}` : rule.error.id);
  rule.input.addEventListener("focus", handleFieldFocus);
  rule.input.addEventListener("blur", handleFieldBlur);
  rule.input.addEventListener(rule.input === contactSubjectSelect ? "change" : "input", handleFieldInput);
});
contactMessageInput.addEventListener("input", updateMessageCount);
contactForm.addEventListener("keyup", (event) => {
  if (event.target === contactNameInput || event.target === contactEmailInput || event.target === contactMessageInput) {
    followTyping(event.target);
  }
});
contactForm.addEventListener("submit", handleContactSubmit);
