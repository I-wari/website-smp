// Konfigurasi Supabase. Dua nilai ini AMAN berada di browser.
// JANGAN pernah menaruh secret key atau service_role di file ini.
const SUPABASE_URL = "https://ovlenkaeyoeyuuohyvjw.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_HcO__EvYwa2o7Mk459PZGQ_aXBmV2-u";

// Menu utama. Halaman Profil dan lainnya ditambahkan di Tahap 3.
const MENU = [["Beranda", "/"], ["Profil", "/profil"], ["Akademik", "/akademik"], ["Kesiswaan", "/kesiswaan"], ["Berita", "/berita"], ["Galeri", "/galeri"], ["Kontak", "/kontak"]];
const sekarang = location.pathname.replace(/\.html$/, "").replace(/\/$/, "") || "/";
const tautan = () => MENU.map(([t, h]) => `<a href="${h}"${h === sekarang || (h === "/" && sekarang === "/index") ? ' aria-current="page"' : ""}>${t}</a>`).join("");

// Logo sementara (bulan sabit, bintang, buku). Ganti dengan logo resmi sekolah.
const LOGO = `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M26 6a13 13 0 1 0 8 22 10 10 0 1 1-8-22z" fill="#0F5A43"/><path d="M35 6l1.4 3 3.2.4-2.4 2.2.7 3.2L35 13l-2.9 1.8.7-3.2-2.4-2.2 3.2-.4z" fill="#C9A24D"/><path d="M4 32l20 4 20-4-4 10-16-4-16 4z" fill="#C9A24D"/><path d="M8 30l16 8 16-8" fill="none" stroke="#0F5A43" stroke-width="3"/></svg>`;

const HEADER = `
  <div class="topbar"><div class="wadah">
    <span data-isi="alamat"></span><span data-isi="telepon"></span><span data-isi="email"></span>
  </div></div>
  <header class="header"><div class="wadah bar">
    <a class="merek" href="/">${LOGO}<span class="nama" data-isi="nama_sekolah">SMP Rahmatul Ummah Zafira Qudsia</span></a>
    <nav id="nav" class="nav" aria-label="Menu utama">${tautan()}</nav>
    <a class="tombol tombol-hijau" href="/#ppdb" data-tautan="ppdb">Daftar PPDB</a>
    <button class="menu-tombol" type="button" aria-expanded="false" aria-controls="nav">Menu</button>
  </div></header>`;

const FOOTER = `
  <footer class="footer" id="kontak"><div class="ombak" data-paralaks="0.05" aria-hidden="true"></div><div class="wadah">
    <div class="grid-3">
      <div><h3 data-isi="nama_sekolah">SMP Rahmatul Ummah Zafira Qudsia</h3><p data-isi="tagline"></p></div>
      <div><h3>Kontak</h3><p data-isi="alamat"></p><p data-isi="telepon"></p><p data-isi="email"></p></div>
      <div><h3>Tautan</h3><nav aria-label="Tautan footer">${MENU.map(([t, h]) => `<p><a href="${h}">${t}</a></p>`).join("")}</nav></div>
    </div>
    <p class="hak">© <span id="tahun"></span> <span data-isi="nama_sekolah"></span></p>
  </div></footer>`;

async function ambilPengaturanSitus() {
  const respons = await fetch(`${SUPABASE_URL}/rest/v1/pengaturan_situs?select=*&id=eq.1`, {
    headers: { apikey: SUPABASE_PUBLISHABLE_KEY, Accept: "application/json" },
  });
  if (!respons.ok) throw new Error("Supabase menjawab status " + respons.status);
  const baris = await respons.json();
  if (!baris.length) throw new Error("Tabel pengaturan_situs kosong");
  return baris[0];
}

// textContent dipakai (bukan innerHTML) agar aman dari XSS.
function isiHalaman(data) {
  document.querySelectorAll("[data-isi]").forEach((el) => {
    if (data[el.dataset.isi]) el.textContent = data[el.dataset.isi];
  });
  if (data.nama_sekolah && !document.title.includes("|")) document.title = data.nama_sekolah;
  aturTautanPpdb(data.tautan_ppdb);
}

// Tautan pendaftaran PPDB diatur dari database. Hanya http/https yang diterima.
function aturTautanPpdb(nilai) {
  try {
    const u = new URL(nilai);
    if (!["http:", "https:"].includes(u.protocol)) return;
    document.querySelectorAll('[data-tautan="ppdb"]').forEach((a) => {
      a.href = u.href; a.target = "_blank"; a.rel = "noopener noreferrer";
    });
  } catch { /* kosong atau tidak valid: tombol tetap menuju bagian PPDB */ }
}

function pasangMenuPonsel() {
  const tombol = document.querySelector(".menu-tombol");
  const nav = document.getElementById("nav");
  const atur = (buka) => { nav.classList.toggle("buka", buka); tombol.setAttribute("aria-expanded", String(buka)); };
  tombol.addEventListener("click", () => atur(!nav.classList.contains("buka")));
  nav.addEventListener("click", (e) => { if (e.target.tagName === "A") atur(false); });
}

// Cahaya emas pengikut kursor (hanya perangkat dengan mouse, dan bukan mode kurangi gerak).
function pasangCahaya() {
  const kursor = matchMedia("(hover: hover)").matches;
  if (!kursor || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cahaya = document.querySelector(".cahaya");
  let x = 0, y = 0, menunggu = false;
  addEventListener("pointermove", (e) => {
    x = e.clientX; y = e.clientY;
    cahaya.classList.add("aktif");
    if (menunggu) return;
    menunggu = true;
    requestAnimationFrame(() => { cahaya.style.transform = `translate(${x}px, ${y}px)`; menunggu = false; });
  }, { passive: true });
  document.addEventListener("pointerleave", () => cahaya.classList.remove("aktif"));
}

// Parallax berlapis: tiap elemen bergeser sangat pelan relatif terhadap posisinya di layar.
function pasangParalaks() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const elemen = [...document.querySelectorAll("[data-paralaks]")];
  let menunggu = false;
  const gerak = () => {
    elemen.forEach((el) => {
      const p = el.parentElement.getBoundingClientRect();
      if (p.bottom < -300 || p.top > innerHeight + 300) return;
      const jarak = p.top + p.height / 2 - innerHeight / 2;
      el.style.transform = `translate3d(0, ${Math.round(-jarak * parseFloat(el.dataset.paralaks))}px, 0)`;
    });
    menunggu = false;
  };
  addEventListener("scroll", () => { if (!menunggu) { menunggu = true; requestAnimationFrame(gerak); } }, { passive: true });
  addEventListener("resize", gerak);
  gerak();
}

// ----- Pembantu bersama -----
function el(tag, kelas, teks) {
  const e = document.createElement(tag);
  if (kelas) e.className = kelas;
  if (teks) e.textContent = teks;
  return e;
}
async function ambilTabel(jalur) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${jalur}`, { headers: { apikey: SUPABASE_PUBLISHABLE_KEY, Accept: "application/json" } });
  if (!r.ok) throw new Error("Supabase menjawab status " + r.status);
  return r.json();
}
// Hanya alamat https atau jalur relatif sederhana yang diterima untuk gambar.
function urlFoto(nilai) {
  if (!nilai) return "";
  if (/^https:\/\//i.test(nilai)) return nilai;
  if (/^[\w\-./]+$/.test(nilai)) return nilai.startsWith("/") ? nilai : "/" + nilai;
  return "";
}
const tanggalId = (d) => new Date(d).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });

// Slider foto kegiatan: berganti otomatis tiap 5 detik, bisa dijeda, dan berhenti saat kursor atau fokus berada di atasnya.
function pasangSlider() {
  const kotak = document.querySelector(".slider");
  if (!kotak) return;
  const slide = [...kotak.querySelectorAll(".slide")];
  const titik = kotak.querySelector(".titik");
  const tombolJeda = kotak.querySelector(".sl-jeda");
  const kurangiGerak = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let i = 0, timer = null, tahan = false, dijeda = kurangiGerak;
  titik.innerHTML = slide.map((_, n) => `<button type="button" aria-label="Foto ${n + 1}"></button>`).join("");
  const tombolTitik = [...titik.children];
  const tampil = (n) => {
    i = (n + slide.length) % slide.length;
    slide.forEach((el, k) => el.classList.toggle("aktif", k === i));
    tombolTitik.forEach((b, k) => b.setAttribute("aria-current", String(k === i)));
  };
  const putar = () => {
    clearInterval(timer);
    if (!dijeda) timer = setInterval(() => { if (!tahan && !document.hidden) tampil(i + 1); }, 5000);
  };
  const aturJeda = (nilai) => { dijeda = nilai; tombolJeda.textContent = nilai ? "Putar" : "Jeda"; putar(); };
  kotak.querySelector(".sl-prev").addEventListener("click", () => { tampil(i - 1); putar(); });
  kotak.querySelector(".sl-next").addEventListener("click", () => { tampil(i + 1); putar(); });
  tombolTitik.forEach((b, k) => b.addEventListener("click", () => { tampil(k); putar(); }));
  tombolJeda.addEventListener("click", () => aturJeda(!dijeda));
  ["pointerenter", "focusin"].forEach((e) => kotak.addEventListener(e, () => { tahan = true; }));
  ["pointerleave", "focusout"].forEach((e) => kotak.addEventListener(e, () => { tahan = false; }));
  let awal = 0;
  kotak.addEventListener("touchstart", (e) => { awal = e.touches[0].clientX; }, { passive: true });
  kotak.addEventListener("touchend", (e) => {
    const selisih = e.changedTouches[0].clientX - awal;
    if (Math.abs(selisih) > 40) { tampil(i + (selisih < 0 ? 1 : -1)); putar(); }
  }, { passive: true });
  tampil(0);
  aturJeda(dijeda);
}

async function mulai() {
  document.getElementById("slot-header").innerHTML = HEADER;
  document.getElementById("slot-footer").innerHTML = FOOTER;
  document.getElementById("tahun").textContent = new Date().getFullYear();
  pasangMenuPonsel();
  pasangCahaya();
  pasangParalaks();
  try {
    isiHalaman(await ambilPengaturanSitus());
  } catch (galat) {
    console.warn("Identitas sekolah memakai teks bawaan:", galat.message);
  }
  await new Promise((r) => (document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", r) : r()));
  if (typeof halamanMulai === "function") await halamanMulai();
}

mulai();
