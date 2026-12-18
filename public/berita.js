// Halaman Berita: daftar (cari, filter kategori, muat lebih banyak) dan detail (?s=slug).
const UKURAN = 9;
const KOLOM = "id,judul,slug,ringkasan,foto_utama,diterbitkan_pada,kategori_berita(nama,slug)";
const lihat = (id) => document.getElementById(id);
let nomor = 0, kategoriAktif = "", kata = "", pewaktu;

function kartuBerita(b) {
  const a = el("a", "kartu kartu-foto"); a.href = "/berita?s=" + encodeURIComponent(b.slug);
  const f = urlFoto(b.foto_utama);
  if (f) { const i = el("img"); i.src = f; i.alt = ""; i.loading = "lazy"; a.append(i); }
  const d = el("div");
  if (b.kategori_berita) d.append(el("span", "pil", b.kategori_berita.nama));
  d.append(el("time", "", tanggalId(b.diterbitkan_pada)), el("h3", "", b.judul));
  if (b.ringkasan) d.append(el("p", "", b.ringkasan));
  a.append(d);
  return a;
}

async function muatDaftar(ulang) {
  if (ulang) { nomor = 0; lihat("daftar").replaceChildren(); }
  let q = `berita?select=${KOLOM}&order=diterbitkan_pada.desc&limit=${UKURAN + 1}&offset=${nomor * UKURAN}`;
  if (kategoriAktif) q = q.replace("kategori_berita(", "kategori_berita!inner(") + `&kategori_berita.slug=eq.${encodeURIComponent(kategoriAktif)}`;
  if (kata) { const k = encodeURIComponent(kata); q += `&or=(judul.ilike.*${k}*,ringkasan.ilike.*${k}*)`; }
  const info = lihat("status-daftar");
  info.textContent = "Memuat…";
  try {
    const baris = await ambilTabel(q);
    baris.slice(0, UKURAN).forEach((b) => lihat("daftar").append(kartuBerita(b)));
    lihat("lagi").hidden = baris.length <= UKURAN;
    info.textContent = lihat("daftar").children.length ? "" : "Belum ada berita yang cocok.";
  } catch { info.textContent = "Berita belum dapat dimuat. Coba lagi nanti."; lihat("lagi").hidden = true; }
}

async function muatKategori() {
  try {
    const daftar = await ambilTabel("kategori_berita?select=nama,slug&order=nama");
    const baris = lihat("kategori");
    [{ nama: "Semua", slug: "" }, ...daftar].forEach((k) => {
      const t = el("button", "", k.nama); t.type = "button"; t.setAttribute("aria-pressed", String(k.slug === kategoriAktif));
      t.addEventListener("click", () => {
        kategoriAktif = k.slug;
        baris.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === t)));
        muatDaftar(true);
      });
      baris.append(t);
    });
  } catch { /* filter kategori tidak ditampilkan */ }
}

async function muatTerkait(b, art) {
  try {
    let q = `berita?select=${KOLOM}&slug=neq.${encodeURIComponent(b.slug)}&order=diterbitkan_pada.desc&limit=3`;
    if (b.kategori_id) q += `&kategori_id=eq.${b.kategori_id}`;
    const baris = await ambilTabel(q);
    if (!baris.length) return;
    const kotak = el("section", "terkait"), grid = el("div", "grid-3");
    baris.forEach((x) => grid.append(kartuBerita(x)));
    kotak.append(el("h2", "", "Berita terkait"), grid);
    art.append(kotak);
  } catch { /* berita terkait opsional */ }
}

async function tampilDetail(slug) {
  lihat("isi-berita").hidden = true;
  const art = lihat("detail"); art.hidden = false;
  const kembali = el("a", "kembali", "Kembali ke daftar berita"); kembali.href = "/berita";
  try {
    const [b] = await ambilTabel(`berita?select=*,kategori_berita(nama,slug)&slug=eq.${encodeURIComponent(slug)}&limit=1`);
    if (!b) throw new Error("tidak ditemukan");
    document.title = b.judul + " | SMP Rahmatul Ummah Zafira Qudsia";
    art.append(kembali);
    if (b.kategori_berita) art.append(el("span", "pil", b.kategori_berita.nama));
    art.append(el("h1", "", b.judul), el("p", "meta", [tanggalId(b.diterbitkan_pada), b.penulis].filter(Boolean).join(", ")));
    const f = urlFoto(b.foto_utama);
    if (f) { const i = el("img", "utama"); i.src = f; i.alt = b.judul; art.append(i); }
    const isi = el("div", "isi");
    b.isi.split(/\n{2,}/).forEach((p) => isi.append(el("p", "", p.trim())));
    art.append(isi);
    muatTerkait(b, art);
  } catch {
    art.replaceChildren(kembali, el("p", "", "Berita tidak ditemukan atau belum diterbitkan."));
  }
}

function halamanMulai() {
  const slug = new URLSearchParams(location.search).get("s");
  if (slug && /^[a-z0-9-]+$/.test(slug)) return tampilDetail(slug);
  muatKategori();
  muatDaftar(true);
  lihat("lagi").addEventListener("click", () => { nomor += 1; muatDaftar(false); });
  lihat("filter").addEventListener("submit", (e) => e.preventDefault());
  lihat("cari").addEventListener("input", (e) => {
    clearTimeout(pewaktu);
    pewaktu = setTimeout(() => { kata = e.target.value.replace(/[,()*%"\\.:]/g, " ").trim(); muatDaftar(true); }, 350);
  });
}
