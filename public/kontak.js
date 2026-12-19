// Halaman Kontak: data kontak dari pengaturan_situs, peta OpenStreetMap, WhatsApp, dan formulir pesan.
const lihat = (id) => document.getElementById(id);
const digit = (t) => (t || "").replace(/[^\d+]/g, "");

function isiKontak(d) {
  const kotak = lihat("info-kontak");
  kotak.replaceChildren();
  const tambah = (judul, teks, href) => {
    if (!teks) return;
    const k = el("div", "kartu info-kartu");
    k.append(el("h3", "", judul));
    if (href) { const a = el("a", "", teks); a.href = href; k.append(a); } else k.append(el("p", "", teks));
    kotak.append(k);
  };
  tambah("Alamat", d.alamat);
  tambah("Telepon", d.telepon, d.telepon && "tel:" + digit(d.telepon));
  tambah("Email", d.email, d.email && "mailto:" + d.email);
  if (/^\d{8,15}$/.test(d.whatsapp || "")) {
    const a = el("a", "tombol tombol-hijau", "Chat WhatsApp");
    a.href = "https://wa.me/" + d.whatsapp; a.target = "_blank"; a.rel = "noopener noreferrer";
    kotak.append(a);
  }
  const peta = lihat("peta"), l = Number(d.lintang), b = Number(d.bujur);
  if (d.lintang != null && d.bujur != null && Math.abs(l) <= 90 && Math.abs(b) <= 180) {
    const f = el("iframe"); f.title = "Peta lokasi sekolah"; f.loading = "lazy"; f.referrerPolicy = "no-referrer";
    f.src = `https://www.openstreetmap.org/export/embed.html?bbox=${b - 0.004},${l - 0.003},${b + 0.004},${l + 0.003}&layer=mapnik&marker=${l},${b}`;
    const a = el("a", "tautan-semua", "Buka di Google Maps"); a.href = `https://www.google.com/maps?q=${l},${b}`; a.target = "_blank"; a.rel = "noopener noreferrer";
    peta.replaceChildren(f, a);
  } else peta.replaceChildren(el("p", "meta-kecil", "Peta lokasi belum diatur."));
}

function pasangFormulir() {
  const form = lihat("form-pesan"), status = lihat("status-form"), tombol = form.querySelector("button[type=submit]");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const d = new FormData(form);
    if (d.get("website")) { status.textContent = "Terima kasih, pesan Anda sudah terkirim."; form.reset(); return; } // kolom jebakan untuk bot
    tombol.disabled = true; status.textContent = "Mengirim…";
    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/pesan_kontak`, {
        method: "POST",
        headers: { apikey: SUPABASE_PUBLISHABLE_KEY, "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify({ nama: d.get("nama").trim(), email: d.get("email").trim(), pesan: d.get("pesan").trim() }),
      });
      if (r.ok) { form.reset(); status.textContent = "Terima kasih, pesan Anda sudah terkirim."; }
      else {
        const t = await r.text();
        status.textContent = t.includes("Terlalu banyak") ? "Terlalu banyak pesan dalam waktu singkat. Coba lagi beberapa menit lagi." : "Pesan belum dapat dikirim. Periksa isian Anda lalu coba lagi.";
      }
    } catch { status.textContent = "Tidak dapat terhubung. Periksa koneksi internet Anda."; }
    finally { tombol.disabled = false; }
  });
}

async function halamanMulai() {
  pasangFormulir();
  try { isiKontak(await ambilPengaturanSitus()); }
  catch { lihat("info-kontak").replaceChildren(el("p", "", "Data kontak belum dapat dimuat.")); }
}
