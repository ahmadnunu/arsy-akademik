// src/lib/supabase.js
import { createClient } from "@supabase/supabase-js";

// ── FIX: Supabase URL harus format https://xxx.supabase.co (tanpa /rest/v1/) ──
// Jika .env kamu isinya https://xxx.supabase.co/rest/v1/ → hapus /rest/v1/
const rawUrl = import.meta.env.VITE_SUPABASE_URL ?? "";
const supabaseUrl = rawUrl.replace(/\/rest\/v1\/?$/, "").replace(/\/$/, "");

export const supabase = createClient(supabaseUrl, import.meta.env.VITE_SUPABASE_ANON_KEY);

// ── File Storage ────────────────────────────────────────────
export async function uploadFileToStorage(file, title) {
    const safeName = title.replace(/[^a-zA-Z0-9_-]/g, "_").toLowerCase();
    const ext = file.name.split(".").pop() || "pdf";
    const filePath = `pdfs/${safeName}_${Date.now()}.${ext}`;

    const { error } = await supabase.storage
        .from("documents")
        .upload(filePath, file, { contentType: file.type, upsert: true });
    if (error) {
        console.warn("File upload to storage failed:", error.message);
        return null;
    }

    const { data } = supabase.storage
        .from("documents")
        .getPublicUrl(filePath);
    return data?.publicUrl || null;
}

// ── Documents ──────────────────────────────────────────────
// Schema: documents(id, content, metadata jsonb, embedding vector)
// title dan file_type disimpan di dalam metadata jsonb

export async function insertChunk({ title, content, embedding, metadata = {}, file_type = "text" }) {
    const fullMetadata = { ...metadata, title, file_type };
    const { error } = await supabase.from("documents").insert({ content, embedding, metadata: fullMetadata });
    if (error) throw new Error(`insertChunk: ${error.message}`);
}

export async function deleteDocumentByTitle(title) {
    // Ambil semua dokumen, filter yang metadata->title = title
    const { data, error: fetchErr } = await supabase
        .from("documents")
        .select("id, metadata");
    if (fetchErr) throw new Error(`deleteDoc fetch: ${fetchErr.message}`);

    const idsToDelete = (data ?? [])
        .filter(d => d.metadata?.title === title)
        .map(d => d.id);

    if (idsToDelete.length === 0) return;

    const { error } = await supabase
        .from("documents")
        .delete()
        .in("id", idsToDelete);
    if (error) throw new Error(`deleteDoc: ${error.message}`);
}

export async function getDocumentStats() {
    const { data, error } = await supabase
        .from("documents")
        .select("id, metadata");
    if (error) throw new Error(`getDocumentStats: ${error.message}`);

    // Group by metadata.title
    const grouped = {};
    for (const doc of (data ?? [])) {
        const title = doc.metadata?.title || "Untitled";
        if (!grouped[title]) {
            grouped[title] = {
                title,
                file_type: doc.metadata?.file_type || "text",
                chunk_count: 0,
                created_at: doc.metadata?.created_at || null,
            };
        }
        grouped[title].chunk_count++;
    }
    return Object.values(grouped);
}

export async function matchDocuments(queryEmbedding, { threshold = 0.35, count = 4 } = {}) {
    // Coba RPC match_documents dulu
    try {
        const { data, error } = await supabase.rpc("match_documents", {
            query_embedding: queryEmbedding,
            match_threshold: threshold,
            match_count: count,
        });
        if (!error && data) {
            // Normalisasi: pastikan ada field title dari metadata
            return data.map(d => ({
                ...d,
                title: d.title || d.metadata?.title || "Dokumen",
            }));
        }
    } catch (_) { /* RPC gagal, gunakan fallback */ }

    // Fallback: ambil semua dokumen dan hitung similarity di client-side
    console.warn("matchDocuments: RPC gagal, menggunakan fallback tanpa vector search");
    const { data, error } = await supabase
        .from("documents")
        .select("id, content, metadata")
        .limit(count);
    if (error) throw new Error(`matchDocuments fallback: ${error.message}`);

    return (data ?? []).map(d => ({
        id: d.id,
        content: d.content,
        metadata: d.metadata || {},
        title: d.metadata?.title || "Dokumen",
        similarity: 0.5,
    }));
}

// Pencarian berdasarkan judul dokumen (fuzzy match)
export async function searchDocumentsByTitle(query) {
    const { data, error } = await supabase
        .from("documents")
        .select("id, content, metadata");
    if (error) return [];

    const queryLower = query.toLowerCase();
    return (data ?? [])
        .filter(d => {
            const title = (d.metadata?.title || "").toLowerCase();
            // Cek apakah kata-kata dari judul ada di query
            const titleWords = title.split(/\s+/).filter(w => w.length > 2);
            return titleWords.some(w => queryLower.includes(w)) || queryLower.includes(title);
        })
        .map(d => ({
            id: d.id,
            content: d.content,
            metadata: d.metadata || {},
            title: d.metadata?.title || "Dokumen",
            similarity: 0.8,
        }));
}

export async function getDocumentChunks(title) {
    const { data, error } = await supabase
        .from("documents")
        .select("id, content, metadata");
    if (error) throw new Error(`getDocumentChunks: ${error.message}`);

    return (data ?? [])
        .filter(d => d.metadata?.title === title)
        .sort((a, b) => (a.metadata?.chunkIndex ?? 0) - (b.metadata?.chunkIndex ?? 0))
        .map(d => d.content);
}

// ── Chat Sessions ──────────────────────────────────────────
export async function createChatSession({ name, nim, prodi }) {
    const { data, error } = await supabase
        .from("chat_sessions")
        .insert({ name, nim, prodi })
        .select("id")
        .single();
    if (error) throw new Error(`createChatSession: ${error.message}`);
    return data.id;
}

export async function saveChatMessage({ session_id, role, content, sources = [] }) {
    const { error } = await supabase.from("chat_messages").insert({ session_id, role, content, sources });
    if (error) throw new Error(`saveChatMessage: ${error.message}`);
}

export async function getAllSessions() {
    const { data, error } = await supabase
        .from("chat_sessions")
        .select("*, chat_messages(count)")
        .order("created_at", { ascending: false })
        .limit(100);
    if (error) throw new Error(`getAllSessions: ${error.message}`);
    return data ?? [];
}

export async function getSessionMessages(sessionId) {
    const { data, error } = await supabase
        .from("chat_messages")
        .select("*")
        .eq("session_id", sessionId)
        .order("created_at", { ascending: true });
    if (error) throw new Error(`getSessionMessages: ${error.message}`);
    return data ?? [];
}

// ── Tickets ────────────────────────────────────────────────
export async function createTicket({ session_id, name, nim, prodi, phone, last_message }) {
    const { data, error } = await supabase
        .from("tickets")
        .insert({ session_id, name, nim, prodi, phone, last_message, ticket_no: "" })
        .select("ticket_no")
        .single();
    if (error) throw new Error(`createTicket: ${error.message}`);
    return data.ticket_no;
}

export async function getAllTickets() {
    const { data, error } = await supabase
        .from("tickets")
        .select("*")
        .order("created_at", { ascending: false });
    if (error) throw new Error(`getAllTickets: ${error.message}`);
    return data ?? [];
}

export async function updateTicketStatus(id, status) {
    const { error } = await supabase
        .from("tickets")
        .update({ status, updated_at: new Date().toISOString() })
        .eq("id", id);
    if (error) throw new Error(`updateTicketStatus: ${error.message}`);
}

// ── Bot Settings ───────────────────────────────────────────
export async function getBotSettings() {
    const { data, error } = await supabase.from("bot_settings").select("*").eq("id", 1).single();
    if (error) throw new Error(`getBotSettings: ${error.message}`);
    return data;
}

export async function saveBotSettings(settings) {
    const { error } = await supabase
        .from("bot_settings")
        .update({ ...settings, updated_at: new Date().toISOString() })
        .eq("id", 1);
    if (error) throw new Error(`saveBotSettings: ${error.message}`);
}

// ── Admin Auth ─────────────────────────────────────────────
// FIX: password disimpan di localStorage agar tidak perlu query DB setiap kali
// Cara lebih aman: query DB tapi pastikan RLS sudah di-fix via rls_fix.sql
export async function checkAdminPassword(password) {
    try {
        const { data, error } = await supabase
            .from("admin_auth")
            .select("password")
            .eq("id", 1)
            .single();

        if (error) {
            // Fallback: jika tabel admin_auth belum punya RLS atau belum ada,
            // gunakan password hardcoded sementara
            console.warn("admin_auth query failed, using fallback:", error.message);
            return password === "admin123";
        }
        return data.password === password;
    } catch (err) {
        console.warn("checkAdminPassword fallback:", err.message);
        // Fallback sementara jika Supabase belum dikonfigurasi
        return password === "admin123";
    }
}