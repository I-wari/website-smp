// Beranda: slider dari berita unggulan, serta pengumuman dan agenda dari database.
function slideDari(b, aktif) {
  const fig = el("figure", "slide" + (aktif ? " aktif" : ""));
  const a = el("a"); a.href = "/berita?s=" + encodeURIComponent(b.slug);
  const img = el("img"); img.src = urlFoto(b.foto_utama); img.alt = ""; img.width = 700; img.height = 313;
  const cap = el("figcaption");
  if (b.kategori_berita) cap.append(el("span", "pil", b.kategori_berita.nama));
  cap.append(el("h3", "", b.judul));
  a.append(img, cap); fig.append(a);
  return fig;
}

function isiDaftar(id, baris, teksKosong, buatTeks) {
  const ul = document.getElementById(id);
  if (!ul) return;
  ul.replaceChildren();
  if (!baris.length) { ul.append(el("li", "", teksKosong)); return; }
  baris.forEach((b) => { const li = el("li"); li.append(el("time", "", tanggalId(b.tanggal || b.tanggal_mulai)), buatTeks(b)); ul.append(li); });
}

async function halamanMulai() {
  // Tombol PPDB mengarah ke halaman PPDB online, kecuali tautan eksternal diatur di Pengaturan situs.
  document.querySelectorAll('[data-tautan="ppdb"]').forEach((a) => { if (!a.target) a.href = "/ppdb"; });
  try {
    const berita = (await ambilTabel("berita?select=judul,slug,foto_utama,kategori_berita(nama)&unggulan=eq.true&order=diterbitkan_pada.desc&limit=5")).filter((b) => urlFoto(b.foto_utama));
    if (berita.length) {
      const kotak = document.querySelector(".slider");
      kotak.querySelectorAll(".slide").forEach((s) => s.remove());
      kotak.querySelector(".sl-prev").before(...berita.map((b, n) => slideDari(b, n === 0)));
    }
  } catch (galat) { console.warn("Slider memakai isi bawaan:", galat.message); }
  pasangSlider();

  const hariIni = new Date().toLocaleDateString("sv-SE");
  try {
    isiDaftar("daftar-pengumuman", await ambilTabel("pengumuman?select=judul,tanggal&order=tanggal.desc&limit=4"), "Belum ada pengumuman.", (b) => document.createTextNode(b.judul));
  } catch { isiDaftar("daftar-pengumuman", [], "Pengumuman belum dapat dimuat.", () => ""); }
  try {
    isiDaftar("daftar-agenda", await ambilTabel(`agenda?select=judul,tanggal_mulai,lokasi&tanggal_mulai=gte.${hariIni}&order=tanggal_mulai.asc&limit=4`), "Belum ada agenda mendatang.",
      (b) => document.createTextNode(b.judul + (b.lokasi ? ", " + b.lokasi : "")));
  } catch { isiDaftar("daftar-agenda", [], "Agenda belum dapat dimuat.", () => ""); }
}
