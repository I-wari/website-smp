// Pengelola PPDB (bagian 5D): periode, jenis dokumen, dan pendaftar (verifikasi, status, berkas, kode baru).
// Memakai db, $, MODUL, buat, tulis, lokal, pesanGalat, wajibJudul, bidangUrutan, bangunTabel, sel, tombolKecil dari berkas admin lain.
const LABEL_PPDB = { draft: "Belum dikirim", menunggu_verifikasi: "Menunggu verifikasi", perlu_perbaikan: "Perlu perbaikan", terverifikasi: "Terverifikasi", lulus_seleksi: "Lulus seleksi", tidak_lulus: "Tidak lulus", daftar_ulang_selesai: "Daftar ulang selesai" };
const BERIKUTNYA = { menunggu_verifikasi: ["terverifikasi", "perlu_perbaikan"], perlu_perbaikan: ["terverifikasi"], terverifikasi: ["lulus_seleksi", "tidak_lulus", "perlu_perbaikan"],
  lulus_seleksi: ["tidak_lulus", "daftar_ulang_selesai", "terverifikasi"], tidak_lulus: ["lulus_seleksi", "terverifikasi"], daftar_ulang_selesai: ["lulus_seleksi"] };
const HIJAU_PPDB = ["terverifikasi", "lulus_seleksi", "daftar_ulang_selesai"];
const PETUNJUK_CATATAN = {
  perlu_perbaikan: "Catatan perbaikan (WAJIB; terlihat oleh pendaftar di halaman status)",
  lulus_seleksi: "Pesan pribadi untuk pendaftar ini (opsional; terlihat setelah hasil diumumkan)",
  tidak_lulus: "Pesan pribadi untuk pendaftar ini (opsional; terlihat setelah hasil diumumkan)",
  daftar_ulang_selesai: "Catatan internal daftar ulang (tidak terlihat oleh pendaftar)",
  lain: "Catatan internal (tidak terlihat oleh pendaftar)",
};

Object.assign(MODUL, {
  periode: {
    judul: "Periode PPDB", tabel: "ppdb_periode", urut: ["buka", false],
    kolom: [["nama", "Periode"], ["tahun_ajaran", "Tahun ajaran"], ["buka", "Buka", "waktu"], ["tutup", "Tutup", "waktu"], ["status", "Status"]],
    bidang: [
      { n: "nama", l: "Nama periode", t: "teks", wajib: true, maks: 150 },
      { n: "tahun_ajaran", l: "Tahun ajaran (contoh 2027/2028)", t: "teks", wajib: true, maks: 9, s: 1 },
      { n: "kuota", l: "Kuota siswa (opsional)", t: "angka", s: 1 },
      { n: "jalur", l: "Jalur pendaftaran, pisahkan dengan koma (contoh: reguler, prestasi)", t: "larik", wajib: true },
      { n: "buka", l: "Waktu pendaftaran dibuka", t: "waktu", wajib: true, s: 1 },
      { n: "tutup", l: "Waktu pendaftaran ditutup", t: "waktu", wajib: true, s: 1 },
      { n: "daftar_ulang_buka", l: "Daftar ulang dibuka (opsional)", t: "waktu", s: 1 },
      { n: "daftar_ulang_tutup", l: "Daftar ulang ditutup (opsional)", t: "waktu", s: 1 },
      { n: "daftar_ulang_info", l: "Informasi daftar ulang (tempat, berkas asli yang dibawa, biaya bila ada)", t: "area", baris: 5 },
      { n: "syarat", l: "Persyaratan (awali tiap butir dengan tanda - dan spasi)", t: "area", baris: 6 },
      { n: "alur", l: "Alur pendaftaran (awali tiap butir dengan tanda - dan spasi)", t: "area", baris: 6 },
      { n: "pengumuman_teks", l: "Pengumuman UMUM untuk semua pendaftar (opsional, tampil setelah hasil diumumkan)", t: "area", baris: 3 },
      { n: "pengumuman_lulus", l: "Pengumuman untuk yang LULUS (hanya dilihat pendaftar yang lulus)", t: "area", baris: 4 },
      { n: "pengumuman_tidak_lulus", l: "Pengumuman untuk yang TIDAK LULUS (hanya dilihat pendaftar yang tidak lulus)", t: "area", baris: 4 },
      { n: "hasil_dipublikasikan", l: "Umumkan hasil seleksi kepada pendaftar (status lulus atau tidak lulus mulai terlihat)", t: "centang" },
      { n: "status", l: "Status", t: "status", opsi: [["draft", "Draf (belum tampil)"], ["aktif", "Aktif (tampil dan menerima pendaftaran)"], ["ditutup", "Ditutup (informasi tetap tampil)"]] },
    ],
    periksa: (v) => (!/^[0-9]{4}\/[0-9]{4}$/.test(v.tahun_ajaran || "") ? "Tahun ajaran harus berformat 2027/2028." : !v.jalur.length ? "Isi minimal satu jalur." : v.tutup <= v.buka ? "Waktu tutup harus setelah waktu buka." : ""),
  },
  jenisdok: {
    judul: "Jenis dokumen PPDB", tabel: "ppdb_jenis_dokumen", urut: ["urutan", true, "id"],
    kolom: [["nama", "Dokumen"], ["kode", "Kode"], ["urutan", "Urutan"]],
    bidang: [
      { n: "nama", l: "Nama dokumen", t: "teks", wajib: true, maks: 150 },
      { n: "kode", l: "Kode (kosongkan agar otomatis dari nama)", t: "slug", dari: "nama", maks: 40 },
      { n: "wajib", l: "Wajib diunggah", t: "centang", awal: true }, bidangUrutan,
      { n: "aktif", l: "Aktif (tampil di formulir; nonaktifkan, jangan hapus, bila dokumen sudah pernah dipakai)", t: "centang", awal: true },
    ],
  },
  pendaftar: { judul: "Pendaftar PPDB", tampil: () => tampilPendaftar() },
});

// ---------- Daftar pendaftar ----------
let semuaPendaftar = [], daftarPeriode = [];
const saring = { periode: "", status: "", cari: "" };
function lencanaStatus(st) {
  const l = buat("span", "lencana " + (HIJAU_PPDB.includes(st) ? "terbit" : "draft"), LABEL_PPDB[st] || st);
  if (st === "tidak_lulus") { l.style.background = "#FBEAE7"; l.style.color = "#B3402F"; }
  return l;
}

async function tampilPendaftar(pesan = "") {
  const wadah = $("crud-isi");
  wadah.replaceChildren(buat("h1", "", "Pendaftar PPDB"), buat("p", "status", "Memuat…"));
  const [{ data: pend, error }, { data: per }] = await Promise.all([
    db.from("ppdb_pendaftar").select("id,periode_id,nomor,nama_lengkap,jalur,status,dibuat_pada").order("dibuat_pada", { ascending: false }).limit(1000),
    db.from("ppdb_periode").select("id,nama").order("buka", { ascending: false })]);
  if (error) { wadah.replaceChildren(buat("h1", "", "Pendaftar PPDB"), buat("p", "status", "Data belum dapat dimuat: " + pesanGalat(error))); return; }
  semuaPendaftar = pend; daftarPeriode = per || [];
  perbaruiBadgePpdb(pend.filter((p) => p.status === "menunggu_verifikasi").length);
  renderDaftarPendaftar(pesan);
}

function renderDaftarPendaftar(pesan = "") {
  const wadah = $("crud-isi"), isi = buat("div");
  wadah.replaceChildren(buat("h1", "", "Pendaftar PPDB"), buat("p", "status", pesan));
  const hitung = {}; semuaPendaftar.forEach((p) => { hitung[p.status] = (hitung[p.status] || 0) + 1; });
  wadah.append(buat("p", "meta-kecil", `Total ${semuaPendaftar.length} pendaftar. ` + Object.keys(LABEL_PPDB).filter((k) => hitung[k]).map((k) => `${LABEL_PPDB[k]}: ${hitung[k]}`).join(", ")));
  const bar = buat("div", "bar-aksi"), selPer = buat("select"), selSt = buat("select"), cari = buat("input");
  [["", "Semua periode"], ...daftarPeriode.map((p) => [String(p.id), p.nama])].forEach(([v, t]) => { const o = buat("option", "", t); o.value = v; selPer.append(o); });
  [["", "Semua status"], ...Object.entries(LABEL_PPDB)].forEach(([v, t]) => { const o = buat("option", "", t); o.value = v; selSt.append(o); });
  cari.type = "search"; cari.placeholder = "Cari nama atau nomor"; cari.setAttribute("aria-label", "Cari pendaftar");
  selPer.value = saring.periode; selSt.value = saring.status; cari.value = saring.cari;
  [selPer, selSt].forEach((s) => { s.style.cssText = "padding:.5rem .8rem;border:1px solid #DDE5E0;border-radius:10px;font:inherit;background:#fff"; });
  const gambar = () => {
    isi.replaceChildren();
    const k = saring.cari.toLowerCase();
    const daftar = semuaPendaftar.filter((p) => (!saring.periode || String(p.periode_id) === saring.periode) && (!saring.status || p.status === saring.status) && (!k || p.nama_lengkap.toLowerCase().includes(k) || p.nomor.toLowerCase().includes(k)));
    if (!daftar.length) { isi.append(buat("p", "", "Tidak ada pendaftar yang cocok.")); return; }
    isi.append(bangunTabel(["Tanggal", "Nomor", "Nama", "Jalur", "Status", "Aksi"], daftar.map((p) => {
      const tr = buat("tr"), aksi = sel(tombolKecil("Buka", "tombol-garis", () => bukaPendaftar(p.id))); aksi.className = "aksi";
      tr.append(sel(buat("span", "", lokal(p.dibuat_pada))), sel(buat("span", "", p.nomor)), sel(buat("span", "", p.nama_lengkap)), sel(buat("span", "", p.jalur)), sel(lencanaStatus(p.status)), aksi);
      return tr;
    })));
  };
  selPer.addEventListener("change", () => { saring.periode = selPer.value; gambar(); });
  selSt.addEventListener("change", () => { saring.status = selSt.value; gambar(); });
  cari.addEventListener("input", () => { saring.cari = cari.value.trim(); gambar(); });
  const unduh = tombolKecil("Ekspor CSV", "tombol-garis", () => eksporCsv(unduh));
  const massal = tombolKecil("Tetapkan hasil massal", "tombol-garis", () => tampilMassal());
  bar.append(selPer, selSt, cari, unduh, massal); wadah.append(bar, isi); gambar();
}

// ---------- Penetapan hasil massal ----------
function tampilMassal() {
  const wadah = $("crud-isi"), status = buat("p", "status"), hasil = buat("div");
  const gaya = "padding:.6rem .8rem;border:1px solid #DDE5E0;border-radius:10px;font:inherit;width:100%";
  wadah.replaceChildren(buat("h1", "", "Tetapkan hasil massal"), tombolKecil("Kembali ke daftar pendaftar", "tombol-garis", () => tampilPendaftar()),
    buat("p", "", 'Hasil baru terlihat oleh pendaftar setelah Anda mencentang "Umumkan hasil" pada PPDB: Periode. Perubahan mengikuti aturan peralihan status yang sama, misalnya hanya yang berstatus Terverifikasi yang bisa ditetapkan lulus atau tidak lulus.'));
  const tampilHasil = (h) => {
    hasil.replaceChildren(buat("p", "meta-kecil ok", `Berhasil: ${h.berhasil}` + (Array.isArray(h.gagal) ? `. Gagal: ${h.gagal.length}.` : h.gagal ? `. Gagal: ${h.gagal}.` : ".")));
    (Array.isArray(h.gagal) ? h.gagal : []).forEach((g) => hasil.append(buat("p", "meta-kecil", `${g.nomor}: ${g.alasan}`)));
  };
  const k1 = buat("div", "tambah-media"), pilih = buat("select"), nomor = buat("textarea"), pesan = buat("textarea"), terapkan = buat("button", "tombol", "Terapkan ke nomor ini");
  [["lulus_seleksi", "Lulus seleksi"], ["tidak_lulus", "Tidak lulus"], ["terverifikasi", "Kembalikan ke Terverifikasi"]].forEach(([v, t]) => { const o = buat("option", "", t); o.value = v; pilih.append(o); });
  nomor.rows = 8; nomor.placeholder = "Tempel nomor pendaftaran, satu per baris atau dipisah koma"; pesan.rows = 2; pesan.maxLength = 500; pesan.placeholder = "Pesan pribadi untuk semua nomor ini (opsional, terlihat pendaftar setelah hasil diumumkan)";
  [pilih, nomor, pesan].forEach((e) => { e.style.cssText = gaya; }); terapkan.type = "button";
  k1.append(buat("h2", "", "1. Tetapkan berdasarkan daftar nomor"), pilih, nomor, pesan, terapkan);
  terapkan.addEventListener("click", async () => {
    const daftar = [...new Set(nomor.value.split(/[\s,;]+/).map((x) => x.trim().toUpperCase()).filter(Boolean))];
    if (!daftar.length) { tulis(status, "Tempel minimal satu nomor pendaftaran."); return; }
    if (!confirm(`Tetapkan ${daftar.length} nomor menjadi "${LABEL_PPDB[pilih.value]}"?`)) return;
    terapkan.disabled = true;
    const { data: h, error } = await db.rpc("ppdb_ubah_status_massal", { p_nomor: daftar, p_status: pilih.value, p_catatan: pesan.value.trim() || null });
    terapkan.disabled = false;
    if (error || !h.ok) { tulis(status, error ? "Gagal: " + pesanGalat(error) : h.galat); return; }
    tulis(status, "Selesai.", true); tampilHasil(h);
  });
  const k2 = buat("div", "tambah-media"), selPer = buat("select"), pesan2 = buat("textarea"), sisa = buat("button", "tombol tombol-bahaya", "Jadikan sisanya TIDAK LULUS");
  daftarPeriode.forEach((p) => { const o = buat("option", "", p.nama); o.value = String(p.id); selPer.append(o); });
  pesan2.rows = 2; pesan2.maxLength = 500; pesan2.placeholder = "Pesan pribadi untuk yang tidak lulus (opsional, misalnya: kuota terpenuhi)"; [selPer, pesan2].forEach((e) => { e.style.cssText = gaya; }); sisa.type = "button";
  k2.append(buat("h2", "", "2. Sisanya menjadi tidak lulus"), buat("p", "meta-kecil", 'Semua pendaftar pada periode terpilih yang masih berstatus "Terverifikasi" (belum ditetapkan lulus) akan menjadi "Tidak lulus". Lakukan setelah langkah 1 selesai.'), selPer, pesan2, sisa);
  sisa.addEventListener("click", async () => {
    if (!selPer.value || !confirm("Semua pendaftar yang masih Terverifikasi pada periode ini akan menjadi TIDAK LULUS. Lanjutkan?")) return;
    sisa.disabled = true;
    const { data: h, error } = await db.rpc("ppdb_tidak_lulus_sisa", { p_periode: Number(selPer.value), p_catatan: pesan2.value.trim() || null });
    sisa.disabled = false;
    if (error || !h.ok) { tulis(status, error ? "Gagal: " + pesanGalat(error) : h.galat); return; }
    tulis(status, "Selesai.", true); tampilHasil(h);
  });
  wadah.append(k1, k2, status, hasil);
}

// ---------- Ekspor data (CSV, bisa dibuka di Excel) ----------
// Sel yang diawali = + - @ diberi tanda kutip agar tidak dijalankan sebagai rumus oleh Excel.
const amanCsv = (v) => { let s = v == null ? "" : String(v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
async function eksporCsv(tombol) {
  const st = $("crud-isi").querySelector(".status");
  if (!confirm("File ini berisi data pribadi calon siswa dan orang tua. Simpan dengan aman, jangan dibagikan sembarangan, dan hapus bila sudah tidak diperlukan. Lanjutkan?")) return;
  tombol.disabled = true;
  let q = db.from("ppdb_pendaftar").select("nomor,nama_lengkap,nisn,jenis_kelamin,tempat_lahir,tanggal_lahir,asal_sekolah,alamat,nama_wali,hubungan_wali,telepon_wali,email_wali,jalur,status,dibuat_pada,periode_id").order("dibuat_pada", { ascending: true }).limit(5000);
  if (saring.periode) q = q.eq("periode_id", Number(saring.periode));
  if (saring.status) q = q.eq("status", saring.status);
  const { data, error } = await q;
  tombol.disabled = false;
  if (error) { tulis(st, "Ekspor gagal: " + pesanGalat(error)); return; }
  const k = saring.cari.toLowerCase(), baris = data.filter((p) => !k || p.nama_lengkap.toLowerCase().includes(k) || p.nomor.toLowerCase().includes(k));
  if (!baris.length) { tulis(st, "Tidak ada data untuk diekspor."); return; }
  const kepala = ["Nomor", "Nama lengkap", "NISN", "Jenis kelamin", "Tempat lahir", "Tanggal lahir", "Asal sekolah", "Alamat", "Nama orang tua/wali", "Hubungan", "WhatsApp", "Email", "Jalur", "Status", "Tanggal daftar"];
  const isi = baris.map((p) => [p.nomor, p.nama_lengkap, p.nisn, p.jenis_kelamin === "L" ? "Laki-laki" : "Perempuan", p.tempat_lahir, p.tanggal_lahir, p.asal_sekolah, p.alamat, p.nama_wali, p.hubungan_wali, p.telepon_wali, p.email_wali, p.jalur, LABEL_PPDB[p.status] || p.status, p.dibuat_pada].map(amanCsv).join(","));
  const csv = "\uFEFF" + [kepala.map(amanCsv).join(","), ...isi].join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })), a = document.createElement("a");
  a.href = url; a.download = "pendaftar-ppdb-" + new Date().toLocaleDateString("sv-SE") + ".csv"; document.body.append(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  await db.rpc("catat_ekspor", { p_jumlah: baris.length });
  tulis(st, `${baris.length} pendaftar diekspor. Simpan file dengan aman.`, true);
}

// ---------- Detail pendaftar ----------
const kartuPutih = () => buat("div", "tambah-media");
function barisData(pasangan) {
  const dl = buat("dl"); dl.style.cssText = "display:grid;grid-template-columns:11rem 1fr;gap:.3rem 1rem;margin:0";
  pasangan.forEach(([k, v]) => { if (v) { const dt = buat("dt", "", k), dd = buat("dd", "", String(v)); dt.style.fontWeight = "600"; dd.style.margin = "0"; dl.append(dt, dd); } });
  return dl;
}

async function bukaBerkas(path, status) {
  const jendela = window.open("", "_blank");
  const { data, error } = await db.storage.from("ppdb-berkas").createSignedUrl(path, 300);
  if (error || !data) { if (jendela) jendela.close(); tulis(status, "Berkas tidak dapat dibuka: " + (error ? error.message : "tidak ditemukan")); return; }
  if (jendela) { jendela.opener = null; jendela.location.href = data.signedUrl; } else tulis(status, "Pop-up diblokir. Izinkan pop-up untuk situs ini lalu coba lagi.");
}

async function bukaPendaftar(id, pesan = "") {
  const wadah = $("crud-isi");
  wadah.replaceChildren(buat("h1", "", "Detail pendaftar"), buat("p", "status", "Memuat…"));
  const [{ data: p, error }, { data: dok }, { data: riw }, { data: jenis }] = await Promise.all([
    db.from("ppdb_pendaftar").select("id,periode_id,nomor,nama_lengkap,nisn,jenis_kelamin,tempat_lahir,tanggal_lahir,asal_sekolah,alamat,nama_wali,hubungan_wali,telepon_wali,email_wali,jalur,status,catatan_admin,pesan_hasil,persetujuan_pada,dibuat_pada").eq("id", id).single(),
    db.from("ppdb_dokumen").select("id,path,nama_asli,ukuran,tipe,diunggah_pada,jenis_id").eq("pendaftar_id", id).order("id"),
    db.from("ppdb_verifikasi").select("status_lama,status_baru,catatan,dibuat_pada").eq("pendaftar_id", id).order("id", { ascending: false }),
    db.from("ppdb_jenis_dokumen").select("id,nama,wajib").eq("aktif", true).order("urutan")]);
  if (error || !p) { wadah.replaceChildren(buat("h1", "", "Detail pendaftar"), buat("p", "status", "Data tidak dapat dimuat: " + (error ? pesanGalat(error) : "tidak ditemukan"))); return; }
  const status = buat("p", "status", pesan);
  const kembali = tombolKecil("Kembali ke daftar pendaftar", "tombol-garis", () => renderDaftarPendaftar());
  const judul = buat("h1", "", p.nama_lengkap); judul.append(" ", lencanaStatus(p.status));
  wadah.replaceChildren(judul, buat("p", "meta-kecil", `${p.nomor}, didaftarkan ${lokal(p.dibuat_pada)}`), kembali, status);

  const data = kartuPutih(); data.append(buat("h2", "", "Data calon siswa"), barisData([["NISN", p.nisn], ["Jenis kelamin", p.jenis_kelamin === "L" ? "Laki-laki" : "Perempuan"], ["Tempat, tanggal lahir", `${p.tempat_lahir}, ${p.tanggal_lahir}`],
    ["Asal sekolah", p.asal_sekolah], ["Alamat", p.alamat], ["Orang tua/wali", `${p.nama_wali} (${p.hubungan_wali})`], ["WhatsApp", p.telepon_wali], ["Email", p.email_wali], ["Jalur", p.jalur], ["Persetujuan privasi", lokal(p.persetujuan_pada)]]));
  wadah.append(data);

  const berkas = kartuPutih(); berkas.append(buat("h2", "", "Dokumen"));
  (jenis || []).forEach((j) => {
    const d = (dok || []).find((x) => x.jenis_id === j.id), baris = buat("div", "baris");
    baris.style.cssText = "display:flex;gap:.8rem;align-items:center;flex-wrap:wrap";
    baris.append(buat("strong", "", j.nama + (j.wajib ? " *" : "")), buat("span", "meta-kecil", d ? `${d.nama_asli || "berkas"}, ${Math.round((d.ukuran || 0) / 1024)} KB` : j.wajib ? "BELUM DIUNGGAH" : "tidak diunggah"));
    if (d) baris.append(tombolKecil("Buka berkas", "tombol-garis", () => bukaBerkas(d.path, status)));
    berkas.append(baris);
  });
  wadah.append(berkas);

  const tindakan = kartuPutih(); tindakan.append(buat("h2", "", "Ubah status"));
  const berikut = BERIKUTNYA[p.status];
  if (!berikut) tindakan.append(buat("p", "", p.status === "draft" ? "Pendaftar belum mengirim data, jadi belum bisa diverifikasi." : "Tidak ada perubahan status yang tersedia."));
  else {
    const pilih = buat("select"), catatan = buat("textarea"), terapkan = buat("button", "tombol", "Terapkan status");
    berikut.forEach((s) => { const o = buat("option", "", LABEL_PPDB[s]); o.value = s; pilih.append(o); });
    pilih.style.cssText = "padding:.6rem .8rem;border:1px solid #DDE5E0;border-radius:10px;font:inherit"; catatan.rows = 3; catatan.maxLength = 500; terapkan.type = "button";
    const aturCatatan = () => { catatan.placeholder = PETUNJUK_CATATAN[pilih.value] || PETUNJUK_CATATAN.lain; }; pilih.addEventListener("change", aturCatatan); aturCatatan(); catatan.style.cssText = "padding:.6rem .8rem;border:1px solid #DDE5E0;border-radius:10px;font:inherit;width:100%";
    if (p.catatan_admin) tindakan.append(buat("p", "meta-kecil", "Catatan perbaikan saat ini: " + p.catatan_admin));
    if (p.pesan_hasil) tindakan.append(buat("p", "meta-kecil", "Pesan hasil saat ini: " + p.pesan_hasil));
    terapkan.addEventListener("click", async () => {
      terapkan.disabled = true;
      const { data: h, error: galat } = await db.rpc("ppdb_ubah_status", { p_id: p.id, p_status: pilih.value, p_catatan: catatan.value.trim() || null });
      if (galat) { tulis(status, "Gagal: " + pesanGalat(galat)); terapkan.disabled = false; return; }
      if (!h.ok) { tulis(status, h.galat); terapkan.disabled = false; return; }
      bukaPendaftar(p.id, "Status diubah menjadi " + LABEL_PPDB[pilih.value] + ".");
    });
    tindakan.append(pilih, catatan, terapkan);
  }
  wadah.append(tindakan);

  const lain = kartuPutih(); lain.append(buat("h2", "", "Kode rahasia dan penghapusan"), buat("p", "meta-kecil", "Kode rahasia pendaftar tidak dapat dilihat. Bila orang tua lupa, buat kode baru. Kode lama langsung tidak berlaku."));
  const kodeBaru = buat("div"), baris2 = buat("div", "baris-tombol");
  baris2.append(tombolKecil("Buat kode baru", "tombol-garis", async () => {
    if (!confirm("Buat kode baru? Kode lama tidak akan berlaku lagi.")) return;
    const { data: h, error: galat } = await db.rpc("ppdb_reset_kode", { p_id: p.id });
    if (galat || !h.ok) { tulis(status, galat ? "Gagal: " + pesanGalat(galat) : h.galat); return; }
    const kode = h.kode.slice(0, 5) + "-" + h.kode.slice(5);
    kodeBaru.replaceChildren(); kodeBaru.style.cssText = "padding:1rem;border:2px solid #C9A24D;border-radius:12px;background:#FFFCF4";
    const wa = buat("a", "tombol tombol-garis tombol-kecil", "Kirim lewat WhatsApp"); wa.target = "_blank"; wa.rel = "noopener";
    wa.href = `https://wa.me/${encodeURIComponent(p.telepon_wali)}?text=${encodeURIComponent(`Kode rahasia baru PPDB untuk ${p.nomor}: ${kode}`)}`; wa.style.textDecoration = "none";
    kodeBaru.append(buat("p", "", "Kode baru (hanya tampil sekali, sampaikan kepada orang tua):"), buat("strong", "", kode), buat("br"), wa);
    tulis(status, "Kode baru dibuat.", true);
  }), tombolKecil("Hapus pendaftar", "tombol-bahaya", async () => {
    if (!confirm(`Hapus ${p.nama_lengkap} beserta seluruh dokumennya? Tindakan ini tidak bisa dibatalkan.`)) return;
    if ((dok || []).length) await db.storage.from("ppdb-berkas").remove(dok.map((d) => d.path));
    const { data: h, error: galat } = await db.rpc("ppdb_hapus", { p_id: p.id });
    if (galat || !h.ok) { tulis(status, galat ? "Gagal: " + pesanGalat(galat) : h.galat); return; }
    tampilPendaftar("Pendaftar dihapus.");
  }));
  lain.append(baris2, kodeBaru); wadah.append(lain);

  const sejarah = kartuPutih(); sejarah.append(buat("h2", "", "Riwayat"));
  (riw || []).forEach((r) => sejarah.append(buat("p", "meta-kecil", `${lokal(r.dibuat_pada)}: ${r.status_lama ? (LABEL_PPDB[r.status_lama] || r.status_lama) + " menjadi " : ""}${LABEL_PPDB[r.status_baru] || r.status_baru}${r.catatan ? " (" + r.catatan + ")" : ""}`)));
  wadah.append(sejarah);
}

// ---------- Lencana jumlah pendaftar yang menunggu verifikasi ----------
function perbaruiBadgePpdb(n) {
  const b = document.querySelector('[data-crud="pendaftar"]');
  if (!b) return;
  let s = b.querySelector(".lencana-baru");
  if (!n) { if (s) s.remove(); return; }
  if (!s) { s = buat("span", "lencana-baru"); s.style.cssText = "background:#C9A24D;color:#0C4635;border-radius:999px;padding:0 .5rem;font-size:.75rem;font-weight:700"; b.append(s); }
  s.textContent = n;
}
async function hitungMenunggu() {
  const { count } = await db.from("ppdb_pendaftar").select("id", { count: "exact", head: true }).eq("status", "menunggu_verifikasi");
  perbaruiBadgePpdb(count || 0);
}
db.auth.onAuthStateChange((peristiwa) => { if (peristiwa === "SIGNED_IN" || peristiwa === "INITIAL_SESSION") setTimeout(hitungMenunggu, 600); });
