-- 004_tautan_ppdb.sql
-- Tautan pendaftaran PPDB yang bisa diatur tanpa mengubah kode website.
alter table public.pengaturan_situs add column if not exists tautan_ppdb text;

alter table public.pengaturan_situs drop constraint if exists pengaturan_situs_tautan_ppdb_https;
alter table public.pengaturan_situs add constraint pengaturan_situs_tautan_ppdb_https
  check (tautan_ppdb is null or tautan_ppdb ~* '^https?://');

-- Contoh pengisian (ganti dengan tautan asli, lalu jalankan):
-- update public.pengaturan_situs set tautan_ppdb = 'https://contoh.com/pendaftaran' where id = 1;
