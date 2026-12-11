const CUSTOMER_STORAGE_KEY = "hicret-customer";
const HOLIDAY_API_URL = "https://date.nager.at/api/v3/PublicHolidays";
const WEATHER_API_URL = "https://api.open-meteo.com/v1/forecast?latitude=41.01&longitude=28.98&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=Europe%2FIstanbul&forecast_days=16";
const DEFAULT_DURATION = 30;
const QUICK_DATE_HINT = "Yazdığını anlayıp takvimde işaretleriz.";

const WEEKDAY_WORDS = {
  pazartesi: 1,
  cumartesi: 6,
  carsamba: 3,
  persembe: 4,
  pazar: 0,
  sali: 2,
  cuma: 5
};

const MONTH_WORDS = ["ocak", "subat", "mart", "nisan", "mayis", "haziran", "temmuz", "agustos", "eylul", "ekim", "kasim", "aralik"];

const WEATHER_DESCRIPTIONS = [
  { codes: [0], text: "açık", advice: "" },
  { codes: [1, 2], text: "parçalı bulutlu", advice: "" },
  { codes: [3], text: "kapalı", advice: "" },
  { codes: [45, 48], text: "sisli", advice: "Trafik yavaş olabilir, biraz erken çık." },
  { codes: [51, 53, 55, 56, 57], text: "çiseleme", advice: "Şemsiyeni unutma." },
  { codes: [61, 63, 65, 66, 67], text: "yağmurlu", advice: "Şemsiyeni unutma." },
  { codes: [71, 73, 75, 77], text: "karlı", advice: "Yollar kaygan olabilir, biraz erken çık." },
  { codes: [80, 81, 82], text: "sağanak yağışlı", advice: "Şemsiyeni unutma." },
  { codes: [85, 86], text: "kar sağanaklı", advice: "Yollar kaygan olabilir, biraz erken çık." },
  { codes: [95, 96, 99], text: "gök gürültülü fırtına", advice: "Şemsiyeni unutma." }
];

const SLOT_REASONS = {
  past: "geçti",
  busy: "dolu",
  late: "kapanışa yetişmez"
};

const bookingForm = document.getElementById("booking-form");
const bookingSection = bookingForm.closest("section");
const successSection = document.getElementById("booking-success");
const successTitle = document.getElementById("success-title");
const serviceOptions = document.getElementById("booking-services");
const barberOptions = document.getElementById("booking-barbers");
const quickDateInput = document.getElementById("quick-date");
const quickDateHint = document.getElementById("quick-date-hint");
const calendarGrid = document.getElementById("calendar-grid");
const calendarMonth = document.getElementById("calendar-month");
const prevMonthButton = document.getElementById("prev-month");
const nextMonthButton = document.getElementById("next-month");
const holidayStatus = document.getElementById("holiday-status");
const timeSlots = document.getElementById("time-slots");
const nameInput = document.getElementById("customer-name");
const phoneInput = document.getElementById("customer-phone");
const emailInput = document.getElementById("customer-email");
const noteInput = document.getElementById("customer-note");
const consentInput = document.getElementById("consent");
const bookingFeedback = document.getElementById("booking-feedback");
const summaryWeather = document.getElementById("summary-weather");
const confirmationCode = document.getElementById("confirmation-code");
const successDetail = document.getElementById("success-detail");

const errors = {
  service: document.getElementById("service-error"),
  barber: document.getElementById("barber-error"),
  date: document.getElementById("date-error"),
  time: document.getElementById("time-error"),
  consent: document.getElementById("consent-error")
};

const summary = {
  service: document.getElementById("summary-service"),
  barber: document.getElementById("summary-barber"),
  date: document.getElementById("summary-date"),
  time: document.getElementById("summary-time"),
  duration: document.getElementById("summary-duration"),
  price: document.getElementById("summary-price")
};

const monthFormatter = new Intl.DateTimeFormat("tr-TR", { month: "long", year: "numeric" });
const shortDateFormatter = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long" });

const today = startOfDay(new Date());
const lastBookableDay = addDays(today, BOOKING_WINDOW_DAYS);

const bookingState = {
  services: [],
  barbers: [],
  gallery: [],
  serviceId: null,
  barberId: null,
  dateKey: null,
  time: null,
  viewYear: today.getFullYear(),
  viewMonth: today.getMonth(),
  holidays: new Map(),
  weather: null,
  weatherStatus: "idle",
  submitted: false
};

let quickDateTimer = null;

const contactFields = [
  { input: nameInput, error: document.getElementById("customer-name-error"), validate: validateName },
  { input: phoneInput, error: document.getElementById("customer-phone-error"), validate: validatePhoneInput },
  { input: emailInput, error: document.getElementById("customer-email-error"), validate: validateEmail }
];

function getSelectedService() {
  return bookingState.services.find((service) => service.id === bookingState.serviceId) || null;
}

function getSelectedBarber() {
  return bookingState.barbers.find((barber) => barber.id === bookingState.barberId) || null;
}

function getDuration() {
  const service = getSelectedService();
  return service ? service.duration : DEFAULT_DURATION;
}

function getDayStatus(date) {
  const day = startOfDay(date);
  if (day < today) {
    return { available: false, reason: "past", label: "geçmiş gün" };
  }
  if (day > lastBookableDay) {
    return { available: false, reason: "far", label: `en fazla ${BOOKING_WINDOW_DAYS} gün sonrası seçilebilir` };
  }
  if (day.getDay() === CLOSED_DAY) {
    return { available: false, reason: "closed", label: "Pazar günleri kapalıyız" };
  }
  const holidayName = bookingState.holidays.get(toDateKey(day));
  if (holidayName) {
    return { available: false, reason: "holiday", label: `${holidayName}, resmî tatil` };
  }
  return { available: true, reason: "", label: "" };
}

function getSlotStatus(dateKey, startMinutes, duration, bookingsOfDay) {
  if (startMinutes + duration > CLOSING_MINUTES) {
    return "late";
  }

  const start = parseDateKey(dateKey);
  start.setHours(0, startMinutes);
  if (start <= new Date()) {
    return "past";
  }

  const endMinutes = startMinutes + duration;
  const barberIds = bookingState.barberId ? [bookingState.barberId] : bookingState.barbers.map((barber) => barber.id);
  const hasFreeBarber = barberIds.some((barberId) =>
    bookingsOfDay.every((booking) => {
      if (booking.barberId !== barberId) {
        return true;
      }
      const bookedStart = timeToMinutes(booking.time);
      return endMinutes <= bookedStart || startMinutes >= bookedStart + booking.duration;
    })
  );

  return hasFreeBarber ? "" : "busy";
}

function getActiveBookingsOn(dateKey) {
  return readBookings().filter((booking) => booking.status === "active" && booking.date === dateKey);
}

function isTimeAvailable(dateKey, time) {
  const minutes = timeToMinutes(time);
  return getSlotStatus(dateKey, minutes, getDuration(), getActiveBookingsOn(dateKey)) === "";
}

function createOptionCard({ groupName, value, title, meta, image }) {
  const card = createElement("label", { className: "option-card" });
  const input = createElement("input", {
    className: "option-input",
    attributes: { type: "radio", name: groupName, value }
  });
  card.append(input);

  if (image) {
    card.append(
      createElement("img", {
        className: "option-photo",
        attributes: { src: image, alt: "", width: "56", height: "56", loading: "lazy" }
      })
    );
  }

  const body = createElement("span", { className: "option-body" });
  body.append(
    createElement("span", { className: "option-title", text: title }),
    createElement("span", { className: "option-meta", text: meta })
  );
  card.append(body);
  return card;
}

function renderServiceOptions() {
  const cards = bookingState.services.map((service) =>
    createOptionCard({
      groupName: "service",
      value: service.id,
      title: service.name,
      meta: `${service.duration} dk · ${formatPrice(service.price)}`
    })
  );
  serviceOptions.replaceChildren(...cards);
}

function renderBarberOptions() {
  const cards = bookingState.barbers.map((barber) =>
    createOptionCard({
      groupName: "barber",
      value: barber.id,
      title: barber.name,
      meta: barber.specialty,
      image: barber.image
    })
  );
  barberOptions.replaceChildren(...cards);
}

function checkRadio(container, value) {
  const input = container.querySelector(`input[value="${CSS.escape(value)}"]`);
  if (input) {
    input.checked = true;
  }
  return Boolean(input);
}

function renderCalendar() {
  const firstDay = new Date(bookingState.viewYear, bookingState.viewMonth, 1);
  const daysInMonth = new Date(bookingState.viewYear, bookingState.viewMonth + 1, 0).getDate();
  const leadingBlanks = (firstDay.getDay() + 6) % 7;
  const todayKey = toDateKey(today);
  const cells = [];

  for (let index = 0; index < leadingBlanks; index += 1) {
    cells.push(createElement("span", { className: "calendar-blank", attributes: { "aria-hidden": "true" } }));
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = new Date(bookingState.viewYear, bookingState.viewMonth, day);
    const dateKey = toDateKey(date);
    const status = getDayStatus(date);
    const label = status.label ? `${formatLongDate(dateKey)}, ${status.label}` : formatLongDate(dateKey);

    const button = createElement("button", {
      className: "calendar-day",
      text: String(day),
      attributes: {
        type: "button",
        "data-date": dateKey,
        "aria-label": label,
        "aria-pressed": String(dateKey === bookingState.dateKey)
      }
    });

    if (!status.available) {
      button.disabled = true;
      button.classList.add(`is-${status.reason}`);
      if (status.reason === "closed" || status.reason === "holiday") {
        button.title = status.label;
      }
    }
    if (dateKey === todayKey) {
      button.classList.add("is-today");
    }
    cells.push(button);
  }

  calendarGrid.replaceChildren(...cells);
  calendarMonth.textContent = monthFormatter.format(firstDay);
  prevMonthButton.disabled = bookingState.viewYear === today.getFullYear() && bookingState.viewMonth === today.getMonth();
  nextMonthButton.disabled = new Date(bookingState.viewYear, bookingState.viewMonth + 1, 1) > lastBookableDay;
}

function renderTimeSlots() {
  if (!bookingState.dateKey) {
    timeSlots.replaceChildren(createElement("p", { className: "field-hint", text: "Önce bir gün seç." }));
    return;
  }

  const duration = getDuration();
  const bookingsOfDay = getActiveBookingsOn(bookingState.dateKey);
  const slots = [];
  let availableCount = 0;

  for (let minutes = OPENING_MINUTES; minutes + SLOT_STEP_MINUTES <= CLOSING_MINUTES; minutes += SLOT_STEP_MINUTES) {
    const time = minutesToTime(minutes);
    const reason = getSlotStatus(bookingState.dateKey, minutes, duration, bookingsOfDay);
    const slot = createElement("label", { className: "time-slot" });
    const input = createElement("input", { attributes: { type: "radio", name: "time", value: time } });
    slot.append(input, createElement("span", { text: time }));

    if (reason) {
      input.disabled = true;
      slot.classList.add(`is-${reason}`);
      slot.title = SLOT_REASONS[reason];
      slot.append(createElement("span", { className: "visually-hidden", text: `, ${SLOT_REASONS[reason]}` }));
    } else {
      availableCount += 1;
      input.checked = time === bookingState.time;
    }
    slots.push(slot);
  }

  if (bookingState.time && !slots.some((slot) => slot.querySelector("input:checked"))) {
    bookingState.time = null;
  }

  if (availableCount === 0) {
    slots.unshift(createElement("p", { className: "field-hint", text: "Bu gün için uygun saat kalmadı. Başka bir gün seç." }));
  }

  timeSlots.replaceChildren(...slots);
}

function describeWeather(code) {
  return WEATHER_DESCRIPTIONS.find((entry) => entry.codes.includes(code)) || { text: "değişken", advice: "" };
}

function updateWeather() {
  if (!bookingState.dateKey) {
    summaryWeather.textContent = "";
    return;
  }
  if (bookingState.weatherStatus === "loading" || bookingState.weatherStatus === "idle") {
    summaryWeather.textContent = "Hava tahmini yükleniyor…";
    return;
  }
  if (bookingState.weatherStatus === "error") {
    summaryWeather.textContent = "Hava tahmini şu an alınamadı.";
    return;
  }

  const forecast = bookingState.weather.get(bookingState.dateKey);
  if (!forecast) {
    summaryWeather.textContent = "Hava tahmini, randevuya 16 günden az kala burada görünür.";
    return;
  }

  const description = describeWeather(forecast.code);
  const temperatures = `${Math.round(forecast.min)}° / ${Math.round(forecast.max)}°`;
  summaryWeather.textContent = `İstanbul hava tahmini: ${description.text}, ${temperatures}. ${description.advice}`.trim();
}

async function loadWeather() {
  if (bookingState.weatherStatus !== "idle") {
    return;
  }
  bookingState.weatherStatus = "loading";
  updateWeather();

  try {
    const response = await fetch(WEATHER_API_URL);
    if (!response.ok) {
      throw new Error(`Hava durumu alınamadı (${response.status})`);
    }
    const data = await response.json();
    bookingState.weather = new Map(
      data.daily.time.map((dateKey, index) => [
        dateKey,
        {
          code: data.daily.weather_code[index],
          max: data.daily.temperature_2m_max[index],
          min: data.daily.temperature_2m_min[index]
        }
      ])
    );
    bookingState.weatherStatus = "ready";
  } catch (error) {
    bookingState.weatherStatus = "error";
  }
  updateWeather();
}

function updateSummary() {
  const service = getSelectedService();
  const barber = getSelectedBarber();

  summary.service.textContent = service ? service.name : "—";
  summary.barber.textContent = barber ? barber.name : "—";
  summary.date.textContent = bookingState.dateKey ? formatLongDate(bookingState.dateKey) : "—";
  summary.time.textContent = bookingState.time || "—";
  summary.duration.textContent = service ? `${service.duration} dk` : "—";
  summary.price.textContent = service ? formatPrice(service.price) : "—";
  updateWeather();
}

function selectDate(dateKey) {
  const date = parseDateKey(dateKey);
  bookingState.dateKey = dateKey;
  bookingState.viewYear = date.getFullYear();
  bookingState.viewMonth = date.getMonth();
  setFieldError(null, errors.date, "");

  renderCalendar();
  renderTimeSlots();
  updateSummary();
  loadWeather();
}

function selectTime(time) {
  bookingState.time = time;
  setFieldError(null, errors.time, "");
  renderTimeSlots();
  updateSummary();
}

function findNextWeekday(weekday) {
  let date = new Date(today);
  while (date.getDay() !== weekday) {
    date = addDays(date, 1);
  }
  return date;
}

function buildDate(day, monthIndex, year) {
  const hasYear = Number.isInteger(year);
  const fullYear = hasYear ? (year < 100 ? 2000 + year : year) : today.getFullYear();
  let date = new Date(fullYear, monthIndex, day);
  if (date.getMonth() !== monthIndex || date.getDate() !== day) {
    return null;
  }
  if (!hasYear && date < today) {
    date = new Date(fullYear + 1, monthIndex, day);
  }
  return date;
}

function parseQuickDate(rawText) {
  let text = ` ${normalizeText(rawText).replace(/\s+/g, " ").trim()} `;
  if (text.trim() === "") {
    return null;
  }

  let date = null;
  let time = null;

  const relativeWords = [
    [/ (obur gun|ertesi gun) /, 2],
    [/ bugun /, 0],
    [/ yarin /, 1]
  ];
  for (const [pattern, offset] of relativeWords) {
    if (pattern.test(text)) {
      date = addDays(today, offset);
      text = text.replace(pattern, " ");
      break;
    }
  }

  if (!date) {
    const weekdayMatch = text.match(/ (pazartesi|cumartesi|carsamba|persembe|pazar|sali|cuma)(ya|ye|a|e)? /);
    if (weekdayMatch) {
      date = findNextWeekday(WEEKDAY_WORDS[weekdayMatch[1]]);
      text = text.replace(weekdayMatch[0], " ");
    }
  }

  if (!date) {
    const monthPattern = new RegExp(` (\\d{1,2}) (${MONTH_WORDS.join("|")})( (\\d{4}))? `);
    const monthMatch = text.match(monthPattern);
    if (monthMatch) {
      date = buildDate(Number(monthMatch[1]), MONTH_WORDS.indexOf(monthMatch[2]), monthMatch[4] ? Number(monthMatch[4]) : undefined);
      text = text.replace(monthMatch[0], " ");
    }
  }

  if (!date) {
    const numericMatch = text.match(/ (\d{1,2})[./](\d{1,2})(?:[./](\d{2,4}))? /);
    if (numericMatch && Number(numericMatch[2]) >= 1 && Number(numericMatch[2]) <= 12) {
      date = buildDate(Number(numericMatch[1]), Number(numericMatch[2]) - 1, numericMatch[3] ? Number(numericMatch[3]) : undefined);
      text = text.replace(numericMatch[0], " ");
    }
  }

  const clockMatch = text.match(/ (?:saat )?([01]?\d|2[0-3])[:.]([0-5]\d) /) || text.match(/ (?:saat|sabah|aksam|ogleden sonra) ([01]?\d|2[0-3]) /);
  if (clockMatch) {
    let hours = Number(clockMatch[1]);
    const minutes = clockMatch[2] ? Number(clockMatch[2]) : 0;
    if ((hours >= 1 && hours <= 7) || (hours < 12 && /aksam|ogleden sonra/.test(text))) {
      hours += 12;
    }
    time = minutesToTime(hours * 60 + minutes);
  }

  if (!date && !time) {
    return null;
  }
  return { date, time };
}

function setQuickDateHint(message, isError = false) {
  quickDateHint.textContent = message;
  quickDateHint.classList.toggle("is-error", isError);
}

function applyQuickDate() {
  const value = quickDateInput.value;
  if (value.trim() === "") {
    setQuickDateHint(QUICK_DATE_HINT);
    return;
  }

  const result = parseQuickDate(value);
  if (!result) {
    setQuickDateHint("Anlayamadım. Şöyle yazabilirsin: yarın 15:00, cuma 11:30, 18 aralık 14:00", true);
    return;
  }

  if (result.date) {
    const status = getDayStatus(result.date);
    const dateKey = toDateKey(result.date);
    if (!status.available) {
      setQuickDateHint(`${formatLongDate(dateKey)} seçilemez: ${status.label}.`, true);
      return;
    }
    if (dateKey !== bookingState.dateKey) {
      selectDate(dateKey);
    }
  } else if (!bookingState.dateKey) {
    setQuickDateHint("Saati anladım, bir de gün yaz: yarın, cuma, 18 aralık…", true);
    return;
  }

  const dayText = shortDateFormatter.format(parseDateKey(bookingState.dateKey));

  if (!result.time) {
    setQuickDateHint(`${dayText} seçildi. Şimdi aşağıdan saat seç.`);
    return;
  }

  const minutes = timeToMinutes(result.time);
  const isBookable = minutes >= OPENING_MINUTES && minutes < CLOSING_MINUTES && minutes % SLOT_STEP_MINUTES === 0 && isTimeAvailable(bookingState.dateKey, result.time);
  if (!isBookable && bookingState.time) {
    bookingState.time = null;
    renderTimeSlots();
    updateSummary();
  }

  if (minutes < OPENING_MINUTES || minutes >= CLOSING_MINUTES) {
    setQuickDateHint(`${dayText} seçildi. ${result.time} çalışma saatlerimizin dışında (09:00 – 20:00).`, true);
    return;
  }
  if (minutes % SLOT_STEP_MINUTES !== 0) {
    setQuickDateHint(`${dayText} seçildi. Randevular yarım saatte bir başlar: 15:00, 15:30 gibi.`, true);
    return;
  }
  if (!isTimeAvailable(bookingState.dateKey, result.time)) {
    setQuickDateHint(`${dayText} seçildi ama ${result.time} uygun değil. Aşağıdan başka bir saat seç.`, true);
    return;
  }

  selectTime(result.time);
  setQuickDateHint(`${dayText}, ${result.time} seçildi.`);
}

async function loadHolidays() {
  showLoading(holidayStatus, "Resmî tatiller kontrol ediliyor…");
  const years = [...new Set([today.getFullYear(), lastBookableDay.getFullYear()])];

  try {
    const lists = await Promise.all(
      years.map(async (year) => {
        const response = await fetch(`${HOLIDAY_API_URL}/${year}/TR`);
        if (!response.ok) {
          throw new Error(`Tatil listesi alınamadı (${response.status})`);
        }
        return response.json();
      })
    );

    bookingState.holidays = new Map(lists.flat().map((holiday) => [holiday.date, holiday.localName]));
    showHolidaySummary();
  } catch (error) {
    showError(
      holidayStatus,
      "Resmî tatil listesi alınamadı. Pazar günleri yine kapalı; tatil günleri için bizi arayabilirsin.",
      loadHolidays
    );
  }

  renderCalendar();
  rejectSelectedHoliday();
}

function showHolidaySummary() {
  const upcoming = [...bookingState.holidays.entries()]
    .filter(([dateKey]) => {
      const date = parseDateKey(dateKey);
      return date >= today && date <= lastBookableDay;
    })
    .map(([dateKey, name]) => `${shortDateFormatter.format(parseDateKey(dateKey))} ${name}`);

  clearStatus(holidayStatus);
  holidayStatus.textContent = upcoming.length > 0
    ? `Resmî tatillerde kapalıyız. Önümüzdeki ${BOOKING_WINDOW_DAYS} günde: ${upcoming.join(", ")}.`
    : `Önümüzdeki ${BOOKING_WINDOW_DAYS} günde resmî tatil yok.`;
}

function rejectSelectedHoliday() {
  if (!bookingState.dateKey) {
    return;
  }
  const status = getDayStatus(parseDateKey(bookingState.dateKey));
  if (status.available) {
    return;
  }
  setFieldError(null, errors.date, `Seçtiğin gün kapalı (${status.label}). Başka bir gün seç.`);
  bookingState.dateKey = null;
  bookingState.time = null;
  renderCalendar();
  renderTimeSlots();
  updateSummary();
}

function validateName(input) {
  const value = input.value.trim();
  if (value === "") {
    return "Adını ve soyadını yaz.";
  }
  if (value.length < 3) {
    return "Ad soyad en az 3 harf olmalı.";
  }
  if (!/^[\p{L}\s.'-]+$/u.test(value)) {
    return "Ad soyad yalnızca harflerden oluşmalı.";
  }
  return "";
}

function validateEmail(input) {
  const value = input.value.trim();
  if (value === "") {
    return "E-posta adresini yaz.";
  }
  if (input.validity.typeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
    return "Geçerli bir e-posta yaz (ornek@mail.com).";
  }
  return "";
}

function validateSelections() {
  const problems = [];

  if (!bookingState.serviceId) {
    problems.push({ error: errors.service, message: "Bir hizmet seç.", focus: serviceOptions.querySelector("input") });
  }
  if (!bookingState.barberId) {
    problems.push({ error: errors.barber, message: "Bir usta seç.", focus: barberOptions.querySelector("input") });
  }
  if (!bookingState.dateKey) {
    problems.push({ error: errors.date, message: "Takvimden bir gün seç.", focus: calendarGrid.querySelector("button:not(:disabled)") || quickDateInput });
  }
  if (bookingState.dateKey && !bookingState.time) {
    problems.push({ error: errors.time, message: "Bir saat seç.", focus: timeSlots.querySelector("input:not(:disabled)") });
  }
  if (bookingState.dateKey && bookingState.time && !isTimeAvailable(bookingState.dateKey, bookingState.time)) {
    bookingState.time = null;
    renderTimeSlots();
    updateSummary();
    problems.push({ error: errors.time, message: "Bu saat artık uygun değil, başka bir saat seç.", focus: timeSlots.querySelector("input:not(:disabled)") });
  }

  return problems;
}

function validateBookingForm() {
  [errors.service, errors.barber, errors.date, errors.time].forEach((element) => setFieldError(null, element, ""));
  const problems = validateSelections();
  problems.forEach((problem) => setFieldError(null, problem.error, problem.message));

  contactFields.forEach((field) => {
    const message = field.validate(field.input);
    setFieldError(field.input, field.error, message);
    if (message) {
      problems.push({ focus: field.input });
    }
  });

  const consentMessage = consentInput.checked ? "" : "Devam etmek için onay kutusunu işaretle.";
  setFieldError(consentInput, errors.consent, consentMessage);
  if (consentMessage) {
    problems.push({ focus: consentInput });
  }

  return problems;
}

function generateConfirmationCode(bookings) {
  const usedCodes = new Set(bookings.map((booking) => booking.code));
  const randomValues = new Uint16Array(1);
  let code = "";
  do {
    crypto.getRandomValues(randomValues);
    code = String(randomValues[0] % 10000).padStart(4, "0");
  } while (usedCodes.has(code));
  return code;
}

function animateConfirmationCode(code) {
  const boxes = createElement("div", { className: "code-row", attributes: { "aria-hidden": "true" } });
  const digits = [...code].map(() => createElement("span", { className: "code-box", text: "0" }));
  boxes.append(...digits);
  const spokenCode = createElement("span", { className: "visually-hidden", text: `Onay kodun ${[...code].join(" ")}` });
  confirmationCode.replaceChildren(boxes, spokenCode);

  if (prefersReducedMotion()) {
    digits.forEach((box, index) => {
      box.textContent = code[index];
      box.classList.add("is-locked");
    });
    return;
  }

  const startTime = performance.now();
  const tick = (now) => {
    const elapsed = now - startTime;
    let finished = true;
    digits.forEach((box, index) => {
      if (elapsed >= 450 + index * 320) {
        if (!box.classList.contains("is-locked")) {
          box.textContent = code[index];
          box.classList.add("is-locked");
        }
      } else {
        finished = false;
        box.textContent = String(Math.floor(Math.random() * 10));
      }
    });
    if (!finished) {
      window.setTimeout(() => requestAnimationFrame(tick), 55);
    }
  };
  requestAnimationFrame(tick);
}

function showSuccess(booking) {
  bookingSection.hidden = true;
  successSection.hidden = false;
  animateConfirmationCode(booking.code);
  successDetail.textContent = `${booking.serviceName}, ${booking.barberName} · ${formatLongDate(booking.date)}, ${booking.time}. Bu kodu not al; Randevularım sayfasında telefon numaranla birlikte sorgulayabilir ya da iptal edebilirsin.`;

  const myBookingsLink = successSection.querySelector('a[href^="randevularim.html"]');
  if (myBookingsLink) {
    myBookingsLink.href = `randevularim.html?kod=${booking.code}`;
  }

  successTitle.setAttribute("tabindex", "-1");
  successSection.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  successTitle.focus({ preventScroll: true });
}

function handleSubmit(event) {
  event.preventDefault();
  bookingState.submitted = true;

  const problems = validateBookingForm();
  if (problems.length > 0) {
    bookingFeedback.className = "form-feedback is-error";
    bookingFeedback.textContent = `Randevuyu tamamlamak için ${problems.length} alanı düzeltmen gerekiyor. İşaretli yerlere bak.`;
    const firstFocus = problems.find((problem) => problem.focus);
    if (firstFocus) {
      firstFocus.focus.focus();
    }
    return;
  }

  const service = getSelectedService();
  const barber = getSelectedBarber();
  const bookings = readBookings();
  const booking = {
    code: generateConfirmationCode(bookings),
    serviceId: service.id,
    serviceName: service.name,
    barberId: barber.id,
    barberName: barber.name,
    date: bookingState.dateKey,
    time: bookingState.time,
    duration: service.duration,
    price: service.price,
    name: nameInput.value.trim(),
    phone: normalizePhone(phoneInput.value),
    email: emailInput.value.trim(),
    note: noteInput.value.trim(),
    status: "active",
    createdAt: new Date().toISOString()
  };

  if (!saveBookings([...bookings, booking])) {
    bookingFeedback.className = "form-feedback is-error";
    bookingFeedback.textContent = "Randevu kaydedilemedi. Tarayıcın yerel depolamaya izin vermiyor olabilir.";
    return;
  }

  writeJsonStorage(CUSTOMER_STORAGE_KEY, { name: booking.name, phone: phoneInput.value.trim(), email: booking.email });
  bookingFeedback.className = "form-feedback is-success";
  bookingFeedback.textContent = "Randevun alındı.";
  showSuccess(booking);
}

function handleServiceChange(event) {
  bookingState.serviceId = event.target.value;
  setFieldError(null, errors.service, "");
  renderTimeSlots();
  updateSummary();
}

function handleBarberChange(event) {
  bookingState.barberId = event.target.value;
  setFieldError(null, errors.barber, "");
  renderTimeSlots();
  updateSummary();
}

function handleCalendarClick(event) {
  const dayButton = event.target.closest(".calendar-day");
  if (dayButton && !dayButton.disabled) {
    selectDate(dayButton.dataset.date);
  }
}

function handleTimeChange(event) {
  if (event.target.name === "time") {
    selectTime(event.target.value);
  }
}

function changeMonth(step) {
  const target = new Date(bookingState.viewYear, bookingState.viewMonth + step, 1);
  bookingState.viewYear = target.getFullYear();
  bookingState.viewMonth = target.getMonth();
  renderCalendar();
}

function handleQuickDateInput() {
  window.clearTimeout(quickDateTimer);
  quickDateTimer = window.setTimeout(applyQuickDate, 300);
}

function handleQuickDateKeydown(event) {
  if (event.key === "Enter") {
    event.preventDefault();
    window.clearTimeout(quickDateTimer);
    applyQuickDate();
  }
}

function setupContactValidation() {
  contactFields.forEach((field) => {
    field.input.setAttribute("aria-describedby", field.error.id);
    field.input.addEventListener("blur", () => {
      if (field.input.value.trim() !== "" || bookingState.submitted) {
        setFieldError(field.input, field.error, field.validate(field.input));
      }
    });
    field.input.addEventListener("input", () => {
      if (field.input.getAttribute("aria-invalid") === "true") {
        setFieldError(field.input, field.error, field.validate(field.input));
      }
    });
  });

  consentInput.setAttribute("aria-describedby", errors.consent.id);
  consentInput.addEventListener("change", () => {
    if (consentInput.checked) {
      setFieldError(consentInput, errors.consent, "");
    }
  });
}

function restoreCustomer() {
  const customer = readJsonStorage(CUSTOMER_STORAGE_KEY, null);
  if (!customer) {
    return;
  }
  if (!nameInput.value && typeof customer.name === "string") {
    nameInput.value = customer.name;
  }
  if (!phoneInput.value && typeof customer.phone === "string") {
    phoneInput.value = customer.phone;
  }
  if (!emailInput.value && typeof customer.email === "string") {
    emailInput.value = customer.email;
  }
}

function applyUrlParams() {
  const params = new URLSearchParams(window.location.search);

  const serviceId = params.get("hizmet");
  if (serviceId && checkRadio(serviceOptions, serviceId)) {
    bookingState.serviceId = serviceId;
  }

  const barberId = params.get("usta");
  if (barberId && checkRadio(barberOptions, barberId)) {
    bookingState.barberId = barberId;
  }

  const model = bookingState.gallery.find((item) => item.id === params.get("model"));
  if (model && noteInput.value.trim() === "") {
    noteInput.value = `Galeriden seçtiğim model: ${model.title}`;
  }

  const dateKey = params.get("tarih");
  if (dateKey && isValidDateKey(dateKey) && getDayStatus(parseDateKey(dateKey)).available) {
    selectDate(dateKey);
    const time = params.get("saat");
    if (time && /^\d{2}:\d{2}$/.test(time) && isTimeAvailable(dateKey, time)) {
      selectTime(time);
    }
  }
}

async function initBookingPage() {
  const loadingBox = createElement("p", { className: "status-box" });
  serviceOptions.replaceChildren(loadingBox);
  showLoading(loadingBox, "Hizmetler ve ustalar yükleniyor…");

  try {
    const data = await loadSiteData();
    bookingState.services = data.services;
    bookingState.barbers = data.barbers;
    bookingState.gallery = data.gallery;
    renderServiceOptions();
    renderBarberOptions();
    applyUrlParams();
    renderTimeSlots();
    updateSummary();
  } catch (error) {
    showError(loadingBox, "Hizmet listesi şu an yüklenemedi. Bağlantını kontrol edip tekrar dene.", initBookingPage);
  }
}

bookingForm.noValidate = true;
bookingForm.addEventListener("submit", handleSubmit);
serviceOptions.addEventListener("change", handleServiceChange);
barberOptions.addEventListener("change", handleBarberChange);
calendarGrid.addEventListener("click", handleCalendarClick);
timeSlots.addEventListener("change", handleTimeChange);
prevMonthButton.addEventListener("click", () => changeMonth(-1));
nextMonthButton.addEventListener("click", () => changeMonth(1));
quickDateInput.addEventListener("input", handleQuickDateInput);
quickDateInput.addEventListener("keydown", handleQuickDateKeydown);

setupContactValidation();
restoreCustomer();
renderCalendar();
initBookingPage();
loadHolidays();
