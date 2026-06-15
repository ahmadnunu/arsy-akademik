-- =====================================================
-- JALANKAN SQL INI DI SUPABASE SQL EDITOR
-- Dashboard → SQL Editor → New Query → Paste → Run
-- =====================================================
-- Kolom embedding tetap vector(768) - TIDAK PERLU diubah
-- Kode sudah diset outputDimensionality: 768

-- =====================================================
-- STEP 1: Perbaiki fungsi match_documents
-- =====================================================

DROP FUNCTION IF EXISTS match_documents(vector, float, int);
DROP FUNCTION IF EXISTS match_documents(vector, double precision, integer);

CREATE OR REPLACE FUNCTION match_documents(
    query_embedding vector(768),
    match_threshold float DEFAULT 0.35,
    match_count int DEFAULT 4
)
RETURNS TABLE (
    id bigint,
    content text,
    metadata jsonb,
    similarity float
)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    SELECT
        d.id,
        d.content,
        d.metadata,
        1 - (d.embedding <=> query_embedding) AS similarity
    FROM documents d
    WHERE 1 - (d.embedding <=> query_embedding) > match_threshold
    ORDER BY d.embedding <=> query_embedding
    LIMIT match_count;
END;
$$;

-- =====================================================
-- STEP 2: Buat/perbaiki fungsi get_document_stats
-- =====================================================

DROP FUNCTION IF EXISTS get_document_stats();

CREATE OR REPLACE FUNCTION get_document_stats()
RETURNS TABLE (
    title text,
    file_type text,
    chunk_count bigint,
    created_at text
)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    SELECT
        COALESCE(d.metadata->>'title', 'Untitled') AS title,
        COALESCE(d.metadata->>'file_type', 'text') AS file_type,
        COUNT(*)::bigint AS chunk_count,
        MIN(d.metadata->>'created_at') AS created_at
    FROM documents d
    GROUP BY d.metadata->>'title', d.metadata->>'file_type'
    ORDER BY MIN(d.id) DESC;
END;
$$;

-- =====================================================
-- STEP 3: Pastikan RLS policy
-- =====================================================

ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'documents' AND policyname = 'Allow anon select documents') THEN
        CREATE POLICY "Allow anon select documents" ON documents FOR SELECT TO anon USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'documents' AND policyname = 'Allow anon insert documents') THEN
        CREATE POLICY "Allow anon insert documents" ON documents FOR INSERT TO anon WITH CHECK (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'documents' AND policyname = 'Allow anon delete documents') THEN
        CREATE POLICY "Allow anon delete documents" ON documents FOR DELETE TO anon USING (true);
    END IF;
END $$;

-- =====================================================
-- SELESAI! 
-- =====================================================
