const CONFIG = {
  storeName: "Room 412 Mart",
  whatsappNumber: "918299280337",
  upiId: "8299280337@ptyes",
  upiPayeeName: "Divyansh Gupta",
  upiQrImage: "qr.jpeg",
  pickupLocation: "Room 412",
  storeTimings: "Daily: 7:00 PM – 3:00 AM",
  maxQtyPerItem: 1,
  pickupSlots: [
    "Tonight 8:00 – 10:00 PM",
    "Tonight 10:00 – 12:00 AM",
    "Late Night 12:00 – 2:00 AM",
    "Late Night 2:00 – 3:00 AM",
  ],
  storeOpen: true,
};

const STORAGE_KEY = "room412_mart_cart_v2";

const state = {
  selectedCategory: "All",
  searchQuery: "",
  cart: {},
  drawerOpen: false,
  drawerStep: "cart",
  lastFocusedElement: null,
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

  searchInput: document.getElementById("search-input"),
  clearSearchBtn: document.getElementById("clear-search-btn"),
  categoryChips: document.getElementById("category-chips"),
  catalogHeading: document.getElementById("catalog-heading"),
  productCount: document.getElementById("product-count"),
  productGrid: document.getElementById("product-grid"),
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
  upiUtr: document.getElementById("upi-utr"),
  upiConfirmed: document.getElementById("upi-confirmed"),
  checkoutTotalDisplay: document.getElementById("checkout-total-display"),
  placeOrderBtn: document.getElementById("place-order-btn"),

  stepConfirmation: document.getElementById("step-confirmation"),
  confirmationSummary: document.getElementById("confirmation-summary"),
  whatsappReopenLink: document.getElementById("whatsapp-reopen-link"),
  confirmDoneBtn: document.getElementById("confirm-done-btn"),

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

function getSellingPrice(product) {
  return typeof product.price === "number" ? product.price : product.mrp;
}

function getDiscountPercent(product) {
  const selling = getSellingPrice(product);
  if (selling >= product.mrp) return 0;
  return Math.round(((product.mrp - selling) / product.mrp) * 100);
}

function getProductById(id) {
  return PRODUCTS.find((p) => p.id === id);
}

function getCartEntries() {
  return Object.entries(state.cart)
    .map(([id, qty]) => {
      const product = getProductById(id);
      if (!product || !product.inStock || qty <= 0) return null;
      return { product, qty: Math.min(qty, CONFIG.maxQtyPerItem) };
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
    totalAmount += getSellingPrice(product) * qty;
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
  }, 2200);
}

function loadCartFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      Object.entries(parsed).forEach(([id, qty]) => {
        const product = getProductById(id);
        const cleanQty = parseInt(qty, 10);
        if (product && product.inStock && cleanQty > 0) {
          state.cart[id] = Math.min(cleanQty, CONFIG.maxQtyPerItem);
        }
      });
    }
  } catch (err) {
    console.warn("Could not load cart from localStorage:", err);
  }
}

function saveCartToStorage() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.cart));
  } catch (err) {
    console.warn("Could not save cart to localStorage:", err);
  }
}

function buildUpiDeepLink(amount) {
  const params = new URLSearchParams({
    pa: CONFIG.upiId,
    pn: CONFIG.upiPayeeName,
    am: String(amount),
    cu: "INR",
    tn: `${CONFIG.storeName} Order`,
  });
  return `upi://pay?${params.toString()}`;
}

function applyConfigToUI() {
  document.title = `${CONFIG.storeName} — Hostel Launch Sale`;
  el.headerStoreName.textContent = CONFIG.storeName;
  el.headerPickupLabel.textContent = `Pickup: ${CONFIG.pickupLocation}`;
  el.stripPickupLocation.textContent = CONFIG.pickupLocation;
  el.stripTimings.textContent = CONFIG.storeTimings;
  el.footerStoreName.textContent = CONFIG.storeName;
  el.footerPickup.textContent = CONFIG.pickupLocation;
  el.footerTimings.textContent = CONFIG.storeTimings;
  el.upiIdText.textContent = CONFIG.upiId;

  el.upiQrImg.src = CONFIG.upiQrImage;
  el.upiQrImg.addEventListener("error", () => {
    el.upiQrImg.hidden = true;
    el.upiQrFallback.hidden = false;
  });
  el.upiQrImg.addEventListener("load", () => {
    el.upiQrImg.hidden = false;
    el.upiQrFallback.hidden = true;
  });

  document.querySelectorAll(".js-pickup-room").forEach((node) => {
    node.textContent = CONFIG.pickupLocation;
  });

  el.pickupSlot.innerHTML =
    `<option value="">Select a pickup time...</option>` +
    CONFIG.pickupSlots
      .map((slot) => `<option value="${escapeHTML(slot)}">${escapeHTML(slot)}</option>`)
      .join("");

  if (!CONFIG.storeOpen) {
    el.closedBanner.hidden = false;
    el.statusDot.classList.add("closed");
    el.proceedCheckoutBtn.disabled = true;
    el.proceedCheckoutBtn.textContent = "Store is Closed Right Now";
    el.placeOrderBtn.disabled = true;
  }
}

function renderCategories() {
  el.categoryChips.innerHTML = CATEGORIES.map((cat) => {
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
  }).join("");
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

function getFilteredProducts() {
  const query = state.searchQuery.trim().toLowerCase();

  return PRODUCTS.filter((product) => {
    const matchesCategory =
      state.selectedCategory === "All" ||
      product.category === state.selectedCategory;

    if (!matchesCategory) return false;
    if (!query) return true;

    const searchableText = `${product.name} ${product.brand} ${product.category} ${product.tag || ""}`.toLowerCase();
    return searchableText.includes(query);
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
      const isOOS = !product.inStock;
      const canOrder = CONFIG.storeOpen && !isOOS;
      const sellingPrice = getSellingPrice(product);
      const discountPct = getDiscountPercent(product);
      const savings = product.mrp - sellingPrice;
      const atLimit = qty >= CONFIG.maxQtyPerItem;

      let leftBadgeHTML = "";
      if (isOOS) {
        leftBadgeHTML = `<span class="discount-badge oos-tag">Out of stock</span>`;
      } else if (discountPct > 0) {
        leftBadgeHTML = `<span class="discount-badge">${discountPct}% OFF</span>`;
      }

      const rightBadgeHTML = !isOOS
        ? `<span class="limit-badge">Max ${CONFIG.maxQtyPerItem}</span>`
        : "";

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
              ${!CONFIG.storeOpen ? "disabled" : ""}
            >−</button>
            <span class="stepper-qty" aria-live="polite">${qty}</span>
            <button
              type="button"
              class="stepper-btn ${atLimit ? "limit-reached" : ""}"
              data-action="increment"
              data-id="${escapeHTML(product.id)}"
              aria-label="Increase quantity of ${escapeHTML(product.name)}"
              aria-disabled="${atLimit}"
              ${!CONFIG.storeOpen ? "disabled" : ""}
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
                <span class="product-price">${formatINR(sellingPrice)}</span>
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
  if (!CONFIG.storeOpen) {
    showToast("Store is closed right now");
    return;
  }

  const product = getProductById(productId);
  if (!product || !product.inStock) return;

  const currentQty = state.cart[productId] || 0;
  const nextQty = currentQty + delta;

  if (nextQty > CONFIG.maxQtyPerItem) {
    showToast(`Launch offer limit: Max ${CONFIG.maxQtyPerItem} per item!`);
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

  if (state.drawerOpen && state.drawerStep !== "confirmation") {
    renderCartDrawerContent();
  }

  if (showFeedback && delta > 0) {
    showToast(`Added ${product.name} (Max 1 per user)`);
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
    el.drawerFooter.hidden = true;

    if (state.drawerStep === "checkout") {
      setDrawerStep("cart");
    }
    return;
  }

  el.emptyCartState.hidden = true;
  el.cartFilledContent.hidden = false;
  if (state.drawerStep !== "confirmation") {
    el.drawerFooter.hidden = false;
  }

  el.cartItemsList.innerHTML = entries
    .map(({ product, qty }) => {
      const sellingPrice = getSellingPrice(product);
      return `
        <div class="cart-item">
          <div class="cart-item-thumb">
            ${renderMediaHTML(product, true)}
          </div>
          <div>
            <h3 class="cart-item-name">${escapeHTML(product.brand)} ${escapeHTML(product.name)}</h3>
            <p class="cart-item-meta">
              ${escapeHTML(product.size)} • <strong>${formatINR(sellingPrice)}</strong>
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
            <span class="cart-item-subtotal">${formatINR(sellingPrice * qty)}</span>
            <span class="qty-pill-fixed">Qty: ${qty} (Max 1)</span>
          </div>
        </div>
      `;
    })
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
  } else if (step === "confirmation") {
    el.drawerTitle.textContent = "Order Confirmed";
    el.drawerFooter.hidden = true;
  }
}

function openDrawer(initialStep = "cart") {
  state.lastFocusedElement = document.activeElement;
  state.drawerOpen = true;

  renderCartDrawerContent();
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

function validateCheckoutForm() {
  let isValid = true;
  let firstInvalid = null;

  const name = el.customerName.value.trim();
  const room = el.customerRoom.value.trim();
  const rawPhone = el.customerPhone.value.replace(/[\s-]/g, "").replace(/^(\+91|91|0)/, "");
  const slot = el.pickupSlot.value;
  const utr = el.upiUtr.value.trim();
  const upiConfirmed = el.upiConfirmed.checked;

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

  if (!upiConfirmed) {
    setFieldError(el.upiConfirmed, "error-upi", "Please complete UPI payment first (Cash/COD is not allowed).");
    isValid = false;
    firstInvalid = firstInvalid || el.upiConfirmed;
  } else {
    setFieldError(el.upiConfirmed, "error-upi", "");
  }

  if (firstInvalid) {
    firstInvalid.focus();
  }

  return isValid
    ? { name, room, phone: rawPhone, slot, utr }
    : null;
}

function generateOrderId() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `R412-${code}`;
}

function buildWhatsAppMessage(order) {
  const itemLines = order.entries
    .map(({ product, qty }, idx) => {
      const sellingPrice = getSellingPrice(product);
      return `${idx + 1}. ${product.brand} ${product.name} (${product.size}) × ${qty} = ₹${sellingPrice * qty} (MRP ₹${product.mrp})`;
    })
    .join("\n");

  const lines = [
    `🛒 *New Launch Offer Order — ${CONFIG.storeName}*`,
    `Order ID: *${order.id}*`,
    ``,
    `👤 *Name:* ${order.name}`,
    `🚪 *Room No:* ${order.room}`,
    `📞 *Phone:* ${order.phone}`,
    `⏰ *Pickup Slot:* ${order.slot}`,
    `💳 *Payment:* UPI Prepaid (Screenshot attached)`,
  ];

  if (order.utr) {
    lines.push(`🧾 *UPI Ref / UTR:* ${order.utr}`);
  }

  lines.push(
    ``,
    `📦 *Items (Max 1/item):*`,
    itemLines,
    ``,
    `💰 *Total Paid: ₹${order.totalAmount}* (Saved ₹${order.totalSavings})`,
    `📍 Self-pickup from ${CONFIG.pickupLocation}`
  );

  return lines.join("\n");
}

function renderConfirmationScreen(order, waUrl) {
  const itemsHTML = order.entries
    .map(({ product, qty }) => {
      const sellingPrice = getSellingPrice(product);
      return `
        <div class="confirm-item-row">
          <span>${escapeHTML(product.brand)} ${escapeHTML(product.name)} × ${qty}</span>
          <strong>${formatINR(sellingPrice * qty)}</strong>
        </div>
      `;
    })
    .join("");

  const utrRow = order.utr
    ? `<div class="confirm-meta-row"><span>UPI Ref / UTR</span><strong>${escapeHTML(order.utr)}</strong></div>`
    : "";

  el.confirmationSummary.innerHTML = `
    <div class="confirm-meta-row">
      <span>Order ID</span>
      <strong>${escapeHTML(order.id)}</strong>
    </div>
    <div class="confirm-meta-row">
      <span>Name</span>
      <strong>${escapeHTML(order.name)}</strong>
    </div>
    <div class="confirm-meta-row">
      <span>Room No.</span>
      <strong>${escapeHTML(order.room)}</strong>
    </div>
    <div class="confirm-meta-row">
      <span>Pickup Slot</span>
      <strong>${escapeHTML(order.slot)}</strong>
    </div>
    <div class="confirm-meta-row">
      <span>Payment Mode</span>
      <strong>UPI Prepaid</strong>
    </div>
    ${utrRow}
    <div class="confirm-items-list">
      ${itemsHTML}
    </div>
    <div class="confirm-total-row">
      <span>Total Paid (Saved ${formatINR(order.totalSavings)})</span>
      <span>${formatINR(order.totalAmount)}</span>
    </div>
  `;

  el.whatsappReopenLink.href = waUrl;
}

function handleCheckoutSubmit(event) {
  event.preventDefault();

  if (!CONFIG.storeOpen) {
    showToast("Store is closed right now");
    return;
  }

  const formData = validateCheckoutForm();
  if (!formData) return;

  const { entries, totalAmount, totalSavings } = getCartTotals();
  if (entries.length === 0) {
    setDrawerStep("cart");
    return;
  }

  const order = {
    id: generateOrderId(),
    ...formData,
    entries,
    totalAmount,
    totalSavings,
  };

  const message = buildWhatsAppMessage(order);
  const waUrl = `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(message)}`;

  renderConfirmationScreen(order, waUrl);
  setDrawerStep("confirmation");

  clearCart();
  el.checkoutForm.reset();

  window.open(waUrl, "_blank", "noopener,noreferrer");
}

function bindEvents() {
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

    if (action === "add") {
      updateCartQuantity(id, 1, true);
    } else if (action === "increment") {
      updateCartQuantity(id, 1, false);
    } else if (action === "decrement") {
      updateCartQuantity(id, -1, false);
    }
  });

  el.cartItemsList.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const { action, id } = btn.dataset;
    if (action === "remove") {
      removeCartItem(id);
    }
  });

  el.copyUpiBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(CONFIG.upiId);
      showToast("UPI ID copied!");
    } catch {
      showToast(`UPI ID: ${CONFIG.upiId}`);
    }
  });

  el.openCartBtn.addEventListener("click", () => openDrawer("cart"));
  el.closeDrawerBtn.addEventListener("click", closeDrawer);
  el.drawerBackdrop.addEventListener("click", closeDrawer);
  el.browseItemsBtn.addEventListener("click", closeDrawer);
  el.confirmDoneBtn.addEventListener("click", closeDrawer);

  el.proceedCheckoutBtn.addEventListener("click", () => {
    if (!CONFIG.storeOpen) return;
    setDrawerStep("checkout");
  });

  el.drawerBackBtn.addEventListener("click", () => {
    setDrawerStep("cart");
  });

  el.checkoutForm.addEventListener("submit", handleCheckoutSubmit);

  el.customerName.addEventListener("input", () => setFieldError(el.customerName, "error-name", ""));
  el.customerRoom.addEventListener("input", () => setFieldError(el.customerRoom, "error-room", ""));
  el.customerPhone.addEventListener("input", () => setFieldError(el.customerPhone, "error-phone", ""));
  el.pickupSlot.addEventListener("change", () => setFieldError(el.pickupSlot, "error-slot", ""));
  el.upiConfirmed.addEventListener("change", () => setFieldError(el.upiConfirmed, "error-upi", ""));

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && state.drawerOpen) {
      closeDrawer();
    }
  });
}

function init() {
  applyConfigToUI();
  loadCartFromStorage();
  renderCategories();
  renderCartBar();
  bindEvents();

  renderSkeletons(4);
  setTimeout(() => {
    renderProducts();
  }, 200);
}

init();
