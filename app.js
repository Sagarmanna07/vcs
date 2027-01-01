// ============================================================
//  VCS - Main Application Script (Full Bill + COD/Online + ₹10 Delivery)
// ============================================================

const ALL_PRODUCTS = [
    ...(window.PRODUCTS_SNACKS || []),
    ...(window.PRODUCTS_BISCUITS || []),
    ...(window.PRODUCTS_CHOCOLATES || []),
    ...(window.PRODUCTS_DRINKS || []),
    ...(window.PRODUCTS_ICECREAM || [])
];

let cart = [];
try {
    const saved = localStorage.getItem("vcs_cart");
    if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) cart = parsed;
    }
} catch (e) {
    cart = [];
}

let activeCategory = "All";
let searchQuery = "";

document.addEventListener("DOMContentLoaded", () => {
    const upiEl = document.getElementById("displayUpi");
    if (upiEl) upiEl.innerText = CONFIG.upiId;

    renderProducts();
    updateCartUI();
    togglePaymentSection();

    const searchInput = document.getElementById("searchInput");
    if (searchInput) {
        searchInput.addEventListener("input", (e) => {
            searchQuery = e.target.value.toLowerCase();
            renderProducts();
        });
    }
});

function getActionButtonHTML(productId) {
    const item = cart.find(i => i.id === productId);
    if (!item) {
        return `<button class="add-btn" onclick="addToCart('${productId}')">+ Add to Cart</button>`;
    }
    return `
        <div class="card-qty-controls">
            <button class="qty-btn" onclick="changeQty('${productId}', -1)">−</button>
            <span class="card-qty-num">${item.qty}</span>
            <button class="qty-btn" onclick="changeQty('${productId}', 1)">+</button>
        </div>
    `;
}

function renderProducts() {
    const container = document.getElementById("productsContainer");
    if (!container) return;
    container.innerHTML = "";

    const categories = ["Snacks", "Biscuits", "Chocolates", "Drinks", "Ice Cream"];

    categories.forEach(cat => {
        if (activeCategory !== "All" && activeCategory !== cat) return;

        const items = ALL_PRODUCTS.filter(p => {
            const matchCat = p.category === cat;
            const matchSearch = p.name.toLowerCase().includes(searchQuery);
            return matchCat && matchSearch;
        });

        if (items.length === 0) return;

        const section = document.createElement("section");
        section.className = "category-section";
        section.innerHTML = `
            <h2 class="section-title">${cat}</h2>
            <div class="product-grid">
                ${items.map(p => `
                    <div class="product-card">
                        ${p.popular ? `<span class="popular-tag">Popular</span>` : ""}
                        ${p.discount ? `<span class="discount-tag">${p.discount}</span>` : ""}
                        <img src="${p.image}" alt="${p.name}" class="product-img" loading="lazy"
                             onerror="this.onerror=null; this.src='https://placehold.co/400x300/e2e8f0/16a34a?text=${encodeURIComponent(p.name)}';">
                        <div class="product-info">
                            <span class="product-unit">${p.unit}</span>
                            <h3 class="product-name">${p.name}</h3>
                            <div class="price-row">
                                <span class="price">₹${p.price}</span>
                                ${p.mrp && p.mrp > p.price ? `<span class="mrp">₹${p.mrp}</span>` : ""}
                            </div>
                            <div class="card-action" id="action-${p.id}">
                                ${getActionButtonHTML(p.id)}
                            </div>
                        </div>
                    </div>
                `).join("")}
            </div>
        `;
        container.appendChild(section);
    });

    if (container.innerHTML === "") {
        container.innerHTML = `<p style="text-align:center; padding: 40px; color:#64748b;">No products found matching your search.</p>`;
    }
}

function filterCategory(cat, btn) {
    activeCategory = cat;
    document.querySelectorAll(".cat-pill").forEach(b => b.classList.remove("active"));
    if (btn) btn.classList.add("active");
    renderProducts();
}

function addToCart(productId) {
    const product = ALL_PRODUCTS.find(p => p.id === productId);
    if (!product) return;

    const existing = cart.find(item => item.id === productId);
    if (existing) {
        existing.qty += 1;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: product.price,
            unit: product.unit,
            image: product.image,
            qty: 1
        });
    }

    saveAndUpdateCart();
    updateCardButtons();
    showToast(`✓ ${product.name} added to cart`);
}

function changeQty(productId, delta) {
    const item = cart.find(i => i.id === productId);
    if (!item) return;

    item.qty += delta;
    if (item.qty <= 0) {
        cart = cart.filter(i => i.id !== productId);
    }

    saveAndUpdateCart();
    updateCardButtons();
}

function updateCardButtons() {
    ALL_PRODUCTS.forEach(p => {
        const el = document.getElementById(`action-${p.id}`);
        if (el) el.innerHTML = getActionButtonHTML(p.id);
    });
}

function saveAndUpdateCart() {
    try {
        localStorage.setItem("vcs_cart", JSON.stringify(cart));
    } catch (e) {}
    updateCartUI();
}

function updateCartUI() {
    const totalCount = cart.reduce((sum, item) => sum + item.qty, 0);
    const countEl = document.getElementById("cartCount");
    if (countEl) countEl.innerText = totalCount;

    const cartItemsEl = document.getElementById("cartItems");
    if (cartItemsEl) {
        if (cart.length === 0) {
            cartItemsEl.innerHTML = `<p style="text-align:center; color:#64748b; margin-top:30px;">Your cart is empty.</p>`;
        } else {
            cartItemsEl.innerHTML = cart.map(item => `
                <div class="cart-item">
                    <div class="cart-item-left">
                        <img src="${item.image}" alt="${item.name}" class="cart-item-img"
                             onerror="this.onerror=null; this.src='https://placehold.co/100x100/e2e8f0/16a34a?text=VCS';">
                        <div class="cart-item-details">
                            <div class="cart-item-title">${item.name}</div>
                            <div class="cart-item-price">₹${item.price} × ${item.qty} = ₹${item.price * item.qty}</div>
                        </div>
                    </div>
                    <div class="qty-controls">
                        <button class="qty-btn" onclick="changeQty('${item.id}', -1)">−</button>
                        <span>${item.qty}</span>
                        <button class="qty-btn" onclick="changeQty('${item.id}', 1)">+</button>
                    </div>
                </div>
            `).join("");
        }
    }

    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    const delivery = subtotal === 0 ? 0 : (subtotal >= CONFIG.freeDeliveryAbove ? 0 : CONFIG.deliveryCharge);
    const total = subtotal + delivery;

    const subEl = document.getElementById("cartSubtotal");
    const delEl = document.getElementById("cartDelivery");
    const totEl = document.getElementById("cartTotal");

    if (subEl) subEl.innerText = `₹${subtotal}`;
    if (delEl) delEl.innerText = delivery === 0 ? (subtotal === 0 ? "₹0" : "FREE") : `₹${delivery}`;
    if (totEl) totEl.innerText = `₹${total}`;
}

function toggleCart() {
    const drawer = document.getElementById("cartDrawer");
    const overlay = document.getElementById("cartOverlay");
    if (drawer) drawer.classList.toggle("open");
    if (overlay) overlay.classList.toggle("active");
}

function togglePaymentSection() {
    const selected = document.querySelector('input[name="paymentMode"]:checked');
    const mode = selected ? selected.value : "COD";

    const codBox = document.getElementById("codInfoBox");
    const onlineBox = document.getElementById("onlinePaymentBox");

    if (mode === "COD") {
        if (codBox) codBox.style.display = "block";
        if (onlineBox) onlineBox.style.display = "none";
    } else {
        if (codBox) codBox.style.display = "none";
        if (onlineBox) onlineBox.style.display = "block";
        setupOnlinePaymentUI();
    }
}

function setupOnlinePaymentUI() {
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    const delivery = subtotal >= CONFIG.freeDeliveryAbove ? 0 : CONFIG.deliveryCharge;
    const total = subtotal + delivery;

    const upiUri = `upi://pay?pa=${CONFIG.upiId}&pn=${encodeURIComponent(CONFIG.payeeName)}&am=${total}&cu=INR&tn=VCS%20Order`;
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(upiUri)}`;

    const qrImg = document.getElementById("qrImage");
    if (qrImg) qrImg.src = qrUrl;

    const directBox = document.getElementById("directUpiBox");
    if (directBox) {
        directBox.innerHTML = `
            <p style="font-size:13px; font-weight:700; color:#0f172a; margin-bottom:8px;">
                Amount to Pay Online: <span style="color:#16a34a;">₹${total}</span>
            </p>
            <div style="display:flex; gap:8px; justify-content:center; flex-wrap:wrap;">
                <a href="${upiUri}" style="background:#16a34a; color:#fff; padding:8px 12px; border-radius:8px; text-decoration:none; font-size:13px; font-weight:700;">
                    GPay / Any UPI
                </a>
                <a href="${upiUri.replace('upi://', 'phonepe://')}" style="background:#5f259f; color:#fff; padding:8px 12px; border-radius:8px; text-decoration:none; font-size:13px; font-weight:700;">
                    PhonePe
                </a>
                <a href="${upiUri.replace('upi://', 'paytmmp://')}" style="background:#00baf2; color:#fff; padding:8px 12px; border-radius:8px; text-decoration:none; font-size:13px; font-weight:700;">
                    Paytm
                </a>
            </div>
        `;
    }
}

function openCheckoutModal() {
    if (cart.length === 0) {
        showToast("Please add some items to your cart first!");
        return;
    }
    toggleCart();
    togglePaymentSection();

    const modal = document.getElementById("checkoutModal");
    if (modal) modal.classList.add("active");
}

function closeCheckoutModal() {
    const modal = document.getElementById("checkoutModal");
    if (modal) modal.classList.remove("active");
}

// Handle Order Submit -> Full Bill + WhatsApp + Success Screen
function handleOrderSubmit(e) {
    e.preventDefault();

    const name = document.getElementById("custName").value.trim();
    const phone = document.getElementById("custPhone").value.trim();
    const address = document.getElementById("custAddress").value.trim();

    const selectedPay = document.querySelector('input[name="paymentMode"]:checked');
    const paymentMode = selectedPay ? selectedPay.value : "COD";

    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    const delivery = subtotal >= CONFIG.freeDeliveryAbove ? 0 : CONFIG.deliveryCharge;
    const total = subtotal + delivery;
    const orderId = "VCS-" + Math.floor(100000 + Math.random() * 900000);
    const nowStr = new Date().toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short"
    });

    const paymentLabel = paymentMode === "COD"
        ? `Cash on Delivery (COD)`
        : `Online Payment (GPay / PhonePe / UPI QR)`;

    // ---- Populate Full Bill Receipt in Success Modal ----
    const billOrderId = document.getElementById("billOrderId");
    const billDateTime = document.getElementById("billDateTime");
    const billCustomerName = document.getElementById("billCustomerName");
    const billCustomerPhone = document.getElementById("billCustomerPhone");
    const billCustomerAddress = document.getElementById("billCustomerAddress");
    const billPaymentMode = document.getElementById("billPaymentMode");
    const billItemsBody = document.getElementById("billItemsBody");
    const billSubtotal = document.getElementById("billSubtotal");
    const billDelivery = document.getElementById("billDelivery");
    const billGrandTotal = document.getElementById("billGrandTotal");

    if (billOrderId) billOrderId.innerText = orderId;
    if (billDateTime) billDateTime.innerText = nowStr;
    if (billCustomerName) billCustomerName.innerText = name;
    if (billCustomerPhone) billCustomerPhone.innerText = phone;
    if (billCustomerAddress) billCustomerAddress.innerText = address;
    if (billPaymentMode) billPaymentMode.innerText = paymentLabel;

    if (billItemsBody) {
        billItemsBody.innerHTML = cart.map((item, idx) => `
            <tr>
                <td>
                    <strong>${idx + 1}. ${item.name}</strong>
                    <span class="bill-unit">(${item.unit})</span>
                </td>
                <td>${item.qty}</td>
                <td>₹${item.price}</td>
                <td>₹${item.price * item.qty}</td>
            </tr>
        `).join("");
    }

    if (billSubtotal) billSubtotal.innerText = `₹${subtotal}`;
    if (billDelivery) billDelivery.innerText = delivery === 0 ? "FREE" : `₹${delivery}`;
    if (billGrandTotal) billGrandTotal.innerText = `₹${total}`;

    // Compatibility with old IDs if present
    const sName = document.getElementById("successName");
    const sOrder = document.getElementById("successOrderId");
    const sTotal = document.getElementById("successTotal");
    const sPayMode = document.getElementById("successPaymentMode");
    const sAddr = document.getElementById("successAddress");

    if (sName) sName.innerText = name;
    if (sOrder) sOrder.innerText = orderId;
    if (sTotal) sTotal.innerText = `₹${total}`;
    if (sPayMode) sPayMode.innerText = paymentLabel;
    if (sAddr) sAddr.innerText = address;

    // ---- WhatsApp Message with Full Bill ----
    let message = `*NEW ORDER - VCS (Village Customer Service)*%0A`;
    message += `--------------------------------%0A`;
    message += `*Order ID:* ${orderId}%0A`;
    message += `*Date:* ${nowStr}%0A`;
    message += `*Customer Name:* ${name}%0A`;
    message += `*Phone:* ${phone}%0A`;
    message += `*Delivery Address:* ${address}%0A%0A`;
    message += `*FULL BILL / ITEMS:*%0A`;

    cart.forEach((item, index) => {
        message += `${index + 1}. ${item.name} (${item.unit}) x ${item.qty} = ₹${item.price * item.qty}%0A`;
    });

    message += `%0A*Subtotal:* ₹${subtotal}%0A`;
    message += `*Delivery Fee:* ${delivery === 0 ? "FREE" : "₹" + delivery}%0A`;
    message += `*Grand Total Payable:* ₹${total}%0A`;
    message += `*Payment Mode:* ${paymentLabel}%0A`;
    message += `--------------------------------%0A`;
    message += `Please confirm my order.`;

    closeCheckoutModal();
    const successModal = document.getElementById("successModal");
    if (successModal) successModal.classList.add("active");

    const waUrl = `https://wa.me/${CONFIG.whatsappNumber}?text=${message}`;
    const waLink = document.createElement("a");
    waLink.href = waUrl;
    waLink.target = "_blank";
    waLink.rel = "noopener";
    document.body.appendChild(waLink);
    waLink.click();
    document.body.removeChild(waLink);
}

// Print / Save Full Bill as PDF
function printBill() {
    const receipt = document.getElementById("billReceipt");
    if (!receipt) return;

    const printWindow = window.open("", "_blank", "width=600,height=700");
    printWindow.document.write(`
        <html>
        <head>
            <title>VCS Order Bill</title>
            <style>
                body { font-family: Arial, sans-serif; padding: 20px; color: #1e293b; }
                .bill-receipt { border: 1px solid #cbd5e1; padding: 16px; border-radius: 8px; }
                .bill-header { text-align: center; border-bottom: 1px dashed #94a3b8; padding-bottom: 10px; margin-bottom: 12px; }
                .bill-header h3 { margin: 0; color: #16a34a; }
                .bill-meta p { margin: 4px 0; font-size: 13px; }
                .bill-table { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 13px; }
                .bill-table th, .bill-table td { border-bottom: 1px solid #e2e8f0; padding: 6px 4px; text-align: left; }
                .bill-table th:last-child, .bill-table td:last-child { text-align: right; }
                .bill-summary-row { display: flex; justify-content: space-between; font-size: 13px; margin: 4px 0; }
                .bill-summary-row.grand-total { font-weight: bold; font-size: 15px; border-top: 1px dashed #94a3b8; padding-top: 6px; margin-top: 6px; }
                .bill-thankyou { text-align: center; margin-top: 14px; font-size: 12px; color: #64748b; }
            </style>
        </head>
        <body>
            ${receipt.outerHTML}
        </body>
        </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
        printWindow.print();
    }, 300);
}

function closeSuccessAndReset() {
    const successModal = document.getElementById("successModal");
    if (successModal) successModal.classList.remove("active");
    cart = [];
    saveAndUpdateCart();
    updateCardButtons();
    const form = document.getElementById("orderForm");
    if (form) form.reset();
    togglePaymentSection();
}

function showToast(msg) {
    let toast = document.getElementById("vcsToast");
    if (!toast) {
        toast = document.createElement("div");
        toast.id = "vcsToast";
        toast.className = "vcs-toast";
        document.body.appendChild(toast);
    }
    toast.innerText = msg;
    toast.classList.add("show");
    clearTimeout(window.__toastTimer);
    window.__toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2000);
}