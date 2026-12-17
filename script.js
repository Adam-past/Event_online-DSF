// ===== PENGATURAN =====
const NOMOR_WA = "6281234567890"; // GANTI dengan nomor WhatsApp tokomu (format 62, tanpa +)
const KATEGORI = {               // slug API -> label untuk pelanggan
    "mens-shirts": "Kemeja Pria",
    "tops": "Atasan Wanita",
    "womens-dresses": "Dress",
    "mens-shoes": "Sepatu Pria",
    "womens-shoes": "Sepatu Wanita",
    "womens-bags": "Tas"
};
// Data API berharga dolar (barang baru). Barang thrift lebih murah,
// jadi dikonversi ke Rupiah lalu dikali 0.25 dan dibulatkan ke ribuan.
const KURS = 16000, FAKTOR_THRIFT = 0.25;

const rupiah = n => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

let semua = [], kategoriAktif = "";
const out = document.getElementById("out");
const info = document.getElementById("info");

function tampilLoading() {
    out.innerHTML = '<div class="state"><div class="spinner"></div>Memuat produk...</div>';
    info.textContent = "";
}
function tampilError(pesan) {
    out.innerHTML = '<div class="state">Produk gagal dimuat. Cek koneksi internetmu.<br><small>Detail: ' + esc(pesan || "tidak diketahui") + '</small><br><button id="retry">Coba lagi</button></div>';
    document.getElementById("retry").onclick = muatData;
}

async function muatData() {
    tampilLoading();
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000); // batas tunggu 15 detik
    try {
        const res = await fetch("https://dummyjson.com/products?limit=0", { signal: ctrl.signal });
        if (!res.ok) throw new Error("Server membalas HTTP " + res.status);
        const data = await res.json();
        semua = data.products
            .filter(p => KATEGORI[p.category])
            .map(p => ({
                id: p.id,
                nama: p.title,
                slug: p.category,
                kategori: KATEGORI[p.category],
                harga: Math.round(p.price * KURS * FAKTOR_THRIFT / 1000) * 1000,
                stok: p.stock,
                habis: p.stock === 0 || p.availabilityStatus === "Out of Stock" || p.id % 6 === 0,
                gambar: p.thumbnail
            }));
        if (semua.length === 0) throw new Error("Data kosong dari API");
        buatChips();
        render();
    } catch (e) {
        console.error(e);
        tampilError(e.name === "AbortError" ? "Koneksi terlalu lama (timeout)" : e.message);
    } finally {
        clearTimeout(timer);
    }
}

function buatChips() {
    const box = document.getElementById("chips");
    const daftar = [["", "Semua"], ...Object.entries(KATEGORI)];
    box.innerHTML = daftar.map(([k, l]) => `<button class="chip ${k === kategoriAktif ? "on" : ""}" data-k="${k}">${l}</button>`).join("");
    box.querySelectorAll(".chip").forEach(b => b.onclick = () => { kategoriAktif = b.dataset.k; buatChips(); render(); });
}

function linkWA(p) {
    // KEPUTUSAN BISNIS: barang terjual tetap tampil, pesannya berubah jadi tanya barang serupa
    const pesan = p.habis
        ? `Halo, saya lihat "${p.nama}" sudah terjual. Ada barang serupa?`
        : `Halo, saya mau pesan "${p.nama}" (${rupiah(p.harga)}). Masih ada?`;
    return `https://wa.me/${6282249905499}?text=${encodeURIComponent(pesan)}`;
}

function render() {
    if (semua.length === 0) return;
    const q = document.getElementById("q").value.trim().toLowerCase();
    const urut = document.getElementById("sort").value;
    let list = semua.filter(p =>
        (!kategoriAktif || p.slug === kategoriAktif) &&
        (p.nama.toLowerCase().includes(q) || p.kategori.toLowerCase().includes(q))
    );
    if (urut === "asc") list.sort((a, b) => a.harga - b.harga);
    if (urut === "desc") list.sort((a, b) => b.harga - a.harga);

    info.textContent = `${list.length} barang ditemukan`;
    if (list.length === 0) {
        out.innerHTML = '<div class="state">Barang tidak ditemukan. Coba kata kunci atau kategori lain.</div>';
        return;
    }
    out.innerHTML = '<div class="grid">' + list.map(p => `
    <div class="card ${p.habis ? "sold" : ""}" data-id="${p.id}">
      <img src="${esc(p.gambar)}" alt="${esc(p.nama)}" loading="lazy">
      <div class="body">
        <span class="cat">${esc(p.kategori)}</span>
        <h3>${esc(p.nama)}</h3>
        <span class="price">${rupiah(p.harga)}</span>
        ${p.habis ? '<span class="badge sold">Sudah terjual</span>' : `<span class="badge">Tersedia</span>`}
        <a class="wa ${p.habis ? "ask" : ""}" href="${linkWA(p)}" target="_blank" rel="noopener">
          ${p.habis ? "Tanya barang serupa" : "Pesan via WhatsApp"}
        </a>
      </div>
    </div>`).join("") + '</div>';
}

document.getElementById("q").addEventListener("input", render);
document.getElementById("sort").addEventListener("change", render);
// ===== TEMA, MENU, DIALOG =====
const root = document.documentElement;
const simpan = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
const baca = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };

const themeBtn = document.getElementById("themeBtn");
function setTema(t) {
    root.dataset.theme = t;
    themeBtn.querySelector(".ico").textContent = t === "dark" ? "☀️" : "🌙";
    themeBtn.querySelector(".label").textContent = t === "dark" ? "Light Mode" : "Dark Mode";
    simpan("tema", t);
}
setTema(root.dataset.theme || "light");

// Logo: klik = muat ulang halaman
document.getElementById("logo").addEventListener("click", () => location.reload());

// Menu hamburger
const menuBtn = document.getElementById("menuBtn");
const menu = document.getElementById("menu");
function bukaMenu(buka) {
    menu.classList.toggle("open", buka);
    menuBtn.classList.toggle("open", buka);
    menuBtn.setAttribute("aria-expanded", buka);
}
menuBtn.addEventListener("click", () => bukaMenu(!menu.classList.contains("open")));
document.addEventListener("click", e => { if (!menuBtn.parentElement.contains(e.target)) bukaMenu(false); });
document.addEventListener("keydown", e => { if (e.key === "Escape") bukaMenu(false); });

// Dialog
const dlg = document.getElementById("dlg");
const dlgBody = document.getElementById("dlgBody");
function tampilDialog(html) { dlgBody.innerHTML = html; dlg.showModal(); }
document.getElementById("dlgX").onclick = () => dlg.close();
dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });

// Barang terakhir dilihat (disimpan di browser)
let terakhir = null;
try { terakhir = JSON.parse(baca("terakhir")); } catch (e) { }
out.addEventListener("click", e => {
    const kartu = e.target.closest(".card");
    const p = kartu && semua.find(x => x.id === Number(kartu.dataset.id));
    if (!p) return;
    terakhir = { id: p.id, nama: p.nama, kategori: p.kategori, harga: p.harga, habis: p.habis, gambar: p.gambar };
    simpan("terakhir", JSON.stringify(terakhir));
});

menu.addEventListener("click", e => {
    const tombol = e.target.closest("[data-act]");
    if (!tombol) return;
    const aksi = tombol.dataset.act;
    if (aksi === "theme") { setTema(root.dataset.theme === "dark" ? "light" : "dark"); return; }
    bukaMenu(false);
    if (aksi === "about") {
        tampilDialog("<h2>About Thrifty</h2><p>Thrifty adalah toko thrift preloved dengan barang-barang pilihan: kemeja, dress, sepatu, dan tas yang masih layak dan penuh karakter.</p><p>Setiap barang biasanya hanya ada satu. Kalau suka, langsung pesan sebelum didahului orang lain!</p>");
    }
    if (aksi === "contact") {
        tampilDialog(`<h2>Contact</h2><p>Ada pertanyaan soal ukuran, kondisi, atau pengiriman? Chat saja.</p><p>🕘 Buka setiap hari, 09.00 - 21.00 WIB</p><a class="wa" href="https://wa.me/${NOMOR_WA}?text=${encodeURIComponent("Halo Thrifty, saya mau tanya...")}" target="_blank" rel="noopener">Chat via WhatsApp</a>`);
    }
    if (aksi === "last") {
        if (!terakhir) {
            tampilDialog("<h2>Last Item Viewed</h2><p>Belum ada barang yang kamu lihat. Klik salah satu kartu produk dulu, ya.</p>");
        } else {
            tampilDialog(`<h2>Last Item Viewed</h2><div class="dlg-last"><img src="${esc(terakhir.gambar)}" alt="${esc(terakhir.nama)}"><div><span class="cat">${esc(terakhir.kategori)}</span><h3 style="margin:2px 0 6px">${esc(terakhir.nama)}</h3><span class="price">${rupiah(terakhir.harga)}</span></div></div><a class="wa ${terakhir.habis ? "ask" : ""}" href="${linkWA(terakhir)}" target="_blank" rel="noopener">${terakhir.habis ? "Tanya barang serupa" : "Pesan via WhatsApp"}</a>`);
        }
    }
});

muatData();
