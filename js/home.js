const OPENING_HOUR = 9;
const CLOSING_HOUR = 20;
const SLOT_MINUTES = 30;
const CLOSED_WEEKDAY = 0;

const featuredList = document.getElementById("featured-services");
const featuredStatus = document.getElementById("featured-status");
const teamList = document.getElementById("team-list");
const faqList = document.getElementById("faq-list");
const flapBoard = document.getElementById("flap-board");

const weekdayFormatter = new Intl.DateTimeFormat("tr-TR", { weekday: "long" });
const timeFormatter = new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit" });

function createFeaturedCard(service) {
  const card = createElement("article", { className: "featured-card" });

  const media = createElement("figure", { className: "featured-media" });
  media.append(
    createElement("img", {
      attributes: { src: service.image, alt: service.imageAlt, width: "900", height: "600", loading: "lazy" }
    })
  );

  const body = createElement("div", { className: "featured-body" });
  const name = createElement("h3", { className: "service-name", text: service.name });
  const description = createElement("p", { className: "service-description", text: service.description });

  const foot = createElement("div", { className: "service-card-foot" });
  const price = createElement("p", { className: "service-price" });
  price.append(
    createElement("span", { className: "price-value", text: formatPrice(service.price) }),
    createElement("span", { className: "price-note", text: `${service.duration} dk` })
  );
  foot.append(
    price,
    createElement("a", {
      className: "link-arrow",
      text: "Randevu al",
      attributes: { href: `randevu.html?hizmet=${encodeURIComponent(service.id)}` }
    })
  );

  body.append(name, description, foot);
  card.append(media, body);
  return card;
}

function createTeamCard(barber) {
  const card = createElement("article", { className: "team-card" });

  const photo = createElement("figure", { className: "team-photo" });
  photo.append(
    createElement("img", {
      attributes: { src: barber.image, alt: barber.imageAlt, width: "600", height: "750", loading: "lazy" }
    })
  );

  card.append(
    photo,
    createElement("h3", { className: "team-name", text: barber.name }),
    createElement("p", { className: "team-specialty", text: barber.specialty }),
    createElement("a", {
      className: "link-arrow",
      text: "Bu ustadan randevu al",
      attributes: { href: `randevu.html?usta=${encodeURIComponent(barber.id)}` }
    })
  );
  return card;
}

function createFaqItem(entry) {
  const item = createElement("details", { className: "faq-item" });
  item.append(
    createElement("summary", { text: entry.question }),
    createElement("p", { text: entry.answer })
  );
  return item;
}

function getNextOpenSlot(fromDate) {
  const slot = new Date(fromDate);
  slot.setSeconds(0, 0);

  const minutesPastSlot = slot.getMinutes() % SLOT_MINUTES;
  if (minutesPastSlot !== 0) {
    slot.setMinutes(slot.getMinutes() + SLOT_MINUTES - minutesPastSlot);
  }

  for (let attempt = 0; attempt < 14; attempt += 1) {
    const lastStart = CLOSING_HOUR * 60 - SLOT_MINUTES;
    const minutesOfDay = slot.getHours() * 60 + slot.getMinutes();

    if (slot.getDay() !== CLOSED_WEEKDAY && minutesOfDay <= lastStart) {
      if (minutesOfDay < OPENING_HOUR * 60) {
        slot.setHours(OPENING_HOUR, 0, 0, 0);
      }
      return slot;
    }

    slot.setDate(slot.getDate() + 1);
    slot.setHours(OPENING_HOUR, 0, 0, 0);
  }

  return slot;
}

function describeDay(date, today) {
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const startOfDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dayDifference = Math.round((startOfDate - startOfToday) / 86400000);

  if (dayDifference === 0) {
    return "Bugün";
  }
  if (dayDifference === 1) {
    return "Yarın";
  }
  return weekdayFormatter.format(date);
}

function renderFlapBoard(text) {
  const characters = [...text.toLocaleUpperCase("tr")].map((character, index) => {
    const flap = createElement("span", {
      className: character === " " ? "flap-char is-space" : "flap-char",
      text: character
    });
    flap.style.animationDelay = `${index * 45}ms`;
    return flap;
  });

  const visualText = createElement("span", { className: "flap-row", attributes: { "aria-hidden": "true" } });
  visualText.append(...characters);
  flapBoard.replaceChildren(visualText, createElement("span", { className: "visually-hidden", text }));
}

function showNextSlot() {
  const now = new Date();
  const nextSlot = getNextOpenSlot(now);
  const time = timeFormatter.format(nextSlot);
  renderFlapBoard(`${describeDay(nextSlot, now)} ${time}`);

  const bookingLink = document.querySelector(".next-slot a");
  if (bookingLink) {
    const month = String(nextSlot.getMonth() + 1).padStart(2, "0");
    const day = String(nextSlot.getDate()).padStart(2, "0");
    bookingLink.href = `randevu.html?tarih=${nextSlot.getFullYear()}-${month}-${day}&saat=${encodeURIComponent(time)}`;
  }
}

async function initHomePage() {
  showLoading(featuredStatus, "Hizmetler yükleniyor…");

  try {
    const data = await loadSiteData();
    clearStatus(featuredStatus);
    featuredList.replaceChildren(...data.services.filter((service) => service.featured).map(createFeaturedCard));
    teamList.replaceChildren(...data.barbers.map(createTeamCard));
    faqList.replaceChildren(...data.faq.map(createFaqItem));
  } catch (error) {
    showError(featuredStatus, "İçerik şu an yüklenemedi. Bağlantını kontrol edip tekrar dene.", initHomePage);
    teamList.replaceChildren(createElement("p", { className: "empty-state", text: "Ustalar şu an yüklenemedi." }));
    faqList.replaceChildren(createElement("p", { className: "empty-state", text: "Sorular şu an yüklenemedi." }));
  }
}

function setupSteamyMirror() {
  const mirror = document.querySelector(".hero-mirror");
  const canvas = document.getElementById("mirror-canvas");
  const hint = mirror ? mirror.querySelector(".mirror-hint") : null;
  if (!mirror || !canvas || !canvas.getContext) {
    return;
  }

  const context = canvas.getContext("2d");
  const reduceMotion = prefersReducedMotion();
  const fogColor = "rgba(238, 232, 222, 0.82)";
  let width = 0;
  let height = 0;
  let lastPoint = null;
  let wipedDistance = 0;
  let regrowTimer = null;

  function paintFog(alpha) {
    context.save();
    context.globalCompositeOperation = "source-over";
    context.globalAlpha = alpha;
    context.fillStyle = fogColor;
    context.fillRect(0, 0, width, height);

    if (alpha === 1) {
      const glow = context.createRadialGradient(width * 0.3, height * 0.25, 0, width * 0.3, height * 0.25, width * 0.9);
      glow.addColorStop(0, "rgba(255, 255, 255, 0.35)");
      glow.addColorStop(1, "rgba(255, 255, 255, 0)");
      context.fillStyle = glow;
      context.fillRect(0, 0, width, height);

      for (let index = 0; index < 140; index += 1) {
        const radius = Math.random() * 2.2 + 0.4;
        context.beginPath();
        context.arc(Math.random() * width, Math.random() * height, radius, 0, Math.PI * 2);
        context.fillStyle = `rgba(255, 255, 255, ${(Math.random() * 0.5 + 0.2).toFixed(2)})`;
        context.fill();
      }
    }
    context.restore();
  }

  function resizeCanvas() {
    const box = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = box.width;
    height = box.height;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    paintFog(1);
  }

  function wipe(from, to) {
    context.save();
    context.globalCompositeOperation = "destination-out";
    context.lineCap = "round";
    context.lineJoin = "round";
    context.lineWidth = Math.max(width * 0.16, 44);
    context.strokeStyle = "rgba(0, 0, 0, 0.9)";
    context.shadowColor = "rgba(0, 0, 0, 1)";
    context.shadowBlur = 18;
    context.beginPath();
    context.moveTo(from.x, from.y);
    context.lineTo(to.x, to.y);
    context.stroke();
    context.restore();

    wipedDistance += Math.hypot(to.x - from.x, to.y - from.y);
    if (wipedDistance > width * 2.5) {
      mirror.classList.add("is-wiped");
    }
  }

  function getPoint(event) {
    const box = canvas.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  }

  function handlePointerMove(event) {
    const point = getPoint(event);
    wipe(lastPoint || point, point);
    lastPoint = point;
  }

  function handlePointerLeave() {
    lastPoint = null;
  }

  function regrowFog() {
    if (document.hidden) {
      return;
    }
    paintFog(0.018);
  }

  resizeCanvas();
  mirror.classList.add("is-ready");
  if (hint) {
    hint.textContent = window.matchMedia("(pointer: coarse)").matches
      ? "Buğuyu silmek için parmağını gezdir"
      : "Buğuyu silmek için imleçle üzerinde gezin";
  }

  canvas.addEventListener("pointermove", handlePointerMove);
  canvas.addEventListener("pointerdown", handlePointerMove);
  canvas.addEventListener("pointerleave", handlePointerLeave);
  canvas.addEventListener("pointerup", handlePointerLeave);
  canvas.addEventListener("pointercancel", handlePointerLeave);

  if ("ResizeObserver" in window) {
    let lastWidth = width;
    new ResizeObserver(() => {
      if (Math.abs(canvas.getBoundingClientRect().width - lastWidth) > 1) {
        lastWidth = canvas.getBoundingClientRect().width;
        resizeCanvas();
      }
    }).observe(canvas);
  }

  if (!reduceMotion) {
    regrowTimer = window.setInterval(regrowFog, 140);
    window.addEventListener("pagehide", () => window.clearInterval(regrowTimer));
  }
}

showNextSlot();
setupSteamyMirror();
initHomePage();
