-- 005_konten_publik.sql
-- Tabel konten publik: kategori_berita, berita, pengumuman, agenda.
-- Aman dijalankan ulang. Publik hanya bisa MEMBACA konten berstatus 'terbit'.
-- Penambahan/perubahan data lewat Table Editor Supabase (sementara) dan dashboard admin (Tahap 4).

-- Fungsi pembaru waktu otomatis
create or replace function public.perbarui_waktu()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.diperbarui_pada = now();
  return new;
end $$;

-- ============ Tabel ============
create table if not exists public.kategori_berita (
  id bigint generated always as identity primary key,
  nama text not null unique,
  slug text not null unique,
  dibuat_pada timestamptz not null default now()
);

create table if not exists public.berita (
  id bigint generated always as identity primary key,
  judul text not null check (char_length(judul) between 3 and 200),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  ringkasan text check (char_length(ringkasan) <= 300),
  isi text not null,
  foto_utama text,
  kategori_id bigint references public.kategori_berita(id) on delete set null,
  penulis text,
  status text not null default 'draft' check (status in ('draft', 'terbit')),
  unggulan boolean not null default false,
  diterbitkan_pada timestamptz,
  dibuat_pada timestamptz not null default now(),
  diperbarui_pada timestamptz not null default now(),
  constraint berita_terbit_punya_tanggal check (status <> 'terbit' or diterbitkan_pada is not null)
);
create index if not exists berita_terbit_idx on public.berita (status, diterbitkan_pada desc);
create index if not exists berita_kategori_idx on public.berita (kategori_id);

create table if not exists public.pengumuman (
  id bigint generated always as identity primary key,
  judul text not null check (char_length(judul) between 3 and 200),
  isi text,
  tanggal date not null default current_date,
  status text not null default 'draft' check (status in ('draft', 'terbit')),
  dibuat_pada timestamptz not null default now(),
  diperbarui_pada timestamptz not null default now()
);
create index if not exists pengumuman_terbit_idx on public.pengumuman (status, tanggal desc);

create table if not exists public.agenda (
  id bigint generated always as identity primary key,
  judul text not null check (char_length(judul) between 3 and 200),
  deskripsi text,
  tanggal_mulai date not null,
  tanggal_selesai date,
  lokasi text,
  status text not null default 'draft' check (status in ('draft', 'terbit')),
  dibuat_pada timestamptz not null default now(),
  diperbarui_pada timestamptz not null default now(),
  constraint agenda_tanggal_valid check (tanggal_selesai is null or tanggal_selesai >= tanggal_mulai)
);
create index if not exists agenda_terbit_idx on public.agenda (status, tanggal_mulai);

-- ============ Trigger waktu ============
drop trigger if exists berita_waktu on public.berita;
create trigger berita_waktu before update on public.berita for each row execute function public.perbarui_waktu();
drop trigger if exists pengumuman_waktu on public.pengumuman;
create trigger pengumuman_waktu before update on public.pengumuman for each row execute function public.perbarui_waktu();
drop trigger if exists agenda_waktu on public.agenda;
create trigger agenda_waktu before update on public.agenda for each row execute function public.perbarui_waktu();
drop trigger if exists pengaturan_situs_waktu on public.pengaturan_situs;
create trigger pengaturan_situs_waktu before update on public.pengaturan_situs for each row execute function public.perbarui_waktu();

-- ============ Keamanan: RLS + hak baca ============
alter table public.kategori_berita enable row level security;
alter table public.berita enable row level security;
alter table public.pengumuman enable row level security;
alter table public.agenda enable row level security;

drop policy if exists "Publik membaca kategori" on public.kategori_berita;
create policy "Publik membaca kategori" on public.kategori_berita
  for select to anon, authenticated using (true);

drop policy if exists "Publik membaca berita terbit" on public.berita;
create policy "Publik membaca berita terbit" on public.berita
  for select to anon, authenticated using (status = 'terbit' and diterbitkan_pada <= now());

drop policy if exists "Publik membaca pengumuman terbit" on public.pengumuman;
create policy "Publik membaca pengumuman terbit" on public.pengumuman
  for select to anon, authenticated using (status = 'terbit');

drop policy if exists "Publik membaca agenda terbit" on public.agenda;
create policy "Publik membaca agenda terbit" on public.agenda
  for select to anon, authenticated using (status = 'terbit');

grant select on public.kategori_berita, public.berita, public.pengumuman, public.agenda to anon, authenticated;

-- ============ Data contoh (ganti/hapus nanti) ============
insert into public.kategori_berita (nama, slug) values
  ('Kegiatan Akademik', 'kegiatan-akademik'),
  ('Agenda Sekolah', 'agenda-sekolah'),
  ('Prestasi Siswa', 'prestasi-siswa')
on conflict (slug) do nothing;

insert into public.berita (judul, slug, ringkasan, isi, foto_utama, kategori_id, penulis, status, unggulan, diterbitkan_pada)
select 'Kegiatan Belajar di Laboratorium Sains', 'kegiatan-belajar-di-laboratorium-sains',
  'Siswa kelas VIII melakukan praktik sains bersama guru pendamping.',
  E'Ini adalah contoh isi berita. Siswa kelas VIII melakukan praktik di laboratorium sains dengan bimbingan guru.\n\nParagraf kedua berisi rincian kegiatan. Ganti teks ini dengan berita asli sekolah.',
  'foto/berita-1.jpg', k.id, 'Tim Humas', 'terbit', true, now() - interval '3 days'
from public.kategori_berita k where k.slug = 'kegiatan-akademik'
on conflict (slug) do nothing;

insert into public.berita (judul, slug, ringkasan, isi, foto_utama, kategori_id, penulis, status, unggulan, diterbitkan_pada)
select 'Kegiatan Literasi Bersama di Perpustakaan', 'kegiatan-literasi-bersama-di-perpustakaan',
  'Gerakan literasi rutin untuk menumbuhkan minat baca siswa.',
  E'Ini adalah contoh isi berita literasi. Siswa membaca bersama di perpustakaan sekolah.\n\nGanti teks ini dengan berita asli sekolah.',
  'foto/berita-2.jpg', k.id, 'Tim Humas', 'terbit', true, now() - interval '6 days'
from public.kategori_berita k where k.slug = 'agenda-sekolah'
on conflict (slug) do nothing;

insert into public.berita (judul, slug, ringkasan, isi, foto_utama, kategori_id, penulis, status, unggulan, diterbitkan_pada)
select 'Upacara dan Penghargaan Prestasi Siswa', 'upacara-dan-penghargaan-prestasi-siswa',
  'Sekolah memberi penghargaan kepada siswa berprestasi saat upacara.',
  E'Ini adalah contoh isi berita prestasi. Penghargaan diberikan kepada siswa berprestasi.\n\nGanti teks ini dengan berita asli sekolah.',
  'foto/berita-3.jpg', k.id, 'Tim Humas', 'terbit', true, now() - interval '9 days'
from public.kategori_berita k where k.slug = 'prestasi-siswa'
on conflict (slug) do nothing;

insert into public.pengumuman (judul, isi, tanggal, status)
select 'Contoh pengumuman jadwal penilaian akhir semester', 'Isi pengumuman contoh.', current_date - 3, 'terbit'
where not exists (select 1 from public.pengumuman where judul = 'Contoh pengumuman jadwal penilaian akhir semester');
insert into public.pengumuman (judul, isi, tanggal, status)
select 'Contoh pengumuman pembagian rapor', 'Isi pengumuman contoh.', current_date - 6, 'terbit'
where not exists (select 1 from public.pengumuman where judul = 'Contoh pengumuman pembagian rapor');

insert into public.agenda (judul, deskripsi, tanggal_mulai, lokasi, status)
select 'Contoh agenda penutupan semester', 'Deskripsi agenda contoh.', current_date + 7, 'Aula sekolah', 'terbit'
where not exists (select 1 from public.agenda where judul = 'Contoh agenda penutupan semester');
insert into public.agenda (judul, deskripsi, tanggal_mulai, lokasi, status)
select 'Contoh agenda awal semester genap', 'Deskripsi agenda contoh.', current_date + 21, 'Halaman sekolah', 'terbit'
where not exists (select 1 from public.agenda where judul = 'Contoh agenda awal semester genap');
