// Formulir data calon siswa, dipakai oleh pendaftaran (ppdb-daftar.js) dan perbaikan data (ppdb-status.js).
function medan(label, kontrol, penuh) { const l = el("label", penuh ? "penuh" : ""); l.append(label, kontrol); return l; }
function pilihan(nama, opsi) { const s = el("select"); s.name = nama; s.required = true; opsi.forEach(([v, t]) => { const o = el("option", "", t); o.value = v; s.append(o); }); return s; }
function masukan(nama, tipe, atribut = {}) { const i = el("input"); i.name = nama; i.type = tipe; Object.assign(i, atribut); return i; }
const tanggalMaks = (tahun) => { const d = new Date(); d.setFullYear(d.getFullYear() - tahun); return d.toLocaleDateString("sv-SE"); };
const KOLOM_ISIAN = ["nama_lengkap", "nisn", "jenis_kelamin", "tempat_lahir", "tanggal_lahir", "asal_sekolah", "alamat", "nama_wali", "hubungan_wali", "email_wali", "jalur"];

// Mengembalikan { form, status, kirim, isian() }. awal = nilai awal (untuk perbaikan).
// denganPersetujuan = tampilkan kotak persetujuan privasi dan kolom jebakan bot (khusus pendaftaran baru).
function bangunFormulir({ jalur, awal = {}, teksTombol, denganPersetujuan = false }) {
  const f = el("form", "form form-ppdb"), status = el("p", "status-daftar");
  status.setAttribute("role", "status");
  const isi = (kontrol, nama) => { if (awal[nama] != null) kontrol.value = awal[nama]; return kontrol; };
  const nisn = isi(masukan("nisn", "text", { inputMode: "numeric", maxLength: 10, pattern: "[0-9]{10}", title: "10 angka" }), "nisn"); nisn.required = false;
  const alamat = el("textarea"); alamat.name = "alamat"; alamat.rows = 3; alamat.required = true; alamat.maxLength = 300; isi(alamat, "alamat");
  const kirim = el("button", "tombol tombol-hijau", teksTombol); kirim.type = "submit";
  const aksi = el("div", "penuh"); aksi.append(kirim);
  f.append(
    medan("Nama lengkap calon siswa", isi(masukan("nama_lengkap", "text", { required: true, maxLength: 120, autocomplete: "off" }), "nama_lengkap"), true),
    medan("NISN (kosongkan jika belum punya)", nisn),
    medan("Jenis kelamin", isi(pilihan("jenis_kelamin", [["", "Pilih"], ["L", "Laki-laki"], ["P", "Perempuan"]]), "jenis_kelamin")),
    medan("Tempat lahir", isi(masukan("tempat_lahir", "text", { required: true, maxLength: 80 }), "tempat_lahir")),
    medan("Tanggal lahir", isi(masukan("tanggal_lahir", "date", { required: true, min: tanggalMaks(25), max: tanggalMaks(8) }), "tanggal_lahir")),
    medan("Asal sekolah (SD/MI)", isi(masukan("asal_sekolah", "text", { required: true, maxLength: 120 }), "asal_sekolah"), true),
    medan("Alamat lengkap", alamat, true),
    medan("Nama orang tua atau wali", isi(masukan("nama_wali", "text", { required: true, maxLength: 120 }), "nama_wali")),
    medan("Hubungan dengan calon siswa", isi(pilihan("hubungan_wali", [["", "Pilih"], ["ayah", "Ayah"], ["ibu", "Ibu"], ["wali", "Wali"]]), "hubungan_wali")),
    medan("Nomor WhatsApp orang tua atau wali", isi(masukan("telepon_wali", "tel", { required: true, maxLength: 20, placeholder: "0857xxxxxxxx", autocomplete: "tel" }), "telepon_wali")),
    medan("Email (opsional)", isi(masukan("email_wali", "email", { maxLength: 254 }), "email_wali")),
    medan("Jalur pendaftaran", isi(pilihan("jalur", (jalur || []).map((j) => [j, j.charAt(0).toUpperCase() + j.slice(1)])), "jalur")));
  if (denganPersetujuan) {
    const setuju = masukan("persetujuan", "checkbox", { required: true }), cs = el("label", "centang penuh"), tautan = el("a", "", "kebijakan privasi");
    tautan.href = "/privasi"; tautan.target = "_blank"; tautan.rel = "noopener";
    cs.append(setuju, " Saya orang tua atau wali calon siswa dan menyetujui ", tautan, " serta penggunaan data ini untuk proses PPDB.");
    const jebakan = el("div", "jebakan"); jebakan.setAttribute("aria-hidden", "true");
    jebakan.append(medan("Jangan diisi", masukan("website", "text", { tabIndex: -1, autocomplete: "off" })));
    f.append(cs, jebakan);
  }
  f.append(aksi, status);
  const isian = () => {
    const d = new FormData(f), o = {};
    KOLOM_ISIAN.forEach((k) => { o[k] = String(d.get(k) || "").trim(); });
    o.telepon_wali = normalisasiHp(d.get("telepon_wali"));
    return o;
  };
  return { form: f, status, kirim, isian };
}
