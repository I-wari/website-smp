// PPDB: pembantu bersama (panggilan fungsi database, tampilan teks, kartu akses, dan unggah dokumen).
const SESI_KUNCI = "ppdb_sesi";
const LABEL_STATUS = { draft: "Belum dikirim", menunggu_verifikasi: "Menunggu verifikasi", perlu_perbaikan: "Perlu perbaikan", terverifikasi: "Terverifikasi", lulus_seleksi: "Lulus seleksi", tidak_lulus: "Tidak lulus", daftar_ulang_selesai: "Daftar ulang selesai" };

async function rpc(nama, args) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${nama}`, { method: "POST", headers: { apikey: SUPABASE_PUBLISHABLE_KEY, "Content-Type": "application/json" }, body: JSON.stringify(args) });
  if (!r.ok) throw new Error("Server menjawab status " + r.status);
  return r.json();
}
const rapikanKode = (k) => (k || "").replace(/[^A-Za-z0-9]/g, "").toUpperCase();
const tampilKode = (k) => { const x = rapikanKode(k); return x.length === 10 ? x.slice(0, 5) + "-" + x.slice(5) : x; };
const waktuLengkap = (iso) => new Date(iso).toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short" });
function normalisasiHp(v) { let d = (v || "").replace(/\D/g, ""); if (d.startsWith("0")) d = "62" + d.slice(1); else if (d.startsWith("8")) d = "62" + d; return d; }
function simpanSesi(s) { sessionStorage.setItem(SESI_KUNCI, JSON.stringify({ nomor: s.nomor, kode: s.kode })); }
function ambilSesi() { try { return JSON.parse(sessionStorage.getItem(SESI_KUNCI)); } catch { return null; } }
function hapusSesi() { sessionStorage.removeItem(SESI_KUNCI); }

// Baris kosong = paragraf baru; baris berawalan "- " = butir daftar.
function teksKeDom(teks) {
  const hasil = document.createDocumentFragment();
  (teks || "").split(/\n{2,}/).forEach((blok) => {
    const baris = blok.split("\n").map((b) => b.trim()).filter(Boolean);
    if (!baris.length) return;
    if (baris.every((b) => b.startsWith("- "))) { const ul = el("ul"); baris.forEach((b) => ul.append(el("li", "", b.slice(2)))); hasil.append(ul); }
    else hasil.append(el("p", "", baris.join(" ")));
  });
  return hasil;
}

function kartuAkses(nomor, kode) {
  const k = el("div", "kartu-akses"), daftar = el("dl");
  daftar.append(el("dt", "", "Nomor pendaftaran"), el("dd", "", nomor), el("dt", "", "Kode rahasia"), el("dd", "kode", tampilKode(kode)));
  const salin = el("button", "tombol tombol-garis tombol-kecil", "Salin kode"), cetak = el("button", "tombol tombol-garis tombol-kecil", "Cetak kartu ini");
  salin.type = cetak.type = "button";
  salin.addEventListener("click", async () => { try { await navigator.clipboard.writeText(tampilKode(kode)); salin.textContent = "Tersalin"; } catch { salin.textContent = "Salin manual"; } });
  cetak.addEventListener("click", () => window.print());
  const aksi = el("div", "aksi-kartu"); aksi.append(salin, cetak);
  k.append(el("h2", "", "Simpan nomor dan kode ini"), el("p", "", "Keduanya dibutuhkan untuk mengecek status dan melanjutkan pendaftaran. Kode tidak dapat dilihat ulang, jadi catat atau cetak sekarang."), daftar, aksi);
  return k;
}

// Foto dikecilkan (maks. 1600 px) dan diubah ke JPEG agar muat dalam batas 2 MB.
async function perkecilGambar(file) {
  const gambar = await createImageBitmap(file, { imageOrientation: "from-image" });
  const skala = Math.min(1, 1600 / Math.max(gambar.width, gambar.height));
  const kanvas = document.createElement("canvas");
  kanvas.width = Math.round(gambar.width * skala); kanvas.height = Math.round(gambar.height * skala);
  const g = kanvas.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, kanvas.width, kanvas.height); g.drawImage(gambar, 0, 0, kanvas.width, kanvas.height);
  return new Promise((r) => kanvas.toBlob(r, "image/jpeg", 0.85));
}

async function unggahSatu(sesi, token, jenis, file) {
  let blob = file, tipe = file.type, ext;
  if (tipe === "application/pdf") ext = "pdf";
  else if (tipe === "image/jpeg" || tipe === "image/png") { blob = await perkecilGambar(file); tipe = "image/jpeg"; ext = "jpg"; }
  else throw new Error("Format berkas harus PDF, JPG, atau PNG.");
  if (!blob || blob.size > 2097152) throw new Error("Ukuran berkas melebihi 2 MB. Perkecil berkas atau pilih berkas lain.");
  const path = `${token}/${jenis}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}.${ext}`;
  const r = await fetch(`${SUPABASE_URL}/storage/v1/object/ppdb-berkas/${path}`, { method: "POST", headers: { apikey: SUPABASE_PUBLISHABLE_KEY, "Content-Type": tipe }, body: blob });
  if (!r.ok) throw new Error("Unggah gagal (kode " + r.status + "). Coba lagi.");
  const h = await rpc("ppdb_catat_dokumen", { p_nomor: sesi.nomor, p_kode: sesi.kode, p_jenis: jenis, p_path: path, p_nama: file.name.slice(0, 150), p_ukuran: blob.size, p_tipe: tipe });
  if (!h.ok) throw new Error(h.galat);
  return file.name;
}

// Daftar dokumen + tombol kirim. data = hasil ppdb_cek (berisi token dan daftar dokumen).
function antarmukaUnggah(wadah, sesi, data, setelahKirim) {
  const daftar = el("div", "daftar-unggah"), status = el("p", "status-daftar"), kirim = el("button", "tombol tombol-hijau", "Kirim untuk verifikasi");
  status.setAttribute("role", "status"); kirim.type = "button";
  const segarkan = () => { kirim.disabled = !data.dokumen.every((d) => !d.wajib || d.terunggah); };
  data.dokumen.forEach((d) => {
    const baris = el("div", "baris-unggah"), info = el("div"), ket = el("span", "meta-kecil", d.terunggah ? "Terunggah: " + d.nama_berkas : d.wajib ? "Wajib, belum diunggah" : "Opsional");
    const input = el("input"); input.type = "file"; input.accept = ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"; input.setAttribute("aria-label", "Pilih berkas " + d.nama);
    if (d.terunggah) ket.className = "meta-kecil ok";
    input.addEventListener("change", async () => {
      if (!input.files[0]) return;
      ket.className = "meta-kecil"; ket.textContent = "Mengunggah…";
      try { d.nama_berkas = await unggahSatu(sesi, data.token, d.kode, input.files[0]); d.terunggah = true; ket.textContent = "Terunggah: " + d.nama_berkas; ket.className = "meta-kecil ok"; }
      catch (e) { ket.textContent = e.message; ket.className = "meta-kecil galat"; }
      input.value = ""; segarkan();
    });
    info.append(el("strong", "", d.nama + (d.wajib ? " *" : "")), el("br"), ket);
    baris.append(info, input); daftar.append(baris);
  });
  kirim.addEventListener("click", async () => {
    kirim.disabled = true; status.textContent = "Mengirim…";
    try {
      const h = await rpc("ppdb_kirim", { p_nomor: sesi.nomor, p_kode: sesi.kode });
      if (h.ok) { setelahKirim(); return; }
      status.textContent = h.galat; segarkan();
    } catch { status.textContent = "Tidak dapat terhubung. Periksa koneksi internet Anda."; segarkan(); }
  });
  wadah.replaceChildren(daftar, kirim, status);
  segarkan();
}
