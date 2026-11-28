const PACKAGES = {
    classic: { name: "Classic Sit", price: 79, note: "Classic Sit · about 5 weeks" },
    preview: { name: "Guided Preview", price: 119, note: "Guided Preview · about 5 weeks" },
    exact: { name: "Exact Pose", price: 169, note: "Exact Pose · about 4 weeks" }
};

const money = (n) => {
    const rounded = Math.round(n * 100) / 100;
    const whole = Math.abs(rounded - Math.round(rounded)) < 0.001;
    return rounded.toLocaleString("en-US", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: whole ? 0 : 2,
        maximumFractionDigits: whole ? 0 : 2
    });
};

const form = document.querySelector("#order-form");
const priceEl = document.querySelector("#price");
const noteEl = document.querySelector("#price-note");
const stickyPrice = document.querySelector("#sticky-price");
const stickyName = document.querySelector("#sticky-name");
const qtyInput = document.querySelector("#qty");
const errorEl = document.querySelector("#form-error");
const bagCount = document.querySelector("#bag-count");
const cartDialog = document.querySelector("#cart");
const linesEl = document.querySelector("#cart-lines");
const totalsEl = document.querySelector("#cart-totals");
const cartNote = document.querySelector("#cart-note");
const thanksDialog = document.querySelector("#thanks");

let cart = loadCart();

function loadCart() {
    try {
        const saved = JSON.parse(localStorage.getItem("pets-cart") || "[]");
        return Array.isArray(saved) ? saved.filter((item) => PACKAGES[item.id] && item.qty > 0) : [];
    } catch {
        return [];
    }
}

function saveCart() {
    localStorage.setItem("pets-cart", JSON.stringify(cart));
}

function selectedPackage() {
    const value = form.package.value;
    return { id: value, ...PACKAGES[value] };
}

function readQty() {
    const qty = Math.round(Number(qtyInput.value));
    if (!Number.isFinite(qty)) return 1;
    return Math.min(9, Math.max(1, qty));
}

function units() {
    return cart.reduce((sum, item) => sum + item.qty, 0);
}

function discountRate() {
    return units() >= 2 ? 0.15 : 0;
}

function renderPrice() {
    const pack = selectedPackage();
    priceEl.textContent = money(pack.price);
    noteEl.textContent = pack.note;
    stickyPrice.textContent = money(pack.price);
    stickyName.textContent = pack.name;
}

function renderCart() {
    bagCount.textContent = String(units());
    if (cart.length === 0) {
        linesEl.innerHTML = '<p class="empty">Your bag is empty.</p>';
        totalsEl.hidden = true;
        cartNote.textContent = "";
        return;
    }
    linesEl.innerHTML = cart.map((item, index) => {
        const pack = PACKAGES[item.id];
        return `<div class="cart-line">
      <div><b>${pack.name}</b><div class="price-note">${item.pet} · ${money(pack.price)} each</div></div>
      <div>
        <label>Qty <input data-index="${index}" class="line-qty" inputmode="numeric" value="${item.qty}" aria-label="Quantity for ${item.pet}"></label>
        <button type="button" data-remove="${index}">Remove</button>
      </div>
    </div>`;
    }).join("");
    const sub = cart.reduce((sum, item) => sum + PACKAGES[item.id].price * item.qty, 0);
    const rate = discountRate();
    const off = sub * rate;
    totalsEl.hidden = false;
    totalsEl.innerHTML = `
    <div><span>Subtotal</span><span>${money(sub)}</span></div>
    <div><span>Two or more, 15% off</span><span>${rate ? "−" + money(off) : money(0)}</span></div>
    <div class="grand"><span>Total</span><span>${money(sub - off)}</span></div>`;
    cartNote.textContent = rate
        ? "Shipping is free. This demo does not take payment."
        : "Add another figurine to take 15% off. This demo does not take payment.";
}

function addCurrent(event) {
    if (event) event.preventDefault();
    const pet = document.querySelector("#pet-name").value.trim();
    const photo = document.querySelector("#photo");
    errorEl.textContent = "";
    if (!pet) {
        errorEl.textContent = "Add your pet’s name.";
        document.querySelector("#pet-name").focus();
        return;
    }
    if (photo.files[0] && !photo.files[0].type.startsWith("image/")) {
        errorEl.textContent = "The file needs to be a photo.";
        return;
    }
    const pack = selectedPackage();
    const qty = readQty();
    qtyInput.value = String(qty);
    const existing = cart.find((item) => item.id === pack.id && item.pet.toLowerCase() === pet.toLowerCase());
    if (existing) existing.qty = Math.min(9, existing.qty + qty);
    else cart.push({ id: pack.id, pet, qty });
    saveCart();
    renderCart();
    cartDialog.showModal();
}

document.querySelectorAll('input[name="package"]').forEach((input) => {
    input.addEventListener("change", renderPrice);
});

document.querySelector("#qty-minus").addEventListener("click", () => {
    qtyInput.value = String(Math.max(1, readQty() - 1));
});
document.querySelector("#qty-plus").addEventListener("click", () => {
    qtyInput.value = String(Math.min(9, readQty() + 1));
});
qtyInput.addEventListener("change", () => {
    qtyInput.value = String(readQty());
});

form.addEventListener("submit", addCurrent);
document.querySelector("#sticky-add").addEventListener("click", () => {
    addCurrent();
    if (errorEl.textContent) document.querySelector("#order").scrollIntoView({ block: "center" });
});

document.querySelector("#photo").addEventListener("change", () => {
    const file = document.querySelector("#photo").files[0];
    const preview = document.querySelector("#upload-preview");
    if (!file || !file.type.startsWith("image/")) return;
    preview.src = URL.createObjectURL(file);
    preview.alt = "Your uploaded photo";
});

const mainPhoto = document.querySelector("#main-photo");
document.querySelectorAll(".thumbs button").forEach((button) => {
    button.addEventListener("click", () => {
        mainPhoto.src = button.dataset.src;
        mainPhoto.alt = button.dataset.alt;
        document.querySelectorAll(".thumbs button").forEach((item) => item.removeAttribute("aria-current"));
        button.setAttribute("aria-current", "true");
    });
});
mainPhoto.addEventListener("click", () => {
    const light = document.querySelector("#light-img");
    light.src = mainPhoto.src;
    light.alt = mainPhoto.alt;
    document.querySelector("#lightbox").showModal();
});
document.querySelector("#close-light").addEventListener("click", () => document.querySelector("#lightbox").close());

document.querySelector("#open-cart").addEventListener("click", () => cartDialog.showModal());
document.querySelector("#close-cart").addEventListener("click", () => cartDialog.close());

linesEl.addEventListener("click", (event) => {
    const remove = event.target.closest("[data-remove]");
    if (!remove) return;
    cart.splice(Number(remove.dataset.remove), 1);
    saveCart();
    renderCart();
});
linesEl.addEventListener("change", (event) => {
    const input = event.target.closest(".line-qty");
    if (!input) return;
    const qty = Math.min(9, Math.max(1, Math.round(Number(input.value)) || 1));
    cart[Number(input.dataset.index)].qty = qty;
    saveCart();
    renderCart();
});

document.querySelector("#checkout").addEventListener("click", () => {
    if (cart.length === 0) {
        cartNote.textContent = "Add a figurine before checkout.";
        return;
    }
    const sub = cart.reduce((sum, item) => sum + PACKAGES[item.id].price * item.qty, 0);
    const total = sub * (1 - discountRate());
    const names = cart.map((item) => item.pet).join(", ");
    document.querySelector("#thanks-copy").textContent =
        `Saved a demo order for ${names}. Total ${money(total)}. No payment was taken.`;
    cart = [];
    saveCart();
    renderCart();
    cartDialog.close();
    thanksDialog.showModal();
});
document.querySelector("#close-thanks").addEventListener("click", () => thanksDialog.close());
document.querySelector("#thanks-ok").addEventListener("click", () => thanksDialog.close());

const menuButton = document.querySelector(".menu-toggle");
const nav = document.querySelector("#nav");
menuButton.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    menuButton.setAttribute("aria-expanded", String(open));
});
nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
        nav.classList.remove("open");
        menuButton.setAttribute("aria-expanded", "false");
    }
});

document.addEventListener("scroll", () => {
    document.querySelector(".header").classList.toggle("scrolled", window.scrollY > 4);
}, { passive: true });

renderPrice();
renderCart();
