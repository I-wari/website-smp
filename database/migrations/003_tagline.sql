-- 003_tagline.sql
-- Tagline dari contoh desain. Ubah sesuai kebutuhan sekolah.
update public.pengaturan_situs
set tagline = 'Membangun Generasi Berakhlak Mulia dan Berwawasan Luas',
    diperbarui_pada = now()
where id = 1;
