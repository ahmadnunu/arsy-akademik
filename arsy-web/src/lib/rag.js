// src/lib/rag.js
import { GoogleGenerativeAI } from "@google/generative-ai";
import { insertChunk, matchDocuments, searchDocumentsByTitle, getBotSettings, uploadFileToStorage } from "./supabase";

const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
if (!apiKey) {
    console.error("VITE_GEMINI_API_KEY belum diset di file .env!");
}

const genAI = new GoogleGenerativeAI(apiKey);

const embedModel = genAI.getGenerativeModel({ model: "gemini-embedding-001" });
const chatModel = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

// ── Chunking ────────────────────────────────────────────────
export function chunkText(text, { maxLen = 800, overlap = 100 } = {}) {
    const paragraphs = text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
    const chunks = [];
    let current = "";
    for (const para of paragraphs) {
        if ((current + "\n\n" + para).length <= maxLen) {
            current = current ? current + "\n\n" + para : para;
        } else {
            if (current) {
                chunks.push(current.trim());
                const words = current.split(" ");
                current = words.slice(-Math.floor(overlap / 5)).join(" ") + "\n\n" + para;
            } else {
                const sentences = para.match(/[^.!?]+[.!?]+/g) ?? [para];
                let buf = "";
                for (const s of sentences) {
                    if ((buf + " " + s).length <= maxLen) { buf = buf ? buf + " " + s : s; }
                    else { if (buf) chunks.push(buf.trim()); buf = s; }
                }
                if (buf) current = buf;
            }
        }
    }
    if (current.trim()) chunks.push(current.trim());
    return chunks;
}

// ── Retry helper (untuk rate limit / quota) ─────────────────
async function withRetry(fn, { maxRetries = 3, baseDelay = 2000 } = {}) {
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
            return await fn();
        } catch (err) {
            const msg = err?.message || "";
            const isRetryable = msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED") ||
                msg.includes("quota") || msg.includes("rate") || msg.includes("Too Many") ||
                msg.includes("503") || msg.includes("unavailable") || msg.includes("UNAVAILABLE");
            if (isRetryable && attempt < maxRetries) {
                const delay = baseDelay * Math.pow(2, attempt);
                console.warn(`Rate limited, retrying in ${delay}ms (attempt ${attempt + 1}/${maxRetries})...`);
                await new Promise(r => setTimeout(r, delay));
                continue;
            }
            throw err;
        }
    }
}

// ── Embedding ────────────────────────────────────────────────
export async function embedText(text) {
    try {
        const result = await withRetry(() => embedModel.embedContent({
            content: { parts: [{ text }] },
            outputDimensionality: 768,
        }));
        return result.embedding.values;
    } catch (err) {
        console.error("embedText error:", err);
        const msg = err?.message || "";
        if (msg.includes("API_KEY_INVALID") || msg.includes("API key not valid")) {
            throw new Error("API Key tidak valid. Pastikan VITE_GEMINI_API_KEY di file .env adalah key yang benar dari Google AI Studio.");
        } else if (msg.includes("PERMISSION_DENIED")) {
            throw new Error("API Key tidak memiliki izin. Aktifkan Generative Language API di Google Cloud Console.");
        } else if (msg.includes("quota") || msg.includes("RESOURCE_EXHAUSTED") || msg.includes("429")) {
            throw new Error("Kuota API habis. Tunggu 1-2 menit lalu coba lagi, atau upgrade plan di Google AI Studio.");
        } else if (msg.includes("503") || msg.includes("unavailable") || msg.includes("UNAVAILABLE")) {
            throw new Error("Layanan Gemini API sedang tidak tersedia (503). Kemungkinan kuota habis atau server sibuk. Tunggu 1-2 menit lalu coba lagi.");
        } else {
            throw new Error(`Gagal membuat embedding: ${msg || "Periksa GEMINI_API_KEY di .env"}`);
        }
    }
}

// ── PDF Extraction (client-side via pdf.js) ──────────────────
export async function extractPdfText(file) {
    if (!window.pdfjsLib) {
        await new Promise((resolve, reject) => {
            const script = document.createElement("script");
            script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
        window.pdfjsLib.GlobalWorkerOptions.workerSrc =
            "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    }
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = "";
    for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        fullText += content.items.map((item) => item.str).join(" ") + "\n\n";
    }
    return fullText;
}

// ── Extract links dari teks ──────────────────────────────────
function extractLinks(text) {
    const urlRegex = /https?:\/\/[^\s<>"'\)\]]+/gi;
    const found = text.match(urlRegex) || [];
    return [...new Set(found)];
}

// ── Upload to Knowledge Base ─────────────────────────────
export async function uploadDocument(title, content, onProgress, fileType = "text", pdfFile = null) {
    // Upload PDF ke storage jika ada
    let fileUrl = null;
    if (pdfFile && fileType === "pdf") {
        try {
            fileUrl = await uploadFileToStorage(pdfFile, title);
        } catch (err) {
            console.warn("PDF storage upload failed:", err.message);
        }
    }

    // Extract semua link dari konten
    const links = extractLinks(content);

    const chunks = chunkText(content);
    const total = chunks.length;
    for (let i = 0; i < chunks.length; i++) {
        const embedding = await embedText(chunks[i]);
        const chunkLinks = extractLinks(chunks[i]);
        await insertChunk({
            title, content: chunks[i], embedding,
            metadata: {
                chunkIndex: i, totalChunks: total,
                fileUrl,          // URL file PDF di storage (null jika bukan PDF)
                links: chunkLinks, // Link yang ditemukan di chunk ini
            },
            file_type: fileType,
        });
        onProgress?.(i + 1, total);
        await new Promise((r) => setTimeout(r, 250));
    }
    return total;
}

// ── RAG Query ────────────────────────────────────────────────
export async function askArsy(userQuery, conversationHistory = []) {
    let settings;
    try {
        settings = await getBotSettings();
    } catch (_) {
        settings = {
            system_prompt: "Kamu adalah Arsy, asisten akademik SSC Telkom University Surabaya. Jawab dengan ramah dan profesional.",
            out_of_scope_msg: "Maaf, saya belum memiliki informasi tersebut.",
            office_hours_start: "08:00",
            office_hours_end: "16:00",
        };
    }

    // Deteksi apakah user secara eksplisit minta tiket
    const ticketKeywords = /\b(buat|minta|request|create|ajukan|kirim)\b.*\b(tiket|ticket|bantuan|laporan)\b/i;
    const wantsTicket = ticketKeywords.test(userQuery);

    // Jika user eksplisit minta tiket, langsung buat tanpa perlu RAG
    if (wantsTicket) {
        return {
            answer: "Baik, saya akan membuatkan tiket bantuan untuk kamu. Tiket sudah dibuat dan tim SSC akan segera menindaklanjuti. Kamu bisa cek status tiket melalui admin panel. Ada hal lain yang bisa saya bantu?",
            sources: [],
            needsTicket: true,
        };
    }

    const queryEmbedding = await embedText(userQuery);
    const vectorMatches = await matchDocuments(queryEmbedding, { threshold: 0.2, count: 4 });

    // Juga cari berdasarkan judul dokumen (untuk query seperti "minta dokumen X")
    let titleMatches = [];
    try { titleMatches = await searchDocumentsByTitle(userQuery); } catch (_) { }

    // Gabungkan hasil, deduplikasi berdasarkan id
    const seen = new Set();
    const matches = [];
    for (const m of [...titleMatches, ...vectorMatches]) {
        if (!seen.has(m.id)) {
            seen.add(m.id);
            matches.push(m);
        }
    }
    // Ambil max 6 hasil
    const topMatches = matches.slice(0, 6);

    // Kumpulkan file URLs dan links dari sumber
    const fileUrls = new Map(); // title -> fileUrl
    const allLinks = new Set();
    for (const m of topMatches) {
        const meta = m.metadata || {};
        if (meta.fileUrl) fileUrls.set(m.title, meta.fileUrl);
        if (meta.links) meta.links.forEach(l => allLinks.add(l));
    }

    const context = topMatches.length > 0
        ? topMatches.map((m, i) => {
            let header = `[Sumber ${i + 1}: ${m.title}]`;
            const meta = m.metadata || {};
            if (meta.fileUrl) header += `\n[Download PDF: ${meta.fileUrl}]`;
            if (meta.links?.length) header += `\n[Link terkait: ${meta.links.join(", ")}]`;
            return `${header}\n${m.content}`;
        }).join("\n\n---\n\n")
        : null;

    const historyText = conversationHistory.slice(-6)
        .map((m) => `${m.role === "user" ? "Mahasiswa" : "Arsy"}: ${m.content}`)
        .join("\n");

    const prompt = `${settings.system_prompt}

ATURAN PENTING:
1. Jam layanan SSC: ${settings.office_hours_start} - ${settings.office_hours_end} WIB (Senin-Jumat).
2. Jika pertanyaan TIDAK bisa dijawab dari dokumen yang tersedia, jawab: "${settings.out_of_scope_msg}" lalu tambahkan "Saya akan membuatkan tiket bantuan agar tim SSC bisa membantu kamu secara langsung."
3. Jika pertanyaan BISA dijawab dari dokumen, jawab berdasarkan informasi di dokumen dengan jelas dan ramah.
4. Kamu MEMILIKI kemampuan membuat tiket bantuan. Jika mahasiswa meminta tiket, jawab bahwa tiket sudah dibuatkan.
5. Jawab dalam Bahasa Indonesia yang ramah dan profesional.
6. JANGAN sertakan link download PDF karena link akan otomatis ditambahkan oleh sistem.
7. Jika konten dokumen mengandung URL/link penting (bukan link PDF download), sebutkan dalam jawabanmu.
8. HANYA gunakan dokumen yang RELEVAN dengan pertanyaan mahasiswa. Jika ada beberapa dokumen dari sumber berbeda, HANYA jawab berdasarkan dokumen yang sesuai dengan topik pertanyaan. ABAIKAN dokumen yang tidak relevan.
9. JANGAN memberikan jawaban yang kontradiktif. Jika kamu sudah menemukan informasi yang relevan, JANGAN menambahkan kalimat "Maaf saya belum memiliki informasi" atau sejenisnya.
10. Berikan jawaban yang SINGKAT dan langsung ke inti. Tidak perlu mengulangi informasi yang sama.

${context ? `KONTEKS DOKUMEN:\n${context}\n\n---` : "CATATAN: Tidak ada dokumen relevan ditemukan. Buat tiket bantuan untuk pertanyaan ini."}
${historyText ? `\nPERCAKAPAN SEBELUMNYA:\n${historyText}\n\n---` : ""}

Pertanyaan mahasiswa: ${userQuery}
Jawaban Arsy:`;

    const result = await withRetry(() => chatModel.generateContent(prompt));
    let answer = result.response.text();

    // === OTOMATIS TAMBAHKAN LINK DOWNLOAD & LINK TERKAIT ===
    // Hanya dari dokumen yang judul-nya DISEBUTKAN dalam jawaban AI
    const answerLower = answer.toLowerCase();

    // Kumpulkan file download links (hanya yang relevan + deduplikasi per judul)
    const downloadLinks = [];
    const seenTitles = new Set();
    for (const m of topMatches) {
        const meta = m.metadata || {};
        const titleLower = (m.title || "").toLowerCase();
        // Cek apakah judul dokumen disebutkan dalam jawaban AI
        const titleWords = titleLower.split(/\s+/).filter(w => w.length > 3);
        const isMentioned = titleWords.length > 0 && titleWords.filter(w => answerLower.includes(w)).length >= Math.ceil(titleWords.length * 0.5);

        if (meta.fileUrl && !seenTitles.has(m.title) && isMentioned) {
            seenTitles.add(m.title);
            downloadLinks.push({ title: m.title, url: meta.fileUrl });
        }
    }

    // Kumpulkan link dari dokumen yang relevan saja
    const contentLinks = new Set();
    for (const m of topMatches) {
        const meta = m.metadata || {};
        const titleLower = (m.title || "").toLowerCase();
        const titleWords = titleLower.split(/\s+/).filter(w => w.length > 3);
        const isMentioned = titleWords.length > 0 && titleWords.filter(w => answerLower.includes(w)).length >= Math.ceil(titleWords.length * 0.5);

        if (meta.links && isMentioned) {
            meta.links.forEach(l => contentLinks.add(l));
        }
    }

    // Tambahkan ke jawaban
    if (downloadLinks.length > 0) {
        answer += "\n\n📎 **Dokumen terkait:**";
        for (const dl of downloadLinks) {
            answer += `\n[Download: ${dl.url}]`;
        }
    }
    if (contentLinks.size > 0) {
        answer += "\n\n🔗 **Link terkait:**";
        for (const link of contentLinks) {
            answer += `\n${link}`;
        }
    }

    // Cek apakah jawaban bot adalah out-of-scope (tidak bisa menjawab)
    const outOfScopeIndicators = [
        settings.out_of_scope_msg?.toLowerCase(),
        "belum memiliki informasi",
        "tidak memiliki informasi",
        "tidak dapat menjawab",
        "tidak bisa menjawab",
        "di luar cakupan",
        "silakan hubungi",
        "tiket bantuan",
        "membuatkan tiket",
    ].filter(Boolean);
    const isOutOfScope = topMatches.length === 0 ||
        outOfScopeIndicators.some(indicator => answerLower.includes(indicator.toLowerCase()));

    // Hanya tampilkan sources jika bot menjawab berdasarkan dokumen (bukan out-of-scope)
    let sources = [];
    if (!isOutOfScope) {
        // Deduplikasi sources berdasarkan title, ambil similarity tertinggi
        // Hanya sertakan dokumen yang relevan (disebutkan dalam jawaban)
        const sourceMap = new Map();
        for (const m of topMatches) {
            const title = m.title;
            const sim = Math.round(m.similarity * 100);
            const fileUrl = m.metadata?.fileUrl || null;
            const titleLower = (title || "").toLowerCase();
            const titleWords = titleLower.split(/\s+/).filter(w => w.length > 3);
            const isMentioned = titleWords.length > 0 && titleWords.filter(w => answerLower.includes(w)).length >= Math.ceil(titleWords.length * 0.5);

            if (isMentioned && (!sourceMap.has(title) || sourceMap.get(title).similarity < sim)) {
                sourceMap.set(title, { title, similarity: sim, fileUrl });
            }
        }
        sources = [...sourceMap.values()];
    }

    const needsTicket = topMatches.length === 0 || isOutOfScope;
    return { answer, sources, needsTicket };
}