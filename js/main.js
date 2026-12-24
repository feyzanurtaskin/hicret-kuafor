const THEME_STORAGE_KEY = "hicret-theme";
const DATA_URL = "data/data.json";
const OFFLINE_DATA_URL = "data/data.js";
const rootElement = document.documentElement;
const darkSchemeQuery = window.matchMedia("(prefers-color-scheme: dark)");
const desktopQuery = window.matchMedia("(min-width: 1024px)");

rootElement.classList.add("js");

function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch (error) {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (error) {
    return false;
  }
}

function readJsonStorage(key, fallbackValue) {
  const storedValue = readStorage(key);
  if (!storedValue) {
    return fallbackValue;
  }
  try {
    return JSON.parse(storedValue);
  } catch (error) {
    return fallbackValue;
  }
}

function writeJsonStorage(key, value) {
  return writeStorage(key, JSON.stringify(value));
}

let siteDataPromise = null;

async function fetchSiteData() {
  const response = await fetch(DATA_URL);
  if (!response.ok) {
    throw new Error(`Veri dosyası alınamadı (${response.status})`);
  }
  return response.json();
}

function loadOfflineSiteData() {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = OFFLINE_DATA_URL;
    script.addEventListener("load", () => resolve(window.siteData));
    script.addEventListener("error", () => reject(new Error("Yedek veri dosyası açılamadı")));
    document.head.append(script);
  });
}

function loadSiteData() {
  if (!siteDataPromise) {
    const isOpenedFromDisk = window.location.protocol === "file:";
    const request = isOpenedFromDisk ? loadOfflineSiteData() : fetchSiteData();
    siteDataPromise = request.catch((error) => {
      siteDataPromise = null;
      throw error;
    });
  }
  return siteDataPromise;
}

function createElement(tagName, options = {}) {
  const element = document.createElement(tagName);
  if (options.className) {
    element.className = options.className;
  }
  if (options.text !== undefined) {
    element.textContent = options.text;
  }
  if (options.attributes) {
    Object.entries(options.attributes).forEach(([name, value]) => {
      element.setAttribute(name, value);
    });
  }
  return element;
}

function showLoading(statusBox, message = "Yükleniyor…") {
  statusBox.classList.remove("is-error");
  const pole = createElement("span", { className: "barber-pole", attributes: { "aria-hidden": "true" } });
  statusBox.replaceChildren(pole, createElement("span", { text: message }));
}

function showError(statusBox, message, onRetry) {
  statusBox.classList.add("is-error");
  statusBox.replaceChildren(createElement("span", { text: message }));

  if (onRetry) {
    const retryButton = createElement("button", {
      className: "btn btn-small",
      text: "Tekrar dene",
      attributes: { type: "button" }
    });
    retryButton.addEventListener("click", onRetry);
    statusBox.append(retryButton);
  }
}

function clearStatus(statusBox) {
  statusBox.classList.remove("is-error");
  statusBox.replaceChildren();
}

const priceFormatter = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 0
});

function formatPrice(amount) {
  return priceFormatter.format(amount);
}

function normalizeText(text) {
  return text
    .toLocaleLowerCase("tr")
    .replaceAll("ı", "i")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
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

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const REVEAL_SELECTOR = [
  ".section-title",
  ".feature-card",
  ".featured-card",
  ".team-card",
  ".faq-item",
  ".cta-banner",
  ".compare",
  ".gallery-card",
  ".booking-step",
  ".booking-card",
  ".contact-form",
  ".contact-info",
  ".lookup-form"
].join(", ");

function setupRevealOnScroll() {
  const main = document.getElementById("main");
  if (!main || prefersReducedMotion() || !("IntersectionObserver" in window)) {
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
  );

  const prepare = (element) => {
    if (element.classList.contains("reveal")) {
      return;
    }
    const box = element.getBoundingClientRect();
    if (box.top < window.innerHeight * 0.9 && box.bottom > 0) {
      return;
    }
    const siblings = element.parentElement ? [...element.parentElement.children] : [];
    const order = Math.max(siblings.indexOf(element), 0) % 4;
    element.style.setProperty("--reveal-delay", `${order * 90}ms`);
    element.classList.add("reveal");
    observer.observe(element);
  };

  main.querySelectorAll(REVEAL_SELECTOR).forEach(prepare);

  new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (!(node instanceof Element)) {
          return;
        }
        if (node.matches(REVEAL_SELECTOR)) {
          prepare(node);
        }
        node.querySelectorAll(REVEAL_SELECTOR).forEach(prepare);
      });
    });
  }).observe(main, { childList: true, subtree: true });
}

function getPreferredTheme() {
  const storedTheme = readStorage(THEME_STORAGE_KEY);
  if (storedTheme === "light" || storedTheme === "dark") {
    return storedTheme;
  }
  return darkSchemeQuery.matches ? "dark" : "light";
}

function applyTheme(theme) {
  rootElement.dataset.theme = theme;

  const themeToggle = document.getElementById("theme-toggle");
  if (themeToggle) {
    const label = theme === "dark" ? "Aydınlık temaya geç" : "Karanlık temaya geç";
    themeToggle.setAttribute("aria-label", label);
    themeToggle.title = label;
  }
}

function setupThemeToggle() {
  const themeToggle = document.getElementById("theme-toggle");
  if (!themeToggle) {
    return;
  }

  themeToggle.addEventListener("click", () => {
    const nextTheme = rootElement.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(nextTheme);
    writeStorage(THEME_STORAGE_KEY, nextTheme);
  });

  darkSchemeQuery.addEventListener("change", (event) => {
    if (!readStorage(THEME_STORAGE_KEY)) {
      applyTheme(event.matches ? "dark" : "light");
    }
  });
}

function setupNavigation() {
  const navToggle = document.getElementById("nav-toggle");
  const siteNav = document.getElementById("site-nav");
  if (!navToggle || !siteNav) {
    return;
  }

  function setMenuOpen(isOpen) {
    siteNav.classList.toggle("is-open", isOpen);
    navToggle.setAttribute("aria-expanded", String(isOpen));
    navToggle.setAttribute("aria-label", isOpen ? "Menüyü kapat" : "Menüyü aç");
  }

  function isMenuOpen() {
    return siteNav.classList.contains("is-open");
  }

  navToggle.addEventListener("click", () => {
    setMenuOpen(!isMenuOpen());
  });

  siteNav.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      setMenuOpen(false);
    }
  });

  document.addEventListener("click", (event) => {
    if (isMenuOpen() && !event.target.closest(".site-header")) {
      setMenuOpen(false);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isMenuOpen()) {
      setMenuOpen(false);
      navToggle.focus();
    }
  });

  desktopQuery.addEventListener("change", (event) => {
    if (event.matches) {
      setMenuOpen(false);
    }
  });
}

applyTheme(getPreferredTheme());

document.addEventListener("DOMContentLoaded", () => {
  applyTheme(rootElement.dataset.theme);
  setupThemeToggle();
  setupNavigation();
  setupRevealOnScroll();
});
