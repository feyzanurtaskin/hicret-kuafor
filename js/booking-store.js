const BOOKINGS_STORAGE_KEY = "hicret-bookings";
const OPENING_MINUTES = 9 * 60;
const CLOSING_MINUTES = 20 * 60;
const SLOT_STEP_MINUTES = 30;
const BOOKING_WINDOW_DAYS = 60;
const CLOSED_DAY = 0;

const longDateFormatter = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  weekday: "long"
});

function readBookings() {
  const bookings = readJsonStorage(BOOKINGS_STORAGE_KEY, []);
  return Array.isArray(bookings) ? bookings : [];
}

function saveBookings(bookings) {
  return writeJsonStorage(BOOKINGS_STORAGE_KEY, bookings);
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function toDateKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function parseDateKey(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function isValidDateKey(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  return toDateKey(parseDateKey(value)) === value;
}

function formatLongDate(dateKey) {
  return longDateFormatter.format(parseDateKey(dateKey));
}

function timeToMinutes(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function minutesToTime(totalMinutes) {
  const hours = String(Math.floor(totalMinutes / 60)).padStart(2, "0");
  const minutes = String(totalMinutes % 60).padStart(2, "0");
  return `${hours}:${minutes}`;
}

function normalizePhone(value) {
  const match = value.replace(/\D/g, "").match(/^0?(5\d{9})$/);
  return match ? `0${match[1]}` : null;
}

function formatPhone(phone) {
  return `${phone.slice(0, 4)} ${phone.slice(4, 7)} ${phone.slice(7, 9)} ${phone.slice(9)}`;
}

function getBookingStart(booking) {
  const start = parseDateKey(booking.date);
  start.setHours(0, timeToMinutes(booking.time));
  return start;
}

function getBookingStatus(booking, now = new Date()) {
  if (booking.status === "cancelled") {
    return { id: "cancelled", label: "İptal edildi" };
  }
  if (getBookingStart(booking) > now) {
    return { id: "upcoming", label: "Yaklaşan" };
  }
  return { id: "past", label: "Geçmiş" };
}

function setFieldError(input, errorElement, message) {
  errorElement.textContent = message || "";
  if (!input) {
    return;
  }
  if (message) {
    input.setAttribute("aria-invalid", "true");
  } else {
    input.removeAttribute("aria-invalid");
  }
}

function validatePhoneInput(input) {
  if (input.value.trim() === "") {
    return "Telefon numaranı yaz.";
  }
  if (input.validity.patternMismatch || !normalizePhone(input.value)) {
    return "Telefonu 05xx xxx xx xx biçiminde yaz.";
  }
  return "";
}

function createDetailList(rows) {
  const list = createElement("dl", { className: "detail-list" });
  rows.forEach(([term, value]) => {
    const row = createElement("div");
    row.append(createElement("dt", { text: term }), createElement("dd", { text: value }));
    list.append(row);
  });
  return list;
}
