// Halaman Galeri: daftar album (filter kategori) dan detail album (?a=slug) dengan lightbox.
const lihat = (id) => document.getElementById(id);
let daftarMedia = [], posisi = 0;

function idYoutube(u) {
  try {
    const x = new URL(u);
    const id = x.hostname === "youtu.be" ? x.pathname.slice(1) : /(^|\.)youtube\.com$/.test(x.hostname) ? x.searchParams.get("v") : "";
    return /^[\w-]{11}$/.test(id || "") ? id : "";
  } catch { return ""; }
}

function kartuAlbum(a) {
  const k = el("a", "kartu kartu-foto"); k.href = "/galeri?a=" + encodeURIComponent(a.slug);
  const f = urlFoto(a.sampul);
  if (f) { const i = el("img"); i.src = f; i.alt = ""; i.loading = "lazy"; k.append(i); }
  const d = el("div");
  if (a.kategori) d.append(el("span", "pil", a.kategori));
  if (a.tanggal) d.append(el("time", "", tanggalId(a.tanggal)));
  d.append(el("h3", "", a.judul));
  k.append(d);
  return k;
}

async function daftarAlbum() {
  const grid = lihat("daftar"), info = lihat("status-daftar"), chips = lihat("kategori");
  try {
    const album = await ambilTabel("galeri?select=judul,slug,kategori,tanggal,sampul&order=tanggal.desc.nullslast");
    const gambar = (kat) => {
      grid.replaceChildren();
      album.filter((a) => !kat || a.kategori === kat).forEach((a) => grid.append(kartuAlbum(a)));
      info.textContent = grid.children.length ? "" : "Belum ada album.";
    };
    const kategori = [...new Set(album.map((a) => a.kategori).filter(Boolean))];
    if (kategori.length > 1) {
      ["", ...kategori].forEach((kat) => {
        const t = el("button", "", kat || "Semua"); t.type = "button"; t.setAttribute("aria-pressed", String(!kat));
        t.addEventListener("click", () => { chips.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === t))); gambar(kat); });
        chips.append(t);
      });
    }
    gambar("");
  } catch { info.textContent = "Galeri belum dapat dimuat. Coba lagi nanti."; }
}

function tampilLb(i) {
  posisi = (i + daftarMedia.length) % daftarMedia.length;
  const m = daftarMedia[posisi], isi = lihat("lb-isi");
  isi.replaceChildren();
  if (m.jenis === "video") {
    const f = el("iframe"); f.src = `https://www.youtube-nocookie.com/embed/${m.id}?rel=0`; f.title = m.teks || "Video"; f.allow = "encrypted-media; picture-in-picture"; f.allowFullscreen = true; isi.append(f);
  } else { const g = el("img"); g.src = m.src; g.alt = m.teks || ""; isi.append(g); }
  lihat("lb-teks").textContent = m.teks || "";
}
function bukaLb(i) { const d = lihat("lightbox"); tampilLb(i); if (!d.open) d.showModal(); }
function pasangLb() {
  const d = lihat("lightbox");
  lihat("lb-tutup").addEventListener("click", () => d.close());
  lihat("lb-prev").addEventListener("click", () => tampilLb(posisi - 1));
  lihat("lb-next").addEventListener("click", () => tampilLb(posisi + 1));
  d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
  d.addEventListener("close", () => lihat("lb-isi").replaceChildren());
  d.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") tampilLb(posisi - 1); if (e.key === "ArrowRight") tampilLb(posisi + 1); });
}

async function tampilAlbum(slug) {
  lihat("isi-galeri").hidden = true;
  const art = lihat("detail"); art.hidden = false;
  const kembali = el("a", "kembali", "Kembali ke galeri"); kembali.href = "/galeri";
  try {
    const [a] = await ambilTabel(`galeri?select=id,judul,deskripsi,kategori,tanggal&slug=eq.${encodeURIComponent(slug)}&limit=1`);
    if (!a) throw new Error("tidak ada");
    const media = await ambilTabel(`galeri_media?select=jenis,url,keterangan&galeri_id=eq.${a.id}&order=urutan,id`);
    document.title = a.judul + " | " + (document.querySelector(".nama")?.textContent || "Galeri");
    art.append(kembali);
    if (a.kategori) art.append(el("span", "pil", a.kategori));
    art.append(el("h1", "", a.judul));
    if (a.tanggal) art.append(el("p", "meta", tanggalId(a.tanggal)));
    if (a.deskripsi) art.append(el("p", "", a.deskripsi));
    daftarMedia = media
      .map((m) => (m.jenis === "video" ? { jenis: "video", id: idYoutube(m.url), teks: m.keterangan } : { jenis: "foto", src: urlFoto(m.url), teks: m.keterangan }))
      .filter((m) => m.id || m.src);
    const grid = el("div", "grid-media");
    daftarMedia.forEach((m, i) => {
      const b = el("button", "media"); b.type = "button";
      b.setAttribute("aria-label", (m.jenis === "video" ? "Putar video: " : "Lihat foto: ") + (m.teks || i + 1));
      const img = el("img"); img.src = m.jenis === "video" ? `https://i.ytimg.com/vi/${m.id}/hqdefault.jpg` : m.src; img.alt = ""; img.loading = "lazy"; b.append(img);
      if (m.jenis === "video") b.append(el("span", "putar", "Video"));
      b.addEventListener("click", () => bukaLb(i));
      grid.append(b);
    });
    art.append(daftarMedia.length ? grid : el("p", "", "Album ini belum berisi foto atau video."));
    pasangLb();
  } catch { art.replaceChildren(kembali, el("p", "", "Album tidak ditemukan atau belum diterbitkan.")); }
}

function halamanMulai() {
  const slug = new URLSearchParams(location.search).get("a");
  return slug && /^[a-z0-9-]+$/.test(slug) ? tampilAlbum(slug) : daftarAlbum();
}
