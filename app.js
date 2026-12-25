// The Finds Boutique — static store
// ===== إعدادات البيانات =====
// الوضع الافتراضي: قراءة ملفات JSON المحلية داخل مجلد data/
// لو حبيتي تربطين الموقع لاحقاً بمصدر حي (رابط JSON منشور من الشيت أو Apps Script)
// حطي الرابط هنا بدل null، وبيقرأ منه بدل الملفات المحلية.
const CONFIG = {
  productsUrl: null, // مثال: "https://example.com/products.json"
  planUrl: null,     // مثال: "https://example.com/plan.json"
  generalShoppingLink: "https://link.amazon/B0heua1qU"
};

const CATEGORY_AR = {
  "Perfumes": "عطور",
  "Shoes": "أحذية",
  "Jewelry & Accessories": "إكسسوارات",
  "Curated Randoms": "مختارات",
  "Home": "بيت", "Kitchen": "مطبخ", "Beauty": "جمال", "Tech": "تقنية"
};
const catAr = c => CATEGORY_AR[c] || c || "أكثر";
const esc = s => String(s ?? "").replace(/[&<>"']/g, m => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));
const fmt = n => n == null ? "" : Number(n).toLocaleString("ar-SA", {maximumFractionDigits: 2}) + " ر.س";
const discount = p => (p.price != null && p.originalPrice > p.price)
  ? Math.round((1 - p.price / p.originalPrice) * 100) : 0;
const storeName = url => /noon\.com/i.test(url || "") ? "نون"
  : /amazon\./i.test(url || "") ? "أمازون" : "المتجر";

let products = [], plan = [], activeCategory = "الكل";

function priceHtml(p) {
  const off = discount(p);
  return `<span class="price">${fmt(p.price)}</span>` +
    (off ? ` <span class="old">${fmt(p.originalPrice)}</span> <span class="off">خصم ${off}%</span>` : "");
}

function cardHtml(p) {
  return `<article class="card">
    <img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" onerror="this.style.visibility='hidden'">
    <div class="body">
      <div class="brand">${esc(p.brand)} · ${esc(catAr(p.category))}</div>
      <div class="name">${esc(p.name)}</div>
      <div>${priceHtml(p)}</div>
      <div class="actions">
        <a class="buy" href="${esc(p.affiliateLink)}" target="_blank" rel="noopener sponsored">اشترِ من ${storeName(p.affiliateLink)}</a>
        <button class="compare-btn" data-compare="${esc(p.id)}">قارنه</button>
      </div>
    </div>
  </article>`;
}

function renderGrid() {
  const q = document.getElementById("search").value.trim().toLowerCase();
  const list = products.filter(p =>
    (activeCategory === "الكل" || catAr(p.category) === activeCategory) &&
    (!q || (p.name + " " + p.brand + " " + catAr(p.category)).toLowerCase().includes(q)));
  document.getElementById("grid").innerHTML = list.map(cardHtml).join("");
  document.getElementById("empty").hidden = list.length > 0;
  document.getElementById("count").textContent = list.length + " منتج";
  document.querySelectorAll("[data-compare]").forEach(b =>
    b.addEventListener("click", () => startCompare(b.dataset.compare)));
  document.querySelectorAll("#grid .card img, #grid .card .name").forEach((el, i) =>
    el.addEventListener("click", () => openProduct(list[Math.floor(i / 2)])));
}

function renderCategories() {
  const cats = ["الكل", ...new Set(products.map(p => catAr(p.category)))];
  const box = document.getElementById("categories");
  box.innerHTML = cats.map(c =>
    `<button class="${c === activeCategory ? "active" : ""}" data-cat="${esc(c)}">${esc(c)}</button>`).join("");
  box.querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
    activeCategory = b.dataset.cat; renderCategories(); renderGrid();
  }));
}

function openProduct(p) {
  if (!p) return;
  document.getElementById("modal-body").innerHTML = `
    <img src="${esc(p.image)}" alt="${esc(p.name)}" onerror="this.style.display='none'">
    <p class="brand">${esc(p.brand)} · ${esc(catAr(p.category))}</p>
    <h2>${esc(p.name)}</h2>
    <p>${esc(p.description)}</p>
    <p>${priceHtml(p)}</p>
    <a class="shop-btn" href="${esc(p.affiliateLink)}" target="_blank" rel="noopener sponsored">اشترِ من ${storeName(p.affiliateLink)}</a>
    ${p.igPostUrl ? `<p><a href="${esc(p.igPostUrl)}" target="_blank" rel="noopener">شاهد المحتوى على إنستغرام</a></p>` : ""}
    <p class="disclosure">قد نحصل على عمولة عند الشراء من بعض الروابط، بدون أي تكلفة إضافية عليك.</p>`;
  document.getElementById("modal").hidden = false;
}

// ===== المقارنات: قوائم منسدلة =====
function fillSelect(sel, firstCategory) {
  const sorted = [...products].sort((a, b) => {
    const ga = firstCategory && a.category === firstCategory ? 0 : 1;
    const gb = firstCategory && b.category === firstCategory ? 0 : 1;
    return ga - gb || a.name.localeCompare(b.name);
  });
  sel.innerHTML = `<option value="">اختر منتجاً…</option>` + sorted.map(p =>
    `<option value="${esc(p.id)}">${esc(p.name)} — ${fmt(p.price)}</option>`).join("");
}
function renderComparison() {
  const a = products.find(p => p.id === document.getElementById("compare-a").value);
  const b = products.find(p => p.id === document.getElementById("compare-b").value);
  const box = document.getElementById("comparison");
  if (!a || !b) { box.innerHTML = "<p>اختر المنتجين من القائمتين وتظهر المقارنة هنا.</p>"; return; }
  const cheaper = a.price === b.price ? null : (a.price < b.price ? a.id : b.id);
  const col = p => `<div class="compare-col ${p.id === cheaper ? "cheaper" : ""}">
      ${p.id === cheaper ? '<span class="badge">الأرخص</span>' : ""}
      <img src="${esc(p.image)}" alt="${esc(p.name)}" onerror="this.style.visibility='hidden'">
      <p class="brand">${esc(p.brand)} · ${esc(catAr(p.category))}</p>
      <p class="name">${esc(p.name)}</p>
      <p>${priceHtml(p)}</p>
      <a class="buy" style="display:block" href="${esc(p.affiliateLink)}" target="_blank" rel="noopener sponsored">اشترِ من ${storeName(p.affiliateLink)}</a>
    </div>`;
  box.innerHTML = col(a) + col(b);
}
function startCompare(id) {
  const p = products.find(x => x.id === id);
  switchTab("compare");
  fillSelect(document.getElementById("compare-a"), null);
  fillSelect(document.getElementById("compare-b"), p ? p.category : null);
  document.getElementById("compare-a").value = id;
  renderComparison();
}

// ===== عروض اليوم: صف تاريخ اليوم من خطة إنستغرام =====
function renderDeal() {
  const today = new Intl.DateTimeFormat("en-CA", {timeZone: "Asia/Riyadh"}).format(new Date());
  const row = plan.find(r => r.publishDate === today);
  const box = document.getElementById("deal");
  if (!row) {
    box.innerHTML = `<div class="deal-card"><h2>عروض اليوم</h2>
      <p>ما فيه عرض مجدول لليوم، لكن زر «تسوق العروض» فوق ثابت دائماً.</p></div>`;
    return;
  }
  const product = row.productId ? products.find(p => p.id === row.productId) : null;
  if (product) {
    const link = row.purchaseLink || product.affiliateLink;
    box.innerHTML = `<div class="deal-card">
      <img src="${esc(product.image)}" alt="${esc(product.name)}">
      <h2>${esc(row.hookTitle || product.name)}</h2>
      <p class="brand">${esc(product.brand)} · ${esc(catAr(product.category))}</p>
      <p>${priceHtml(product)}</p>
      <a class="shop-btn" href="${esc(link)}" target="_blank" rel="noopener sponsored">اشترِ العرض من ${storeName(link)}</a>
      <p class="disclosure">قد نحصل على عمولة عند الشراء من بعض الروابط، بدون أي تكلفة إضافية عليك.</p>
    </div>`;
    return;
  }
  const media = (row.mediaUrl || "").split(",")[0].trim();
  const mediaHtml = /\.mp4($|\?)/i.test(media)
    ? `<video src="${esc(media)}" controls playsinline></video>`
    : media ? `<img src="${esc(media)}" alt="">` : "";
  box.innerHTML = `<div class="deal-card">
    ${mediaHtml}
    <h2>${esc(row.hookTitle)}</h2>
    <p>${esc((row.caption || "").slice(0, 280))}</p>
    ${row.postUrl ? `<p><a href="${esc(row.postUrl)}" target="_blank" rel="noopener">شاهد المنشور</a></p>` : ""}
  </div>`;
}

// ===== التبويبات =====
function switchTab(name) {
  ["home", "deals", "compare"].forEach(t =>
    document.getElementById("tab-" + t).hidden = t !== name);
  document.querySelectorAll(".tabs button").forEach(b =>
    b.classList.toggle("active", b.dataset.tab === name));
}
document.querySelectorAll(".tabs button").forEach(b =>
  b.addEventListener("click", () => switchTab(b.dataset.tab)));
document.getElementById("search").addEventListener("input", renderGrid);
document.getElementById("compare-a").addEventListener("change", renderComparison);
document.getElementById("compare-b").addEventListener("change", renderComparison);
document.getElementById("modal-close").addEventListener("click", () =>
  document.getElementById("modal").hidden = true);
document.getElementById("modal").addEventListener("click", e => {
  if (e.target.id === "modal") e.target.hidden = true;
});

async function load() {
  const [pRes, planRes] = await Promise.all([
    fetch(CONFIG.productsUrl || "data/products.json"),
    fetch(CONFIG.planUrl || "data/plan.json")
  ]);
  products = (await pRes.json()).products || [];
  plan = (await planRes.json()).plan || [];
  renderCategories();
  renderGrid();
  fillSelect(document.getElementById("compare-a"), null);
  fillSelect(document.getElementById("compare-b"), null);
  renderComparison();
  renderDeal();
}
load().catch(err => {
  document.getElementById("grid").innerHTML =
    "<p>تعذر تحميل المنتجات. تأكد أن الموقع مرفوع على خادم (GitHub Pages أو Vercel) وليس مفتوحاً كملف مباشر.</p>";
  console.error(err);
});
