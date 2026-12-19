-- 006_halaman_informasi.sql
-- Tabel untuk halaman Profil, Akademik, dan Kesiswaan. Aman dijalankan ulang.
-- Publik hanya bisa MEMBACA baris berstatus 'terbit'. Data pribadi (NIP, kontak guru, nama siswa) sengaja tidak disimpan di sini.

create table if not exists public.konten_halaman (
  id bigint generated always as identity primary key,
  halaman text not null check (halaman in ('profil', 'akademik', 'kesiswaan')),
  kunci text not null check (kunci ~ '^[a-z0-9-]+$'),
  judul text not null,
  isi text not null,
  urutan integer not null default 0,
  status text not null default 'terbit' check (status in ('draft', 'terbit')),
  dibuat_pada timestamptz not null default now(),
  diperbarui_pada timestamptz not null default now(),
  unique (halaman, kunci)
);
create index if not exists konten_halaman_idx on public.konten_halaman (halaman, status, urutan);

create table if not exists public.guru (
  id bigint generated always as identity primary key,
  nama text not null,
  jabatan text,
  mata_pelajaran text,
  foto text,
  kelompok text not null default 'guru' check (kelompok in ('pimpinan', 'guru', 'tendik')),
  urutan integer not null default 0,
  status text not null default 'terbit' check (status in ('draft', 'terbit')),
  dibuat_pada timestamptz not null default now(),
  diperbarui_pada timestamptz not null default now()
);
create index if not exists guru_idx on public.guru (status, urutan);

create table if not exists public.fasilitas (
  id bigint generated always as identity primary key,
  nama text not null,
  deskripsi text,
  foto text,
  urutan integer not null default 0,
  status text not null default 'terbit' check (status in ('draft', 'terbit')),
  dibuat_pada timestamptz not null default now(),
  diperbarui_pada timestamptz not null default now()
);

create table if not exists public.ekstrakurikuler (
  id bigint generated always as identity primary key,
  nama text not null,
  deskripsi text,
  pembina text,
  jadwal text,
  urutan integer not null default 0,
  status text not null default 'terbit' check (status in ('draft', 'terbit')),
  dibuat_pada timestamptz not null default now(),
  diperbarui_pada timestamptz not null default now()
);

create table if not exists public.prestasi (
  id bigint generated always as identity primary key,
  judul text not null,
  kategori text not null check (kategori in ('akademik', 'nonakademik')),
  tingkat text check (tingkat in ('sekolah', 'kecamatan', 'kabupaten', 'provinsi', 'nasional', 'internasional')),
  tahun integer check (tahun between 1990 and 2100),
  keterangan text,
  status text not null default 'terbit' check (status in ('draft', 'terbit')),
  dibuat_pada timestamptz not null default now(),
  diperbarui_pada timestamptz not null default now()
);
create index if not exists prestasi_idx on public.prestasi (status, kategori, tahun desc);

create table if not exists public.dokumen_publik (
  id bigint generated always as identity primary key,
  judul text not null,
  kategori text not null default 'akademik' check (kategori in ('akademik', 'kesiswaan', 'umum')),
  url text not null check (url ~* '^https?://'),
  tahun integer check (tahun between 1990 and 2100),
  status text not null default 'terbit' check (status in ('draft', 'terbit')),
  dibuat_pada timestamptz not null default now(),
  diperbarui_pada timestamptz not null default now()
);

-- RLS, hak baca publik, dan pencatat waktu untuk keenam tabel
do $$
declare t text;
begin
  foreach t in array array['konten_halaman', 'guru', 'fasilitas', 'ekstrakurikuler', 'prestasi', 'dokumen_publik'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "Publik membaca terbit" on public.%I', t);
    execute format('create policy "Publik membaca terbit" on public.%I for select to anon, authenticated using (status = ''terbit'')', t);
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('drop trigger if exists %I on public.%I', t || '_waktu', t);
    execute format('create trigger %I before update on public.%I for each row execute function public.perbarui_waktu()', t || '_waktu', t);
  end loop;
end $$;

-- ============ Data contoh (ganti dengan data asli) ============
insert into public.konten_halaman (halaman, kunci, judul, isi, urutan) values
 ('profil', 'sambutan', 'Sambutan Kepala Sekolah', E'Ini contoh sambutan kepala sekolah. Selamat datang di website resmi kami.\n\nGanti teks ini dengan sambutan asli.', 1),
 ('profil', 'sejarah', 'Sejarah Sekolah', E'Ini contoh sejarah sekolah. Tuliskan tahun berdiri, tokoh pendiri, dan perkembangan sekolah.', 2),
 ('profil', 'visi', 'Visi', E'Terwujudnya generasi berakhlak mulia dan berwawasan luas (contoh).', 3),
 ('profil', 'misi', 'Misi', E'- Menyelenggarakan pembelajaran yang bermutu dan menyenangkan\n- Menanamkan akhlak mulia dalam keseharian\n- Mengembangkan bakat dan prestasi siswa', 4),
 ('profil', 'tujuan', 'Tujuan Sekolah', E'- Menghasilkan lulusan yang berprestasi dan berkarakter\n- Menciptakan lingkungan belajar yang aman dan nyaman', 5),
 ('akademik', 'kurikulum', 'Kurikulum', E'Ini contoh uraian kurikulum yang digunakan sekolah, beserta kekhasan programnya.', 1),
 ('akademik', 'kalender', 'Kalender Pendidikan', E'Ini contoh keterangan kalender pendidikan. Tautan dokumen dapat dilihat pada bagian Dokumen Akademik.', 2),
 ('akademik', 'jadwal', 'Jadwal Pembelajaran', E'Ini contoh keterangan jadwal pembelajaran: hari efektif, jam masuk, dan jam pulang.', 3),
 ('kesiswaan', 'osis', 'OSIS', E'Ini contoh uraian OSIS: struktur, program kerja, dan kegiatan rutin.', 1),
 ('kesiswaan', 'tata-tertib', 'Tata Tertib Siswa', E'- Hadir tepat waktu dan berseragam rapi\n- Menjaga kebersihan dan ketertiban lingkungan\n- Bersikap sopan kepada seluruh warga sekolah', 2)
on conflict (halaman, kunci) do nothing;

insert into public.guru (nama, jabatan, mata_pelajaran, kelompok, urutan)
select v.* from (values
 ('Nama Kepala Sekolah, S.Pd.', 'Kepala Sekolah', null, 'pimpinan', 1),
 ('Nama Guru Satu, S.Pd.', 'Guru', 'Matematika', 'guru', 2),
 ('Nama Guru Dua, S.Pd.', 'Guru', 'Bahasa Indonesia', 'guru', 3)
) as v(nama, jabatan, mata_pelajaran, kelompok, urutan)
where not exists (select 1 from public.guru);

insert into public.fasilitas (nama, deskripsi, urutan)
select v.* from (values
 ('Laboratorium Sains', 'Contoh deskripsi: peralatan praktik IPA.', 1),
 ('Perpustakaan', 'Contoh deskripsi: koleksi buku dan ruang baca.', 2),
 ('Masjid / Musala', 'Contoh deskripsi: tempat ibadah dan pembiasaan.', 3)
) as v(nama, deskripsi, urutan)
where not exists (select 1 from public.fasilitas);

insert into public.ekstrakurikuler (nama, deskripsi, pembina, jadwal, urutan)
select v.* from (values
 ('Pramuka', 'Contoh deskripsi kegiatan pramuka.', 'Nama Pembina', 'Jumat, 14.00', 1),
 ('Tahfiz', 'Contoh deskripsi program tahfiz.', 'Nama Pembina', 'Setiap hari', 2),
 ('Futsal', 'Contoh deskripsi latihan futsal.', 'Nama Pembina', 'Sabtu, 08.00', 3)
) as v(nama, deskripsi, pembina, jadwal, urutan)
where not exists (select 1 from public.ekstrakurikuler);

insert into public.prestasi (judul, kategori, tingkat, tahun, keterangan)
select v.* from (values
 ('Contoh juara lomba sains', 'akademik', 'kabupaten', 2026, 'Keterangan contoh.'),
 ('Contoh juara lomba pidato', 'akademik', 'provinsi', 2025, 'Keterangan contoh.'),
 ('Contoh juara turnamen futsal', 'nonakademik', 'kecamatan', 2026, 'Keterangan contoh.')
) as v(judul, kategori, tingkat, tahun, keterangan)
where not exists (select 1 from public.prestasi);
