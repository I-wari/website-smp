// Halaman pendaftaran: formulir data calon siswa, kartu akses, lalu unggah dokumen dan kirim.
const wadahDaftar = () => document.getElementById("isi-daftar");
const tautanStatus = () => { const a = el("a", "", "halaman cek status"); a.href = "/ppdb-status"; return a; };

function tampilLanjut(sesi, data, tampilKartu) {
  const w = wadahDaftar(), unggah = el("div");
  w.replaceChildren(el("h2", "", "Langkah 2: Unggah dokumen"));
  if (tampilKartu) w.append(kartuAkses(sesi.nomor, sesi.kode));
  if (!data.dapat_diubah) {
    const p = el("p", "", `Data Anda sudah dikirim. Status saat ini: ${LABEL_STATUS[data.status] || data.status}. Pantau di `);
    p.append(tautanStatus(), "."); w.append(p);
    return;
  }
  if (data.catatan) w.append(el("p", "status-daftar galat", "Catatan dari sekolah: " + data.catatan));
  w.append(el("p", "", "Unggah dokumen berikut (PDF, JPG, atau PNG, maksimal 2 MB per berkas). Tanda * berarti wajib."), unggah);
  antarmukaUnggah(unggah, sesi, data, () => {
    hapusSesi();
    const p = el("p", "", "Terima kasih. Data dan dokumen Anda sudah diterima dan akan diverifikasi oleh sekolah. Simpan nomor dan kode berikut, lalu pantau statusnya di ");
    p.append(tautanStatus(), ".");
    w.replaceChildren(el("h2", "", "Pendaftaran terkirim"), p, kartuAkses(sesi.nomor, sesi.kode));
  });
}

function tampilForm(per) {
  const w = wadahDaftar(), { form, status, kirim, isian } = bangunFormulir({ jalur: per.jalur, teksTombol: "Daftar dan lanjut unggah dokumen", denganPersetujuan: true });
  w.replaceChildren(el("h2", "", "Langkah 1: Data calon siswa"), form);
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (form.elements.website.value) return; // kolom jebakan untuk bot
    const isi = isian(); isi.periode_id = per.id; isi.persetujuan = true;
    kirim.disabled = true; status.className = "status-daftar"; status.textContent = "Mengirim…";
    try {
      const h = await rpc("ppdb_daftar", { p: isi });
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
