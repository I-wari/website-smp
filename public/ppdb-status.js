// Halaman cek status: masuk dengan nomor + kode, lihat status, perbaiki data/dokumen, dan cetak bukti pendaftaran.
const KETERANGAN = {
  draft: "Data Anda tersimpan tetapi belum dikirim. Lengkapi dokumen wajib lalu klik Kirim untuk verifikasi.",
  menunggu_verifikasi: "Data dan dokumen Anda sudah diterima dan sedang diperiksa oleh sekolah.",
  perlu_perbaikan: "Sekolah meminta perbaikan. Baca catatan di bawah, perbaiki data atau dokumen, lalu kirim ulang.",
  terverifikasi: "Data dan dokumen Anda sudah terverifikasi. Mohon menunggu pengumuman hasil seleksi.",
  lulus_seleksi: "Selamat! Calon siswa dinyatakan lulus seleksi. Ikuti informasi daftar ulang dari sekolah.",
  tidak_lulus: "Mohon maaf, calon siswa belum dinyatakan lulus pada seleksi ini. Terima kasih telah mendaftar.",
  daftar_ulang_selesai: "Daftar ulang sudah selesai. Selamat bergabung!",
};
const NAMA_JK = { L: "Laki-laki", P: "Perempuan" }, NAMA_HUB = { ayah: "Ayah", ibu: "Ibu", wali: "Wali" };
const wadahStatus = () => document.getElementById("isi-status");

function tampilMasuk(pesan = "") {
  const w = wadahStatus(), f = el("form", "form form-masuk"), status = el("p", "status-daftar galat", pesan);
  status.setAttribute("role", "status");
  const nomor = masukan("nomor", "text", { required: true, maxLength: 20, placeholder: "PPDB-2027-0001", autocomplete: "off" });
  const kode = masukan("kode", "text", { required: true, maxLength: 12, placeholder: "ABCDE-FGHJK", autocomplete: "off" });
  const tombol = el("button", "tombol tombol-hijau", "Cek status"); tombol.type = "submit";
  f.append(medan("Nomor pendaftaran", nomor), medan("Kode rahasia", kode), tombol, status);
  w.className = ""; w.replaceChildren(el("p", "", "Masukkan nomor pendaftaran dan kode rahasia yang Anda terima saat mendaftar."), f);
  f.addEventListener("submit", async (e) => {
    e.preventDefault(); tombol.disabled = true; status.className = "status-daftar"; status.textContent = "Memeriksa…";
    try {
      const sesi = { nomor: nomor.value.trim().toUpperCase(), kode: rapikanKode(kode.value) };
      const d = await rpc("ppdb_cek", { p_nomor: sesi.nomor, p_kode: sesi.kode });
      if (!d.ok) { status.className = "status-daftar galat"; status.textContent = d.galat; tombol.disabled = false; return; }
      simpanSesi(sesi); tampilHasil(sesi, d);
    } catch { status.className = "status-daftar galat"; status.textContent = "Tidak dapat terhubung. Periksa koneksi internet Anda."; tombol.disabled = false; }
  });
}

async function segarkan(sesi) {
  try {
    const d = await rpc("ppdb_cek", { p_nomor: sesi.nomor, p_kode: sesi.kode });
    if (d.ok) { tampilHasil(sesi, d); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
  } catch { /* jatuh ke halaman masuk */ }
  hapusSesi(); tampilMasuk("Sesi berakhir. Masukkan nomor dan kode lagi.");
}

function rincian(d) {
  const x = d.data, dl = el("dl", "info-ppdb");
  [["Nama lengkap", x.nama_lengkap], ["NISN", x.nisn], ["Jenis kelamin", NAMA_JK[x.jenis_kelamin]], ["Tempat, tanggal lahir", `${x.tempat_lahir}, ${tanggalId(x.tanggal_lahir)}`],
    ["Asal sekolah", x.asal_sekolah], ["Alamat", x.alamat], ["Orang tua/wali", `${x.nama_wali} (${NAMA_HUB[x.hubungan_wali] || x.hubungan_wali})`], ["WhatsApp", x.telepon_wali], ["Email", x.email_wali], ["Jalur", x.jalur]]
    .forEach(([k, v]) => { if (v) dl.append(el("dt", "", k), el("dd", "", v)); });
  return dl;
}

function bukti(d) {
  const b = el("div", "bukti"), dl = el("dl"), x = d.data, sekolah = (document.querySelector(".nama") || {}).textContent || "Sekolah";
  b.append(el("h2", "", sekolah), el("h3", "", "Bukti Pendaftaran Peserta Didik Baru"));
  [["Nomor pendaftaran", d.nomor], ["Periode", d.periode], ["Nama calon siswa", x.nama_lengkap], ["NISN", x.nisn], ["Tempat, tanggal lahir", `${x.tempat_lahir}, ${tanggalId(x.tanggal_lahir)}`],
    ["Asal sekolah", x.asal_sekolah], ["Jalur", x.jalur], ["Didaftarkan pada", waktuLengkap(d.didaftarkan_pada)], ["Status saat dicetak", LABEL_STATUS[d.status] || d.status], ["Dicetak pada", waktuLengkap(new Date())]]
    .forEach(([k, v]) => { if (v) dl.append(el("dt", "", k), el("dd", "", v)); });
  b.append(dl, el("p", "", "Bukti ini menyatakan data telah diterima sekolah dan bukan jaminan diterima. Simpan nomor pendaftaran untuk mengecek status."));
  return b;
}

function tampilHasil(sesi, d) {
  const w = wadahStatus();
  w.className = "hasil-status"; w.replaceChildren();
  const kartu = el("div", "kartu ppdb-ringkas");
  kartu.append(el("span", "pil" + (["perlu_perbaikan", "tidak_lulus"].includes(d.status) ? " pil-emas" : ""), LABEL_STATUS[d.status] || d.status),
    el("h2", "", d.data.nama_lengkap), el("p", "meta-kecil", `${d.nomor}, ${d.periode}`), el("p", "", KETERANGAN[d.status] || ""));
  if (d.catatan) kartu.append(el("p", "status-daftar galat", "Catatan dari sekolah: " + d.catatan));
  w.append(kartu);
  if (d.daftar_ulang) {
    const du = d.daftar_ulang, s = el("section", "bagian-teks");
    s.append(el("h2", "", "Daftar ulang"));
    if (du.selesai) s.append(el("p", "meta-kecil ok", "Daftar ulang Anda sudah dikonfirmasi oleh sekolah."));
    else {
      if (du.buka || du.tutup) s.append(el("p", "", "Jadwal: " + (du.buka ? waktuLengkap(du.buka) : "segera") + " sampai " + (du.tutup ? waktuLengkap(du.tutup) : "diumumkan kemudian") + "."));
      s.append(du.info ? teksKeDom(du.info) : el("p", "", "Informasi daftar ulang akan disampaikan oleh sekolah."));
    }
    w.append(s);
  }
  if (d.pengumuman_hasil || d.pesan_hasil || d.pengumuman) {
    const s = el("section", "bagian-teks"); s.append(el("h2", "", "Pengumuman"));
    if (d.pengumuman_hasil) s.append(teksKeDom(d.pengumuman_hasil));
    if (d.pesan_hasil) { const b = el("div", "kartu ppdb-ringkas"); b.append(el("h3", "", "Pesan untuk Anda"), el("p", "", d.pesan_hasil)); s.append(b); }
    if (d.pengumuman) s.append(teksKeDom(d.pengumuman));
    w.append(s);
  }

  const bagianData = el("section", "bagian-teks");
  bagianData.append(el("h2", "", "Data calon siswa"), rincian(d));
  w.append(bagianData);
  if (d.dapat_diubah) {
    const ubah = el("button", "tombol tombol-garis tombol-kecil", "Ubah data calon siswa"); ubah.type = "button";
    ubah.addEventListener("click", () => {
      const { form, status, kirim, isian } = bangunFormulir({ jalur: d.jalur_tersedia || [d.data.jalur], awal: d.data, teksTombol: "Simpan perubahan" });
      const batal = el("button", "tombol tombol-garis", "Batal"); batal.type = "button"; batal.addEventListener("click", () => tampilHasil(sesi, d));
      form.querySelector(".penuh:last-of-type").append(batal);
      bagianData.replaceChildren(el("h2", "", "Ubah data calon siswa"), form);
      form.addEventListener("submit", async (e) => {
        e.preventDefault(); kirim.disabled = true; status.className = "status-daftar"; status.textContent = "Menyimpan…";
        try {
          const h = await rpc("ppdb_perbarui", { p_nomor: sesi.nomor, p_kode: sesi.kode, p: isian() });
          if (h.ok) { await segarkan(sesi); return; }
          status.className = "status-daftar galat"; status.textContent = h.galat; kirim.disabled = false;
        } catch { status.className = "status-daftar galat"; status.textContent = "Tidak dapat terhubung. Coba lagi."; kirim.disabled = false; }
      });
    });
    bagianData.append(ubah);
    const unggah = el("section", "bagian-teks"), kotak = el("div");
    unggah.append(el("h2", "", "Dokumen"), el("p", "", "Unggah atau ganti dokumen (PDF, JPG, atau PNG, maksimal 2 MB). Tanda * berarti wajib. Setelah semuanya benar, klik Kirim untuk verifikasi."), kotak);
    antarmukaUnggah(kotak, sesi, d, () => segarkan(sesi));
    w.append(unggah);
  } else {
    const dok = el("section", "bagian-teks"), ul = el("ul");
    d.dokumen.forEach((j) => ul.append(el("li", "", `${j.nama}: ${j.terunggah ? "terunggah" : j.wajib ? "belum ada" : "tidak diunggah"}`)));
    dok.append(el("h2", "", "Dokumen"), ul); w.append(dok);
  }
  const aksi = el("div", "aksi");
  if (d.status !== "draft") { const cetak = el("button", "tombol tombol-hijau", "Cetak bukti pendaftaran"); cetak.type = "button"; cetak.addEventListener("click", () => window.print()); aksi.append(cetak); w.append(bukti(d)); }
  const keluar = el("button", "tombol tombol-garis", "Keluar dari halaman ini"); keluar.type = "button";
  keluar.addEventListener("click", () => { hapusSesi(); tampilMasuk(); });
  aksi.append(keluar); w.append(aksi);
}

async function halamanMulai() {
  const sesi = ambilSesi();
  if (sesi) {
    const d = await rpc("ppdb_cek", { p_nomor: sesi.nomor, p_kode: sesi.kode }).catch(() => null);
    if (d && d.ok) { tampilHasil(sesi, d); return; }
    hapusSesi();
  }
  tampilMasuk();
}
