// Pengelola isi halaman (bagian 4D): teks Profil/Akademik/Kesiswaan, guru, sarana, ekstrakurikuler, prestasi, dokumen.
// Memakai MODUL, wajibJudul, dan mesin formulir dari crud.js.
const OPSI_HALAMAN = [["profil", "Profil"], ["akademik", "Akademik"], ["kesiswaan", "Kesiswaan"]];
const OPSI_TINGKAT = [["", "(tidak dicantumkan)"], ["sekolah", "Sekolah"], ["kecamatan", "Kecamatan"], ["kabupaten", "Kabupaten/Kota"], ["provinsi", "Provinsi"], ["nasional", "Nasional"], ["internasional", "Internasional"]];
const bidangStatus = { n: "status", l: "Status", t: "status", s: 1 };
const bidangUrutan = { n: "urutan", l: "Urutan tampil (angka kecil lebih dulu)", t: "angka", nol: true, s: 1 };

Object.assign(MODUL, {
  konten: {
    judul: "Teks halaman", tabel: "konten_halaman", urut: ["halaman", true, "urutan"],
    kolom: [["halaman", "Halaman"], ["judul", "Bagian"], ["urutan", "Urutan"], ["status", "Status"]],
    bidang: [
      { n: "halaman", l: "Tampil di halaman", t: "status", opsi: OPSI_HALAMAN, s: 1 },
      wajibJudul,
      { n: "kunci", l: "Kode bagian (kosongkan agar otomatis dari judul)", t: "slug", dari: "judul", maks: 60 },
      { n: "isi", l: "Isi. Baris kosong = paragraf baru. Awali baris dengan tanda - dan spasi untuk membuat butir daftar.", t: "area", baris: 10, wajib: true },
      bidangUrutan, bidangStatus,
    ],
  },
  guru: {
    judul: "Guru dan tenaga kependidikan", tabel: "guru", urut: ["urutan", true, "nama"], folder: "guru",
    kolom: [["nama", "Nama"], ["jabatan", "Jabatan"], ["mata_pelajaran", "Mata pelajaran"], ["status", "Status"]],
    bidang: [
      { n: "nama", l: "Nama lengkap (dengan gelar)", t: "teks", wajib: true, maks: 120 },
      { n: "jabatan", l: "Jabatan (misalnya Kepala Sekolah, Guru, Tata Usaha)", t: "teks", maks: 100, s: 1 },
      { n: "mata_pelajaran", l: "Mata pelajaran", t: "teks", maks: 100, s: 1 },
      { n: "kelompok", l: "Kelompok", t: "status", opsi: [["guru", "Guru"], ["pimpinan", "Pimpinan"], ["tendik", "Tenaga kependidikan"]], s: 1 },
      { n: "foto", l: "Foto (opsional, pakai pas foto resmi dengan izin)", t: "foto" },
      bidangUrutan, bidangStatus,
    ],
  },
  fasilitas: {
    judul: "Sarana dan prasarana", tabel: "fasilitas", urut: ["urutan", true, "nama"], folder: "fasilitas",
    kolom: [["nama", "Nama"], ["urutan", "Urutan"], ["status", "Status"]],
    bidang: [{ n: "nama", l: "Nama sarana", t: "teks", wajib: true, maks: 120 }, { n: "deskripsi", l: "Deskripsi", t: "area", baris: 4 }, { n: "foto", l: "Foto", t: "foto" }, bidangUrutan, bidangStatus],
  },
  ekskul: {
    judul: "Ekstrakurikuler", tabel: "ekstrakurikuler", urut: ["urutan", true, "nama"],
    kolom: [["nama", "Nama"], ["pembina", "Pembina"], ["jadwal", "Jadwal"], ["status", "Status"]],
    bidang: [{ n: "nama", l: "Nama kegiatan", t: "teks", wajib: true, maks: 100 }, { n: "deskripsi", l: "Deskripsi", t: "area", baris: 4 },
      { n: "pembina", l: "Pembina", t: "teks", maks: 100, s: 1 }, { n: "jadwal", l: "Jadwal (misalnya Jumat, 14.00)", t: "teks", maks: 100, s: 1 }, bidangUrutan, bidangStatus],
  },
  prestasi: {
    judul: "Prestasi", tabel: "prestasi", urut: ["tahun", false, "id"],
    kolom: [["judul", "Prestasi"], ["kategori", "Kategori"], ["tahun", "Tahun"], ["status", "Status"]],
    bidang: [
      { n: "judul", l: "Nama prestasi (tanpa nama siswa, demi perlindungan data anak)", t: "teks", wajib: true, maks: 200 },
      { n: "kategori", l: "Kategori", t: "status", opsi: [["akademik", "Akademik"], ["nonakademik", "Nonakademik"]], s: 1 },
      { n: "tingkat", l: "Tingkat", t: "status", opsi: OPSI_TINGKAT, s: 1 },
      { n: "tahun", l: "Tahun", t: "angka", s: 1 },
      { n: "keterangan", l: "Keterangan", t: "area", baris: 3 },
      bidangStatus,
    ],
    periksa: (v) => (v.tahun !== null && (v.tahun < 1990 || v.tahun > 2100) ? "Tahun harus antara 1990 dan 2100." : ""),
  },
  dokumen: {
    judul: "Dokumen akademik", tabel: "dokumen_publik", urut: ["tahun", false, "id"],
    kolom: [["judul", "Dokumen"], ["kategori", "Kategori"], ["tahun", "Tahun"], ["status", "Status"]],
    bidang: [
      { n: "judul", l: "Nama dokumen (misalnya Kalender Pendidikan 2026/2027)", t: "teks", wajib: true, maks: 200 },
      { n: "url", l: "Tautan dokumen (Google Drive atau situs lain, harus diawali https://)", t: "teks", wajib: true, maks: 500 },
      { n: "kategori", l: "Kategori (yang berkategori Akademik tampil di halaman Akademik)", t: "status", opsi: [["akademik", "Akademik"], ["kesiswaan", "Kesiswaan"], ["umum", "Umum"]], s: 1 },
      { n: "tahun", l: "Tahun", t: "angka", s: 1 },
      bidangStatus,
    ],
    periksa: (v) => (!/^https?:\/\/\S+$/i.test(v.url || "") ? "Tautan dokumen harus diawali http:// atau https://." : v.tahun !== null && (v.tahun < 1990 || v.tahun > 2100) ? "Tahun harus antara 1990 dan 2100." : ""),
  },
});
