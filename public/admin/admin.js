// Dashboard admin (bagian 4A): login, pemeriksaan peran admin, dan pengaturan situs.
// Dua nilai ini AMAN berada di browser. JANGAN pernah menaruh secret key atau service_role di sini.
const SUPABASE_URL = "https://ovlenkaeyoeyuuohyvjw.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_HcO__EvYwa2o7Mk459PZGQ_aXBmV2-u";
const db = supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const $ = (id) => document.getElementById(id);
const KOLOM = ["nama_sekolah", "tagline", "alamat", "telepon", "email", "whatsapp", "lintang", "bujur", "tautan_ppdb"];

function tampilLogin(pesan = "") {
  $("layar-dashboard").hidden = true;
  $("layar-login").hidden = false;
  $("status-login").textContent = pesan;
}

// Hak admin diperiksa di database (RLS), bukan hanya di tampilan ini.
async function punyaPeranAdmin() {
  const { data, error } = await db.from("peran_pengguna").select("peran").eq("peran", "admin").limit(1);
  return !error && Array.isArray(data) && data.length > 0;
}

async function masuk(session) {
  if (!(await punyaPeranAdmin())) {
    await db.auth.signOut();
    tampilLogin("Akun ini tidak memiliki hak akses admin.");
    return;
  }
  $("layar-login").hidden = true;
  $("layar-dashboard").hidden = false;
  $("email-pengguna").textContent = session.user.email;
  await muatPengaturan();
}

function bukaPanel(nama) {
  document.querySelectorAll(".panel").forEach((p) => { p.hidden = p.id !== "panel-" + nama; });
  document.querySelectorAll("[data-panel]").forEach((b) => b.setAttribute("aria-current", String(b.dataset.panel === nama)));
}

async function muatPengaturan() {
  const f = $("form-pengaturan"), status = $("status-pengaturan");
  const { data, error } = await db.from("pengaturan_situs").select("*").eq("id", 1).single();
  if (error) { status.textContent = "Data belum dapat dimuat."; return; }
  KOLOM.forEach((k) => { f.elements[k].value = data[k] ?? ""; });
}

function periksa(v) {
  if (!v.nama_sekolah) return "Nama sekolah wajib diisi.";
  if (v.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email)) return "Format email sekolah belum benar.";
  if (v.whatsapp && !/^\d{8,15}$/.test(v.whatsapp)) return "WhatsApp: hanya angka dengan kode negara, 8 sampai 15 digit (contoh 6285xxxxxxxxx).";
  if (v.tautan_ppdb && !/^https?:\/\/\S+$/i.test(v.tautan_ppdb)) return "Tautan PPDB harus diawali http:// atau https://.";
  if (v.lintang !== null && !(Number.isFinite(Number(v.lintang)) && Math.abs(Number(v.lintang)) <= 90)) return "Lintang harus berupa angka antara -90 dan 90.";
  if (v.bujur !== null && !(Number.isFinite(Number(v.bujur)) && Math.abs(Number(v.bujur)) <= 180)) return "Bujur harus berupa angka antara -180 dan 180.";
  return "";
}

$("form-pengaturan").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target, status = $("status-pengaturan"), tombol = f.querySelector("button[type=submit]"), v = {};
  KOLOM.forEach((k) => { const t = f.elements[k].value.trim(); v[k] = t === "" ? null : t; });
  const salah = periksa(v);
  if (salah) { status.textContent = salah; return; }
  ["lintang", "bujur"].forEach((k) => { if (v[k] !== null) v[k] = Number(v[k]); });
  tombol.disabled = true; status.textContent = "Menyimpan…";
  const { data, error } = await db.from("pengaturan_situs").update(v).eq("id", 1).select();
  tombol.disabled = false;
  if (error) status.textContent = "Gagal menyimpan: " + error.message;
  else if (!data || data.length !== 1) status.textContent = "Perubahan tidak tersimpan. Pastikan akun Anda memiliki hak admin.";
  else status.textContent = "Perubahan tersimpan. Segarkan website untuk melihat hasilnya.";
});

$("form-login").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target, tombol = f.querySelector("button");
  tombol.disabled = true; $("status-login").textContent = "Memeriksa…";
  const { data, error } = await db.auth.signInWithPassword({ email: f.elements.email.value.trim(), password: f.elements.sandi.value });
  tombol.disabled = false; f.elements.sandi.value = "";
  if (error) { $("status-login").textContent = "Email atau kata sandi salah."; return; }
  $("status-login").textContent = "";
  await masuk(data.session);
});

document.querySelectorAll("[data-panel]").forEach((b) => b.addEventListener("click", () => bukaPanel(b.dataset.panel)));
$("keluar").addEventListener("click", () => db.auth.signOut());
db.auth.onAuthStateChange((peristiwa) => { if (peristiwa === "SIGNED_OUT") tampilLogin(); });

(async () => {
  const { data } = await db.auth.getSession();
  if (data.session) await masuk(data.session); else tampilLogin();
})();
