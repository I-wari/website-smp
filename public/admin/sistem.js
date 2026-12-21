// Sistem (bagian 4E): pesan masuk, log aktivitas, dan akun petugas.
// Memakai db, $, MODUL, buat, tulis, lokal, pesanGalat, dan tampilan umum dari crud.js.
const NAMA_TABEL = { berita: "Berita", kategori_berita: "Kategori berita", pengumuman: "Pengumuman", agenda: "Agenda", galeri: "Galeri (album)", galeri_media: "Galeri (foto/video)", konten_halaman: "Teks halaman", guru: "Guru", fasilitas: "Sarana", ekstrakurikuler: "Ekstrakurikuler", prestasi: "Prestasi", dokumen_publik: "Dokumen", pengaturan_situs: "Pengaturan situs", pesan_kontak: "Pesan masuk", peran_pengguna: "Akun petugas" };
const NAMA_AKSI = { INSERT: "Tambah", UPDATE: "Ubah", DELETE: "Hapus" };

function bangunTabel(kepala, baris) {
  const tabel = buat("table", "tabel"), th = buat("tr");
  kepala.forEach((k) => th.append(buat("th", "", k)));
  tabel.append(th); baris.forEach((r) => tabel.append(r));
  const gulir = buat("div", "gulir"); gulir.append(tabel);
  return gulir;
}
function sel(...isi) { const td = buat("td"); isi.forEach((x) => td.append(x)); return td; }
function tombolKecil(teks, kelas, aksi) { const b = buat("button", "tombol tombol-kecil " + kelas, teks); b.type = "button"; b.addEventListener("click", aksi); return b; }

// ---------- Pesan masuk ----------
function perbaruiBadge(n) {
  const b = document.querySelector('[data-crud="pesan"]');
  if (!b) return;
  let s = b.querySelector(".lencana-baru");
  if (!n) { if (s) s.remove(); return; }
  if (!s) { s = buat("span", "lencana-baru"); s.style.cssText = "background:#C9A24D;color:#0C4635;border-radius:999px;padding:0 .5rem;font-size:.75rem;font-weight:700"; b.append(s); }
  s.textContent = n;
}
async function hitungBaru() {
  const { count } = await db.from("pesan_kontak").select("id", { count: "exact", head: true }).eq("dibaca", false);
  perbaruiBadge(count || 0);
}
db.auth.onAuthStateChange((peristiwa) => { if (peristiwa === "SIGNED_IN" || peristiwa === "INITIAL_SESSION") setTimeout(hitungBaru, 400); });

async function tampilPesan(pesan = "") {
  const wadah = $("crud-isi");
  wadah.replaceChildren(buat("h1", "", "Pesan masuk"), buat("p", "status", pesan));
  const { data, error } = await db.from("pesan_kontak").select("id,nama,email,pesan,dibaca,dibuat_pada").order("dibuat_pada", { ascending: false }).limit(200);
  if (error) { wadah.append(buat("p", "status", "Pesan belum dapat dimuat: " + pesanGalat(error))); return; }
  perbaruiBadge(data.filter((m) => !m.dibaca).length);
  if (!data.length) { wadah.append(buat("p", "", "Belum ada pesan masuk.")); return; }
  wadah.append(bangunTabel(["Tanggal", "Pengirim", "Pesan", "Status", "Aksi"], data.map((m) => {
    const tr = buat("tr"), pengirim = buat("div");
    pengirim.append(buat("strong", "", m.nama), buat("br"), buat("small", "", m.email));
    tr.append(sel(buat("span", "", lokal(m.dibuat_pada))), sel(pengirim), sel(buat("span", "", m.pesan.length > 90 ? m.pesan.slice(0, 90) + "…" : m.pesan)),
      sel(buat("span", "lencana " + (m.dibaca ? "terbit" : "draft"), m.dibaca ? "Dibaca" : "Baru")));
    const aksi = sel(tombolKecil("Buka", "tombol-garis", () => bukaPesan(m)), tombolKecil("Hapus", "tombol-bahaya", () => hapusPesan(m)));
    aksi.className = "aksi"; tr.append(aksi);
    return tr;
  })));
}

async function bukaPesan(m) {
  const wadah = $("crud-isi"), kartu = buat("div", "form-admin"), isi = buat("p", "penuh", m.pesan), status = buat("p", "status penuh");
  isi.style.whiteSpace = "pre-wrap"; isi.style.margin = "0";
  if (!m.dibaca) { await db.from("pesan_kontak").update({ dibaca: true }).eq("id", m.id); m.dibaca = true; hitungBaru(); }
  const balas = buat("a", "tombol", "Balas lewat email");
  balas.href = `mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent("Balasan pesan Anda kepada sekolah")}`;
  balas.style.textDecoration = "none"; balas.style.display = "inline-block";
  const baris = buat("div", "penuh baris-tombol");
  baris.append(balas,
    tombolKecil("Tandai belum dibaca", "tombol-garis", async () => {
      const { error } = await db.from("pesan_kontak").update({ dibaca: false }).eq("id", m.id);
      if (error) tulis(status, "Gagal: " + pesanGalat(error)); else { hitungBaru(); tampilPesan("Ditandai belum dibaca."); }
    }),
    tombolKecil("Hapus pesan", "tombol-bahaya", () => hapusPesan(m)),
    tombolKecil("Kembali", "tombol-garis", () => tampilPesan()));
  kartu.append(buat("p", "penuh", `Dari: ${m.nama} <${m.email}> pada ${lokal(m.dibuat_pada)}`), isi, baris, status);
  wadah.replaceChildren(buat("h1", "", "Pesan dari " + m.nama), kartu);
}

async function hapusPesan(m) {
  if (!confirm(`Hapus pesan dari ${m.nama}? Tindakan ini tidak bisa dibatalkan.`)) return;
  const { error } = await db.from("pesan_kontak").delete().eq("id", m.id);
  hitungBaru();
  await tampilPesan(error ? "Gagal menghapus: " + pesanGalat(error) : "Pesan terhapus.");
}

// ---------- Log aktivitas ----------
async function tampilLog() {
  const wadah = $("crud-isi");
  wadah.replaceChildren(buat("h1", "", "Log aktivitas"), buat("p", "", "150 perubahan terakhir yang dilakukan lewat dashboard."));
  const [{ data: log, error }, { data: petugas }] = await Promise.all([
    db.from("log_aktivitas").select("*").order("dibuat_pada", { ascending: false }).limit(150), db.rpc("daftar_petugas")]);
  if (error) { wadah.append(buat("p", "status", "Log belum dapat dimuat: " + pesanGalat(error))); return; }
  if (!log.length) { wadah.append(buat("p", "", "Belum ada aktivitas tercatat.")); return; }
  const surel = new Map((petugas || []).map((p) => [p.user_id, p.email]));
  wadah.append(bangunTabel(["Waktu", "Pengguna", "Aksi", "Bagian", "ID data"], log.map((l) => {
    const tr = buat("tr");
    tr.append(sel(buat("span", "", lokal(l.dibuat_pada))), sel(buat("span", "", surel.get(l.user_id) || (l.user_id ? l.user_id.slice(0, 8) + "…" : "Sistem/SQL"))),
      sel(buat("span", "", NAMA_AKSI[l.aksi] || l.aksi)), sel(buat("span", "", NAMA_TABEL[l.tabel] || l.tabel)), sel(buat("span", "", String(l.baris_id || "").slice(0, 8))));
    return tr;
  })));
}

// ---------- Akun petugas ----------
async function tampilAkun(pesan = "") {
  const wadah = $("crud-isi"), status = buat("p", "status", pesan);
  wadah.replaceChildren(buat("h1", "", "Akun petugas"));
  const info = buat("p", "", "Akun baru dibuat dulu di Supabase (Authentication, Users, Add user). Setelah itu masukkan emailnya di sini untuk memberinya hak admin.");
  const form = buat("div", "tambah-media"), email = buat("input"), tombol = buat("button", "tombol", "Jadikan admin");
  form.style.cssText = "display:grid;gap:.6rem;padding:1rem 1.2rem;margin-bottom:1rem;border-radius:12px;background:#fff;box-shadow:0 4px 18px rgba(15,70,53,.09)";
  email.type = "email"; email.placeholder = "email-petugas@contoh.id"; email.maxLength = 254; email.setAttribute("aria-label", "Email petugas"); tombol.type = "button";
  form.append(buat("h2", "", "Tambah admin"), email, tombol);
  tombol.addEventListener("click", async () => {
    if (!email.value.trim()) { tulis(status, "Isi email petugas terlebih dahulu."); return; }
    tombol.disabled = true;
    const { error } = await db.rpc("tetapkan_peran", { p_email: email.value.trim(), p_peran: "admin" });
    tombol.disabled = false;
    if (error) tulis(status, pesanGalat(error)); else tampilAkun("Hak admin diberikan.");
  });
  wadah.append(info, form, status);
  const { data: sesi } = await db.auth.getSession();
  const saya = sesi.session && sesi.session.user.id;
  const { data, error } = await db.rpc("daftar_petugas");
  if (error) { wadah.append(buat("p", "status", "Daftar belum dapat dimuat: " + pesanGalat(error))); return; }
  wadah.append(bangunTabel(["Email", "Peran", "Aksi"], (data || []).map((p) => {
    const tr = buat("tr");
    tr.append(sel(buat("span", "", p.email + (p.user_id === saya ? " (Anda)" : ""))), sel(buat("span", "lencana terbit", p.peran)));
    const aksi = sel(); aksi.className = "aksi";
    if (p.user_id !== saya) aksi.append(tombolKecil("Cabut hak", "tombol-bahaya", async () => {
      if (!confirm(`Cabut hak ${p.peran} dari ${p.email}?`)) return;
      const { error: galat } = await db.rpc("cabut_peran", { p_user: p.user_id, p_peran: p.peran });
      tampilAkun(galat ? pesanGalat(galat) : "Hak dicabut.");
    }));
    tr.append(aksi);
    return tr;
  })));
}

Object.assign(MODUL, {
  pesan: { judul: "Pesan masuk", tampil: () => tampilPesan() },
  log: { judul: "Log aktivitas", tampil: () => tampilLog() },
  akun: { judul: "Akun petugas", tampil: () => tampilAkun() },
});
