// Konfigurasi Supabase.
// Dua nilai ini AMAN berada di sisi browser (alamat proyek dan kunci publik).
// JANGAN pernah menaruh secret key atau service_role di file ini.
const SUPABASE_URL = "https://ovlenkaeyoeyuuohyvjw.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_HcO__EvYwa2o7Mk459PZGQ_aXBmV2-u";

// Mengambil satu baris identitas sekolah lewat REST API Supabase.
async function ambilPengaturanSitus() {
  const alamat = `${SUPABASE_URL}/rest/v1/pengaturan_situs?select=*&id=eq.1`;
  const respons = await fetch(alamat, {
    headers: { apikey: SUPABASE_PUBLISHABLE_KEY, Accept: "application/json" },
  });

  if (!respons.ok) {
    const galat = new Error("status " + respons.status);
    galat.status = respons.status;
    throw galat;
  }

  const baris = await respons.json();
  if (!baris.length) {
    const galat = new Error("kosong");
    galat.kosong = true;
    throw galat;
  }
  return baris[0];
}

// Mengisi semua elemen bertanda data-isi="nama_kolom".
// textContent dipakai (bukan innerHTML) agar aman dari XSS.
function isiHalaman(data) {
  document.querySelectorAll("[data-isi]").forEach((el) => {
    el.textContent = data[el.dataset.isi] ?? "";
  });
  document.title = data.nama_sekolah;
}

function tampilkanStatus(keadaan, teks) {
  const kartu = document.getElementById("status");
  kartu.dataset.state = keadaan;
  document.getElementById("status-teks").textContent = teks;
}

function jelaskanGalat(galat) {
  if (galat.kosong) return "Tabel pengaturan_situs ada, tetapi belum berisi data.";
  if (galat.status === 401 || galat.status === 403) return "Kunci ditolak. Periksa publishable key dan kebijakan RLS.";
  if (galat.status === 404) return "Tabel pengaturan_situs tidak ditemukan di Supabase.";
  if (galat.status) return "Supabase menjawab dengan galat (" + galat.status + ").";
  return "Tidak bisa menghubungi Supabase. Periksa koneksi internet dan Project URL.";
}

async function mulai() {
  document.getElementById("tahun").textContent = new Date().getFullYear();
  try {
    const data = await ambilPengaturanSitus();
    isiHalaman(data);
    tampilkanStatus("sukses", "Terhubung. Identitas sekolah berhasil dibaca dari tabel pengaturan_situs.");
  } catch (galat) {
    tampilkanStatus("gagal", jelaskanGalat(galat));
  }
}

mulai();
