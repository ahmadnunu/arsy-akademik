-- =====================================================
-- JALANKAN SQL INI DI SUPABASE SQL EDITOR
-- Untuk membuat storage bucket untuk file PDF
-- =====================================================

-- Buat bucket untuk menyimpan file dokumen
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'documents',
    'documents',
    true,  -- public agar bisa diakses tanpa auth
    52428800,  -- 50MB max
    ARRAY['application/pdf']::text[]
)
ON CONFLICT (id) DO NOTHING;

-- Policy: anon bisa upload
CREATE POLICY "Allow anon upload documents"
ON storage.objects FOR INSERT TO anon
WITH CHECK (bucket_id = 'documents');

-- Policy: semua bisa download
CREATE POLICY "Allow public read documents"
ON storage.objects FOR SELECT TO anon
USING (bucket_id = 'documents');

-- Policy: anon bisa delete
CREATE POLICY "Allow anon delete documents"
ON storage.objects FOR DELETE TO anon
USING (bucket_id = 'documents');
