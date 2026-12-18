// Halaman informasi (Profil, Akademik, Kesiswaan): teks dari konten_halaman, blok data dari tabel.
// Baris berawalan "- " menjadi butir daftar; baris kosong memisahkan paragraf.
function paragrafDari(teks) {
  const hasil = document.createDocumentFragment();
  teks.split(/\n{2,}/).forEach((blok) => {
    const baris = blok.split("\n").map((b) => b.trim()).filter(Boolean);
    if (!baris.length) return;
    if (baris.every((b) => b.startsWith("- "))) {
      const ul = el("ul");
      baris.forEach((b) => ul.append(el("li", "", b.slice(2))));
      hasil.append(ul);
    } else hasil.append(el("p", "", baris.join(" ")));
  });
  return hasil;
}

const inisial = (nama) => nama.replace(/,.*$/, "").split(" ").filter(Boolean).slice(0, 2).map((k) => k[0].toUpperCase()).join("");
const labelPrestasi = (b) => [b.tahun, b.tingkat && b.tingkat[0].toUpperCase() + b.tingkat.slice(1)].filter(Boolean).join(", ");

const BLOK = {
  guru: {
    jalur: "guru?select=nama,jabatan,mata_pelajaran,foto&order=urutan,nama", kosong: "Data guru dan tenaga kependidikan belum tersedia.",
    buat: (g) => {
      const k = el("div", "kartu orang"), f = urlFoto(g.foto);
      if (f) { const i = el("img", "foto-orang"); i.src = f; i.alt = ""; i.loading = "lazy"; k.append(i); } else k.append(el("span", "inisial", inisial(g.nama)));
      k.append(el("h3", "", g.nama), el("p", "", [g.jabatan, g.mata_pelajaran].filter(Boolean).join(", ")));
      return k;
    },
  },
  fasilitas: {
    jalur: "fasilitas?select=nama,deskripsi,foto&order=urutan,nama", kosong: "Data sarana dan prasarana belum tersedia.",
    buat: (x) => {
      const k = el("div", "kartu info-kartu"), f = urlFoto(x.foto);
      if (f) { const i = el("img"); i.src = f; i.alt = ""; i.loading = "lazy"; k.append(i); }
      k.append(el("h3", "", x.nama)); if (x.deskripsi) k.append(el("p", "", x.deskripsi));
      return k;
    },
  },
  ekskul: {
    jalur: "ekstrakurikuler?select=nama,deskripsi,pembina,jadwal&order=urutan,nama", kosong: "Data ekstrakurikuler belum tersedia.",
    buat: (x) => {
      const k = el("div", "kartu info-kartu");
      k.append(el("h3", "", x.nama));
      if (x.deskripsi) k.append(el("p", "", x.deskripsi));
      if (x.pembina) k.append(el("p", "meta-kecil", "Pembina: " + x.pembina));
      if (x.jadwal) k.append(el("p", "meta-kecil", "Jadwal: " + x.jadwal));
      return k;
    },
  },
  "prestasi-akademik": { jalur: "prestasi?select=judul,tingkat,tahun,keterangan&kategori=eq.akademik&order=tahun.desc.nullslast", kosong: "Belum ada data prestasi akademik.", buat: (b) => itemDaftar(labelPrestasi(b), b.judul, b.keterangan) },
  "prestasi-nonakademik": { jalur: "prestasi?select=judul,tingkat,tahun,keterangan&kategori=eq.nonakademik&order=tahun.desc.nullslast", kosong: "Belum ada data prestasi nonakademik.", buat: (b) => itemDaftar(labelPrestasi(b), b.judul, b.keterangan) },
  dokumen: {
    jalur: "dokumen_publik?select=judul,url,tahun&kategori=eq.akademik&order=tahun.desc.nullslast,judul", kosong: "Belum ada dokumen yang dipublikasikan.",
    buat: (d) => {
      const li = el("li");
      if (d.tahun) li.append(el("span", "label", String(d.tahun)));
      try {
        const u = new URL(d.url);
        if (!["http:", "https:"].includes(u.protocol)) throw new Error();
        const a = el("a", "", d.judul); a.href = u.href; a.target = "_blank"; a.rel = "noopener noreferrer"; li.append(a);
      } catch { li.append(document.createTextNode(d.judul)); }
      return li;
    },
  },
};

function itemDaftar(label, judul, keterangan) {
  const li = el("li");
  if (label) li.append(el("span", "label", label));
  li.append(el("strong", "", judul));
  if (keterangan) li.append(el("p", "meta-kecil", keterangan));
  return li;
}

async function isiBlok(wadah) {
  const b = BLOK[wadah.dataset.blok];
  const pesan = (t) => el(wadah.tagName === "UL" ? "li" : "p", "", t);
  try {
    const baris = await ambilTabel(b.jalur);
    wadah.replaceChildren();
    if (!baris.length) wadah.append(pesan(b.kosong));
    baris.forEach((x) => wadah.append(b.buat(x)));
  } catch { wadah.replaceChildren(pesan("Data belum dapat dimuat. Coba lagi nanti.")); }
}

async function halamanMulai() {
  const teks = document.getElementById("teks");
  const tugas = [...document.querySelectorAll("[data-blok]")].map(isiBlok);
  try {
    const baris = await ambilTabel(`konten_halaman?select=kunci,judul,isi&halaman=eq.${encodeURIComponent(document.body.dataset.halaman)}&order=urutan`);
    teks.replaceChildren();
    if (!baris.length) teks.append(el("p", "", "Informasi halaman ini belum tersedia."));
    baris.forEach((b) => {
      const s = el("section", "bagian-teks"); s.id = b.kunci;
      s.append(el("h2", "", b.judul), paragrafDari(b.isi));
      teks.append(s);
    });
  } catch { teks.replaceChildren(el("p", "", "Informasi belum dapat dimuat. Coba lagi nanti.")); }
  await Promise.all(tugas);
}
