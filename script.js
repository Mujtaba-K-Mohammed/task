(function () {
  const API_BASE = "https://dummyjson.com";
  const LIMIT = 20;

  const state = {
    query: "",
    category: "",
    sort: "",
    skip: 0,
    total: 0,
    items: [],
    loading: false,
    error: null,
    initialLoad: true,
  };

  const els = {
    content: document.getElementById("content"),
    searchInput: document.getElementById("searchInput"),
    categorySelect: document.getElementById("categorySelect"),
    sortSelect: document.getElementById("sortSelect"),
    resultCount: document.getElementById("resultCount"),
    loadMoreWrap: document.getElementById("loadMoreWrap"),
    loadMoreBtn: document.getElementById("loadMoreBtn"),
    modalRoot: document.getElementById("modalRoot"),
  };

  // ---------- Utilities ----------
  function debounce(fn, delay) {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), delay);
    };
  }

  function escapeHtml(str) {
    if (str == null) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function stockBadge(p) {
    if (p.stock === 0) return `<span class="badge-stock badge-out">Out of stock</span>`;
    if (p.stock <= 10) return `<span class="badge-stock badge-low">Low stock (${p.stock})</span>`;
    return `<span class="badge-stock badge-in">In stock</span>`;
  }

  // ---------- Category loading ----------
  async function loadCategories() {
    try {
      const res = await fetch(`${API_BASE}/products/categories`);
      if (!res.ok) throw new Error("Failed to load categories");
      const cats = await res.json();
      const frag = document.createDocumentFragment();
      cats.forEach((c) => {
        const opt = document.createElement("option");
        // API returns objects: { slug, name, url }
        const slug = typeof c === "string" ? c : c.slug;
        const name = typeof c === "string" ? c : c.name;
        opt.value = slug;
        opt.textContent = name;
        frag.appendChild(opt);
      });
      els.categorySelect.appendChild(frag);
    } catch (e) {
      // Non-fatal: category filter just won't be populated
      console.warn("Category load failed", e);
    }
  }

  // ---------- Data fetching ----------
  function buildUrl() {
    const { query, category, skip } = state;
    if (query.trim()) {
      return `${API_BASE}/products/search?q=${encodeURIComponent(query.trim())}&limit=${LIMIT}&skip=${skip}`;
    }
    if (category) {
      return `${API_BASE}/products/category/${encodeURIComponent(category)}?limit=${LIMIT}&skip=${skip}`;
    }
    return `${API_BASE}/products?limit=${LIMIT}&skip=${skip}`;
  }

  function applySort(items) {
    if (!state.sort) return items;
    const [field, dir] = state.sort.split("-");
    const sorted = [...items].sort((a, b) => {
      let av = a[field];
      let bv = b[field];
      if (typeof av === "string") { av = av.toLowerCase(); bv = bv.toLowerCase(); }
      if (av < bv) return dir === "asc" ? -1 : 1;
      if (av > bv) return dir === "asc" ? 1 : -1;
      return 0;
    });
    return sorted;
  }

  async function fetchProducts({ append = false } = {}) {
    state.loading = true;
    state.error = null;
    render();

    try {
      const res = await fetch(buildUrl());
      if (!res.ok) throw new Error(`Server responded with ${res.status}`);
      const data = await res.json();
      const items = data.products || [];

      state.items = append ? state.items.concat(items) : items;
      state.total = data.total || 0;
      state.skip = (append ? state.skip : 0) + items.length;
      state.loading = false;
      state.initialLoad = false;
    } catch (err) {
      state.loading = false;
      state.initialLoad = false;
      state.error = err.message || "Something went wrong while fetching products.";
    }
    render();
  }

  function resetAndFetch() {
    state.skip = 0;
    state.items = [];
    fetchProducts({ append: false });
  }

  // ---------- Rendering ----------
  function renderSkeletons(n = 8) {
    let html = `<div class="grid">`;
    for (let i = 0; i < n; i++) {
      html += `
        <div class="skeleton">
          <div class="skeleton-img"></div>
          <div class="skeleton-line"></div>
          <div class="skeleton-line short"></div>
        </div>`;
    }
    html += `</div>`;
    return html;
  }

  function renderError() {
    return `
      <div class="state-box">
        <div class="icon">⚠️</div>
        <h3>Couldn't load products</h3>
        <p>${escapeHtml(state.error)}</p>
        <button class="retry-btn" id="retryBtn">Try Again</button>
      </div>`;
  }

  function renderEmpty() {
    return `
      <div class="state-box">
        <div class="icon">🔎</div>
        <h3>No products found</h3>
        <p>Try a different search term, category, or clear your filters.</p>
      </div>`;
  }

  function renderCard(p) {
    return `
      <div class="card" data-id="${p.id}">
        <img class="card-img" src="${p.thumbnail}" alt="${escapeHtml(p.title)}" loading="lazy" />
        <div class="card-body">
          <span class="card-category">${escapeHtml(p.category)}</span>
          <div class="card-title">${escapeHtml(p.title)}</div>
          ${stockBadge(p)}
          <div class="card-footer">
            <span class="card-price">$${p.price}</span>
            <span class="card-rating">⭐ ${p.rating}</span>
          </div>
        </div>
      </div>`;
  }

  function render() {
    // Result count
    if (!state.loading && !state.error) {
      els.resultCount.textContent = state.total > 0
        ? `${state.items.length} of ${state.total} products`
        : "";
    } else {
      els.resultCount.textContent = "";
    }

    if (state.loading && state.items.length === 0) {
      els.content.innerHTML = renderSkeletons();
      els.loadMoreWrap.style.display = "none";
      return;
    }

    if (state.error) {
      els.content.innerHTML = renderError();
      els.loadMoreWrap.style.display = "none";
      const retryBtn = document.getElementById("retryBtn");
      if (retryBtn) retryBtn.addEventListener("click", resetAndFetch);
      return;
    }

    if (!state.loading && state.items.length === 0) {
      els.content.innerHTML = renderEmpty();
      els.loadMoreWrap.style.display = "none";
      return;
    }

    const displayItems = applySort(state.items);
    els.content.innerHTML = `<div class="grid">${displayItems.map(renderCard).join("")}</div>`;

    // Load more visibility
    const hasMore = state.items.length < state.total;
    els.loadMoreWrap.style.display = hasMore ? "flex" : "none";
    els.loadMoreBtn.textContent = state.loading ? "Loading..." : "Load More";
    els.loadMoreBtn.disabled = state.loading;

    // Card click -> modal
    els.content.querySelectorAll(".card").forEach((card) => {
      card.addEventListener("click", () => openModal(card.dataset.id));
    });
  }

  // ---------- Modal ----------
  async function openModal(id) {
    els.modalRoot.innerHTML = `
      <div class="modal-overlay" id="overlay">
        <div class="modal">
          <button class="modal-close" id="closeBtn">✕</button>
          <div style="padding:60px; text-align:center; color:#6b7280;">Loading details...</div>
        </div>
      </div>`;
    bindModalClose();

    try {
      const res = await fetch(`${API_BASE}/products/${id}`);
      if (!res.ok) throw new Error("Failed to load product details");
      const p = await res.json();
      renderModalContent(p);
    } catch (err) {
      const modal = document.querySelector(".modal");
      if (modal) {
        modal.innerHTML = `
          <button class="modal-close" id="closeBtn">✕</button>
          <div class="state-box">
            <div class="icon">⚠️</div>
            <h3>Couldn't load product details</h3>
            <p>${escapeHtml(err.message)}</p>
          </div>`;
        bindModalClose();
      }
    }
  }

  function renderModalContent(p) {
    const images = (p.images && p.images.length ? p.images : [p.thumbnail]);
    const modal = document.querySelector(".modal");
    if (!modal) return;

    modal.innerHTML = `
      <button class="modal-close" id="closeBtn">✕</button>
      <div class="modal-content">
        <div class="modal-gallery">
          <img class="modal-main-img" id="mainImg" src="${images[0]}" alt="${escapeHtml(p.title)}" />
          <div class="modal-thumbs">
            ${images.map((img, i) => `<img src="${img}" data-idx="${i}" class="${i === 0 ? "active" : ""}" />`).join("")}
          </div>
        </div>
        <div class="modal-info">
          <span class="card-category">${escapeHtml(p.category)}</span>
          <h2>${escapeHtml(p.title)}</h2>
          <div class="modal-brand">${escapeHtml(p.brand || "")}</div>
          <div class="modal-price-row">
            <span class="modal-price">$${p.price}</span>
            ${p.discountPercentage ? `<span class="modal-discount">-${p.discountPercentage}% off</span>` : ""}
          </div>
          ${stockBadge(p)}
          <p class="modal-desc">${escapeHtml(p.description)}</p>
          <div class="modal-meta">
            <div><strong>Rating</strong>⭐ ${p.rating}</div>
            <div><strong>Stock</strong>${p.stock} units</div>
            <div><strong>SKU</strong>${escapeHtml(p.sku || "N/A")}</div>
            <div><strong>Warranty</strong>${escapeHtml(p.warrantyInformation || "N/A")}</div>
            <div><strong>Shipping</strong>${escapeHtml(p.shippingInformation || "N/A")}</div>
            <div><strong>Return Policy</strong>${escapeHtml(p.returnPolicy || "N/A")}</div>
          </div>
          ${p.tags && p.tags.length ? `<div class="modal-tags">${p.tags.map(t => `<span>${escapeHtml(t)}</span>`).join("")}</div>` : ""}
          ${p.reviews && p.reviews.length ? `
            <div class="reviews">
              <h4>Customer Reviews (${p.reviews.length})</h4>
              ${p.reviews.slice(0, 4).map(r => `
                <div class="review-item">
                  <span class="rname">${escapeHtml(r.reviewerName)}</span>
                  <span class="rrating">${"⭐".repeat(r.rating)}</span>
                  <div class="rcomment">${escapeHtml(r.comment)}</div>
                </div>
              `).join("")}
            </div>` : ""}
        </div>
      </div>`;

    modal.querySelectorAll(".modal-thumbs img").forEach((thumb) => {
      thumb.addEventListener("click", () => {
        document.getElementById("mainImg").src = thumb.src;
        modal.querySelectorAll(".modal-thumbs img").forEach((t) => t.classList.remove("active"));
        thumb.classList.add("active");
      });
    });

    bindModalClose();
  }

  function bindModalClose() {
    const overlay = document.getElementById("overlay");
    const closeBtn = document.getElementById("closeBtn");
    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    if (overlay) {
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) closeModal();
      });
    }
  }

  function closeModal() {
    els.modalRoot.innerHTML = "";
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });

  // ---------- Event bindings ----------
  const debouncedSearch = debounce(() => {
    state.query = els.searchInput.value;
    resetAndFetch();
  }, 400);

  els.searchInput.addEventListener("input", debouncedSearch);

  els.categorySelect.addEventListener("change", () => {
    state.category = els.categorySelect.value;
    // category browsing and search are mutually exclusive on this API;
    // clear search when a category is picked for clarity
    if (state.category) {
      state.query = "";
      els.searchInput.value = "";
    }
    resetAndFetch();
  });

  els.sortSelect.addEventListener("change", () => {
    state.sort = els.sortSelect.value;
    render();
  });

  els.loadMoreBtn.addEventListener("click", () => {
    if (state.loading) return;
    fetchProducts({ append: true });
  });

  // ---------- Init ----------
  loadCategories();
  fetchProducts({ append: false });
})();
