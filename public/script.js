// Konfigurasi Supabase. Dua nilai ini AMAN berada di browser.
// JANGAN pernah menaruh secret key atau service_role di file ini.
const SUPABASE_URL = "https://ovlenkaeyoeyuuohyvjw.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_HcO__EvYwa2o7Mk459PZGQ_aXBmV2-u";

// Menu utama. Halaman lain ditambahkan di Tahap 3.
const MENU = [
  ["Beranda", "index.html"], ["Profil", "#sambutan"], ["Berita", "#berita"],
  ["Galeri", "#galeri"], ["PPDB", "#ppdb"], ["Kontak", "#kontak"],
];

const HEADER = `
  <div class="topbar"><div class="wadah">
    <span data-isi="alamat"></span><span data-isi="telepon"></span><span data-isi="email"></span>
  </div></div>
  <header class="header"><div class="wadah bar">
    <a class="merek" href="index.html">
      <span class="logo" aria-hidden="true">RU</span>
      <span class="nama" data-isi="nama_sekolah">SMP Rahmatul Ummah Zafira Qudsia</span>
    </a>
    <button class="menu-tombol" type="button" aria-expanded="false" aria-controls="nav">Menu</button>
    <nav id="nav" class="nav" aria-label="Menu utama">
      ${MENU.map(([teks, tujuan]) => `<a href="${tujuan}">${teks}</a>`).join("")}
    </nav>
  </div></header>`;

const FOOTER = `
  <footer class="footer" id="kontak"><div class="wadah">
    <div class="grid-3">
      <div><h3 data-isi="nama_sekolah">SMP Rahmatul Ummah Zafira Qudsia</h3><p data-isi="tagline"></p></div>
      <div><h3>Kontak</h3><p data-isi="alamat"></p><p data-isi="telepon"></p><p data-isi="email"></p></div>
      <div><h3>Tautan</h3><ul>${MENU.map(([teks, tujuan]) => `<li><a href="${tujuan}">${teks}</a></li>`).join("")}</ul></div>
    </div>
    <p class="hak">© <span id="tahun"></span> <span data-isi="nama_sekolah"></span></p>
  </div></footer>`;

// Mengambil identitas sekolah (satu baris) dari Supabase.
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
  if (data.nama_sekolah) document.title = data.nama_sekolah;
}

function pasangMenuPonsel() {
  const tombol = document.querySelector(".menu-tombol");
  const nav = document.getElementById("nav");
  tombol.addEventListener("click", () => {
    const buka = nav.classList.toggle("buka");
    tombol.setAttribute("aria-expanded", String(buka));
  });
  nav.addEventListener("click", (e) => {
    if (e.target.tagName === "A") { nav.classList.remove("buka"); tombol.setAttribute("aria-expanded", "false"); }
  });
}

async function mulai() {
  document.getElementById("slot-header").innerHTML = HEADER;
  document.getElementById("slot-footer").innerHTML = FOOTER;
  document.getElementById("tahun").textContent = new Date().getFullYear();
  pasangMenuPonsel();
  try {
    isiHalaman(await ambilPengaturanSitus());
  } catch (galat) {
    // Teks bawaan di HTML tetap tampil bila database tidak terjangkau.
    console.warn("Identitas sekolah memakai teks bawaan:", galat.message);
  }
}

mulai();
