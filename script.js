
const products = [
  { id: 1, name: "Herringbone Tweed Blazer", dept: "men", price: 3499, icon: "🧥" },
  { id: 2, name: "High-Waist Wool Trousers", dept: "men", price: 1899, icon: "👖" },
  { id: 3, name: "Oxford Cotton Shirt", dept: "men", price: 1299, icon: "👔" },
  { id: 4, name: "Houndstooth Flat Cap", dept: "men", price: 799, icon: "🧢" },
  { id: 5, name: "Polka-Dot Tea Dress", dept: "women", price: 2799, icon: "👗" },
  { id: 6, name: "Pleated Midi Skirt", dept: "women", price: 1699, icon: "👚" },
  { id: 7, name: "Silk Paisley Scarf", dept: "women", price: 999, icon: "🧣" },
  { id: 8, name: "Wool Swing Coat", dept: "women", price: 4299, icon: "🧥" }
];

const coupons = {
  VINTAGE10: { type: "pct", value: 10, min: 0 },
  FLAT300: { type: "flat", value: 300, min: 2000 },
  HERITAGE20: { type: "pct", value: 20, min: 5000 }
};

const FREE_SHIPPING_ABOVE = 2999, SHIPPING = 99, COD_FEE = 50;
let cart = {}, activeCoupon = null, user = null, signupMode = false, lastTotal = 0;

const $ = (id) => document.getElementById(id);
const money = (n) => "₹" + Math.round(n).toLocaleString("en-IN");

/* Shop */
function renderGrid(filter = "all") {
  $("grid").innerHTML = products
    .filter((p) => filter === "all" || p.dept === filter)
    .map((p) => `<article class="tag">
      <div class="art" aria-hidden="true">${p.icon}</div>
      <h3>${p.name}</h3>
      <p class="dept">${p.dept === "men" ? "For gentlemen" : "For ladies"}</p>
      <p class="price">${money(p.price)}</p>
      <button class="btn small" data-add="${p.id}">Add to basket</button>
    </article>`).join("");
}

document.querySelectorAll(".chip").forEach((chip) =>
  chip.addEventListener("click", () => {
    document.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    renderGrid(chip.dataset.filter);
  })
);

$("grid").addEventListener("click", (e) => {
  const id = e.target.dataset.add;
  if (!id) return;
  cart[id] = (cart[id] || 0) + 1;
  renderCart();
  e.target.textContent = "Added";
  setTimeout(() => (e.target.textContent = "Add to basket"), 900);
});

/* Cart */
function totals() {
  const subtotal = Object.entries(cart).reduce((s, [id, q]) => s + products.find((p) => p.id == id).price * q, 0);
  let discount = 0;
  if (activeCoupon) {
    const c = coupons[activeCoupon];
    discount = c.type === "pct" ? (subtotal * c.value) / 100 : c.value;
  }
  const after = Math.max(subtotal - discount, 0);
  const shipping = subtotal === 0 || after >= FREE_SHIPPING_ABOVE ? 0 : SHIPPING;
  return { subtotal, discount, shipping, total: after + shipping };
}

function renderCart() {
  const ids = Object.keys(cart);
  $("cartCount").textContent = ids.reduce((s, id) => s + cart[id], 0);
  $("cartItems").innerHTML = ids.length
    ? ids.map((id) => {
        const p = products.find((x) => x.id == id);
        return `<div class="cart-line">
          <span>${p.name}</span><strong>${money(p.price * cart[id])}</strong>
          <span class="qty">
            <button data-minus="${id}" aria-label="Remove one">−</button><span>${cart[id]}</span><button data-plus="${id}" aria-label="Add one">+</button>
          </span>
          <button class="btn-link" data-remove="${id}">Remove</button>
        </div>`;
      }).join("")
    : '<p class="empty">Your basket is empty. Pick something from the collection.</p>';
  const t = totals();
  $("subTotal").textContent = money(t.subtotal);
  $("discTotal").textContent = "−" + money(t.discount);
  $("shipTotal").textContent = t.shipping ? money(t.shipping) : "Free";
  $("grandTotal").textContent = money(t.total);
}

$("cartItems").addEventListener("click", (e) => {
  const d = e.target.dataset;
  if (d.plus) cart[d.plus]++;
  if (d.minus && --cart[d.minus] <= 0) delete cart[d.minus];
  if (d.remove) delete cart[d.remove];
  if (!Object.keys(cart).length) { activeCoupon = null; $("couponMsg").textContent = ""; }
  renderCart();
});

$("applyCoupon").addEventListener("click", () => {
  const code = $("couponInput").value.trim().toUpperCase();
  const c = coupons[code], msg = $("couponMsg");
  msg.className = "msg";
  if (!c) { activeCoupon = null; msg.textContent = "That code is not valid. Check the spelling and try again."; }
  else if (totals().subtotal < c.min) { activeCoupon = null; msg.textContent = `${code} needs a basket of at least ${money(c.min)}.`; }
  else { activeCoupon = code; msg.textContent = `${code} applied.`; msg.classList.add("ok"); }
  renderCart();
});

/* Dialogs */
document.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => b.closest("dialog").close()));
$("cartBtn").addEventListener("click", () => { renderCart(); $("cartDialog").showModal(); });
$("loginBtn").addEventListener("click", () => {
  if (user) { user = null; $("loginBtn").textContent = "Log in"; return; }
  $("loginDialog").showModal();
});

/* Login (demo only, nothing is stored) */
function setMode(signup) {
  signupMode = signup;
  $("loginTitle").textContent = signup ? "Create an account" : "Log in";
  $("loginSubmit").textContent = signup ? "Create account" : "Log in";
  $("nameWrap").hidden = !signup;
  $("switchText").textContent = signup ? "Already a customer?" : "New customer?";
  $("switchBtn").textContent = signup ? "Log in" : "Create an account";
}
$("switchBtn").addEventListener("click", () => setMode(!signupMode));
$("loginForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const email = $("emailInput").value.trim();
  user = (signupMode && $("nameInput").value.trim()) || email.split("@")[0];
  $("loginBtn").textContent = "Log out (" + user + ")";
  $("loginDialog").close();
  e.target.reset();
});

/* Payment (demo only) */
function updateAmount() {
  const cod = document.querySelector('input[name="method"]:checked').value === "cod";
  $("payAmount").textContent = money(lastTotal + (cod ? COD_FEE : 0));
}
$("checkoutBtn").addEventListener("click", () => {
  if (!Object.keys(cart).length) { $("couponMsg").textContent = "Add an item to your basket first."; return; }
  if (!user) { $("cartDialog").close(); setMode(false); $("loginDialog").showModal(); return; }
  lastTotal = totals().total;
  $("payForm").hidden = false; $("success").hidden = true;
  updateAmount();
  $("cartDialog").close();
  $("payDialog").showModal();
});
document.querySelectorAll('input[name="method"]').forEach((r) =>
  r.addEventListener("change", () => {
    const m = r.form.method.value;
    $("cardFields").hidden = m !== "card";
    $("upiFields").hidden = m !== "upi";
    $("codNote").hidden = m !== "cod";
    updateAmount();
  })
);
$("payForm").addEventListener("submit", (e) => {
  e.preventDefault();
  $("buyer").textContent = user;
  $("orderId").textContent = "HT-" + Math.floor(100000 + Math.random() * 900000);
  $("payForm").hidden = true; $("success").hidden = false;
  cart = {}; activeCoupon = null; $("couponInput").value = "";
  renderCart();
});

renderGrid();
renderCart();
