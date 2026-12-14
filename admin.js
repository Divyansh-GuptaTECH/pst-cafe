const adminState = {
  user: null,
  settings: null,
  orders: [],
  products: [],
  activeTab: "orders",
  orderFilter: "ALL",
};

const ael = {
  loginView: document.getElementById("login-view"),
  dashboardView: document.getElementById("dashboard-view"),
  loginForm: document.getElementById("login-form"),
  loginError: document.getElementById("login-error"),
  loginBtn: document.getElementById("login-btn"),
  adminEmail: document.getElementById("admin-email"),
  adminPassword: document.getElementById("admin-password"),
  adminUserEmail: document.getElementById("admin-user-email"),

  refreshAllBtn: document.getElementById("refresh-all-btn"),
  logoutBtn: document.getElementById("logout-btn"),

  adminStatusDot: document.getElementById("admin-status-dot"),
  adminStatusTitle: document.getElementById("admin-status-title"),
  adminStatusSub: document.getElementById("admin-status-sub"),
  toggleStoreBtn: document.getElementById("toggle-store-btn"),

  statPending: document.getElementById("stat-pending"),
  statActive: document.getElementById("stat-active"),
  statOrders: document.getElementById("stat-orders"),
  statRevenue: document.getElementById("stat-revenue"),

  panelOrders: document.getElementById("panel-orders"),
  panelInventory: document.getElementById("panel-inventory"),
  panelSettings: document.getElementById("panel-settings"),

  orderFilterChips: document.getElementById("order-filter-chips"),
  ordersList: document.getElementById("orders-list"),
  ordersEmpty: document.getElementById("orders-empty"),

  toggleAddFormBtn: document.getElementById("toggle-add-form-btn"),
  addProductForm: document.getElementById("add-product-form"),
  addProductSubmit: document.getElementById("add-product-submit"),
  inventoryGrid: document.getElementById("inventory-grid"),

  settingsForm: document.getElementById("settings-form"),
  setStoreName: document.getElementById("set-store-name"),
  setPickup: document.getElementById("set-pickup"),
  setTimings: document.getElementById("set-timings"),
  setUpiId: document.getElementById("set-upi-id"),
  setUpiName: document.getElementById("set-upi-name"),
  saveSettingsBtn: document.getElementById("save-settings-btn"),

  lightbox: document.getElementById("lightbox"),
  lightboxTitle: document.getElementById("lightbox-title"),
  lightboxImg: document.getElementById("lightbox-img"),
  lightboxOpenTab: document.getElementById("lightbox-open-tab"),
  closeLightboxBtn: document.getElementById("close-lightbox-btn"),

  toast: document.getElementById("toast"),
};

let toastTimer = null;

function showToast(message) {
  ael.toast.textContent = message;
  ael.toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ael.toast.classList.remove("show"), 2400);
}

function escapeHTML(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatINR(n) {
  return `₹${Number(n || 0).toLocaleString("en-IN")}`;
}

function formatTime(iso) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return iso;
  }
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

function getStatusClass(status) {
  if (status === "Verified & Packing") return "packing";
  if (status === "Ready for Pickup") return "ready";
  if (status === "Picked Up") return "picked";
  if (status === "Cancelled") return "cancelled";
  return "pending";
}

async function checkSession() {
  const { data } = await sb.auth.getSession();
  if (data && data.session) {
    enterDashboard(data.session.user);
  } else {
    ael.loginView.hidden = false;
    ael.dashboardView.hidden = true;
  }
}

async function enterDashboard(user) {
  adminState.user = user;
  ael.adminUserEmail.textContent = user.email;
  ael.loginView.hidden = true;
  ael.dashboardView.hidden = false;
  await loadAllData();
}

async function loadAllData() {
  ael.refreshAllBtn.disabled = true;
  ael.refreshAllBtn.textContent = "Loading...";

  try {
    const [settingsRes, ordersRes, productsRes] = await Promise.all([
      sb.from("store_settings").select("*").eq("id", 1).maybeSingle(),
      sb.from("orders").select("*").order("created_at", { ascending: false }),
      sb.from("products").select("*").order("created_at", { ascending: true }),
    ]);

    if (settingsRes.error) throw settingsRes.error;
    if (ordersRes.error) throw ordersRes.error;
    if (productsRes.error) throw productsRes.error;

    adminState.settings = settingsRes.data;
    adminState.orders = ordersRes.data || [];
    adminState.products = productsRes.data || [];

    renderStoreStatus();
    renderStats();
    renderOrders();
    renderInventory();
    populateSettingsForm();
  } catch (err) {
    console.error("Admin load error:", err);
    showToast(`Error: ${err.message || "Failed to load data"}`);
  } finally {
    ael.refreshAllBtn.disabled = false;
    ael.refreshAllBtn.textContent = "↻ Refresh";
  }
}

function renderStoreStatus() {
  const open = adminState.settings ? adminState.settings.store_open : true;
  if (open) {
    ael.adminStatusDot.classList.remove("closed");
    ael.adminStatusTitle.textContent = "Store is OPEN";
    ael.adminStatusSub.textContent = "Students can browse and place UPI orders right now.";
    ael.toggleStoreBtn.textContent = "Pause / Close Store";
    ael.toggleStoreBtn.className = "toggle-btn is-open";
  } else {
    ael.adminStatusDot.classList.add("closed");
    ael.adminStatusTitle.textContent = "Store is CLOSED";
    ael.adminStatusSub.textContent = "Banner is live on site. New orders are paused.";
    ael.toggleStoreBtn.textContent = "Re-Open Store";
    ael.toggleStoreBtn.className = "toggle-btn is-closed";
  }
}

function renderStats() {
  const orders = adminState.orders;
  const pending = orders.filter((o) => o.status === "Pending Verification").length;
  const active = orders.filter(
    (o) => o.status === "Verified & Packing" || o.status === "Ready for Pickup"
  ).length;
  const validOrders = orders.filter((o) => o.status !== "Cancelled");
  const revenue = validOrders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);

  ael.statPending.textContent = pending;
  ael.statActive.textContent = active;
  ael.statOrders.textContent = validOrders.length;
  ael.statRevenue.textContent = formatINR(revenue);
}

function renderOrders() {
  const list =
    adminState.orderFilter === "ALL"
      ? adminState.orders
      : adminState.orders.filter((o) => o.status === adminState.orderFilter);

  if (list.length === 0) {
    ael.ordersList.innerHTML = "";
    ael.ordersEmpty.hidden = false;
    return;
  }

  ael.ordersEmpty.hidden = true;

  ael.ordersList.innerHTML = list
    .map((order) => {
      const itemsHTML = (order.items || [])
        .map(
          (it) => `
          <div class="order-item-line">
            <span>${escapeHTML(it.brand)} ${escapeHTML(it.name)} (${escapeHTML(it.size)}) × ${it.qty}</span>
            <strong>${formatINR(it.price * it.qty)}</strong>
          </div>
        `
        )
        .join("");

      const waPingText = encodeURIComponent(
        `Hi ${order.customer_name}, your ${adminState.settings?.store_name || "Room 412 Mart"} order (${order.order_code}) is Ready for Pickup at ${adminState.settings?.pickup_location || "Room 412"}!`
      );

      let nextActionBtn = "";
      if (order.status === "Pending Verification") {
        nextActionBtn = `<button type="button" class="btn btn-primary btn-sm" data-order-status="Verified & Packing" data-id="${escapeHTML(order.id)}">✓ Verify Payment &amp; Pack</button>`;
      } else if (order.status === "Verified & Packing") {
        nextActionBtn = `<button type="button" class="btn btn-whatsapp btn-sm" data-order-status="Ready for Pickup" data-id="${escapeHTML(order.id)}">📦 Mark Ready for Pickup</button>`;
      } else if (order.status === "Ready for Pickup") {
        nextActionBtn = `<button type="button" class="btn btn-primary btn-sm" data-order-status="Picked Up" data-id="${escapeHTML(order.id)}">✅ Mark Picked Up</button>`;
      }

      const canCancel = order.status !== "Cancelled" && order.status !== "Picked Up";

      return `
        <article class="order-card ${order.status === "Pending Verification" ? "needs-verify" : ""}">
          <div class="order-top">
            <div>
              <span class="order-code-text">${escapeHTML(order.order_code)}</span>
              <span class="order-time">${escapeHTML(formatTime(order.created_at))}</span>
            </div>
            <span class="status-pill ${getStatusClass(order.status)}">${escapeHTML(order.status)}</span>
          </div>

          <div class="order-body-grid">
            <div>
              <div class="order-info-list">
                <div class="order-info-row">
                  <span>Student:</span>
                  <strong>${escapeHTML(order.customer_name)} (Room ${escapeHTML(order.room_no)})</strong>
                </div>
                <div class="order-info-row">
                  <span>Phone:</span>
                  <strong>
                    <a href="tel:+91${escapeHTML(order.phone)}" style="color:var(--brand-dark);">${escapeHTML(order.phone)}</a>
                  </strong>
                </div>
                <div class="order-info-row">
                  <span>Pickup Slot:</span>
                  <strong>${escapeHTML(order.pickup_slot)}</strong>
                </div>
                ${
                  order.utr
                    ? `<div class="order-info-row"><span>UPI Ref:</span><strong>${escapeHTML(order.utr)}</strong></div>`
                    : ""
                }
              </div>

              <div class="order-items-box">
                ${itemsHTML}
                <div class="order-total-line">
                  <span>Total Paid (UPI)</span>
                  <span>${formatINR(order.total_amount)}</span>
                </div>
              </div>
            </div>

            <div class="proof-box">
              <img
                src="${escapeHTML(order.screenshot_url)}"
                alt="UPI screenshot for ${escapeHTML(order.order_code)}"
                class="proof-thumb"
                data-zoom-src="${escapeHTML(order.screenshot_url)}"
                data-zoom-title="${escapeHTML(order.order_code)} — ${formatINR(order.total_amount)}"
                loading="lazy"
              />
              <button
                type="button"
                class="btn btn-secondary btn-sm btn-full"
                data-zoom-src="${escapeHTML(order.screenshot_url)}"
                data-zoom-title="${escapeHTML(order.order_code)} — ${formatINR(order.total_amount)}"
              >
                🔍 View Full Payment SS
              </button>
            </div>
          </div>

          <div class="order-actions">
            <div class="order-actions-left">
              ${nextActionBtn}
              <a
                href="https://wa.me/91${escapeHTML(order.phone)}?text=${waPingText}"
                target="_blank"
                rel="noopener noreferrer"
                class="btn btn-secondary btn-sm"
              >
                💬 WhatsApp Student
              </a>
            </div>
            <div class="order-actions-right">
              ${
                canCancel
                  ? `<button type="button" class="btn btn-danger-soft btn-sm" data-cancel-order="${escapeHTML(order.id)}">Cancel &amp; Restock</button>`
                  : ""
              }
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderInventory() {
  ael.inventoryGrid.innerHTML = adminState.products
    .map((p) => {
      const thumb = isImagePath(p.image)
        ? `<img src="${escapeHTML(p.image)}" alt="${escapeHTML(p.name)}" />`
        : `<span>${escapeHTML(p.image)}</span>`;

      return `
        <article class="inv-card" data-product-id="${escapeHTML(p.id)}">
          <div class="inv-head">
            <div class="inv-thumb">${thumb}</div>
            <div>
              <p class="product-brand">${escapeHTML(p.brand)} • ${escapeHTML(p.category)}</p>
              <h3 style="margin:2px 0;font-size:0.95rem;font-weight:800;">${escapeHTML(p.name)}</h3>
              <p style="margin:0;font-size:0.78rem;color:var(--text-secondary);">${escapeHTML(p.size)}</p>
            </div>
          </div>

          <div class="inv-inputs">
            <div>
              <label for="mrp-${escapeHTML(p.id)}">MRP (₹)</label>
              <input type="number" id="mrp-${escapeHTML(p.id)}" class="js-edit-mrp" value="${p.mrp}" min="1" />
            </div>
            <div>
              <label for="price-${escapeHTML(p.id)}">Price (₹)</label>
              <input type="number" id="price-${escapeHTML(p.id)}" class="js-edit-price" value="${p.price}" min="1" />
            </div>
            <div>
              <label for="stock-${escapeHTML(p.id)}">Stock Qty</label>
              <input type="number" id="stock-${escapeHTML(p.id)}" class="js-edit-stock" value="${p.stock}" min="0" />
            </div>
          </div>

          <div class="inv-footer">
            <button type="button" class="btn btn-danger-soft btn-sm" data-delete-product="${escapeHTML(p.id)}">
              Delete
            </button>
            <button type="button" class="btn btn-primary btn-sm" data-save-product="${escapeHTML(p.id)}">
              Save Changes
            </button>
          </div>
        </article>
      `;
    })
    .join("");
}

function populateSettingsForm() {
  const s = adminState.settings;
  if (!s) return;
  ael.setStoreName.value = s.store_name || "";
  ael.setPickup.value = s.pickup_location || "";
  ael.setTimings.value = s.store_timings || "";
  ael.setUpiId.value = s.upi_id || "";
  ael.setUpiName.value = s.upi_payee_name || "";
}

function switchTab(tab) {
  adminState.activeTab = tab;
  document.querySelectorAll(".admin-tabs .chip").forEach((btn) => {
    const active = btn.dataset.tab === tab;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", String(active));
  });
  ael.panelOrders.hidden = tab !== "orders";
  ael.panelInventory.hidden = tab !== "inventory";
  ael.panelSettings.hidden = tab !== "settings";
}

function openLightbox(src, title) {
  ael.lightboxImg.src = src;
  ael.lightboxTitle.textContent = title || "UPI Payment Proof";
  ael.lightboxOpenTab.href = src;
  ael.lightbox.hidden = false;
}

function closeLightbox() {
  ael.lightbox.hidden = true;
  ael.lightboxImg.src = "";
}

function bindAdminEvents() {
  ael.loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    ael.loginError.hidden = true;
    ael.loginBtn.disabled = true;
    ael.loginBtn.textContent = "Signing in...";

    try {
      const { data, error } = await sb.auth.signInWithPassword({
        email: ael.adminEmail.value.trim(),
        password: ael.adminPassword.value,
      });
      if (error) throw error;
      enterDashboard(data.user);
    } catch (err) {
      ael.loginError.textContent = err.message || "Invalid email or password.";
      ael.loginError.hidden = false;
    } finally {
      ael.loginBtn.disabled = false;
      ael.loginBtn.textContent = "Sign In to Dashboard";
    }
  });

  ael.logoutBtn.addEventListener("click", async () => {
    await sb.auth.signOut();
    adminState.user = null;
    ael.dashboardView.hidden = true;
    ael.loginView.hidden = false;
    ael.adminPassword.value = "";
  });

  ael.refreshAllBtn.addEventListener("click", loadAllData);

  ael.toggleStoreBtn.addEventListener("click", async () => {
    if (!adminState.settings) return;
    const nextOpen = !adminState.settings.store_open;
    ael.toggleStoreBtn.disabled = true;

    try {
      const { error } = await sb
        .from("store_settings")
        .update({ store_open: nextOpen, updated_at: new Date().toISOString() })
        .eq("id", 1);
      if (error) throw error;
      adminState.settings.store_open = nextOpen;
      renderStoreStatus();
      showToast(nextOpen ? "Store is now OPEN!" : "Store PAUSED / CLOSED");
    } catch (err) {
      showToast(`Error: ${err.message}`);
    } finally {
      ael.toggleStoreBtn.disabled = false;
    }
  });

  document.querySelectorAll(".admin-tabs .chip").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  ael.orderFilterChips.addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    adminState.orderFilter = chip.dataset.status;
    ael.orderFilterChips.querySelectorAll(".chip").forEach((c) => {
      c.classList.toggle("active", c === chip);
    });
    renderOrders();
  });

  ael.ordersList.addEventListener("click", async (e) => {
    const zoomEl = e.target.closest("[data-zoom-src]");
    if (zoomEl) {
      openLightbox(zoomEl.dataset.zoomSrc, zoomEl.dataset.zoomTitle);
      return;
    }

    const statusBtn = e.target.closest("[data-order-status]");
    if (statusBtn) {
      const orderId = statusBtn.dataset.id;
      const nextStatus = statusBtn.dataset.orderStatus;
      statusBtn.disabled = true;
      try {
        const { error } = await sb
          .from("orders")
          .update({ status: nextStatus })
          .eq("id", orderId);
        if (error) throw error;
        showToast(`Order marked "${nextStatus}"`);
        await loadAllData();
      } catch (err) {
        showToast(`Error: ${err.message}`);
        statusBtn.disabled = false;
      }
      return;
    }

    const cancelBtn = e.target.closest("[data-cancel-order]");
    if (cancelBtn) {
      const ok = window.confirm(
        "Cancel this order and add the item stock back automatically?"
      );
      if (!ok) return;
      cancelBtn.disabled = true;
      try {
        const { error } = await sb.rpc("cancel_order_and_restock", {
          p_order_id: cancelBtn.dataset.cancelOrder,
        });
        if (error) throw error;
        showToast("Order cancelled & stock restored!");
        await loadAllData();
      } catch (err) {
        showToast(`Error: ${err.message}`);
        cancelBtn.disabled = false;
      }
    }
  });

  ael.toggleAddFormBtn.addEventListener("click", () => {
    const isHidden = ael.addProductForm.hidden;
    ael.addProductForm.hidden = !isHidden;
    ael.toggleAddFormBtn.textContent = isHidden ? "Hide Form" : "+ Show Form";
  });

  ael.addProductForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const brand = document.getElementById("new-brand").value.trim();
    const name = document.getElementById("new-name").value.trim();
    const category = document.getElementById("new-category").value;
    const size = document.getElementById("new-size").value.trim();
    const mrp = parseInt(document.getElementById("new-mrp").value, 10);
    const price = parseInt(document.getElementById("new-price").value, 10);
    const stock = parseInt(document.getElementById("new-stock").value, 10);
    const image = document.getElementById("new-image").value.trim();
    const tag = document.getElementById("new-tag").value.trim() || null;

    const slug = `${brand}-${name}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 28);
    const id = `${slug}-${Math.random().toString(36).slice(2, 5)}`;

    ael.addProductSubmit.disabled = true;
    ael.addProductSubmit.textContent = "Saving...";

    try {
      const { error } = await sb.from("products").insert([
        { id, brand, name, category, size, mrp, price, stock, image, tag },
      ]);
      if (error) throw error;
      ael.addProductForm.reset();
      ael.addProductForm.hidden = true;
      ael.toggleAddFormBtn.textContent = "+ Show Form";
      showToast("Product added to live catalog!");
      await loadAllData();
    } catch (err) {
      showToast(`Error: ${err.message}`);
    } finally {
      ael.addProductSubmit.disabled = false;
      ael.addProductSubmit.textContent = "Save New Product";
    }
  });

  ael.inventoryGrid.addEventListener("click", async (e) => {
    const saveBtn = e.target.closest("[data-save-product]");
    if (saveBtn) {
      const card = saveBtn.closest(".inv-card");
      const id = saveBtn.dataset.saveProduct;
      const mrp = parseInt(card.querySelector(".js-edit-mrp").value, 10);
      const price = parseInt(card.querySelector(".js-edit-price").value, 10);
      const stock = parseInt(card.querySelector(".js-edit-stock").value, 10);

      if (isNaN(mrp) || mrp < 1 || isNaN(price) || price < 1 || isNaN(stock) || stock < 0) {
        showToast("Enter valid MRP, Price, and Stock values.");
        return;
      }

      saveBtn.disabled = true;
      saveBtn.textContent = "Saving...";
      try {
        const { error } = await sb
          .from("products")
          .update({ mrp, price, stock })
          .eq("id", id);
        if (error) throw error;
        showToast("Inventory updated!");
        await loadAllData();
      } catch (err) {
        showToast(`Error: ${err.message}`);
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = "Save Changes";
      }
      return;
    }

    const delBtn = e.target.closest("[data-delete-product]");
    if (delBtn) {
      const ok = window.confirm("Delete this product from the store?");
      if (!ok) return;
      delBtn.disabled = true;
      try {
        const { error } = await sb
          .from("products")
          .delete()
          .eq("id", delBtn.dataset.deleteProduct);
        if (error) throw error;
        showToast("Product deleted");
        await loadAllData();
      } catch (err) {
        showToast(`Error: ${err.message}`);
        delBtn.disabled = false;
      }
    }
  });

  ael.settingsForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    ael.saveSettingsBtn.disabled = true;
    ael.saveSettingsBtn.textContent = "Saving...";
    try {
      const { error } = await sb
        .from("store_settings")
        .update({
          store_name: ael.setStoreName.value.trim(),
          pickup_location: ael.setPickup.value.trim(),
          store_timings: ael.setTimings.value.trim(),
          upi_id: ael.setUpiId.value.trim(),
          upi_payee_name: ael.setUpiName.value.trim(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", 1);
      if (error) throw error;
      showToast("Store settings saved!");
      await loadAllData();
    } catch (err) {
      showToast(`Error: ${err.message}`);
    } finally {
      ael.saveSettingsBtn.disabled = false;
      ael.saveSettingsBtn.textContent = "Save Store Settings";
    }
  });

  ael.closeLightboxBtn.addEventListener("click", closeLightbox);
  ael.lightbox.addEventListener("click", (e) => {
    if (e.target === ael.lightbox) closeLightbox();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !ael.lightbox.hidden) closeLightbox();
  });
}

bindAdminEvents();
checkSession();
