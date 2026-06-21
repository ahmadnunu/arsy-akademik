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

// ── Paginated fetch helper ─────────────────────────────────
// Supabase returns max 1000 rows per query. This fetches ALL rows.
async function fetchAllRows(table, selectColumns = "*") {
    const PAGE_SIZE = 1000;
    let allData = [];
    let from = 0;
    while (true) {
        const { data, error } = await supabase
            .from(table)
            .select(selectColumns)
            .range(from, from + PAGE_SIZE - 1);
        if (error) throw new Error(`fetchAllRows(${table}): ${error.message}`);
        allData = allData.concat(data ?? []);
        if (!data || data.length < PAGE_SIZE) break; // last page
        from += PAGE_SIZE;
    }
    return allData;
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
    // Ambil semua dokumen (paginated), filter yang metadata->title = title
    const data = await fetchAllRows("documents", "id, metadata");

    const idsToDelete = data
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
    const data = await fetchAllRows("documents", "id, metadata");

    // Group by metadata.title
    const grouped = {};
    for (const doc of data) {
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

export async function renameDocumentTitle(oldTitle, newTitle) {
    const data = await fetchAllRows("documents", "id, metadata");
    const toUpdate = data.filter(d => d.metadata?.title === oldTitle);
    if (toUpdate.length === 0) return;

    // Update each chunk's metadata.title
    for (const doc of toUpdate) {
        const newMetadata = { ...doc.metadata, title: newTitle };
        const { error } = await supabase
            .from("documents")
            .update({ metadata: newMetadata })
            .eq("id", doc.id);
        if (error) throw new Error(`renameDoc: ${error.message}`);
    }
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

// Pencarian berdasarkan judul dokumen (fuzzy match - minimal 50% kata cocok)
export async function searchDocumentsByTitle(query) {
    let data;
    try {
        data = await fetchAllRows("documents", "id, content, metadata");
    } catch (_) { return []; }

    const queryLower = query.toLowerCase();
    // Kata-kata umum yang diabaikan saat matching
    const stopWords = new Set(["yang", "dan", "atau", "ini", "itu", "ada", "minta", "mau", "bisa", "dong", "aku", "saya", "halo", "dokumen", "file", "tolong", "cari", "universitas", "university", "telkom"]);

    return (data ?? [])
        .map(d => {
            const title = (d.metadata?.title || "").toLowerCase();
            const titleWords = title.split(/\s+/).filter(w => w.length > 2 && !stopWords.has(w));
            if (titleWords.length === 0) return null;

            // Hitung berapa kata judul yang cocok di query
            const matchedWords = titleWords.filter(w => queryLower.includes(w));
            const matchRatio = matchedWords.length / titleWords.length;

            // Minimal 50% kata judul harus cocok
            if (matchRatio < 0.5) return null;

            return {
                id: d.id,
                content: d.content,
                metadata: d.metadata || {},
                title: d.metadata?.title || "Dokumen",
                similarity: Math.min(0.9, 0.5 + matchRatio * 0.4),
            };
        })
        .filter(Boolean);
}

export async function getDocumentChunks(title) {
    const data = await fetchAllRows("documents", "id, content, metadata");

    return data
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