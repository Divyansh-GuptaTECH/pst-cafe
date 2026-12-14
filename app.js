const STORAGE_KEY = "room412_mart_cart_v3";
const RECENT_ORDERS_KEY = "room412_mart_recent_orders_v1";

const CATEGORY_EMOJIS = {
  All: "🔥",
  Chocolates: "🍫",
  "Skincare & Sun": "☀️",
  "Personal Care": "🧴",
  Snacks: "🥨",
  Beverages: "☕",
  Essentials: "🔋",
};

const state = {
  settings: {
    store_name: "Room 412 Mart",
    pickup_location: "Room 412",
    store_timings: "Daily: 5:00 PM – 11:00 PM",
    upi_id: "8299280337@ptyes",
    upi_payee_name: "Divyansh Gupta",
    store_open: true,
  },
  products: [],
  selectedCategory: "All",
  searchQuery: "",
  cart: {},
  drawerOpen: false,
  drawerStep: "cart",
  lastFocusedElement: null,
  lastCreatedOrder: null,
  isSubmitting: false,
};

const el = {
  closedBanner: document.getElementById("closed-banner"),
  statusDot: document.getElementById("status-dot"),
  headerStoreName: document.getElementById("header-store-name"),
  headerPickupLabel: document.getElementById("header-pickup-label"),
  stripPickupLocation: document.getElementById("strip-pickup-location"),
  stripTimings: document.getElementById("strip-timings"),
  footerStoreName: document.getElementById("footer-store-name"),
  footerPickup: document.getElementById("footer-pickup"),
  footerTimings: document.getElementById("footer-timings"),
  openTrackBtn: document.getElementById("open-track-btn"),

  searchInput: document.getElementById("search-input"),
  clearSearchBtn: document.getElementById("clear-search-btn"),
  categoryChips: document.getElementById("category-chips"),
  catalogHeading: document.getElementById("catalog-heading"),
  productCount: document.getElementById("product-count"),
  productGrid: document.getElementById("product-grid"),
  loadErrorState: document.getElementById("load-error-state"),
  loadErrorText: document.getElementById("load-error-text"),
  retryLoadBtn: document.getElementById("retry-load-btn"),
  emptySearchState: document.getElementById("empty-search-state"),
  resetFiltersBtn: document.getElementById("reset-filters-btn"),

  cartBar: document.getElementById("cart-bar"),
  cartBarCount: document.getElementById("cart-bar-count"),
  cartBarTotal: document.getElementById("cart-bar-total"),
  cartBarSavings: document.getElementById("cart-bar-savings"),
  openCartBtn: document.getElementById("open-cart-btn"),

  drawerBackdrop: document.getElementById("drawer-backdrop"),
  cartDrawer: document.getElementById("cart-drawer"),
  drawerTitle: document.getElementById("drawer-title"),
  drawerBackBtn: document.getElementById("drawer-back-btn"),
  closeDrawerBtn: document.getElementById("close-drawer-btn"),
  drawerFooter: document.getElementById("drawer-footer"),

  stepCart: document.getElementById("step-cart"),
  emptyCartState: document.getElementById("empty-cart-state"),
  browseItemsBtn: document.getElementById("browse-items-btn"),
  cartFilledContent: document.getElementById("cart-filled-content"),
  cartItemsList: document.getElementById("cart-items-list"),
  billMrpTotal: document.getElementById("bill-mrp-total"),
  billDiscount: document.getElementById("bill-discount"),
  billTotal: document.getElementById("bill-total"),
  billSavingsPill: document.getElementById("bill-savings-pill"),
  proceedCheckoutBtn: document.getElementById("proceed-checkout-btn"),

  stepCheckout: document.getElementById("step-checkout"),
  serverErrorBanner: document.getElementById("server-error-banner"),
  upiQrImg: document.getElementById("upi-qr-img"),
  upiQrFallback: document.getElementById("upi-qr-fallback"),
  upiIdText: document.getElementById("upi-id-text"),
  copyUpiBtn: document.getElementById("copy-upi-btn"),
  upiPayLink: document.getElementById("upi-pay-link"),
  upiAmountLabel: document.getElementById("upi-amount-label"),

  checkoutForm: document.getElementById("checkout-form"),
  customerName: document.getElementById("customer-name"),
  customerRoom: document.getElementById("customer-room"),
  customerPhone: document.getElementById("customer-phone"),
  pickupSlot: document.getElementById("pickup-slot"),
  paymentScreenshot: document.getElementById("payment-screenshot"),
  uploadDropzone: document.getElementById("upload-dropzone"),
  uploadPlaceholder: document.getElementById("upload-placeholder"),
  uploadPreviewWrap: document.getElementById("upload-preview-wrap"),
  uploadPreviewImg: document.getElementById("upload-preview-img"),
  uploadFileName: document.getElementById("upload-file-name"),
  upiUtr: document.getElementById("upi-utr"),
  checkoutTotalDisplay: document.getElementById("checkout-total-display"),
  placeOrderBtn: document.getElementById("place-order-btn"),

  stepConfirmation: document.getElementById("step-confirmation"),
  confirmOrderCode: document.getElementById("confirm-order-code"),
  copyOrderCodeBtn: document.getElementById("copy-order-code-btn"),
  confirmationSummary: document.getElementById("confirmation-summary"),
  confirmTrackBtn: document.getElementById("confirm-track-btn"),
  confirmDoneBtn: document.getElementById("confirm-done-btn"),

  stepTrack: document.getElementById("step-track"),
  recentOrdersWrap: document.getElementById("recent-orders-wrap"),
  recentOrdersChips: document.getElementById("recent-orders-chips"),
  trackForm: document.getElementById("track-form"),
  trackOrderCode: document.getElementById("track-order-code"),
  trackPhone: document.getElementById("track-phone"),
  trackSubmitBtn: document.getElementById("track-submit-btn"),
  trackResult: document.getElementById("track-result"),

  toast: document.getElementById("toast"),
};

let toastTimer = null;

function formatINR(amount) {
  return `₹${Number(amount).toLocaleString("en-IN")}`;
}

function escapeHTML(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isImagePath(value) {
  if (!value) return false;
  return (
    value.startsWith("http://") ||
    value.startsWith("https://") ||
    value.startsWith("images/") ||
    value.startsWith("./") ||
    /\.(png|jpe?g|webp|gif|svg)$/i.test(value)
  );
}

function renderMediaHTML(product, isThumb = false) {
  if (isImagePath(product.image)) {
    const cls = isThumb ? "" : "product-img";
    return `<img src="${escapeHTML(product.image)}" alt="${escapeHTML(product.brand)} ${escapeHTML(product.name)}" class="${cls}" loading="lazy" />`;
  }
  const spanClass = isThumb ? "" : "product-emoji";
  return `<span class="${spanClass}" aria-hidden="true">${escapeHTML(product.image)}</span>`;
}

function getDiscountPercent(product) {
  if (product.price >= product.mrp) return 0;
  return Math.round(((product.mrp - product.price) / product.mrp) * 100);
}

function getProductById(id) {
  return state.products.find((p) => p.id === id);
}

function getCartEntries() {
  return Object.entries(state.cart)
    .map(([id, qty]) => {
      const product = getProductById(id);
      if (!product || product.stock <= 0 || qty <= 0) return null;
      return { product, qty: Math.min(qty, STORE_STATIC.maxQtyPerItem) };
    })
    .filter(Boolean);
}

function getCartTotals() {
  const entries = getCartEntries();
  let totalItems = 0;
  let totalMrp = 0;
  let totalAmount = 0;

  entries.forEach(({ product, qty }) => {
    totalItems += qty;
    totalMrp += product.mrp * qty;
    totalAmount += product.price * qty;
  });

  const totalSavings = Math.max(0, totalMrp - totalAmount);
  return { totalItems, totalMrp, totalAmount, totalSavings, entries };
}

function showToast(message) {
  el.toast.textContent = message;
  el.toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.toast.classList.remove("show");
  }, 2400);
}

function loadCartFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      state.cart = {};
      Object.entries(parsed).forEach(([id, qty]) => {
        const product = getProductById(id);
        const cleanQty = parseInt(qty, 10);
        if (product && product.stock > 0 && cleanQty > 0) {
          state.cart[id] = Math.min(cleanQty, STORE_STATIC.maxQtyPerItem);
        }
      });
    }
  } catch (err) {
    console.warn("Could not load cart:", err);
  }
}

function saveCartToStorage() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.cart));
  } catch (err) {
    console.warn("Could not save cart:", err);
  }
}

function getRecentOrders() {
  try {
    const raw = localStorage.getItem(RECENT_ORDERS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveRecentOrder(orderCode, phone) {
  try {
    const list = getRecentOrders().filter((o) => o.orderCode !== orderCode);
    list.unshift({ orderCode, phone });
    localStorage.setItem(RECENT_ORDERS_KEY, JSON.stringify(list.slice(0, 5)));
  } catch (err) {
    console.warn("Could not save recent order:", err);
  }
}

function buildUpiDeepLink(amount) {
  const params = new URLSearchParams({
    pa: state.settings.upi_id,
    pn: state.settings.upi_payee_name,
    am: String(amount),
    cu: "INR",
    tn: `${state.settings.store_name} Order`,
  });
  return `upi://pay?${params.toString()}`;
}

function applySettingsToUI() {
  const s = state.settings;
  document.title = `${s.store_name} — Hostel Launch Sale`;
  el.headerStoreName.textContent = s.store_name;
  el.headerPickupLabel.textContent = `Pickup: ${s.pickup_location}`;
  el.stripPickupLocation.textContent = s.pickup_location;
  el.stripTimings.textContent = s.store_timings;
  el.footerStoreName.textContent = s.store_name;
  el.footerPickup.textContent = s.pickup_location;
  el.footerTimings.textContent = s.store_timings;
  el.upiIdText.textContent = s.upi_id;

  document.querySelectorAll(".js-pickup-room").forEach((node) => {
    node.textContent = s.pickup_location;
  });

  if (!s.store_open) {
    el.closedBanner.hidden = false;
    el.statusDot.classList.add("closed");
    el.proceedCheckoutBtn.disabled = true;
    el.proceedCheckoutBtn.textContent = "Store is Closed Right Now";
    el.placeOrderBtn.disabled = true;
  } else {
    el.closedBanner.hidden = true;
    el.statusDot.classList.remove("closed");
    el.proceedCheckoutBtn.disabled = false;
    el.proceedCheckoutBtn.textContent = "Pay via UPI & Pickup Details →";
    if (!state.isSubmitting) {
      el.placeOrderBtn.disabled = false;
    }
  }
}

function setupStaticUI() {
  el.upiQrImg.src = STORE_STATIC.upiQrImage;
  el.upiQrImg.addEventListener("error", () => {
    el.upiQrImg.hidden = true;
    el.upiQrFallback.hidden = false;
  });
  el.upiQrImg.addEventListener("load", () => {
    el.upiQrImg.hidden = false;
    el.upiQrFallback.hidden = true;
  });

  el.pickupSlot.innerHTML =
    `<option value="">Select a pickup time...</option>` +
    STORE_STATIC.pickupSlots
      .map((slot) => `<option value="${escapeHTML(slot)}">${escapeHTML(slot)}</option>`)
      .join("");
}

function renderSkeletons(count = 4) {
  el.productGrid.innerHTML = Array.from({ length: count })
    .map(
      () => `
      <div class="skeleton-card" aria-hidden="true">
        <div class="skeleton-box"></div>
        <div class="skeleton-line short"></div>
        <div class="skeleton-line medium"></div>
        <div class="skeleton-line short"></div>
      </div>
    `
    )
    .join("");
}

async function fetchStoreData() {
  el.loadErrorState.hidden = true;
  renderSkeletons(4);

  try {
    if (typeof sb === "undefined") {
      throw new Error("supabase-config.js did not load. Check filename and script tag in index.html.");
    }

    const [settingsRes, productsRes] = await Promise.all([
      sb.from("store_settings").select("*").eq("id", 1).maybeSingle(),
      sb.from("products").select("*").order("created_at", { ascending: true }),
    ]);

    if (productsRes.error) throw productsRes.error;
    if (settingsRes.error) console.warn("Settings fetch warning:", settingsRes.error);

    if (settingsRes.data) {
      state.settings = settingsRes.data;
    }
    state.products = productsRes.data || [];

    applySettingsToUI();
    loadCartFromStorage();
    renderCategories();
    renderProducts();
    renderCartBar();
  } catch (err) {
    console.error("Failed to fetch store data:", err);
    el.productGrid.innerHTML = "";
    const detail = err && err.message ? err.message : "Unknown network error";
    el.loadErrorText.textContent = `Error: ${detail}`;
    el.loadErrorState.hidden = false;
  }
}

function getDynamicCategories() {
  const uniqueCats = [...new Set(state.products.map((p) => p.category))];
  return [
    { id: "All", label: "All Deals", emoji: CATEGORY_EMOJIS.All },
    ...uniqueCats.map((cat) => ({
      id: cat,
      label: cat,
      emoji: CATEGORY_EMOJIS[cat] || "🛍️",
    })),
  ];
}

function renderCategories() {
  const categories = getDynamicCategories();
  el.categoryChips.innerHTML = categories
    .map((cat) => {
      const isActive = state.selectedCategory === cat.id;
      return `
        <button
          type="button"
          class="chip ${isActive ? "active" : ""}"
          role="tab"
          aria-selected="${isActive}"
          data-category="${escapeHTML(cat.id)}"
        >
          <span aria-hidden="true">${escapeHTML(cat.emoji)}</span>
          <span>${escapeHTML(cat.label)}</span>
        </button>
      `;
    })
    .join("");
}

function getFilteredProducts() {
  const query = state.searchQuery.trim().toLowerCase();
  return state.products.filter((product) => {
    const matchesCategory =
      state.selectedCategory === "All" || product.category === state.selectedCategory;
    if (!matchesCategory) return false;
    if (!query) return true;
    const text = `${product.name} ${product.brand} ${product.category} ${product.tag || ""}`.toLowerCase();
    return text.includes(query);
  });
}

function renderProducts() {
  const filtered = getFilteredProducts();
  el.catalogHeading.textContent =
    state.selectedCategory === "All" ? "Launch Offer Deals" : state.selectedCategory;
  el.productCount.textContent = `${filtered.length} ${filtered.length === 1 ? "item" : "items"}`;

  if (filtered.length === 0) {
    el.productGrid.innerHTML = "";
    el.emptySearchState.hidden = false;
    return;
  }

  el.emptySearchState.hidden = true;

  el.productGrid.innerHTML = filtered
    .map((product) => {
      const qty = state.cart[product.id] || 0;
      const isOOS = product.stock <= 0;
      const canOrder = state.settings.store_open && !isOOS;
      const discountPct = getDiscountPercent(product);
      const savings = product.mrp - product.price;
      const atLimit = qty >= STORE_STATIC.maxQtyPerItem;

      let leftBadgeHTML = "";
      if (isOOS) {
        leftBadgeHTML = `<span class="discount-badge oos-tag">Out of stock</span>`;
      } else if (discountPct > 0) {
        leftBadgeHTML = `<span class="discount-badge">${discountPct}% OFF</span>`;
      }

      let rightBadgeHTML = "";
      if (!isOOS) {
        if (product.stock <= 3) {
          rightBadgeHTML = `<span class="limit-badge low-stock">Only ${product.stock} left</span>`;
        } else {
          rightBadgeHTML = `<span class="limit-badge">Max ${STORE_STATIC.maxQtyPerItem}</span>`;
        }
      }

      let actionHTML = "";
      if (isOOS) {
        actionHTML = `<button type="button" class="add-btn" disabled aria-label="${escapeHTML(product.name)} is out of stock">Sold out</button>`;
      } else if (qty > 0) {
        actionHTML = `
          <div class="stepper" role="group" aria-label="Quantity for ${escapeHTML(product.name)}">
            <button
              type="button"
              class="stepper-btn"
              data-action="decrement"
              data-id="${escapeHTML(product.id)}"
              aria-label="Remove ${escapeHTML(product.name)} from cart"
              ${!state.settings.store_open ? "disabled" : ""}
            >−</button>
            <span class="stepper-qty" aria-live="polite">${qty}</span>
            <button
              type="button"
              class="stepper-btn ${atLimit ? "limit-reached" : ""}"
              data-action="increment"
              data-id="${escapeHTML(product.id)}"
              aria-label="Increase quantity of ${escapeHTML(product.name)}"
              aria-disabled="${atLimit}"
              ${!state.settings.store_open ? "disabled" : ""}
            >+</button>
          </div>
        `;
      } else {
        actionHTML = `
          <button
            type="button"
            class="add-btn"
            data-action="add"
            data-id="${escapeHTML(product.id)}"
            aria-label="Add ${escapeHTML(product.name)} to cart"
            ${!canOrder ? "disabled" : ""}
          >
            ADD
          </button>
        `;
      }

      return `
        <article class="product-card ${isOOS ? "out-of-stock" : ""}">
          ${leftBadgeHTML}
          ${rightBadgeHTML}
          <div class="product-media">
            ${renderMediaHTML(product, false)}
          </div>
          <p class="product-brand">${escapeHTML(product.brand)}</p>
          <h3 class="product-name">${escapeHTML(product.name)}</h3>
          <p class="product-size">${escapeHTML(product.size)}</p>
          <div class="product-footer">
            <div class="price-block">
              <div class="price-top-row">
                <span class="product-price">${formatINR(product.price)}</span>
                ${discountPct > 0 ? `<span class="product-mrp">${formatINR(product.mrp)}</span>` : ""}
              </div>
              ${savings > 0 ? `<span class="price-save">Save ${formatINR(savings)}</span>` : ""}
            </div>
            ${actionHTML}
          </div>
        </article>
      `;
    })
    .join("");
}

function updateCartQuantity(productId, delta, showFeedback = false) {
  if (!state.settings.store_open) {
    showToast("Store is closed right now");
    return;
  }

  const product = getProductById(productId);
  if (!product || product.stock <= 0) return;

  const currentQty = state.cart[productId] || 0;
  const nextQty = currentQty + delta;

  if (nextQty > STORE_STATIC.maxQtyPerItem) {
    showToast(`Launch offer limit: Max ${STORE_STATIC.maxQtyPerItem} per item!`);
    return;
  }

  if (nextQty <= 0) {
    delete state.cart[productId];
  } else {
    state.cart[productId] = nextQty;
  }

  saveCartToStorage();
  renderProducts();
  renderCartBar();

  if (state.drawerOpen && (state.drawerStep === "cart" || state.drawerStep === "checkout")) {
    renderCartDrawerContent();
  }

  if (showFeedback && delta > 0) {
    showToast(`Added ${product.name} (Max 1 per phone)`);
  }
}

function removeCartItem(productId) {
  delete state.cart[productId];
  saveCartToStorage();
  renderProducts();
  renderCartBar();
  renderCartDrawerContent();
}

function clearCart() {
  state.cart = {};
  saveCartToStorage();
  renderProducts();
  renderCartBar();
}

function renderCartBar() {
  const { totalItems, totalAmount, totalSavings } = getCartTotals();

  if (totalItems > 0) {
    el.cartBarCount.textContent = `${totalItems} ${totalItems === 1 ? "item" : "items"}`;
    el.cartBarTotal.textContent = formatINR(totalAmount);
    el.cartBarSavings.textContent = totalSavings > 0 ? `Save ${formatINR(totalSavings)}` : "";
    el.cartBar.classList.add("visible");
  } else {
    el.cartBar.classList.remove("visible");
  }
}

function renderCartDrawerContent() {
  const { entries, totalMrp, totalAmount, totalSavings } = getCartTotals();

  if (entries.length === 0) {
    el.emptyCartState.hidden = false;
    el.cartFilledContent.hidden = true;
    if (state.drawerStep === "cart" || state.drawerStep === "checkout") {
      el.drawerFooter.hidden = true;
    }
    if (state.drawerStep === "checkout") {
      setDrawerStep("cart");
    }
    return;
  }

  el.emptyCartState.hidden = true;
  el.cartFilledContent.hidden = false;
  if (state.drawerStep === "cart" || state.drawerStep === "checkout") {
    el.drawerFooter.hidden = false;
  }

  el.cartItemsList.innerHTML = entries
    .map(
      ({ product, qty }) => `
      <div class="cart-item">
        <div class="cart-item-thumb">
          ${renderMediaHTML(product, true)}
        </div>
        <div>
          <h3 class="cart-item-name">${escapeHTML(product.brand)} ${escapeHTML(product.name)}</h3>
          <p class="cart-item-meta">
            ${escapeHTML(product.size)} • <strong>${formatINR(product.price)}</strong>
            <span class="strike-text">${formatINR(product.mrp)}</span>
          </p>
          <button
            type="button"
            class="remove-item-btn"
            data-action="remove"
            data-id="${escapeHTML(product.id)}"
          >
            Remove
          </button>
        </div>
        <div class="cart-item-right">
          <span class="cart-item-subtotal">${formatINR(product.price * qty)}</span>
          <span class="qty-pill-fixed">Qty: ${qty} (Max 1)</span>
        </div>
      </div>
    `
    )
    .join("");

  el.billMrpTotal.textContent = formatINR(totalMrp);
  el.billDiscount.textContent = `-${formatINR(totalSavings)}`;
  el.billTotal.textContent = formatINR(totalAmount);
  el.billSavingsPill.textContent = `🎉 You save ${formatINR(totalSavings)}! No tax. No hidden fees.`;

  el.checkoutTotalDisplay.textContent = formatINR(totalAmount);
  el.upiAmountLabel.textContent = `Pay ${formatINR(totalAmount)}`;
  el.upiPayLink.href = buildUpiDeepLink(totalAmount);
}

function setDrawerStep(step) {
  state.drawerStep = step;

  el.stepCart.hidden = step !== "cart";
  el.stepCheckout.hidden = step !== "checkout";
  el.stepConfirmation.hidden = step !== "confirmation";
  el.stepTrack.hidden = step !== "track";

  el.drawerBackBtn.hidden = step !== "checkout";
  el.proceedCheckoutBtn.hidden = step !== "cart";
  el.placeOrderBtn.hidden = step !== "checkout";

  const { totalItems } = getCartTotals();

  if (step === "cart") {
    el.drawerTitle.textContent = "Your Cart";
    el.drawerFooter.hidden = totalItems === 0;
  } else if (step === "checkout") {
    el.drawerTitle.textContent = "UPI Payment & Pickup";
    el.drawerFooter.hidden = false;
    el.serverErrorBanner.hidden = true;
  } else if (step === "confirmation") {
    el.drawerTitle.textContent = "Order Placed";
    el.drawerFooter.hidden = true;
  } else if (step === "track") {
    el.drawerTitle.textContent = "Track Your Order";
    el.drawerFooter.hidden = true;
    renderRecentOrders();
  }
}

function openDrawer(initialStep = "cart") {
  state.lastFocusedElement = document.activeElement;
  state.drawerOpen = true;

  if (initialStep === "cart" || initialStep === "checkout") {
    renderCartDrawerContent();
  }
  setDrawerStep(initialStep);

  el.drawerBackdrop.hidden = false;
  el.cartDrawer.hidden = false;
  document.body.style.overflow = "hidden";

  requestAnimationFrame(() => {
    el.drawerBackdrop.classList.add("open");
    el.cartDrawer.classList.add("open");
  });

  el.closeDrawerBtn.focus();
}

function closeDrawer() {
  state.drawerOpen = false;
  el.drawerBackdrop.classList.remove("open");
  el.cartDrawer.classList.remove("open");
  document.body.style.overflow = "";

  setTimeout(() => {
    if (!state.drawerOpen) {
      el.drawerBackdrop.hidden = true;
      el.cartDrawer.hidden = true;
    }
  }, 260);

  if (state.lastFocusedElement && typeof state.lastFocusedElement.focus === "function") {
    state.lastFocusedElement.focus();
  }
}

function setFieldError(inputEl, errorId, message) {
  const errorEl = document.getElementById(errorId);
  if (message) {
    if (inputEl) inputEl.setAttribute("aria-invalid", "true");
    errorEl.textContent = message;
  } else {
    if (inputEl) inputEl.removeAttribute("aria-invalid");
    errorEl.textContent = "";
  }
}

function resetUploadUI() {
  el.paymentScreenshot.value = "";
  el.uploadPreviewImg.src = "";
  el.uploadFileName.textContent = "";
  el.uploadPlaceholder.hidden = false;
  el.uploadPreviewWrap.hidden = true;
  el.uploadDropzone.classList.remove("invalid");
}

function validateCheckoutForm() {
  let isValid = true;
  let firstInvalid = null;

  const name = el.customerName.value.trim();
  const room = el.customerRoom.value.trim();
  const rawPhone = el.customerPhone.value.replace(/[\s-]/g, "").replace(/^(\+91|91|0)/, "");
  const slot = el.pickupSlot.value;
  const utr = el.upiUtr.value.trim();
  const file = el.paymentScreenshot.files[0];

  if (name.length < 2) {
    setFieldError(el.customerName, "error-name", "Please enter your name (at least 2 letters).");
    isValid = false;
    firstInvalid = firstInvalid || el.customerName;
  } else {
    setFieldError(el.customerName, "error-name", "");
  }

  if (room.length < 1) {
    setFieldError(el.customerRoom, "error-room", "Enter your hostel room number.");
    isValid = false;
    firstInvalid = firstInvalid || el.customerRoom;
  } else {
    setFieldError(el.customerRoom, "error-room", "");
  }

  if (!/^[6-9]\d{9}$/.test(rawPhone)) {
    setFieldError(el.customerPhone, "error-phone", "Enter a valid 10-digit mobile number.");
    isValid = false;
    firstInvalid = firstInvalid || el.customerPhone;
  } else {
    setFieldError(el.customerPhone, "error-phone", "");
  }

  if (!slot) {
    setFieldError(el.pickupSlot, "error-slot", "Please choose a pickup slot.");
    isValid = false;
    firstInvalid = firstInvalid || el.pickupSlot;
  } else {
    setFieldError(el.pickupSlot, "error-slot", "");
  }

  if (!file) {
    setFieldError(null, "error-screenshot", "Please upload your UPI payment screenshot.");
    el.uploadDropzone.classList.add("invalid");
    isValid = false;
  } else if (!file.type.startsWith("image/")) {
    setFieldError(null, "error-screenshot", "Only image files (PNG/JPG) are allowed.");
    el.uploadDropzone.classList.add("invalid");
    isValid = false;
  } else if (file.size > 5 * 1024 * 1024) {
    setFieldError(null, "error-screenshot", "Screenshot must be smaller than 5 MB.");
    el.uploadDropzone.classList.add("invalid");
    isValid = false;
  } else {
    setFieldError(null, "error-screenshot", "");
    el.uploadDropzone.classList.remove("invalid");
  }

  if (firstInvalid) firstInvalid.focus();

  return isValid ? { name, room, phone: rawPhone, slot, utr, file } : null;
}

async function uploadPaymentScreenshot(file, phone) {
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const safeExt = ext || "jpg";
  const filePath = `orders/${Date.now()}-${phone.slice(-4)}-${Math.random().toString(36).slice(2, 7)}.${safeExt}`;

  const { error: uploadError } = await sb.storage
    .from("payment-proofs")
    .upload(filePath, file, { contentType: file.type, upsert: false });

  if (uploadError) throw uploadError;

  const { data } = sb.storage.from("payment-proofs").getPublicUrl(filePath);
  return data.publicUrl;
}

function renderConfirmationScreen(order, customerMeta) {
  el.confirmOrderCode.textContent = order.order_code;

  const itemsHTML = (order.items || [])
    .map(
      (item) => `
      <div class="confirm-item-row">
        <span>${escapeHTML(item.brand)} ${escapeHTML(item.name)} × ${item.qty}</span>
        <strong>${formatINR(item.price * item.qty)}</strong>
      </div>
    `
    )
    .join("");

  el.confirmationSummary.innerHTML = `
    <div class="confirm-meta-row">
      <span>Status</span>
      <span class="status-pill pending">${escapeHTML(order.status)}</span>
    </div>
    <div class="confirm-meta-row">
      <span>Name</span>
      <strong>${escapeHTML(customerMeta.name)}</strong>
    </div>
    <div class="confirm-meta-row">
      <span>Room No.</span>
      <strong>${escapeHTML(customerMeta.room)}</strong>
    </div>
    <div class="confirm-meta-row">
      <span>Pickup Slot</span>
      <strong>${escapeHTML(order.pickup_slot)}</strong>
    </div>
    <div class="confirm-items-list">
      ${itemsHTML}
    </div>
    <div class="confirm-total-row">
      <span>Paid via UPI (Saved ${formatINR(order.total_savings)})</span>
      <span>${formatINR(order.total_amount)}</span>
    </div>
  `;
}

async function handleCheckoutSubmit(event) {
  event.preventDefault();
  if (state.isSubmitting) return;

  if (!state.settings.store_open) {
    showToast("Store is closed right now");
    return;
  }

  el.serverErrorBanner.hidden = true;
  const formData = validateCheckoutForm();
  if (!formData) return;

  const { entries } = getCartTotals();
  if (entries.length === 0) {
    setDrawerStep("cart");
    return;
  }

  state.isSubmitting = true;
  el.placeOrderBtn.disabled = true;
  el.placeOrderBtn.textContent = "Uploading & Placing Order...";

  try {
    const screenshotUrl = await uploadPaymentScreenshot(formData.file, formData.phone);
    const productIds = entries.map(({ product }) => product.id);

    const { data, error } = await sb.rpc("place_order", {
      p_customer_name: formData.name,
      p_room_no: formData.room,
      p_phone: formData.phone,
      p_pickup_slot: formData.slot,
      p_utr: formData.utr || null,
      p_screenshot_url: screenshotUrl,
      p_product_ids: productIds,
    });

    if (error) throw error;

    state.lastCreatedOrder = { orderCode: data.order_code, phone: formData.phone };
    saveRecentOrder(data.order_code, formData.phone);

    renderConfirmationScreen(data, formData);
    setDrawerStep("confirmation");

    clearCart();
    el.checkoutForm.reset();
    resetUploadUI();
    await fetchStoreData();
  } catch (err) {
    console.error("Order failed:", err);
    el.serverErrorBanner.textContent = err.message || "Could not place order. Please try again.";
    el.serverErrorBanner.hidden = false;
    el.cartDrawer.querySelector(".drawer-body").scrollTop = 0;
    await fetchStoreData();
  } finally {
    state.isSubmitting = false;
    el.placeOrderBtn.disabled = !state.settings.store_open;
    el.placeOrderBtn.textContent = "Place Order Now →";
  }
}

function renderRecentOrders() {
  const recent = getRecentOrders();
  if (recent.length === 0) {
    el.recentOrdersWrap.hidden = true;
    return;
  }

  el.recentOrdersWrap.hidden = false;
  el.recentOrdersChips.innerHTML = recent
    .map(
      (o) => `
      <button
        type="button"
        class="recent-chip"
        data-code="${escapeHTML(o.orderCode)}"
        data-phone="${escapeHTML(o.phone)}"
      >
        ${escapeHTML(o.orderCode)}
      </button>
    `
    )
    .join("");
}

function getStatusClass(status) {
  if (status === "Verified & Packing") return "packing";
  if (status === "Ready for Pickup") return "ready";
  if (status === "Picked Up") return "picked";
  if (status === "Cancelled") return "cancelled";
  return "pending";
}

function renderTrackedOrder(order) {
  const steps = [
    "Pending Verification",
    "Verified & Packing",
    "Ready for Pickup",
    "Picked Up",
  ];
  const currentIdx = steps.indexOf(order.status);
  const isCancelled = order.status === "Cancelled";

  const timelineHTML = isCancelled
    ? `<p class="server-error-banner" style="margin: 12px 0;">This order was cancelled. If you paid, contact ${escapeHTML(state.settings.pickup_location)}.</p>`
    : `<div class="status-timeline">
        ${steps
          .map((label, idx) => {
            const done = idx <= currentIdx;
            return `
              <div class="timeline-step ${done ? "done" : ""}">
                <span class="timeline-dot">${done ? "✓" : idx + 1}</span>
                <span>${escapeHTML(label)}</span>
              </div>
            `;
          })
          .join("")}
      </div>`;

  const itemsHTML = (order.items || [])
    .map(
      (item) => `
      <div class="confirm-item-row">
        <span>${escapeHTML(item.brand)} ${escapeHTML(item.name)} × ${item.qty}</span>
        <strong>${formatINR(item.price * item.qty)}</strong>
      </div>
    `
    )
    .join("");

  el.trackResult.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
      <strong>${escapeHTML(order.order_code)}</strong>
      <span class="status-pill ${getStatusClass(order.status)}">${escapeHTML(order.status)}</span>
    </div>
    <div class="confirm-meta-row">
      <span>Name / Room</span>
      <strong>${escapeHTML(order.customer_name)} • Room ${escapeHTML(order.room_no)}</strong>
    </div>
    <div class="confirm-meta-row">
      <span>Pickup Slot</span>
      <strong>${escapeHTML(order.pickup_slot)}</strong>
    </div>
    ${timelineHTML}
    <div class="confirm-items-list">${itemsHTML}</div>
    <div class="confirm-total-row">
      <span>Total Paid</span>
      <span>${formatINR(order.total_amount)}</span>
    </div>
  `;
  el.trackResult.hidden = false;
}

async function performOrderTrack(code, phone) {
  const cleanCode = code.trim().toUpperCase();
  const cleanPhone = phone.replace(/[\s-]/g, "").replace(/^(\+91|91|0)/, "");

  if (!cleanCode || !/^[6-9]\d{9}$/.test(cleanPhone)) {
    setFieldError(null, "error-track", "Enter a valid Order ID (e.g. R412-XXXX) and 10-digit phone.");
    return;
  }

  setFieldError(null, "error-track", "");
  el.trackSubmitBtn.disabled = true;
  el.trackSubmitBtn.textContent = "Checking...";
  el.trackResult.hidden = true;

  try {
    const { data, error } = await sb.rpc("track_order", {
      p_order_code: cleanCode,
      p_phone: cleanPhone,
    });

    if (error) throw error;

    if (!data) {
      setFieldError(null, "error-track", "No order found with that Order ID and phone number.");
      return;
    }

    renderTrackedOrder(data);
  } catch (err) {
    console.error("Track error:", err);
    setFieldError(null, "error-track", "Could not fetch order status. Try again.");
  } finally {
    el.trackSubmitBtn.disabled = false;
    el.trackSubmitBtn.textContent = "Check Order Status";
  }
}

function bindEvents() {
  el.retryLoadBtn.addEventListener("click", fetchStoreData);

  el.categoryChips.addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    state.selectedCategory = chip.dataset.category;
    renderCategories();
    renderProducts();
  });

  el.searchInput.addEventListener("input", (e) => {
    state.searchQuery = e.target.value;
    el.clearSearchBtn.hidden = state.searchQuery.length === 0;
    renderProducts();
  });

  el.clearSearchBtn.addEventListener("click", () => {
    state.searchQuery = "";
    el.searchInput.value = "";
    el.clearSearchBtn.hidden = true;
    renderProducts();
    el.searchInput.focus();
  });

  el.resetFiltersBtn.addEventListener("click", () => {
    state.selectedCategory = "All";
    state.searchQuery = "";
    el.searchInput.value = "";
    el.clearSearchBtn.hidden = true;
    renderCategories();
    renderProducts();
  });

  el.productGrid.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const { action, id } = btn.dataset;
    if (action === "add") updateCartQuantity(id, 1, true);
    else if (action === "increment") updateCartQuantity(id, 1, false);
    else if (action === "decrement") updateCartQuantity(id, -1, false);
  });

  el.cartItemsList.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    if (btn.dataset.action === "remove") removeCartItem(btn.dataset.id);
  });

  el.copyUpiBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(state.settings.upi_id);
      showToast("UPI ID copied!");
    } catch {
      showToast(`UPI ID: ${state.settings.upi_id}`);
    }
  });

  el.copyOrderCodeBtn.addEventListener("click", async () => {
    const code = el.confirmOrderCode.textContent;
    try {
      await navigator.clipboard.writeText(code);
      showToast("Order ID copied!");
    } catch {
      showToast(code);
    }
  });

  el.paymentScreenshot.addEventListener("change", (e) => {
    const file = e.target.files[0];
    setFieldError(null, "error-screenshot", "");
    el.uploadDropzone.classList.remove("invalid");

    if (!file) {
      resetUploadUI();
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      el.uploadPreviewImg.src = reader.result;
      el.uploadFileName.textContent = file.name;
      el.uploadPlaceholder.hidden = true;
      el.uploadPreviewWrap.hidden = false;
    };
    reader.readAsDataURL(file);
  });

  el.openCartBtn.addEventListener("click", () => openDrawer("cart"));
  el.openTrackBtn.addEventListener("click", () => openDrawer("track"));
  el.closeDrawerBtn.addEventListener("click", closeDrawer);
  el.drawerBackdrop.addEventListener("click", closeDrawer);
  el.browseItemsBtn.addEventListener("click", closeDrawer);
  el.confirmDoneBtn.addEventListener("click", closeDrawer);

  el.confirmTrackBtn.addEventListener("click", () => {
    setDrawerStep("track");
    if (state.lastCreatedOrder) {
      el.trackOrderCode.value = state.lastCreatedOrder.orderCode;
      el.trackPhone.value = state.lastCreatedOrder.phone;
      performOrderTrack(state.lastCreatedOrder.orderCode, state.lastCreatedOrder.phone);
    }
  });

  el.recentOrdersChips.addEventListener("click", (e) => {
    const btn = e.target.closest(".recent-chip");
    if (!btn) return;
    el.trackOrderCode.value = btn.dataset.code;
    el.trackPhone.value = btn.dataset.phone;
    performOrderTrack(btn.dataset.code, btn.dataset.phone);
  });

  el.trackForm.addEventListener("submit", (e) => {
    e.preventDefault();
    performOrderTrack(el.trackOrderCode.value, el.trackPhone.value);
  });

  el.proceedCheckoutBtn.addEventListener("click", () => {
    if (!state.settings.store_open) return;
    setDrawerStep("checkout");
  });

  el.drawerBackBtn.addEventListener("click", () => setDrawerStep("cart"));

  el.checkoutForm.addEventListener("submit", handleCheckoutSubmit);

  el.customerName.addEventListener("input", () => setFieldError(el.customerName, "error-name", ""));
  el.customerRoom.addEventListener("input", () => setFieldError(el.customerRoom, "error-room", ""));
  el.customerPhone.addEventListener("input", () => setFieldError(el.customerPhone, "error-phone", ""));
  el.pickupSlot.addEventListener("change", () => setFieldError(el.pickupSlot, "error-slot", ""));

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && state.drawerOpen) closeDrawer();
  });
}

function init() {
  setupStaticUI();
  bindEvents();
  fetchStoreData();
}

init();
