const THEME_STORAGE_KEY = "hicret-theme";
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
});
