(() => {
  "use strict";

  const directory = WebHuntDirectory;
  const gallery = document.getElementById("gallery");
  const emptyState = document.getElementById("empty-state");
  const searchInput = document.getElementById("search");
  const typeFiltersEl = document.getElementById("type-filters");
  const archiveCount = document.getElementById("archive-count");
  const collectionStatus = document.getElementById("collection-status");
  const loadMoreWrap = document.getElementById("load-more-wrap");
  const loadMoreBtn = document.getElementById("load-more");
  const loadedCount = document.getElementById("loaded-count");
  const colsLabel = document.getElementById("cols-label");
  const colsInc = document.getElementById("cols-inc");
  const colsDec = document.getElementById("cols-dec");
  const themeToggle = document.getElementById("theme-toggle");
  const brandLogo = document.getElementById("brand-logo");
  const modal = document.getElementById("detail-modal");
  const modalClose = document.getElementById("modal-close");
  const modalImage = document.getElementById("modal-image");
  const modalType = document.getElementById("modal-type");
  const modalTitle = document.getElementById("modal-title");
  const modalMeta = document.getElementById("modal-meta");
  const modalBlurb = document.getElementById("modal-blurb");
  const modalLink = document.getElementById("modal-link");
  const submitTrigger = document.getElementById("submit-trigger");
  const submitModal = document.getElementById("submit-modal");
  const submitClose = document.getElementById("submit-close");
  const submitForm = document.getElementById("submit-form");
  const submitLinkInput = document.getElementById("submit-link");
  const scrollTopBtn = document.getElementById("scroll-top");

  const BATCH_SIZE = 12;
  const DEFAULT_COLS = 3;
  const MAX_COLS = 5;
  const MIN_CARD_WIDTH = 260;

  let entries = [];
  let archiveMatches = [];
  let visibleCount = BATCH_SIZE;
  let activeCategory = "All";
  let query = "";
  let requestedCols = DEFAULT_COLS;
  let lastFocusedElement = null;

  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
  const observer = "IntersectionObserver" in window
    ? new IntersectionObserver((observed) => {
        for (const item of observed) {
          if (item.isIntersecting) {
            item.target.classList.add("in-view");
            observer.unobserve(item.target);
          }
        }
      }, { rootMargin: "80px" })
    : null;

  function readStorage(storage, key) {
    try { return storage.getItem(key); } catch { return null; }
  }

  function writeStorage(storage, key, value) {
    try { storage.setItem(key, value); } catch { /* Browsing still works without storage. */ }
  }

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    brandLogo.src = theme === "dark" ? "logo/webhunt-white.png" : "logo/webhunt-black.png";
    themeToggle.setAttribute("aria-label", `Switch to ${theme === "dark" ? "light" : "dark"} mode`);
  }

  function initTheme() {
    const saved = readStorage(localStorage, "webhunt:theme");
    applyTheme(saved || (darkQuery.matches ? "dark" : "light"));
    darkQuery.addEventListener("change", () => {
      if (!readStorage(localStorage, "webhunt:theme")) {
        applyTheme(darkQuery.matches ? "dark" : "light");
      }
    });
    themeToggle.addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      applyTheme(next);
      writeStorage(localStorage, "webhunt:theme", next);
    });
  }

  function maxColsForWidth() {
    const available = gallery.clientWidth || window.innerWidth - 32;
    const gap = parseFloat(getComputedStyle(gallery).columnGap) || 24;
    return Math.min(MAX_COLS, Math.max(1, Math.floor((available + gap) / (MIN_CARD_WIDTH + gap))));
  }

  function applyCols() {
    const max = maxColsForWidth();
    const current = Math.min(max, Math.max(1, requestedCols));
    gallery.style.setProperty("--cols", String(current));
    colsLabel.textContent = String(current);
    colsInc.disabled = current >= max;
    colsDec.disabled = current <= 1;
  }

  function initCols() {
    const saved = Number.parseInt(readStorage(localStorage, "webhunt:cols"), 10);
    requestedCols = Number.isFinite(saved) ? Math.min(MAX_COLS, Math.max(1, saved)) : DEFAULT_COLS;
    requestAnimationFrame(applyCols);
    let timer;
    window.addEventListener("resize", () => {
      clearTimeout(timer);
      timer = setTimeout(applyCols, 150);
    });
    colsInc.addEventListener("click", () => {
      requestedCols = Math.min(MAX_COLS, requestedCols + 1);
      writeStorage(localStorage, "webhunt:cols", String(requestedCols));
      applyCols();
    });
    colsDec.addEventListener("click", () => {
      requestedCols = Math.max(1, requestedCols - 1);
      writeStorage(localStorage, "webhunt:cols", String(requestedCols));
      applyCols();
    });
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[character]));
  }

  function formatDate(iso) {
    if (!iso) return "";
    const date = new Date(`${iso}T00:00:00`);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  }

  function observeCard(card) {
    if (motionQuery.matches || !observer) {
      card.classList.add("in-view");
    } else {
      observer.observe(card);
    }
  }

  function createCard(entry) {
    const card = document.createElement("article");
    card.className = "card";
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `View details for ${entry.title}`);
    card.dataset.id = entry.id;

    const description = entry.blurb
      ? `<p class="card-blurb">${escapeHtml(entry.blurb)}</p>`
      : "";
    card.innerHTML = `
      <div class="card-media">
        <img src="${escapeHtml(entry.image)}" alt="${escapeHtml(entry.title)}" loading="lazy" />
      </div>
      <div class="card-info">
        <p class="card-title">${escapeHtml(entry.title)}</p>
        <p class="card-type">${escapeHtml(directory.categoryFor(entry))}</p>
        ${description}
      </div>
    `;

    const open = () => openDetail(entry, card);
    card.addEventListener("click", open);
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        open();
      }
    });
    observeCard(card);
    return card;
  }

  function appendCards(container, items) {
    const fragment = document.createDocumentFragment();
    for (const entry of items) fragment.appendChild(createCard(entry));
    container.appendChild(fragment);
  }

  function renderFilters() {
    const browseable = entries.filter(directory.isBrowsable);
    typeFiltersEl.innerHTML = ["All", ...directory.CATEGORIES.map((item) => item.label)]
      .map((label) => {
        const count = label === "All" ? browseable.length : browseable.filter((entry) => directory.categoryFor(entry) === label).length;
        return `<button type="button" class="type-chip" data-category="${escapeHtml(label)}" aria-pressed="${label === activeCategory}">${escapeHtml(label)} <span class="chip-count">${count}</span></button>`;
      })
      .join("");
  }

  function updateArchiveStatus() {
    const total = archiveMatches.length;
    const shown = Math.min(visibleCount, total);
    archiveCount.textContent = `${total} ${total === 1 ? "site" : "sites"}`;
    emptyState.hidden = total > 0;
    loadMoreWrap.hidden = total === 0;
    loadedCount.textContent = `Showing ${shown} of ${total} ${total === 1 ? "entry" : "entries"}`;
    loadMoreBtn.hidden = shown >= total;
  }

  function renderArchive() {
    archiveMatches = entries.filter((entry) => directory.matches(entry, activeCategory, query));
    visibleCount = directory.visibleCount(archiveMatches.length, BATCH_SIZE);
    if (observer) {
      for (const card of gallery.children) observer.unobserve(card);
    }
    gallery.replaceChildren();
    appendCards(gallery, archiveMatches.slice(0, visibleCount));
    updateArchiveStatus();
    requestAnimationFrame(applyCols);
  }

  function showMore() {
    const start = visibleCount;
    visibleCount = directory.visibleCount(archiveMatches.length, visibleCount + BATCH_SIZE, BATCH_SIZE);
    appendCards(gallery, archiveMatches.slice(start, visibleCount));
    updateArchiveStatus();
  }

  function initBrowseControls() {
    renderFilters();
    typeFiltersEl.addEventListener("click", (event) => {
      const button = event.target.closest(".type-chip");
      if (!button) return;
      activeCategory = button.dataset.category;
      renderFilters();
      renderArchive();
    });
    searchInput.addEventListener("input", () => {
      query = searchInput.value.trim().toLowerCase();
      renderArchive();
    });
    loadMoreBtn.addEventListener("click", showMore);
  }

  function openDetail(entry, card) {
    lastFocusedElement = card;
    modalImage.src = entry.image;
    modalImage.alt = entry.title;
    modalType.textContent = directory.categoryFor(entry);
    modalTitle.textContent = entry.title;
    modalMeta.textContent = formatDate(entry.date);
    modalMeta.hidden = !entry.date;
    modalBlurb.textContent = entry.blurb || "";
    modalBlurb.hidden = !entry.blurb;
    modalLink.href = entry.link;
    document.body.style.overflow = "hidden";

    modal.showModal();
  }

  function closeDetail() {
    if (modal.open) modal.close();
    document.body.style.overflow = "";
    lastFocusedElement?.focus();
  }

  function openSubmit() {
    lastFocusedElement = submitTrigger;
    submitForm.reset();
    document.body.style.overflow = "hidden";
    submitModal.showModal();
    submitLinkInput.focus();
  }

  function closeSubmit() {
    if (submitModal.open) submitModal.close();
    document.body.style.overflow = "";
    lastFocusedElement?.focus();
  }

  function initDialogs() {
    modalClose.addEventListener("click", closeDetail);
    modal.addEventListener("click", (event) => {
      if (event.target === modal) closeDetail();
    });
    modal.addEventListener("cancel", closeDetail);
    submitTrigger.addEventListener("click", openSubmit);
    submitClose.addEventListener("click", closeSubmit);
    submitModal.addEventListener("click", (event) => {
      if (event.target === submitModal) closeSubmit();
    });
    submitModal.addEventListener("cancel", closeSubmit);
    submitForm.addEventListener("submit", () => {
      setTimeout(closeSubmit, 100);
    });
  }

  function initScrollTop() {
    const update = () => scrollTopBtn.classList.toggle("visible", window.scrollY > 500);
    window.addEventListener("scroll", update, { passive: true });
    update();
    scrollTopBtn.addEventListener("click", () => {
      if (window.webhuntScroll) window.webhuntScroll.scrollTo(0);
      else window.scrollTo({ top: 0, behavior: motionQuery.matches ? "auto" : "smooth" });
    });
  }

  function initHeroMotion() {
    const hero = document.querySelector(".editorial-intro");
    if (!hero) return;
    const reset = () => {
      hero.style.setProperty("--hero-shift-x", "0px");
      hero.style.setProperty("--hero-shift-y", "0px");
    };
    hero.addEventListener("pointermove", (event) => {
      if (motionQuery.matches || event.pointerType === "touch") return;
      const bounds = hero.getBoundingClientRect();
      const x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 20;
      const y = ((event.clientY - bounds.top) / bounds.height - 0.5) * 12;
      hero.style.setProperty("--hero-shift-x", `${x.toFixed(1)}px`);
      hero.style.setProperty("--hero-shift-y", `${y.toFixed(1)}px`);
    });
    hero.addEventListener("pointerleave", reset);
    motionQuery.addEventListener("change", reset);
  }

  async function loadEntries() {
    collectionStatus.hidden = false;
    collectionStatus.textContent = "Loading the collection…";
    try {
      const response = await fetch("data.json");
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      entries = await response.json();
      if (!Array.isArray(entries)) throw new Error("Invalid gallery data");
      collectionStatus.hidden = true;
      renderArchive();
    } catch (error) {
      entries = [];
      gallery.replaceChildren();
      loadMoreWrap.hidden = true;
      emptyState.hidden = true;
      collectionStatus.replaceChildren(
        document.createTextNode("The collection could not load. "),
        Object.assign(document.createElement("button"), { type: "button", className: "retry-btn", textContent: "Try again" })
      );
      collectionStatus.querySelector("button").addEventListener("click", loadEntries);
      console.error("Failed to load gallery data", error);
    }
  }

  initTheme();
  initCols();
  initBrowseControls();
  initDialogs();
  initScrollTop();
  initHeroMotion();
  loadEntries();
})();
