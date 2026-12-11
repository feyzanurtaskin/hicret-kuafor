const PRICE_MODE_STORAGE_KEY = "hicret-price-mode";

const serviceList = document.getElementById("service-list");
const serviceStatus = document.getElementById("service-status");
const serviceCount = document.getElementById("service-count");
const searchInput = document.getElementById("service-search");
const categoryFilters = document.getElementById("category-filters");
const priceModeInputs = document.querySelectorAll('input[name="price-mode"]');

const serviceState = {
  services: [],
  categories: [],
  activeCategory: "all",
  searchTerm: "",
  priceMode: readStorage(PRICE_MODE_STORAGE_KEY) === "package" ? "package" : "single",
  packageDiscount: 0,
  packageSessions: 4
};

function getCategoryLabel(categoryId) {
  const category = serviceState.categories.find((item) => item.id === categoryId);
  return category ? category.label : "";
}

function getPackagePrice(price) {
  return Math.round((price * (1 - serviceState.packageDiscount)) / 10) * 10;
}

function getDisplayedPrice(service) {
  return serviceState.priceMode === "package" ? getPackagePrice(service.price) : service.price;
}

function getPriceNote() {
  return serviceState.priceMode === "package"
    ? `seans başı · ${serviceState.packageSessions} seanslık paket`
    : "tek seans";
}

function createServiceCard(service) {
  const card = createElement("article", { className: "service-card" });

  const head = createElement("div", { className: "service-card-head" });
  head.append(
    createElement("span", { className: "service-tag", text: getCategoryLabel(service.category) }),
    createElement("span", { className: "service-duration", text: `${service.duration} dk` })
  );

  const name = createElement("h3", { className: "service-name", text: service.name });
  const description = createElement("p", { className: "service-description", text: service.description });

  const price = createElement("p", { className: "service-price" });
  price.append(
    createElement("span", {
      className: "price-value",
      text: formatPrice(getDisplayedPrice(service)),
      attributes: { "data-service-id": service.id }
    }),
    createElement("span", { className: "price-note", text: getPriceNote() })
  );

  const bookingLink = createElement("a", {
    className: "link-arrow",
    text: "Randevu al",
    attributes: { href: `randevu.html?hizmet=${encodeURIComponent(service.id)}` }
  });

  const foot = createElement("div", { className: "service-card-foot" });
  foot.append(price, bookingLink);

  card.append(head, name, description, foot);
  return card;
}

function getFilteredServices() {
  const searchTerm = normalizeText(serviceState.searchTerm.trim());

  return serviceState.services.filter((service) => {
    const matchesCategory = serviceState.activeCategory === "all" || service.category === serviceState.activeCategory;
    const searchableText = normalizeText(`${service.name} ${service.description} ${getCategoryLabel(service.category)}`);
    return matchesCategory && searchableText.includes(searchTerm);
  });
}

function renderServices() {
  const filteredServices = getFilteredServices();

  if (filteredServices.length === 0) {
    serviceList.replaceChildren(
      createElement("p", {
        className: "empty-state",
        text: "Aramana uygun hizmet bulunamadı. Farklı bir kelime dene ya da filtreyi kaldır."
      })
    );
  } else {
    serviceList.replaceChildren(...filteredServices.map(createServiceCard));
  }

  serviceCount.textContent = `${filteredServices.length} / ${serviceState.services.length} hizmet gösteriliyor`;
}

function renderCategoryFilters() {
  const allCategories = [{ id: "all", label: "Tümü" }, ...serviceState.categories];

  const buttons = allCategories.map((category) =>
    createElement("button", {
      className: "chip",
      text: category.label,
      attributes: {
        type: "button",
        "data-category": category.id,
        "aria-pressed": String(category.id === serviceState.activeCategory)
      }
    })
  );

  categoryFilters.replaceChildren(...buttons);
}

function updatePriceTexts() {
  serviceList.querySelectorAll(".price-value").forEach((priceElement) => {
    const service = serviceState.services.find((item) => item.id === priceElement.dataset.serviceId);
    priceElement.textContent = formatPrice(getDisplayedPrice(service));
  });
  serviceList.querySelectorAll(".price-note").forEach((noteElement) => {
    noteElement.textContent = getPriceNote();
  });
}

function flipPrices() {
  if (prefersReducedMotion()) {
    updatePriceTexts();
    return;
  }

  const priceElements = serviceList.querySelectorAll(".price-value");
  priceElements.forEach((priceElement, index) => {
    priceElement.classList.remove("is-flipping");
    void priceElement.offsetWidth;
    priceElement.style.animationDelay = `${index * 35}ms`;
    priceElement.classList.add("is-flipping");
  });

  window.setTimeout(updatePriceTexts, 180);
}

function handleCategoryClick(event) {
  const button = event.target.closest("[data-category]");
  if (!button) {
    return;
  }

  serviceState.activeCategory = button.dataset.category;
  categoryFilters.querySelectorAll("[data-category]").forEach((item) => {
    item.setAttribute("aria-pressed", String(item === button));
  });
  renderServices();
}

function handleSearchInput(event) {
  serviceState.searchTerm = event.target.value;
  renderServices();
}

function handlePriceModeChange(event) {
  serviceState.priceMode = event.target.value;
  writeStorage(PRICE_MODE_STORAGE_KEY, serviceState.priceMode);
  flipPrices();
}

async function initServicesPage() {
  showLoading(serviceStatus, "Hizmetler yükleniyor…");
  serviceCount.textContent = "";

  try {
    const data = await loadSiteData();
    serviceState.services = data.services;
    serviceState.categories = data.categories;
    serviceState.packageDiscount = data.packageDiscount;
    serviceState.packageSessions = data.packageSessions;

    clearStatus(serviceStatus);
    renderCategoryFilters();
    renderServices();
  } catch (error) {
    serviceList.replaceChildren();
    showError(serviceStatus, "Hizmet listesi şu an yüklenemedi. Bağlantını kontrol edip tekrar dene.", initServicesPage);
  }
}

priceModeInputs.forEach((input) => {
  input.checked = input.value === serviceState.priceMode;
  input.addEventListener("change", handlePriceModeChange);
});
searchInput.addEventListener("input", handleSearchInput);
categoryFilters.addEventListener("click", handleCategoryClick);

initServicesPage();
