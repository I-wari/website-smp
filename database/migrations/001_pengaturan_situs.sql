-- 001_pengaturan_situs.sql
-- Identitas dasar sekolah (satu baris saja)

create table public.pengaturan_situs (
  id integer primary key default 1,
  nama_sekolah text not null,
  tagline text,
  alamat text,
  telepon text,
  email text,
  dibuat_pada timestamptz not null default now(),
  diperbarui_pada timestamptz not null default now(),
  constraint pengaturan_situs_satu_baris check (id = 1)
);

alter table public.pengaturan_situs enable row level security;

create policy "Publik boleh membaca pengaturan situs"
  on public.pengaturan_situs
  for select
  to anon, authenticated
  using (true);

insert into public.pengaturan_situs (nama_sekolah, tagline, alamat, telepon, email)
values (
  'Nama Sekolah (contoh)',
  'Tagline sekolah (contoh)',
  'Alamat sekolah (contoh)',
  '0000-0000',
  'info@contoh.sch.id'
);
