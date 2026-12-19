-- 007_galeri_kontak.sql
-- Galeri (album foto dan video), data kontak tambahan, dan pesan dari formulir kontak. Aman dijalankan ulang.

-- ===== Data kontak tambahan pada pengaturan_situs =====
alter table public.pengaturan_situs
  add column if not exists whatsapp text,
  add column if not exists lintang numeric(9, 6),
  add column if not exists bujur numeric(9, 6);
alter table public.pengaturan_situs drop constraint if exists pengaturan_situs_whatsapp_digit;
alter table public.pengaturan_situs add constraint pengaturan_situs_whatsapp_digit check (whatsapp is null or whatsapp ~ '^[0-9]{8,15}$');
alter table public.pengaturan_situs drop constraint if exists pengaturan_situs_lintang_valid;
alter table public.pengaturan_situs add constraint pengaturan_situs_lintang_valid check (lintang is null or lintang between -90 and 90);
alter table public.pengaturan_situs drop constraint if exists pengaturan_situs_bujur_valid;
alter table public.pengaturan_situs add constraint pengaturan_situs_bujur_valid check (bujur is null or bujur between -180 and 180);

-- ===== Galeri =====
create table if not exists public.galeri (
  id bigint generated always as identity primary key,
  judul text not null check (char_length(judul) between 3 and 200),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  kategori text,
  deskripsi text,
  tanggal date,
  sampul text,
  status text not null default 'terbit' check (status in ('draft', 'terbit')),
  dibuat_pada timestamptz not null default now(),
  diperbarui_pada timestamptz not null default now()
);
create index if not exists galeri_idx on public.galeri (status, tanggal desc);

create table if not exists public.galeri_media (
  id bigint generated always as identity primary key,
  galeri_id bigint not null references public.galeri(id) on delete cascade,
  jenis text not null default 'foto' check (jenis in ('foto', 'video')),
  url text not null check (url ~* '^(https://[^ ]+|[a-z0-9_./-]+)$'),
  keterangan text,
  urutan integer not null default 0,
  dibuat_pada timestamptz not null default now()
);
create index if not exists galeri_media_idx on public.galeri_media (galeri_id, urutan);

drop trigger if exists galeri_waktu on public.galeri;
create trigger galeri_waktu before update on public.galeri for each row execute function public.perbarui_waktu();

alter table public.galeri enable row level security;
alter table public.galeri_media enable row level security;
drop policy if exists "Publik membaca album terbit" on public.galeri;
create policy "Publik membaca album terbit" on public.galeri for select to anon, authenticated using (status = 'terbit');
drop policy if exists "Publik membaca media album terbit" on public.galeri_media;
create policy "Publik membaca media album terbit" on public.galeri_media for select to anon, authenticated
  using (exists (select 1 from public.galeri g where g.id = galeri_id and g.status = 'terbit'));
grant select on public.galeri, public.galeri_media to anon, authenticated;

-- ===== Pesan dari formulir kontak =====
-- Publik hanya bisa MENGIRIM (tiga kolom), tidak bisa membaca. Alamat IP disimpan sebagai sidik (hash) untuk pembatasan kirim.
create table if not exists public.pesan_kontak (
  id uuid primary key default gen_random_uuid(),
  nama text not null check (char_length(btrim(nama)) between 2 and 100),
  email text not null check (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  pesan text not null check (char_length(btrim(pesan)) between 10 and 2000),
  sidik_ip text,
  dibaca boolean not null default false,
  dibuat_pada timestamptz not null default now()
);
create index if not exists pesan_kontak_idx on public.pesan_kontak (sidik_ip, dibuat_pada desc);

create or replace function public.batasi_pesan_kontak()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  alamat text := coalesce(nullif(split_part(coalesce((coalesce(nullif(current_setting('request.headers', true), ''), '{}')::json ->> 'x-forwarded-for'), ''), ',', 1), ''), 'tak-dikenal');
  jumlah integer;
begin
  new.sidik_ip := md5(alamat);
  select count(*) into jumlah from public.pesan_kontak
    where sidik_ip = new.sidik_ip and dibuat_pada > now() - interval '10 minutes';
  if jumlah >= 3 then
    raise exception 'Terlalu banyak pesan. Coba lagi beberapa menit lagi.' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists pesan_kontak_batas on public.pesan_kontak;
create trigger pesan_kontak_batas before insert on public.pesan_kontak for each row execute function public.batasi_pesan_kontak();

alter table public.pesan_kontak enable row level security;
revoke all on public.pesan_kontak from anon, authenticated;
grant insert (nama, email, pesan) on public.pesan_kontak to anon, authenticated;
drop policy if exists "Publik boleh mengirim pesan" on public.pesan_kontak;
create policy "Publik boleh mengirim pesan" on public.pesan_kontak for insert to anon, authenticated with check (dibaca = false);

-- ===== Data contoh album (memakai foto yang sudah ada) =====
insert into public.galeri (judul, slug, kategori, deskripsi, tanggal, sampul) values
 ('Kegiatan Pembelajaran', 'kegiatan-pembelajaran', 'Akademik', 'Contoh album: suasana belajar di laboratorium dan perpustakaan.', current_date - 5, 'foto/berita-1.jpg'),
 ('Upacara dan Kegiatan Siswa', 'upacara-dan-kegiatan-siswa', 'Kesiswaan', 'Contoh album: upacara dan kebersamaan siswa.', current_date - 12, 'foto/berita-3.jpg')
on conflict (slug) do nothing;

insert into public.galeri_media (galeri_id, jenis, url, keterangan, urutan)
select g.id, v.jenis, v.url, v.keterangan, v.urutan
from public.galeri g
join (values
 ('kegiatan-pembelajaran', 'foto', 'foto/berita-1.jpg', 'Praktik di laboratorium sains', 1),
 ('kegiatan-pembelajaran', 'foto', 'foto/berita-2.jpg', 'Literasi di perpustakaan', 2),
 ('upacara-dan-kegiatan-siswa', 'foto', 'foto/berita-3.jpg', 'Upacara di halaman sekolah', 1),
 ('upacara-dan-kegiatan-siswa', 'foto', 'foto/hero.jpg', 'Siswa membaca bersama', 2)
) as v(slug, jenis, url, keterangan, urutan) on v.slug = g.slug
where not exists (select 1 from public.galeri_media m where m.galeri_id = g.id and m.url = v.url);
