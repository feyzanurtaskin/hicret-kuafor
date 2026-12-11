const FAVORITES_STORAGE_KEY = "hicret-favorites";
const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

const galleryGrid = document.getElementById("gallery-grid");
const galleryStatus = document.getElementById("gallery-status");
const galleryFilters = document.getElementById("gallery-filters");
const favoritesOnlyButton = document.getElementById("favorites-only");
const compareBox = document.getElementById("compare");
const compareRange = document.getElementById("compare-range");

const galleryState = {
  items: [],
  styles: [],
  services: [],
  activeStyle: "all",
  favoritesOnly: false,
  favorites: new Set(readJsonStorage(FAVORITES_STORAGE_KEY, []))
};

function getStyleLabel(styleId) {
  const style = galleryState.styles.find((item) => item.id === styleId);
  return style ? style.label : "";
}

function getServiceName(serviceId) {
  const service = galleryState.services.find((item) => item.id === serviceId);
  return service ? service.name : "";
}

function createHeartIcon() {
  const svg = document.createElementNS(SVG_NAMESPACE, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(SVG_NAMESPACE, "path");
  path.setAttribute("d", "M12 20.5s-7.5-4.6-9.3-9.4C1.4 7.6 3.6 4 7.2 4c2 0 3.6 1.1 4.8 2.8C13.2 5.1 14.8 4 16.8 4c3.6 0 5.8 3.6 4.5 7.1-1.8 4.8-9.3 9.4-9.3 9.4z");
  svg.append(path);
  return svg;
}

function updateFavoriteButton(button, item) {
  const isFavorite = galleryState.favorites.has(item.id);
  button.setAttribute("aria-pressed", String(isFavorite));
  button.setAttribute("aria-label", isFavorite ? `Favorilerden çıkar: ${item.title}` : `Favorilere ekle: ${item.title}`);
}

function createGalleryCard(item) {
  const card = createElement("article", { className: "gallery-card" });

  const media = createElement("figure", { className: "gallery-media" });
  const image = createElement("img", {
    attributes: {
      src: item.image,
      alt: item.imageAlt,
      width: "700",
      height: "875",
      loading: "lazy"
    }
  });

  const favoriteButton = createElement("button", {
    className: "favorite-button",
    attributes: { type: "button", "data-item-id": item.id }
  });
  favoriteButton.append(createHeartIcon());
  updateFavoriteButton(favoriteButton, item);
  media.append(image, favoriteButton);

  const body = createElement("div", { className: "gallery-body" });
  const title = createElement("h3", { className: "gallery-title", text: item.title });
  const meta = createElement("p", {
    className: "gallery-meta",
    text: `${getStyleLabel(item.style)} · ${getServiceName(item.serviceId)}`
  });
  const requestLink = createElement("a", {
    className: "link-arrow",
    text: "Bu modeli iste",
    attributes: {
      href: `randevu.html?hizmet=${encodeURIComponent(item.serviceId)}&model=${encodeURIComponent(item.id)}`
    }
  });
  body.append(title, meta, requestLink);

  card.append(media, body);
  return card;
}

function getVisibleItems() {
  return galleryState.items.filter((item) => {
    const matchesStyle = galleryState.activeStyle === "all" || item.style === galleryState.activeStyle;
    const matchesFavorites = !galleryState.favoritesOnly || galleryState.favorites.has(item.id);
    return matchesStyle && matchesFavorites;
  });
}

function getEmptyMessage() {
  if (galleryState.favoritesOnly && galleryState.favorites.size === 0) {
    return "Henüz favori modelin yok. Beğendiğin modelin üstündeki kalbe dokunarak ekleyebilirsin.";
  }
  return "Bu filtreye uyan model yok. Başka bir stil seç.";
}

function renderGallery() {
  const visibleItems = getVisibleItems();

  if (visibleItems.length === 0) {
    galleryGrid.replaceChildren(createElement("p", { className: "empty-state", text: getEmptyMessage() }));
    return;
  }

  galleryGrid.replaceChildren(...visibleItems.map(createGalleryCard));
}

function renderStyleFilters() {
  const allStyles = [{ id: "all", label: "Tümü" }, ...galleryState.styles];

  const buttons = allStyles.map((style) =>
    createElement("button", {
      className: "chip",
      text: style.label,
      attributes: {
        type: "button",
        "data-style": style.id,
        "aria-pressed": String(style.id === galleryState.activeStyle)
      }
    })
  );

  galleryFilters.replaceChildren(...buttons);
}

function updateFavoritesOnlyButton() {
  const count = galleryState.favorites.size;
  favoritesOnlyButton.textContent = count > 0 ? `Sadece favorilerim (${count})` : "Sadece favorilerim";
  favoritesOnlyButton.setAttribute("aria-pressed", String(galleryState.favoritesOnly));
}

function saveFavorites() {
  writeJsonStorage(FAVORITES_STORAGE_KEY, [...galleryState.favorites]);
}

function toggleFavorite(button) {
  const item = galleryState.items.find((entry) => entry.id === button.dataset.itemId);
  if (!item) {
    return;
  }

  if (galleryState.favorites.has(item.id)) {
    galleryState.favorites.delete(item.id);
  } else {
    galleryState.favorites.add(item.id);
  }

  saveFavorites();
  updateFavoriteButton(button, item);
  updateFavoritesOnlyButton();

  button.classList.remove("is-popping");
  void button.offsetWidth;
  button.classList.add("is-popping");

  if (galleryState.favoritesOnly) {
    renderGallery();
  }
}

function handleGalleryClick(event) {
  const favoriteButton = event.target.closest(".favorite-button");
  if (favoriteButton) {
    toggleFavorite(favoriteButton);
  }
}

function handleStyleClick(event) {
  const button = event.target.closest("[data-style]");
  if (!button) {
    return;
  }

  galleryState.activeStyle = button.dataset.style;
  galleryFilters.querySelectorAll("[data-style]").forEach((item) => {
    item.setAttribute("aria-pressed", String(item === button));
  });
  renderGallery();
}

function handleFavoritesOnlyClick() {
  galleryState.favoritesOnly = !galleryState.favoritesOnly;
  updateFavoritesOnlyButton();
  renderGallery();
}

function updateComparePosition() {
  compareBox.style.setProperty("--position", `${compareRange.value}%`);
}

async function initGalleryPage() {
  showLoading(galleryStatus, "Modeller yükleniyor…");

  try {
    const data = await loadSiteData();
    galleryState.items = data.gallery;
    galleryState.styles = data.galleryStyles;
    galleryState.services = data.services;

    const knownIds = new Set(galleryState.items.map((item) => item.id));
    galleryState.favorites = new Set([...galleryState.favorites].filter((id) => knownIds.has(id)));

    clearStatus(galleryStatus);
    renderStyleFilters();
    updateFavoritesOnlyButton();
    renderGallery();
  } catch (error) {
    galleryGrid.replaceChildren();
    showError(galleryStatus, "Modeller şu an yüklenemedi. Bağlantını kontrol edip tekrar dene.", initGalleryPage);
  }
}

compareRange.addEventListener("input", updateComparePosition);
galleryGrid.addEventListener("click", handleGalleryClick);
galleryFilters.addEventListener("click", handleStyleClick);
favoritesOnlyButton.addEventListener("click", handleFavoritesOnlyClick);

updateComparePosition();
initGalleryPage();
