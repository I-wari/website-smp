-- 002_identitas_dan_hak_akses.sql
-- Hak baca publik untuk pengaturan_situs (RLS tetap aktif) dan nama resmi sekolah.

grant usage on schema public to anon, authenticated;
grant select on public.pengaturan_situs to anon, authenticated;

update public.pengaturan_situs
set nama_sekolah = 'SMP Rahmatul Ummah Zafira Qudsia',
    diperbarui_pada = now()
where id = 1;
