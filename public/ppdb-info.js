// Halaman informasi PPDB: periode, persyaratan, alur, dan dokumen yang perlu disiapkan.
async function halamanMulai() {
  const kotak = document.getElementById("isi-info");
  try {
    const [per] = await ambilTabel("ppdb_periode?select=*&order=buka.desc&limit=1");
    const jenis = await ambilTabel("ppdb_jenis_dokumen?select=nama,wajib&order=urutan,id");
    kotak.replaceChildren();
    if (!per) { kotak.append(el("p", "", "Informasi penerimaan peserta didik baru belum tersedia. Silakan kembali lagi nanti.")); return; }
    const sekarang = Date.now(), buka = new Date(per.buka).getTime(), tutup = new Date(per.tutup).getTime();
    const dibuka = per.status === "aktif" && sekarang >= buka && sekarang <= tutup;
    const label = dibuka ? "Pendaftaran dibuka" : sekarang < buka && per.status === "aktif" ? "Belum dibuka" : "Pendaftaran ditutup";

    const kartu = el("div", "kartu ppdb-ringkas");
    kartu.append(el("span", "pil" + (dibuka ? "" : " pil-emas"), label), el("h2", "", per.nama));
    const info = el("dl", "info-ppdb");
    [["Tahun ajaran", per.tahun_ajaran], ["Jadwal", waktuLengkap(per.buka) + " sampai " + waktuLengkap(per.tutup)], ["Jalur", (per.jalur || []).join(", ")], ["Kuota", per.kuota ? per.kuota + " siswa" : ""]]
      .forEach(([k, v]) => { if (v) info.append(el("dt", "", k), el("dd", "", v)); });
    kartu.append(info);
    const aksi = el("div", "aksi");
    if (dibuka) { const a = el("a", "tombol tombol-hijau", "Mulai pendaftaran"); a.href = "/ppdb-daftar"; aksi.append(a); }
    const cek = el("a", "tombol tombol-garis", "Cek status pendaftaran"); cek.href = "/ppdb-status"; aksi.append(cek); kartu.append(aksi);
    kotak.append(kartu);

    const bagian = (judul, isi) => { const s = el("section", "bagian-teks"); s.append(el("h2", "", judul)); s.append(isi); kotak.append(s); };
    if (per.hasil_dipublikasikan && per.pengumuman_teks) bagian("Pengumuman", teksKeDom(per.pengumuman_teks));
    if (per.syarat) bagian("Persyaratan", teksKeDom(per.syarat));
    if (per.alur) bagian("Alur pendaftaran", teksKeDom(per.alur));
    if (jenis.length) { const ul = el("ul"); jenis.forEach((j) => ul.append(el("li", "", j.nama + (j.wajib ? " (wajib)" : "")))); bagian("Dokumen yang perlu disiapkan", ul); }
    const catatan = el("p", "meta-kecil"); catatan.append("Data calon siswa dilindungi dan hanya dipakai untuk proses penerimaan. Baca ");
    const a = el("a", "", "kebijakan privasi"); a.href = "/privasi"; catatan.append(a, ".");
    kotak.append(catatan);
  } catch { kotak.replaceChildren(el("p", "", "Informasi PPDB belum dapat dimuat. Coba lagi nanti.")); }
}
