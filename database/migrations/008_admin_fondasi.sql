-- 008_admin_fondasi.sql
-- Fondasi dashboard admin: peran pengguna, pemeriksa admin, log aktivitas, hak ubah pengaturan situs, dan bucket foto.
-- Aman dijalankan ulang.

-- Kolom tautan PPDB (jaga-jaga bila migrasi 004 belum dijalankan)
alter table public.pengaturan_situs add column if not exists tautan_ppdb text;
alter table public.pengaturan_situs drop constraint if exists pengaturan_situs_tautan_ppdb_https;
alter table public.pengaturan_situs add constraint pengaturan_situs_tautan_ppdb_https check (tautan_ppdb is null or tautan_ppdb ~* '^https?://');

-- ===== Peran pengguna =====
create table if not exists public.peran_pengguna (
  user_id uuid not null references auth.users(id) on delete cascade,
  peran text not null check (peran in ('admin', 'guru', 'siswa', 'orang_tua')),
  dibuat_pada timestamptz not null default now(),
  primary key (user_id, peran)
);
alter table public.peran_pengguna enable row level security;

create or replace function public.adalah_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.peran_pengguna
    where user_id = (select auth.uid()) and peran = 'admin'
  );
$$;
revoke execute on function public.adalah_admin() from public, anon;
grant execute on function public.adalah_admin() to authenticated;

revoke all on public.peran_pengguna from anon, authenticated;
grant select on public.peran_pengguna to authenticated;
drop policy if exists "Pengguna melihat perannya sendiri" on public.peran_pengguna;
create policy "Pengguna melihat perannya sendiri" on public.peran_pengguna
  for select to authenticated using (user_id = (select auth.uid()) or public.adalah_admin());

-- ===== Log aktivitas (hanya admin yang boleh membaca; ditulis otomatis oleh trigger) =====
create table if not exists public.log_aktivitas (
  id bigint generated always as identity primary key,
  user_id uuid,
  aksi text not null,
  tabel text not null,
  baris_id text,
  dibuat_pada timestamptz not null default now()
);
create index if not exists log_aktivitas_idx on public.log_aktivitas (dibuat_pada desc);
alter table public.log_aktivitas enable row level security;
revoke all on public.log_aktivitas from anon, authenticated;
grant select on public.log_aktivitas to authenticated;
drop policy if exists "Admin membaca log aktivitas" on public.log_aktivitas;
create policy "Admin membaca log aktivitas" on public.log_aktivitas for select to authenticated using (public.adalah_admin());

create or replace function public.catat_aktivitas()
returns trigger language plpgsql security definer set search_path = '' as $$
declare rid text;
begin
  rid := coalesce((case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end) ->> 'id', '');
  insert into public.log_aktivitas (user_id, aksi, tabel, baris_id) values ((select auth.uid()), tg_op, tg_table_name, rid);
  return null;
end $$;
revoke execute on function public.catat_aktivitas() from public, anon, authenticated;

drop trigger if exists pengaturan_situs_log on public.pengaturan_situs;
create trigger pengaturan_situs_log after insert or update or delete on public.pengaturan_situs
  for each row execute function public.catat_aktivitas();

-- ===== Hak ubah pengaturan situs: hanya admin, hanya kolom tertentu =====
grant update (nama_sekolah, tagline, alamat, telepon, email, tautan_ppdb, whatsapp, lintang, bujur)
  on public.pengaturan_situs to authenticated;
drop policy if exists "Admin mengubah pengaturan situs" on public.pengaturan_situs;
create policy "Admin mengubah pengaturan situs" on public.pengaturan_situs
  for update to authenticated using (public.adalah_admin()) with check (public.adalah_admin());

-- ===== Bucket foto: dibaca publik, ditulis hanya admin, maksimal 5 MB, hanya gambar =====
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Admin melihat berkas media" on storage.objects;
create policy "Admin melihat berkas media" on storage.objects for select to authenticated using (bucket_id = 'media' and public.adalah_admin());
drop policy if exists "Admin mengunggah berkas media" on storage.objects;
create policy "Admin mengunggah berkas media" on storage.objects for insert to authenticated with check (bucket_id = 'media' and public.adalah_admin());
drop policy if exists "Admin mengubah berkas media" on storage.objects;
create policy "Admin mengubah berkas media" on storage.objects for update to authenticated using (bucket_id = 'media' and public.adalah_admin()) with check (bucket_id = 'media' and public.adalah_admin());
drop policy if exists "Admin menghapus berkas media" on storage.objects;
create policy "Admin menghapus berkas media" on storage.objects for delete to authenticated using (bucket_id = 'media' and public.adalah_admin());
