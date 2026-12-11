const lookupForm = document.getElementById("lookup-form");
const lookupCodeInput = document.getElementById("lookup-code");
const lookupPhoneInput = document.getElementById("lookup-phone");
const lookupCodeError = document.getElementById("lookup-code-error");
const lookupPhoneError = document.getElementById("lookup-phone-error");
const lookupResult = document.getElementById("lookup-result");
const bookingList = document.getElementById("booking-list");

let lookedUpCode = null;

function validateCodeInput(input) {
  const value = input.value.trim();
  if (value === "") {
    return "Onay kodunu yaz.";
  }
  if (!/^\d{4}$/.test(value)) {
    return "Onay kodu 4 rakamdan oluşur.";
  }
  return "";
}

function createStatusBadge(booking) {
  const status = getBookingStatus(booking);
  return createElement("span", { className: `booking-badge is-${status.id}`, text: status.label });
}

function createBookingCard(booking, { withCancel = false, withLookup = false } = {}) {
  const card = createElement("article", { className: "booking-card" });

  const head = createElement("div", { className: "booking-card-head" });
  head.append(
    createElement("span", { className: "booking-code", text: `Kod ${booking.code}` }),
    createStatusBadge(booking)
  );

  const rows = [
    ["Usta", booking.barberName],
    ["Tarih", formatLongDate(booking.date)],
    ["Saat", booking.time],
    ["Süre", `${booking.duration} dk`],
    ["Tutar", formatPrice(booking.price)]
  ];
  if (booking.note) {
    rows.push(["Not", booking.note]);
  }

  card.append(head, createElement("h3", { className: "booking-title", text: booking.serviceName }), createDetailList(rows));

  const isUpcoming = getBookingStatus(booking).id === "upcoming";
  if (withCancel && isUpcoming) {
    card.append(createCancelActions(booking));
  }
  if (withLookup && isUpcoming) {
    const actions = createElement("div", { className: "booking-actions" });
    actions.append(
      createElement("button", {
        className: "btn btn-small btn-ghost",
        text: "Sorgula ve yönet",
        attributes: { type: "button", "data-lookup-code": booking.code }
      })
    );
    card.append(actions);
  }
  return card;
}

function createCancelActions(booking) {
  const actions = createElement("div", { className: "booking-actions" });
  const cancelButton = createElement("button", {
    className: "btn btn-small btn-danger",
    text: "Randevuyu iptal et",
    attributes: { type: "button" }
  });

  cancelButton.addEventListener("click", () => {
    const question = createElement("p", { className: "confirm-text", text: "Bu randevuyu iptal etmek istediğine emin misin?" });
    const confirmButton = createElement("button", {
      className: "btn btn-small btn-danger",
      text: "Evet, iptal et",
      attributes: { type: "button" }
    });
    const keepButton = createElement("button", {
      className: "btn btn-small btn-ghost",
      text: "Vazgeç",
      attributes: { type: "button" }
    });

    confirmButton.addEventListener("click", () => cancelBooking(booking.code));
    keepButton.addEventListener("click", () => {
      actions.replaceChildren(cancelButton);
      cancelButton.focus();
    });

    actions.replaceChildren(question, confirmButton, keepButton);
    keepButton.focus();
  });

  actions.append(cancelButton);
  return actions;
}

function cancelBooking(code) {
  const bookings = readBookings();
  const booking = bookings.find((item) => item.code === code);
  if (!booking) {
    return;
  }

  booking.status = "cancelled";
  booking.cancelledAt = new Date().toISOString();

  if (!saveBookings(bookings)) {
    showLookupMessage("İptal kaydedilemedi. Tarayıcın yerel depolamaya izin vermiyor olabilir.", "is-error");
    return;
  }

  renderLookupResult(booking, "Randevun iptal edildi.");
  renderBookingList();
}

function showLookupMessage(message, stateClass) {
  lookupResult.replaceChildren(createElement("p", { className: `form-feedback ${stateClass}`, text: message }));
}

function renderLookupResult(booking, message) {
  const children = [];
  if (message) {
    children.push(createElement("p", { className: "form-feedback is-success", text: message }));
  }
  children.push(createBookingCard(booking, { withCancel: true }));
  lookupResult.replaceChildren(...children);
}

function sortBookings(bookings) {
  const now = new Date();
  const upcoming = bookings
    .filter((booking) => getBookingStatus(booking, now).id === "upcoming")
    .sort((first, second) => getBookingStart(first) - getBookingStart(second));
  const others = bookings
    .filter((booking) => getBookingStatus(booking, now).id !== "upcoming")
    .sort((first, second) => getBookingStart(second) - getBookingStart(first));
  return [...upcoming, ...others];
}

function renderBookingList() {
  const bookings = readBookings();

  if (bookings.length === 0) {
    const empty = createElement("div", { className: "empty-state" });
    empty.append(
      createElement("p", { text: "Bu cihazdan henüz randevu alınmamış." }),
      createElement("a", { className: "btn btn-primary btn-small", text: "Randevu Al", attributes: { href: "randevu.html" } })
    );
    bookingList.replaceChildren(empty);
    return;
  }

  bookingList.replaceChildren(...sortBookings(bookings).map((booking) => createBookingCard(booking, { withLookup: true })));
}

function handleLookupSubmit(event) {
  event.preventDefault();

  const codeMessage = validateCodeInput(lookupCodeInput);
  const phoneMessage = validatePhoneInput(lookupPhoneInput);
  setFieldError(lookupCodeInput, lookupCodeError, codeMessage);
  setFieldError(lookupPhoneInput, lookupPhoneError, phoneMessage);

  if (codeMessage || phoneMessage) {
    lookupResult.replaceChildren();
    (codeMessage ? lookupCodeInput : lookupPhoneInput).focus();
    return;
  }

  const code = lookupCodeInput.value.trim();
  const phone = normalizePhone(lookupPhoneInput.value);
  const booking = readBookings().find((item) => item.code === code && item.phone === phone);

  if (!booking) {
    lookedUpCode = null;
    showLookupMessage(
      "Bu kod ve telefonla eşleşen randevu bulunamadı. Randevular alındıkları cihazda saklanır; başka bir cihazdan aldıysan orada sorgula.",
      "is-error"
    );
    return;
  }

  lookedUpCode = booking.code;
  renderLookupResult(booking);
}

function handleListClick(event) {
  const button = event.target.closest("[data-lookup-code]");
  if (!button) {
    return;
  }
  lookupCodeInput.value = button.dataset.lookupCode;
  setFieldError(lookupCodeInput, lookupCodeError, "");
  lookupForm.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "center" });
  lookupPhoneInput.focus({ preventScroll: true });
}

function handleStorageChange(event) {
  if (event.key !== BOOKINGS_STORAGE_KEY) {
    return;
  }
  renderBookingList();
  if (lookedUpCode) {
    const booking = readBookings().find((item) => item.code === lookedUpCode);
    if (booking) {
      renderLookupResult(booking);
    }
  }
}

function setupLiveValidation(input, errorElement, validate) {
  input.setAttribute("aria-describedby", errorElement.id);
  input.addEventListener("input", () => {
    if (input.getAttribute("aria-invalid") === "true") {
      setFieldError(input, errorElement, validate(input));
    }
  });
}

function applyCodeFromUrl() {
  const code = new URLSearchParams(window.location.search).get("kod");
  if (code && /^\d{4}$/.test(code)) {
    lookupCodeInput.value = code;
    lookupPhoneInput.focus();
  }
}

lookupForm.noValidate = true;
lookupCodeInput.addEventListener("input", () => {
  lookupCodeInput.value = lookupCodeInput.value.replace(/\D/g, "").slice(0, 4);
});
setupLiveValidation(lookupCodeInput, lookupCodeError, validateCodeInput);
setupLiveValidation(lookupPhoneInput, lookupPhoneError, validatePhoneInput);
lookupForm.addEventListener("submit", handleLookupSubmit);
bookingList.addEventListener("click", handleListClick);
window.addEventListener("storage", handleStorageChange);

applyCodeFromUrl();
renderBookingList();
