// Pengelola Galeri (bagian 4C): album, banyak foto, dan tautan video YouTube.
// Memakai db, $, MODUL, buat, tulis, tampilDaftar, unggahFoto, pesanGalat, wajibJudul dari crud.js.
const gayaMedia = document.createElement("style");
gayaMedia.textContent = `
.grid-foto{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:1rem;margin:1rem 0}
.kartu-media{display:grid;gap:.5rem;padding:.6rem;border-radius:12px;background:#fff;box-shadow:0 4px 18px rgba(15,70,53,.09)}
.kartu-media img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:8px;background:#E3F0E9}
.kartu-media input{width:100%}
.kartu-media .baris{display:flex;gap:.4rem;align-items:center;flex-wrap:wrap}
.kartu-media input[type=number]{width:4.5rem}
.tambah-media{display:grid;gap:.6rem;padding:1rem 1.2rem;margin-bottom:1rem;border-radius:12px;background:#fff;box-shadow:0 4px 18px rgba(15,70,53,.09)}
.tambah-media h2{margin:0;font-size:1.05rem}
.tambah-media .baris{display:flex;gap:.6rem;flex-wrap:wrap;align-items:center}`;
document.head.append(gayaMedia);

const idYT = (u) => {
  try {
    const x = new URL(u);
    const id = x.hostname === "youtu.be" ? x.pathname.slice(1) : /(^|\.)youtube\.com$/.test(x.hostname) ? x.searchParams.get("v") : "";
    return /^[\w-]{11}$/.test(id || "") ? id : "";
  } catch { return ""; }
};

async function kelolaMedia(album) {
  const wadah = $("crud-isi"), status = buat("p", "status"), grid = buat("div", "grid-foto");
  const kembali = buat("button", "tombol tombol-garis", "Kembali ke daftar album"); kembali.type = "button";
  kembali.addEventListener("click", () => tampilDaftar());
  wadah.replaceChildren(buat("h1", "", "Foto dan video: " + album.judul), kembali);

  // --- Tambah foto (boleh banyak sekaligus) ---
  const kotakFoto = buat("div", "tambah-media"), pilih = buat("input"), tombolFoto = buat("button", "tombol", "Unggah foto");
  pilih.type = "file"; pilih.multiple = true; pilih.accept = "image/jpeg,image/png,image/webp"; tombolFoto.type = "button";
  kotakFoto.append(buat("h2", "", "Tambah foto"), pilih, tombolFoto);
  // --- Tambah video YouTube ---
  const kotakVideo = buat("div", "tambah-media"), urlVideo = buat("input"), ketVideo = buat("input"), tombolVideo = buat("button", "tombol", "Tambah video");
  urlVideo.type = "url"; urlVideo.placeholder = "https://www.youtube.com/watch?v=..."; ketVideo.placeholder = "Keterangan video (opsional)"; ketVideo.maxLength = 200; tombolVideo.type = "button";
  kotakVideo.append(buat("h2", "", "Tambah video YouTube"), urlVideo, ketVideo, tombolVideo);
  const spanduk = buat("p", "status"), hitung = buat("p", "meta-kecil");
  spanduk.style.fontWeight = "600";
  if (album.status === "terbit") {
    spanduk.style.color = "#0F5A43";
    spanduk.append("Album ini TERBIT. Foto dan video tampil di dalam halaman albumnya (bukan di daftar galeri): ");
    const tautan = buat("a", "", "buka halaman album di website"); tautan.href = "/galeri?a=" + encodeURIComponent(album.slug); tautan.target = "_blank"; tautan.rel = "noopener";
    spanduk.append(tautan, ".");
  } else {
    spanduk.style.color = "#B3402F";
    spanduk.textContent = "Album ini masih berstatus DRAF, jadi isinya belum tampil di website. Kembali ke daftar album, klik Ubah, lalu ubah status menjadi Terbit.";
  }
  wadah.append(spanduk, kotakFoto, kotakVideo, status, hitung, grid);

  const urutanBerikut = async () => {
    const { data } = await db.from("galeri_media").select("urutan").eq("galeri_id", album.id).order("urutan", { ascending: false }).limit(1);
    return data && data.length ? data[0].urutan : 0;
  };

  async function muat() {
    const { data, error } = await db.from("galeri_media").select("*").eq("galeri_id", album.id).order("urutan").order("id");
    grid.replaceChildren();
    if (error) { tulis(status, "Gagal memuat: " + pesanGalat(error)); return; }
    if (!data.length) { hitung.textContent = ""; grid.append(buat("p", "", "Album ini belum berisi foto atau video.")); return; }
    data.forEach((m) => grid.append(kartuMedia(m)));
    hitung.textContent = `Isi album: ${data.filter((m) => m.jenis === "foto").length} foto dan ${data.filter((m) => m.jenis === "video").length} video.`;
  }

  function kartuMedia(m) {
    const k = buat("div", "kartu-media"), img = buat("img"), ket = buat("input"), urut = buat("input"), baris = buat("div", "baris");
    img.alt = ""; img.loading = "lazy";
    img.src = m.jenis === "video" ? `https://i.ytimg.com/vi/${idYT(m.url)}/hqdefault.jpg` : m.url;
    ket.value = m.keterangan || ""; ket.maxLength = 200; ket.placeholder = "Keterangan"; ket.setAttribute("aria-label", "Keterangan");
    urut.type = "number"; urut.value = m.urutan; urut.setAttribute("aria-label", "Urutan");
    const simpanUbah = async (kolom, nilai) => {
      const { error } = await db.from("galeri_media").update({ [kolom]: nilai }).eq("id", m.id);
      tulis(status, error ? "Gagal menyimpan: " + pesanGalat(error) : "Tersimpan.", !error);
    };
    ket.addEventListener("change", () => simpanUbah("keterangan", ket.value.trim() || null));
    urut.addEventListener("change", () => simpanUbah("urutan", Number(urut.value) || 0));
    const hapus = buat("button", "tombol tombol-bahaya tombol-kecil", "Hapus"); hapus.type = "button";
    hapus.addEventListener("click", async () => {
      if (!confirm("Hapus item ini dari album?")) return;
      const { error } = await db.from("galeri_media").delete().eq("id", m.id);
      if (error) { tulis(status, "Gagal menghapus: " + pesanGalat(error)); return; }
      const bagian = m.url.split("/object/public/media/")[1];
      if (bagian) await db.storage.from("media").remove([decodeURIComponent(bagian)]);
      tulis(status, "Terhapus.", true); muat();
    });
    baris.append(buat("span", "", m.jenis === "video" ? "Video" : "Foto"), urut);
    if (m.jenis === "foto") {
      const sampul = buat("button", "tombol tombol-garis tombol-kecil", "Jadikan sampul"); sampul.type = "button";
      sampul.addEventListener("click", async () => {
        const { error } = await db.from("galeri").update({ sampul: m.url }).eq("id", album.id);
        tulis(status, error ? "Gagal: " + pesanGalat(error) : "Foto ini menjadi sampul album.", !error);
      });
      baris.append(sampul);
    }
    baris.append(hapus);
    k.append(img, ket, baris);
    return k;
  }

  tombolFoto.addEventListener("click", async () => {
    const berkas = [...pilih.files];
    if (!berkas.length) { tulis(status, "Pilih satu atau beberapa foto terlebih dahulu."); return; }
    tombolFoto.disabled = true;
    let urutan = await urutanBerikut(), sukses = 0; const gagal = [];
    for (const [i, f] of berkas.entries()) {
      try {
        tulis(status, `Mengunggah ${i + 1} dari ${berkas.length}: ${f.name}…`, true);
        const url = await unggahFoto(f, "galeri");
        const { error } = await db.from("galeri_media").insert({ galeri_id: album.id, jenis: "foto", url, urutan: ++urutan });
        if (error) throw new Error(pesanGalat(error));
        sukses++;
      } catch (e) { gagal.push(`${f.name}: ${e.message}`); }
    }
    pilih.value = ""; tombolFoto.disabled = false;
    tulis(status, `${sukses} foto tersimpan.` + (gagal.length ? " Gagal: " + gagal.join("; ") : ""), !gagal.length);
    muat();
  });

  tombolVideo.addEventListener("click", async () => {
    const id = idYT(urlVideo.value.trim());
    if (!id) { tulis(status, "Tautan harus berupa tautan video YouTube yang valid."); return; }
    tombolVideo.disabled = true;
    const { error } = await db.from("galeri_media").insert({ galeri_id: album.id, jenis: "video", url: "https://www.youtube.com/watch?v=" + id, keterangan: ketVideo.value.trim() || null, urutan: (await urutanBerikut()) + 1 });
    tombolVideo.disabled = false;
    if (error) { tulis(status, "Gagal menambah video: " + pesanGalat(error)); return; }
    urlVideo.value = ketVideo.value = ""; tulis(status, "Video ditambahkan.", true); muat();
  });

  muat();
}

MODUL.galeri = {
  judul: "Galeri", tabel: "galeri", urut: ["tanggal", false], folder: "galeri",
  kolom: [["judul", "Album"], ["kategori", "Kategori"], ["status", "Status"], ["tanggal", "Tanggal", "tanggal"]],
  bidang: [
    wajibJudul,
    { n: "slug", l: "Alamat halaman (kosongkan agar otomatis dari judul)", t: "slug", dari: "judul", maks: 120 },
    { n: "kategori", l: "Kategori (misalnya Akademik, Kesiswaan)", t: "teks", maks: 60, s: 1 },
    { n: "tanggal", l: "Tanggal kegiatan", t: "tanggal", s: 1 },
    { n: "deskripsi", l: "Deskripsi singkat", t: "area", baris: 3 },
    { n: "sampul", l: "Foto sampul album", t: "foto" },
    { n: "status", l: "Status", t: "status", s: 1 },
  ],
  ekstra: [
    { label: "Foto dan video", jalankan: kelolaMedia },
    { label: "Lihat di website", jalankan: (r) => {
      if (r.status !== "terbit") { alert("Album ini masih berstatus Draf, jadi belum tampil di website. Klik Ubah lalu ubah statusnya menjadi Terbit."); return; }
      window.open("/galeri?a=" + encodeURIComponent(r.slug), "_blank", "noopener");
    } },
  ],
};
