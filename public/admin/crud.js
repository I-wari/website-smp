// Pengelola konten admin (bagian 4B): Berita, Kategori, Pengumuman, Agenda. Memakai db dan $ dari admin.js.
const STATUS = [["draft", "Draf (belum tampil)"], ["terbit", "Terbit (tampil di website)"]];
const wajibJudul = { n: "judul", l: "Judul", t: "teks", wajib: true, maks: 200 };
const MODUL = {
  berita: {
    judul: "Berita", tabel: "berita", urut: ["dibuat_pada", false], folder: "berita",
    kolom: [["judul", "Judul"], ["status", "Status"], ["diterbitkan_pada", "Terbit", "waktu"]],
    bidang: [
      wajibJudul,
      { n: "slug", l: "Alamat halaman (kosongkan agar otomatis dari judul)", t: "slug", dari: "judul", maks: 120 },
      { n: "ringkasan", l: "Ringkasan (maksimal 300 huruf)", t: "area", baris: 3, maks: 300 },
      { n: "isi", l: "Isi berita (baris kosong memisahkan paragraf)", t: "area", baris: 10, wajib: true },
      { n: "foto_utama", l: "Foto utama", t: "foto" },
      { n: "kategori_id", l: "Kategori", t: "pilihan", sumber: ["kategori_berita", "id", "nama"], s: 1 },
      { n: "penulis", l: "Penulis", t: "teks", maks: 100, s: 1 },
      { n: "status", l: "Status", t: "status", s: 1 },
      { n: "diterbitkan_pada", l: "Tanggal terbit (kosong = saat diterbitkan)", t: "waktu", s: 1 },
      { n: "unggulan", l: "Tampilkan di slider beranda (wajib ada foto)", t: "centang" },
    ],
    periksa: (v) => (v.unggulan && !v.foto_utama ? "Berita yang tampil di slider harus memiliki foto utama." : ""),
  },
  kategori: {
    judul: "Kategori berita", tabel: "kategori_berita", urut: ["nama", true],
    kolom: [["nama", "Nama"], ["slug", "Alamat"]],
    bidang: [{ n: "nama", l: "Nama kategori", t: "teks", wajib: true, maks: 60 }, { n: "slug", l: "Alamat (kosongkan agar otomatis)", t: "slug", dari: "nama", maks: 60 }],
  },
  pengumuman: {
    judul: "Pengumuman", tabel: "pengumuman", urut: ["tanggal", false],
    kolom: [["judul", "Judul"], ["status", "Status"], ["tanggal", "Tanggal", "tanggal"]],
    bidang: [wajibJudul, { n: "isi", l: "Isi pengumuman", t: "area", baris: 6 }, { n: "tanggal", l: "Tanggal", t: "tanggal", wajib: true, s: 1 }, { n: "status", l: "Status", t: "status", s: 1 }],
  },
  agenda: {
    judul: "Agenda", tabel: "agenda", urut: ["tanggal_mulai", false],
    kolom: [["judul", "Judul"], ["status", "Status"], ["tanggal_mulai", "Mulai", "tanggal"]],
    bidang: [wajibJudul, { n: "deskripsi", l: "Deskripsi", t: "area", baris: 4 }, { n: "tanggal_mulai", l: "Tanggal mulai", t: "tanggal", wajib: true, s: 1 }, { n: "tanggal_selesai", l: "Tanggal selesai (opsional)", t: "tanggal", s: 1 },
      { n: "lokasi", l: "Lokasi", t: "teks", maks: 150, s: 1 }, { n: "status", l: "Status", t: "status", s: 1 }],
    periksa: (v) => (v.tanggal_selesai && v.tanggal_mulai && v.tanggal_selesai < v.tanggal_mulai ? "Tanggal selesai tidak boleh sebelum tanggal mulai." : ""),
  },
};

let modul = null;
const buat = (tag, kelas, teks) => { const e = document.createElement(tag); if (kelas) e.className = kelas; if (teks) e.textContent = teks; return e; };
const slugkan = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 120);
const lokal = (iso) => (iso ? new Date(iso).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : "");
const tglId = (d) => (d ? new Date(d).toLocaleDateString("id-ID", { dateStyle: "medium" }) : "");
function keInputWaktu(iso) { if (!iso) return ""; const d = new Date(iso); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); }

// Foto dikecilkan (maks. 1600 px) dan diubah ke JPEG sebelum diunggah ke bucket "media".
async function unggahFoto(file, folder) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error("Format foto harus JPG, PNG, atau WebP.");
  const gambar = await createImageBitmap(file, { imageOrientation: "from-image" });
  const skala = Math.min(1, 1600 / Math.max(gambar.width, gambar.height));
  const kanvas = document.createElement("canvas");
  kanvas.width = Math.round(gambar.width * skala); kanvas.height = Math.round(gambar.height * skala);
  const g = kanvas.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, kanvas.width, kanvas.height); g.drawImage(gambar, 0, 0, kanvas.width, kanvas.height);
  const blob = await new Promise((r) => kanvas.toBlob(r, "image/jpeg", 0.85));
  if (!blob || blob.size > 5 * 1024 * 1024) throw new Error("Ukuran foto masih terlalu besar (maksimal 5 MB).");
  const jalur = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { error } = await db.storage.from("media").upload(jalur, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
  if (error) throw new Error("Unggah gagal: " + error.message);
  return db.storage.from("media").getPublicUrl(jalur).data.publicUrl;
}

async function isiPilihan(sel, b, nilai) {
  const [tabel, kunci, label] = b.sumber;
  const { data } = await db.from(tabel).select(`${kunci},${label}`).order(label);
  (data || []).forEach((r) => { const o = buat("option", "", r[label]); o.value = r[kunci]; sel.append(o); });
  sel.value = nilai == null ? "" : String(nilai);
}

function bidangFoto(b, nilai) {
  const kotak = buat("div", "penuh bidang-foto"), simpan = buat("input"), gambar = buat("img", "pratinjau"), pilih = buat("input"), info = buat("span", "status"), hapus = buat("button", "tombol tombol-garis tombol-kecil", "Hapus foto");
  simpan.type = "hidden"; simpan.name = b.n; simpan.value = nilai || "";
  pilih.type = "file"; pilih.accept = "image/jpeg,image/png,image/webp"; hapus.type = "button"; gambar.alt = "Pratinjau foto";
  const segarkan = () => { gambar.hidden = hapus.hidden = !simpan.value; if (simpan.value) gambar.src = simpan.value; };
  pilih.addEventListener("change", async () => {
    if (!pilih.files[0]) return;
    info.textContent = "Mengunggah…";
    try { simpan.value = await unggahFoto(pilih.files[0], modul.folder || "umum"); info.textContent = "Foto terunggah. Klik Simpan untuk menerapkan."; }
    catch (e) { info.textContent = e.message; }
    pilih.value = ""; segarkan();
  });
  hapus.addEventListener("click", () => { simpan.value = ""; segarkan(); });
  segarkan();
  kotak.append(buat("span", "", b.l), simpan, gambar, pilih, hapus, info);
  return kotak;
}

function buatBidang(b, baris) {
  const nilai = baris ? baris[b.n] : null, hariIni = new Date().toLocaleDateString("sv-SE");
  if (b.t === "foto") return bidangFoto(b, nilai);
  const lab = buat("label", b.t === "centang" ? "centang penuh" : b.s ? "" : "penuh");
  let e;
  if (b.t === "area") { e = buat("textarea"); e.rows = b.baris || 4; }
  else if (b.t === "status") { e = buat("select"); (b.opsi || STATUS).forEach(([v, t]) => { const o = buat("option", "", t); o.value = v; e.append(o); }); }
  else if (b.t === "pilihan") { e = buat("select"); const o = buat("option", "", "(tanpa kategori)"); o.value = ""; e.append(o); isiPilihan(e, b, nilai); }
  else { e = buat("input"); e.type = b.t === "centang" ? "checkbox" : b.t === "tanggal" ? "date" : b.t === "angka" ? "number" : b.t === "waktu" ? "datetime-local" : "text"; }
  e.name = b.n; if (b.maks) e.maxLength = b.maks; if (b.wajib) e.required = true;
  if (b.t === "centang") e.checked = baris ? !!nilai : !!b.awal;
  else if (b.t === "waktu") e.value = keInputWaktu(nilai);
  else if (b.t === "status") e.value = nilai || (b.opsi ? b.opsi[0][0] : "draft");
  else if (b.t !== "pilihan") e.value = nilai ?? (b.t === "tanggal" && b.wajib ? hariIni : "");
  if (b.t === "centang") lab.append(e, document.createTextNode(" " + b.l)); else lab.append(b.l, e);
  return lab;
}

function ambilNilai(f) {
  const v = {};
  for (const b of modul.bidang) {
    const e = f.elements[b.n];
    let x = b.t === "centang" ? e.checked : e.value.trim() || null;
    if (b.t === "waktu" && x) x = new Date(x).toISOString();
    if (b.t === "angka") x = x ? Number(x) : (b.nol ? 0 : null);
    if (b.t === "larik") x = x ? x.split(",").map((t) => t.trim()).filter(Boolean) : [];
    if (b.t === "pilihan" && x) x = Number(x);
    v[b.n] = x;
  }
  for (const b of modul.bidang) {
    if (b.wajib && !v[b.n]) return { salah: `"${b.l}" wajib diisi.` };
    if (b.t === "slug" && !v[b.n]) v[b.n] = slugkan(v[b.dari] || "");
    if (b.t === "slug" && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(v[b.n])) return { salah: "Alamat hanya boleh huruf kecil, angka, dan tanda hubung." };
  }
  if (v.status === "terbit" && "diterbitkan_pada" in v && !v.diterbitkan_pada) v.diterbitkan_pada = new Date().toISOString();
  return { nilai: v, salah: modul.periksa ? modul.periksa(v) : "" };
}

const pesanGalat = (e) => [e.message, e.details, e.hint, e.code ? `(kode ${e.code})` : ""].filter(Boolean).join(" ");
const tulis = (el, teks, baik) => {
  el.textContent = teks; el.style.color = !teks ? "" : baik ? "#0F5A43" : "#B3402F"; el.style.fontWeight = "600";
  if (teks && el.scrollIntoView) el.scrollIntoView({ block: "center", behavior: "smooth" });
};

// Catatan teknis di layar: mencatat tiap langkah penyimpanan agar penyebab gagal simpan mudah dilacak.
const LOG = [];
const catat = (t) => {
  LOG.push(new Date().toLocaleTimeString("id-ID") + "  " + t);
  const p = document.getElementById("catatan-teknis");
  if (p) p.textContent = LOG.slice(-30).join("\n");
};
window.addEventListener("error", (e) => catat("GALAT SKRIP: " + e.message));
window.addEventListener("unhandledrejection", (e) => catat("GALAT ASINKRON: " + ((e.reason && e.reason.message) || e.reason)));
const denganBatas = (p, ms) => Promise.race([p, new Promise((_, tolak) => setTimeout(() => tolak(new Error(`Tidak ada respons dari server dalam ${ms / 1000} detik`)), ms))]);

async function simpanForm(f, baris) {
  const st = f.querySelector(".status-form"), tombol = f.querySelector("button.simpan");
  try {
    const { nilai, salah } = ambilNilai(f);
    if (salah) { catat("Validasi: " + salah); tulis(st, salah); return; }
    tombol.disabled = true; tulis(st, "Menyimpan…", true);
    const { data: sesi } = await denganBatas(db.auth.getSession(), 10000);
    catat("Sesi login: " + (sesi.session ? "aktif" : "TIDAK ADA"));
    if (!sesi.session) { tulis(st, "Sesi login berakhir. Klik Keluar lalu masuk kembali."); return; }
    catat(`Mengirim ${baris ? "UPDATE" : "INSERT"} ke tabel ${modul.tabel}: ` + JSON.stringify({ judul: nilai.judul || nilai.nama, status: nilai.status, foto: !!nilai.foto_utama }));
    const q = baris ? db.from(modul.tabel).update(nilai).eq("id", baris.id) : db.from(modul.tabel).insert(nilai);
    const { data, error } = await denganBatas(q.select(), 20000);
    if (error) {
      catat("Respon galat: " + JSON.stringify(error));
      tulis(st, error.code === "23505" ? "Alamat halaman sudah dipakai. Ubah judul atau alamatnya." : "Gagal menyimpan: " + pesanGalat(error));
      return;
    }
    catat("Respon sukses: " + (data ? data.length : 0) + " baris");
    if (!data || !data.length) { tulis(st, "Server tidak mengembalikan data. Kemungkinan hak akses ditolak (RLS). Kirim catatan teknis ini ke pengembang."); return; }
    await tampilDaftar("Tersimpan.");
  } catch (e) {
    catat("GALAT: " + ((e && e.message) || e));
    tulis(st, "Terjadi galat: " + ((e && e.message) || e));
  } finally { tombol.disabled = false; }
}

function tampilForm(baris) {
  const wadah = $("crud-isi"), f = buat("form", "form-admin");
  wadah.replaceChildren(buat("h1", "", (baris ? "Ubah " : "Tambah ") + modul.judul.toLowerCase()), f);
  modul.bidang.forEach((b) => f.append(buatBidang(b, baris)));
  const baru = buat("div", "penuh baris-tombol"), simpan = buat("button", "tombol simpan", "Simpan"), batal = buat("button", "tombol tombol-garis", "Batal");
  simpan.type = "button"; batal.type = "button";
  batal.addEventListener("click", () => tampilDaftar());
  baru.append(simpan, batal);
  f.append(baru, buat("p", "status status-form penuh"));
  f.addEventListener("submit", (e) => e.preventDefault());
  f.addEventListener("invalid", (e) => {
    catat("Isian tidak valid: " + (e.target.name || "?") + " (" + e.target.validationMessage + ")");
    const st = f.querySelector(".status-form"); if (st) tulis(st, "Isian belum lengkap atau salah: " + e.target.validationMessage);
  }, true);
  simpan.addEventListener("click", () => {
    catat("Tombol Simpan diklik");
    if (!f.reportValidity()) return;
    simpanForm(f, baris);
  });
  const rinci = buat("details", "teknis"), ringkas = buat("summary", "", "Catatan teknis (kirim ke pengembang bila gagal menyimpan)"), log = buat("pre");
  log.id = "catatan-teknis"; log.style.cssText = "white-space:pre-wrap;background:#0B2E24;color:#D7F0E3;padding:.8rem;border-radius:10px;font-size:.8rem;margin:.5rem 0 0";
  rinci.open = true; rinci.style.marginTop = "1rem"; rinci.append(ringkas, log);
  wadah.append(rinci);
  catat("Formulir dibuka (pengelola v4B.2, tabel " + modul.tabel + ")");
}

async function hapusBaris(r) {
  const nama = r.judul || r.nama || "data ini";
  if (!confirm(`Hapus "${nama}"? Tindakan ini tidak bisa dibatalkan.`)) return;
  const { error } = await db.from(modul.tabel).delete().eq("id", r.id);
  await tampilDaftar(error ? "Gagal menghapus: " + error.message : "Terhapus.");
}

async function tampilDaftar(pesan = "") {
  const wadah = $("crud-isi"), atas = buat("div", "bar-aksi"), tambah = buat("button", "tombol", "Tambah");
  wadah.replaceChildren(buat("h1", "", modul.judul), atas);
  tambah.type = "button"; tambah.addEventListener("click", () => tampilForm(null));
  atas.append(tambah, buat("span", "status", pesan));
  const { data, error } = await db.from(modul.tabel).select("*").order(modul.urut[0], { ascending: modul.urut[1], nullsFirst: false }).order(modul.urut[2] || "id", { ascending: true }).limit(300);
  if (error) { wadah.append(buat("p", "status", "Data belum dapat dimuat: " + error.message)); return; }
  if (!data.length) { wadah.append(buat("p", "", "Belum ada data.")); return; }
  const tabel = buat("table", "tabel"), kepala = buat("tr");
  modul.kolom.forEach(([, j]) => kepala.append(buat("th", "", j)));
  kepala.append(buat("th", "", "Aksi"));
  tabel.append(kepala);
  data.forEach((r) => {
    const tr = buat("tr");
    modul.kolom.forEach(([n, , jenis]) => {
      const td = buat("td");
      if (n === "status") td.append(buat("span", "lencana " + r[n], r[n] === "terbit" ? "Terbit" : "Draf"));
      else td.textContent = jenis === "waktu" ? lokal(r[n]) : jenis === "tanggal" ? tglId(r[n]) : r[n] ?? "";
      tr.append(td);
    });
    const aksi = buat("td", "aksi"), ubah = buat("button", "tombol tombol-garis tombol-kecil", "Ubah"), hapus = buat("button", "tombol tombol-bahaya tombol-kecil", "Hapus");
    ubah.type = hapus.type = "button";
    ubah.addEventListener("click", () => tampilForm(r));
    hapus.addEventListener("click", () => hapusBaris(r));
    (modul.ekstra || []).forEach((x) => {
      const b = buat("button", "tombol tombol-garis tombol-kecil", x.label); b.type = "button";
      b.addEventListener("click", () => x.jalankan(r)); aksi.append(b);
    });
    aksi.append(ubah, hapus); tr.append(aksi); tabel.append(tr);
  });
  const gulir = buat("div", "gulir"); gulir.append(tabel); wadah.append(gulir);
}

document.querySelectorAll("[data-crud]").forEach((b) => b.addEventListener("click", () => {
  modul = MODUL[b.dataset.crud];
  document.querySelectorAll(".panel").forEach((p) => { p.hidden = p.id !== "panel-crud"; });
  document.querySelectorAll("[data-panel], [data-crud]").forEach((x) => x.setAttribute("aria-current", String(x === b)));
  (modul.tampil || tampilDaftar)();
}));
