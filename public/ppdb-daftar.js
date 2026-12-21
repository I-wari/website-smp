// Halaman pendaftaran: formulir data calon siswa, kartu akses, lalu unggah dokumen dan kirim.
const wadahDaftar = () => document.getElementById("isi-daftar");

function medan(label, kontrol, penuh) { const l = el("label", penuh ? "penuh" : ""); l.append(label, kontrol); return l; }
function pilihan(nama, opsi) { const s = el("select"); s.name = nama; s.required = true; opsi.forEach(([v, t]) => { const o = el("option", "", t); o.value = v; s.append(o); }); return s; }
function masukan(nama, tipe, atribut = {}) { const i = el("input"); i.name = nama; i.type = tipe; Object.assign(i, atribut); return i; }
const tanggalMaks = (tahun) => { const d = new Date(); d.setFullYear(d.getFullYear() - tahun); return d.toLocaleDateString("sv-SE"); };

function tampilLanjut(sesi, data, tampilKartu) {
  const w = wadahDaftar(), unggah = el("div");
  w.replaceChildren(el("h2", "", "Langkah 2: Unggah dokumen"));
  if (tampilKartu) w.append(kartuAkses(sesi.nomor, sesi.kode));
  if (!data.dapat_diubah) {
    w.append(el("p", "", `Data Anda sudah dikirim. Status saat ini: ${LABEL_STATUS[data.status] || data.status}.`));
    return;
  }
  if (data.catatan) w.append(el("p", "status-daftar galat", "Catatan dari sekolah: " + data.catatan));
  w.append(el("p", "", "Unggah dokumen berikut (PDF, JPG, atau PNG, maksimal 2 MB per berkas). Tanda * berarti wajib."), unggah);
  antarmukaUnggah(unggah, sesi, data, () => {
    hapusSesi();
    w.replaceChildren(el("h2", "", "Pendaftaran terkirim"), el("p", "", "Terima kasih. Data dan dokumen Anda sudah diterima dan akan diverifikasi oleh sekolah. Simpan nomor dan kode berikut untuk mengecek status."), kartuAkses(sesi.nomor, sesi.kode));
  });
}

function tampilForm(per) {
  const w = wadahDaftar(), f = el("form", "form form-ppdb"), status = el("p", "status-daftar");
  status.setAttribute("role", "status");
  const jalur = pilihan("jalur", (per.jalur || []).map((j) => [j, j.charAt(0).toUpperCase() + j.slice(1)]));
  const nisn = masukan("nisn", "text", { inputMode: "numeric", maxLength: 10, pattern: "[0-9]{10}", title: "10 angka" }); nisn.required = false;
  const lahir = masukan("tanggal_lahir", "date", { required: true, min: tanggalMaks(25), max: tanggalMaks(8) });
  const alamat = el("textarea"); alamat.name = "alamat"; alamat.rows = 3; alamat.required = true; alamat.maxLength = 300;
  const setuju = masukan("persetujuan", "checkbox", { required: true }), cs = el("label", "centang penuh");
  const bendera = el("a", "", "kebijakan privasi"); bendera.href = "/privasi"; bendera.target = "_blank"; bendera.rel = "noopener";
  cs.append(setuju, " Saya orang tua atau wali calon siswa dan menyetujui ", bendera, " serta penggunaan data ini untuk proses PPDB.");
  const jebakan = el("div", "jebakan"); jebakan.setAttribute("aria-hidden", "true"); jebakan.append(medan("Jangan diisi", masukan("website", "text", { tabIndex: -1, autocomplete: "off" })));
  const kirim = el("button", "tombol tombol-hijau", "Daftar dan lanjut unggah dokumen"); kirim.type = "submit";
  f.append(
    medan("Nama lengkap calon siswa", masukan("nama_lengkap", "text", { required: true, maxLength: 120, autocomplete: "off" }), true),
    medan("NISN (kosongkan jika belum punya)", nisn), medan("Jenis kelamin", pilihan("jenis_kelamin", [["", "Pilih"], ["L", "Laki-laki"], ["P", "Perempuan"]])),
    medan("Tempat lahir", masukan("tempat_lahir", "text", { required: true, maxLength: 80 })), medan("Tanggal lahir", lahir),
    medan("Asal sekolah (SD/MI)", masukan("asal_sekolah", "text", { required: true, maxLength: 120 }), true), medan("Alamat lengkap", alamat, true),
    medan("Nama orang tua atau wali", masukan("nama_wali", "text", { required: true, maxLength: 120 })), medan("Hubungan dengan calon siswa", pilihan("hubungan_wali", [["", "Pilih"], ["ayah", "Ayah"], ["ibu", "Ibu"], ["wali", "Wali"]])),
    medan("Nomor WhatsApp orang tua atau wali", masukan("telepon_wali", "tel", { required: true, maxLength: 20, placeholder: "0857xxxxxxxx", autocomplete: "tel" })), medan("Email (opsional)", masukan("email_wali", "email", { maxLength: 254 })),
    medan("Jalur pendaftaran", jalur), cs, jebakan, el("div", "penuh"), status);
  f.lastElementChild.previousElementSibling.append(kirim);
  w.replaceChildren(el("h2", "", "Langkah 1: Data calon siswa"), f);
  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    const d = new FormData(f);
    if (d.get("website")) return; // kolom jebakan untuk bot
    const isian = {};
    ["nama_lengkap", "nisn", "jenis_kelamin", "tempat_lahir", "tanggal_lahir", "asal_sekolah", "alamat", "nama_wali", "hubungan_wali", "email_wali", "jalur"].forEach((k) => { isian[k] = String(d.get(k) || "").trim(); });
    isian.telepon_wali = normalisasiHp(d.get("telepon_wali")); isian.periode_id = per.id; isian.persetujuan = true;
    kirim.disabled = true; status.className = "status-daftar"; status.textContent = "Mengirim…";
    try {
      const h = await rpc("ppdb_daftar", { p: isian });
      if (!h.ok) { status.className = "status-daftar galat"; status.textContent = h.galat; kirim.disabled = false; return; }
      const sesi = { nomor: h.nomor, kode: h.kode };
      simpanSesi(sesi);
      const data = await rpc("ppdb_cek", { p_nomor: sesi.nomor, p_kode: sesi.kode });
      if (!data.ok) throw new Error(data.galat);
      tampilLanjut(sesi, data, true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (galat) { status.className = "status-daftar galat"; status.textContent = "Pendaftaran belum dapat diproses: " + galat.message; kirim.disabled = false; }
  });
}

async function halamanMulai() {
  const w = wadahDaftar(), sesi = ambilSesi();
  try {
    if (sesi) {
      const data = await rpc("ppdb_cek", { p_nomor: sesi.nomor, p_kode: sesi.kode }).catch(() => null);
      if (data && data.ok) { tampilLanjut(sesi, data, false); return; }
      hapusSesi();
    }
    const [per] = await ambilTabel("ppdb_periode?select=id,nama,jalur,buka,tutup,status&status=eq.aktif&order=buka.desc&limit=1");
    const sekarang = Date.now();
    if (!per || sekarang < new Date(per.buka).getTime() || sekarang > new Date(per.tutup).getTime()) {
      const a = el("a", "", "Lihat informasi PPDB"); a.href = "/ppdb";
      const p = el("p", "", per && sekarang < new Date(per.buka).getTime() ? `Pendaftaran akan dibuka pada ${waktuLengkap(per.buka)}. ` : "Pendaftaran belum dibuka atau sudah ditutup. ");
      p.append(a, "."); w.replaceChildren(p); return;
    }
    w.replaceChildren(el("p", "", per.nama)); tampilForm(per);
  } catch { w.replaceChildren(el("p", "", "Formulir belum dapat dimuat. Coba lagi nanti.")); }
}
