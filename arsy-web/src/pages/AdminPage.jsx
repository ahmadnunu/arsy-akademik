// src/pages/AdminPage.jsx
import { useState, useEffect, useCallback } from "react";
import { useAdmin } from "../hooks/useAdmin";
import {
    checkAdminPassword, getAllTickets, updateTicketStatus,
    getBotSettings, saveBotSettings, getSessionMessages, getDocumentChunks
} from "../lib/supabase";
import { uploadDocument, extractPdfText } from "../lib/rag";
import {
    IconChart, IconBook, IconChat, IconTicket, IconSettings,
    IconGlobe, IconLogout, IconLock, IconWarning, IconUpload,
    IconEdit, IconDocument, IconPaperclip, IconInbox, IconCheckCircle,
    IconXCircle, IconRefresh, IconHourglass, IconPhone, IconLightbulb,
    IconSave, IconClockTime, IconZap, IconUser
} from "../components/Icons";

// ── Shared styles ────────────────────────────────────────────
const S = {
    card: { background: "#fff", borderRadius: "14px", border: "1px solid #e2e8f0", boxShadow: "0 2px 12px rgba(0,0,0,0.05)" },
    input: { width: "100%", padding: "10px 13px", border: "1.5px solid #e2e8f0", borderRadius: "9px", fontSize: "13px", outline: "none", boxSizing: "border-box", fontFamily: "inherit", transition: "border-color 0.2s" },
    btn: (color = "#1e293b") => ({ padding: "10px 20px", background: color, color: "#fff", border: "none", borderRadius: "9px", fontWeight: "700", fontSize: "13px", cursor: "pointer", transition: "opacity 0.2s" }),
    label: { fontSize: "11px", fontWeight: "700", color: "#64748b", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "6px", display: "block" },
};

const focusStyle = (e) => (e.target.style.borderColor = "#b91c1c");
const blurStyle = (e) => (e.target.style.borderColor = "#e2e8f0");

// ── LOGIN ────────────────────────────────────────────────────
function LoginPage({ onLogin }) {
    const [pw, setPw] = useState("");
    const [err, setErr] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true); setErr("");
        try {
            const ok = await checkAdminPassword(pw);
            if (ok) { onLogin(); }
            else { setErr("Password salah. Coba lagi."); }
        } catch (_) { setErr("Gagal terhubung ke server."); }
        finally { setLoading(false); }
    };

    return (
        <div style={{ minHeight: "100vh", background: "#f8fafc", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ ...S.card, width: "360px", padding: "40px 36px" }}>
                <div style={{ textAlign: "center", marginBottom: "28px" }}>
                    <div style={{ width: "48px", height: "48px", borderRadius: "12px", background: "linear-gradient(135deg,#1e293b,#0f172a)", margin: "0 auto 14px", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <IconLock size={22} color="#fff" />
                    </div>
                    <h2 style={{ fontWeight: "800", fontSize: "20px", margin: "0 0 6px" }}>Admin Panel</h2>
                    <p style={{ color: "#64748b", fontSize: "13px", margin: 0 }}>Masuk untuk mengelola Arsy</p>
                </div>
                <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                    <div>
                        <label style={S.label}>Password</label>
                        <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Masukkan password admin" style={S.input} onFocus={focusStyle} onBlur={blurStyle} />
                    </div>
                    {err && (
                        <div style={{ fontSize: "12px", color: "#dc2626", padding: "8px 12px", background: "#fef2f2", borderRadius: "8px", display: "flex", alignItems: "center", gap: "6px" }}>
                            <IconWarning size={14} color="#dc2626" /> {err}
                        </div>
                    )}
                    <button type="submit" disabled={loading} style={{ ...S.btn(), padding: "12px", opacity: loading ? 0.7 : 1 }}>
                        {loading ? "Memverifikasi..." : "Masuk →"}
                    </button>
                </form>
            </div>
        </div>
    );
}

// ── SIDEBAR ──────────────────────────────────────────────────
const NAV_ITEMS = [
    { id: "overview", icon: <IconChart size={16} />, label: "Dashboard" },
    { id: "knowledge", icon: <IconBook size={16} />, label: "Knowledge Base" },
    { id: "history", icon: <IconChat size={16} />, label: "Chat History" },
    { id: "tickets", icon: <IconTicket size={16} />, label: "Service Center" },
    { id: "botsettings", icon: <IconSettings size={16} />, label: "Bot Settings" },
];

function Sidebar({ active, setActive, onLogout, onBack }) {
    return (
        <div style={{ width: "220px", background: "#0f172a", minHeight: "100vh", display: "flex", flexDirection: "column", flexShrink: 0 }}>
            <div style={{ padding: "24px 20px 20px", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                <div style={{ color: "#fff", fontWeight: "900", fontSize: "20px", letterSpacing: "-0.5px" }}>
                    Arsy<span style={{ display: "inline-block", width: "6px", height: "6px", background: "#b91c1c", borderRadius: "50%", marginBottom: "10px", marginLeft: "2px" }} />
                </div>
                <div style={{ color: "#475569", fontSize: "11px", fontWeight: "600", marginTop: "2px" }}>Admin Panel</div>
            </div>
            <nav style={{ flex: 1, padding: "12px 10px" }}>
                {NAV_ITEMS.map((item) => (
                    <button key={item.id} onClick={() => setActive(item.id)}
                        style={{
                            width: "100%", display: "flex", alignItems: "center", gap: "10px", padding: "10px 12px", borderRadius: "9px", border: "none", cursor: "pointer", marginBottom: "2px", fontWeight: "600", fontSize: "13px", textAlign: "left", transition: "all 0.15s",
                            background: active === item.id ? "rgba(185,28,28,0.15)" : "transparent",
                            color: active === item.id ? "#fca5a5" : "#94a3b8",
                        }}
                        onMouseEnter={(e) => { if (active !== item.id) e.currentTarget.style.background = "rgba(255,255,255,0.05)"; e.currentTarget.style.color = "#e2e8f0"; }}
                        onMouseLeave={(e) => { if (active !== item.id) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "#94a3b8"; } }}
                    >
                        <span style={{ display: "flex", alignItems: "center" }}>{item.icon}</span>
                        {item.label}
                    </button>
                ))}
            </nav>
            <div style={{ padding: "16px 10px", borderTop: "1px solid rgba(255,255,255,0.08)" }}>
                <button onClick={() => onBack?.()}
                    style={{ width: "100%", display: "flex", alignItems: "center", gap: "10px", padding: "10px 12px", borderRadius: "9px", border: "none", cursor: "pointer", background: "transparent", color: "#64748b", fontWeight: "600", fontSize: "13px", marginBottom: "2px" }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(255,255,255,0.05)"; e.currentTarget.style.color = "#e2e8f0"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "#64748b"; }}
                >
                    <IconGlobe size={16} /> Lihat Website
                </button>
                <button onClick={onLogout}
                    style={{ width: "100%", display: "flex", alignItems: "center", gap: "10px", padding: "10px 12px", borderRadius: "9px", border: "none", cursor: "pointer", background: "transparent", color: "#64748b", fontWeight: "600", fontSize: "13px" }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(255,255,255,0.05)"; e.currentTarget.style.color = "#e2e8f0"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "#64748b"; }}
                >
                    <IconLogout size={16} /> Keluar
                </button>
            </div>
        </div>
    );
}

// ── OVERVIEW ─────────────────────────────────────────────────
function Overview({ docs, sessions, tickets }) {
    const pending = tickets.filter(t => t.status === "pending").length;
    const stats = [
        { label: "Total Dokumen", value: docs.length, icon: <IconDocument size={22} color="#b91c1c" />, color: "#fef2f2", tc: "#b91c1c" },
        { label: "Total Sesi Chat", value: sessions.length, icon: <IconChat size={22} color="#16a34a" />, color: "#f0fdf4", tc: "#16a34a" },
        { label: "Total Tiket", value: tickets.length, icon: <IconTicket size={22} color="#0284c7" />, color: "#f0f9ff", tc: "#0284c7" },
        { label: "Tiket Pending", value: pending, icon: <IconHourglass size={22} color="#d97706" />, color: "#fffbeb", tc: "#d97706" },
    ];
    return (
        <div>
            <h2 style={{ fontWeight: "800", fontSize: "22px", margin: "0 0 6px" }}>Dashboard</h2>
            <p style={{ color: "#64748b", fontSize: "13px", margin: "0 0 28px" }}>Ringkasan aktivitas Arsy</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: "16px", marginBottom: "32px" }}>
                {stats.map(s => (
                    <div key={s.label} style={{ ...S.card, padding: "20px", background: s.color }}>
                        <div style={{ marginBottom: "8px", display: "flex", alignItems: "center" }}>{s.icon}</div>
                        <div style={{ fontSize: "30px", fontWeight: "900", color: s.tc }}>{s.value}</div>
                        <div style={{ fontSize: "12px", color: "#64748b", fontWeight: "600", marginTop: "2px" }}>{s.label}</div>
                    </div>
                ))}
            </div>
            {/* Recent tickets */}
            <div style={{ ...S.card, overflow: "hidden" }}>
                <div style={{ padding: "18px 20px", borderBottom: "1px solid #f1f5f9" }}>
                    <h3 style={{ fontWeight: "700", fontSize: "14px", margin: 0 }}>Tiket Terbaru</h3>
                </div>
                {tickets.slice(0, 5).map(t => (
                    <div key={t.id} style={{ padding: "14px 20px", borderBottom: "1px solid #f8fafc", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div>
                            <div style={{ fontWeight: "600", fontSize: "13px" }}>{t.name} · <span style={{ color: "#64748b", fontWeight: "400" }}>{t.nim}</span></div>
                            <div style={{ fontSize: "12px", color: "#94a3b8", marginTop: "2px" }}>{t.ticket_no} · {t.prodi}</div>
                        </div>
                        <StatusBadge status={t.status} />
                    </div>
                ))}
            </div>
        </div>
    );
}

// ── KNOWLEDGE BASE ────────────────────────────────────────────
function KnowledgeBase({ docs, isLoadingDocs, uploadState, upload, deleteDoc, resetUploadState, fetchDocs }) {
    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [tab, setTab] = useState("text"); // 'text' | 'pdf'
    const [pdfFile, setPdfFile] = useState(null);
    const [pdfLoading, setPdfLoading] = useState(false);
    const [previewTitle, setPreviewTitle] = useState(null);

    const openPreview = (docTitle) => setPreviewTitle(docTitle);

    const progressPct = uploadState.total > 0 ? Math.round((uploadState.progress / uploadState.total) * 100) : 0;

    const handlePdfChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setPdfFile(file);
        setPdfLoading(true);
        try {
            const text = await extractPdfText(file);
            setContent(text);
            if (!title) setTitle(file.name.replace(".pdf", ""));
        } catch (err) {
            alert("Gagal membaca PDF: " + err.message);
        } finally { setPdfLoading(false); }
    };

    const handleSubmit = async () => {
        if (!title.trim() || !content.trim()) return;
        resetUploadState();
        try { await upload({ title, content, fileType: tab === "pdf" ? "pdf" : "text", pdfFile: tab === "pdf" ? pdfFile : null }); setTitle(""); setContent(""); setPdfFile(null); }
        catch (_) { }
    };

    return (
        <div>
            <h2 style={{ fontWeight: "800", fontSize: "22px", margin: "0 0 6px" }}>Knowledge Base</h2>
            <p style={{ color: "#64748b", fontSize: "13px", margin: "0 0 28px" }}>Upload dan kelola dokumen sumber Arsy</p>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1.6fr", gap: "20px" }}>
                {/* Upload Panel */}
                <div style={{ ...S.card, padding: "22px" }}>
                    <h3 style={{ fontWeight: "700", fontSize: "14px", margin: "0 0 18px", display: "flex", alignItems: "center", gap: "8px" }}>
                        <IconUpload size={16} color="#1e293b" /> Upload Dokumen
                    </h3>

                    {/* Tab switcher */}
                    <div style={{ display: "flex", gap: "4px", background: "#f1f5f9", borderRadius: "9px", padding: "3px", marginBottom: "14px" }}>
                        {["text", "pdf"].map(t => (
                            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: "7px", borderRadius: "7px", border: "none", cursor: "pointer", fontWeight: "700", fontSize: "12px", background: tab === t ? "#fff" : "transparent", color: tab === t ? "#1e293b" : "#64748b", boxShadow: tab === t ? "0 1px 4px rgba(0,0,0,0.08)" : "none", transition: "all 0.15s", display: "flex", alignItems: "center", justifyContent: "center", gap: "4px" }}>
                                {t === "text" ? <><IconEdit size={13} /> Teks</> : <><IconDocument size={13} /> Upload PDF</>}
                            </button>
                        ))}
                    </div>

                    <label style={S.label}>Judul Dokumen</label>
                    <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Panduan Akademik 2024" style={{ ...S.input, marginBottom: "12px" }} onFocus={focusStyle} onBlur={blurStyle} />

                    {tab === "pdf" ? (
                        <div>
                            <label style={S.label}>File PDF</label>
                            <label style={{ display: "block", border: "2px dashed #e2e8f0", borderRadius: "9px", padding: "20px", textAlign: "center", cursor: "pointer", transition: "border-color 0.2s", marginBottom: "12px" }}
                                onMouseEnter={(e) => (e.currentTarget.style.borderColor = "#b91c1c")}
                                onMouseLeave={(e) => (e.currentTarget.style.borderColor = "#e2e8f0")}>
                                <input type="file" accept=".pdf" onChange={handlePdfChange} style={{ display: "none" }} />
                                {pdfLoading ? <div style={{ color: "#94a3b8", fontSize: "13px", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}><IconHourglass size={16} color="#94a3b8" /> Membaca PDF...</div>
                                    : pdfFile ? <div style={{ color: "#16a34a", fontSize: "13px", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}><IconCheckCircle size={16} color="#16a34a" /> {pdfFile.name}</div>
                                        : <div><div style={{ marginBottom: "6px", display: "flex", justifyContent: "center" }}><IconPaperclip size={24} color="#94a3b8" /></div><div style={{ color: "#64748b", fontSize: "13px" }}>Klik untuk pilih file PDF</div></div>}
                            </label>
                        </div>
                    ) : (
                        <div>
                            <label style={S.label}>Konten Dokumen</label>
                            <textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="Paste teks dokumen di sini..." style={{ ...S.input, height: "150px", resize: "vertical", lineHeight: "1.6", marginBottom: "12px" }} onFocus={focusStyle} onBlur={blurStyle} />
                        </div>
                    )}

                    {uploadState.isUploading && (
                        <div style={{ marginBottom: "12px" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "#64748b", marginBottom: "5px" }}>
                                <span>Chunk {uploadState.progress}/{uploadState.total}</span><span>{progressPct}%</span>
                            </div>
                            <div style={{ height: "5px", background: "#f1f5f9", borderRadius: "99px", overflow: "hidden" }}>
                                <div style={{ height: "100%", width: `${progressPct}%`, background: "linear-gradient(90deg,#b91c1c,#ef4444)", borderRadius: "99px", transition: "width 0.3s" }} />
                            </div>
                        </div>
                    )}
                    {uploadState.success && (
                        <div style={{ marginBottom: "12px", padding: "8px 12px", background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: "8px", fontSize: "12px", color: "#16a34a", display: "flex", alignItems: "center", gap: "6px" }}>
                            <IconCheckCircle size={14} color="#16a34a" /> Berhasil diupload!
                        </div>
                    )}
                    {uploadState.error && (
                        <div style={{ marginBottom: "12px", padding: "8px 12px", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: "8px", fontSize: "12px", color: "#dc2626", display: "flex", alignItems: "center", gap: "6px" }}>
                            <IconXCircle size={14} color="#dc2626" /> {uploadState.error}
                        </div>
                    )}

                    {content && <div style={{ fontSize: "11px", color: "#94a3b8", marginBottom: "10px" }}>~{Math.ceil(content.length / 800)} chunks · {content.length.toLocaleString()} karakter</div>}

                    <button onClick={handleSubmit} disabled={uploadState.isUploading || !title.trim() || !content.trim()}
                        style={{ ...S.btn(uploadState.isUploading || !title.trim() || !content.trim() ? "#94a3b8" : "#1e293b"), width: "100%", padding: "12px", cursor: uploadState.isUploading ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}>
                        {uploadState.isUploading ? (
                            <><IconHourglass size={14} color="#fff" /> Embedding... {progressPct}%</>
                        ) : (
                            <><IconZap size={14} color="#fff" /> Embed & Simpan</>
                        )}
                    </button>
                </div>

                {/* Docs Table */}
                <div style={{ ...S.card, overflow: "hidden" }}>
                    <div style={{ padding: "18px 20px", borderBottom: "1px solid #f1f5f9", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <h3 style={{ fontWeight: "700", fontSize: "14px", margin: 0 }}>Document Library</h3>
                        <span style={{ background: "#f1f5f9", color: "#64748b", borderRadius: "20px", padding: "2px 10px", fontSize: "11px", fontWeight: "700" }}>{docs.length} dokumen</span>
                    </div>
                    {isLoadingDocs ? (
                        <div style={{ padding: "40px", textAlign: "center", color: "#94a3b8", fontSize: "13px" }}>Memuat...</div>
                    ) : docs.length === 0 ? (
                        <div style={{ padding: "40px", textAlign: "center" }}>
                            <div style={{ marginBottom: "10px", display: "flex", justifyContent: "center" }}><IconInbox size={36} color="#94a3b8" /></div>
                            <div style={{ color: "#64748b", fontSize: "13px" }}>Belum ada dokumen. Upload dulu!</div>
                        </div>
                    ) : (
                        <table style={{ width: "100%", borderCollapse: "collapse" }}>
                            <thead>
                                <tr style={{ background: "#f8fafc" }}>
                                    {["Judul", "Tipe", "Chunks", "Tanggal", "Aksi"].map(h => (
                                        <th key={h} style={{ padding: "10px 16px", textAlign: "left", fontSize: "10px", fontWeight: "700", color: "#64748b", letterSpacing: "0.5px", textTransform: "uppercase" }}>{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {docs.map(doc => <DocRow key={doc.title} doc={doc} onDelete={deleteDoc} onPreview={openPreview} />)}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
            {previewTitle && <DocumentPreview title={previewTitle} onClose={() => setPreviewTitle(null)} />}
        </div>
    );
}

function DocRow({ doc, onDelete, onPreview }) {
    const [confirming, setConfirming] = useState(false);
    return (
        <tr style={{ borderBottom: "1px solid #f1f5f9" }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "#f8fafc")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>
            <td style={{ padding: "12px 16px", fontSize: "13px", fontWeight: "600" }}>
                <button onClick={() => onPreview?.(doc.title)}
                    style={{ background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: "6px", padding: 0, fontSize: "13px", fontWeight: "600", color: "#1e293b", textAlign: "left" }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = "#b91c1c")}
                    onMouseLeave={(e) => (e.currentTarget.style.color = "#1e293b")}>
                    <IconDocument size={14} color="#64748b" /> {doc.title}
                </button>
            </td>
            <td style={{ padding: "12px 16px" }}>
                <span style={{ background: "#f0f9ff", color: "#0284c7", borderRadius: "20px", padding: "2px 8px", fontSize: "10px", fontWeight: "700" }}>{(doc.file_type || "text").toUpperCase()}</span>
            </td>
            <td style={{ padding: "12px 16px", fontSize: "12px", color: "#64748b" }}>{doc.chunk_count}</td>
            <td style={{ padding: "12px 16px", fontSize: "11px", color: "#94a3b8" }}>{doc.created_at ? new Date(doc.created_at).toLocaleDateString("id-ID") : "-"}</td>
            <td style={{ padding: "12px 16px" }}>
                {confirming ? (
                    <div style={{ display: "flex", gap: "5px" }}>
                        <button onClick={() => { onDelete(doc.title); setConfirming(false); }} style={{ padding: "4px 8px", background: "#fef2f2", color: "#dc2626", border: "1px solid #fecaca", borderRadius: "6px", fontSize: "11px", cursor: "pointer", fontWeight: "600" }}>Hapus</button>
                        <button onClick={() => setConfirming(false)} style={{ padding: "4px 8px", background: "#f8fafc", color: "#64748b", border: "1px solid #e2e8f0", borderRadius: "6px", fontSize: "11px", cursor: "pointer" }}>Batal</button>
                    </div>
                ) : (
                    <button onClick={() => setConfirming(true)} style={{ padding: "4px 10px", background: "transparent", color: "#94a3b8", border: "1px solid #e2e8f0", borderRadius: "6px", fontSize: "11px", cursor: "pointer" }}
                        onMouseEnter={(e) => { e.target.style.background = "#fef2f2"; e.target.style.color = "#dc2626"; e.target.style.borderColor = "#fecaca"; }}
                        onMouseLeave={(e) => { e.target.style.background = "transparent"; e.target.style.color = "#94a3b8"; e.target.style.borderColor = "#e2e8f0"; }}>
                        Hapus
                    </button>
                )}
            </td>
        </tr>
    );
}

// ── DOCUMENT PREVIEW MODAL ────────────────────────────────────
function DocumentPreview({ title, onClose }) {
    const [chunks, setChunks] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        getDocumentChunks(title)
            .then(setChunks)
            .catch(() => setChunks([]))
            .finally(() => setLoading(false));
    }, [title]);

    return (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, animation: "fadeIn 0.2s ease" }}
            onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
            <div style={{ background: "#fff", borderRadius: "16px", width: "660px", maxHeight: "80vh", display: "flex", flexDirection: "column", boxShadow: "0 20px 60px rgba(0,0,0,0.2)", animation: "slideUp 0.3s ease" }}>
                {/* Header */}
                <div style={{ padding: "20px 24px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", flexShrink: 0 }}>
                    <div>
                        <h3 style={{ fontWeight: "700", fontSize: "16px", margin: "0 0 4px", display: "flex", alignItems: "center", gap: "8px" }}>
                            <IconDocument size={18} color="#b91c1c" /> {title}
                        </h3>
                        <span style={{ fontSize: "12px", color: "#64748b" }}>{chunks.length} chunk(s)</span>
                    </div>
                    <button onClick={onClose} style={{ width: "30px", height: "30px", borderRadius: "50%", border: "1px solid #e2e8f0", background: "#f8fafc", cursor: "pointer", fontSize: "16px", display: "flex", alignItems: "center", justifyContent: "center", color: "#64748b" }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = "#fef2f2"; e.currentTarget.style.color = "#dc2626"; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = "#f8fafc"; e.currentTarget.style.color = "#64748b"; }}>×</button>
                </div>
                {/* Content */}
                <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px" }}>
                    {loading ? (
                        <div style={{ textAlign: "center", padding: "40px", color: "#94a3b8", fontSize: "13px" }}>Memuat konten...</div>
                    ) : chunks.length === 0 ? (
                        <div style={{ textAlign: "center", padding: "40px", color: "#94a3b8", fontSize: "13px" }}>Tidak ada konten ditemukan.</div>
                    ) : chunks.map((chunk, i) => (
                        <div key={i} style={{ marginBottom: "16px" }}>
                            <div style={{ fontSize: "10px", fontWeight: "700", color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "6px" }}>Chunk {i + 1}</div>
                            <div style={{ padding: "14px 16px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", fontSize: "13px", lineHeight: "1.7", color: "#1e293b", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                                {chunk}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

// ── CHAT HISTORY ──────────────────────────────────────────────
function ChatHistory({ sessions }) {
    const [search, setSearch] = useState("");
    const [selectedSession, setSelected] = useState(null);
    const [sessionMsgs, setSessionMsgs] = useState([]);
    const [loadingMsgs, setLoadingMsgs] = useState(false);

    const filtered = sessions.filter(s =>
        s.name.toLowerCase().includes(search.toLowerCase()) ||
        s.nim.includes(search) ||
        s.prodi.toLowerCase().includes(search.toLowerCase())
    );

    const openSession = async (s) => {
        setSelected(s); setLoadingMsgs(true);
        try { setSessionMsgs(await getSessionMessages(s.id)); }
        catch (_) { setSessionMsgs([]); }
        finally { setLoadingMsgs(false); }
    };

    return (
        <div>
            <h2 style={{ fontWeight: "800", fontSize: "22px", margin: "0 0 6px" }}>Chat History</h2>
            <p style={{ color: "#64748b", fontSize: "13px", margin: "0 0 20px" }}>Riwayat konsultasi mahasiswa</p>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1.4fr", gap: "20px", height: "calc(100vh - 200px)" }}>
                {/* Session list */}
                <div style={{ ...S.card, overflow: "hidden", display: "flex", flexDirection: "column" }}>
                    <div style={{ padding: "16px 18px", borderBottom: "1px solid #f1f5f9" }}>
                        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama, NIM, atau prodi..." style={{ ...S.input }} onFocus={focusStyle} onBlur={blurStyle} />
                    </div>
                    <div style={{ flex: 1, overflowY: "auto" }}>
                        {filtered.length === 0 ? (
                            <div style={{ padding: "40px", textAlign: "center", color: "#94a3b8", fontSize: "13px" }}>Tidak ada sesi ditemukan.</div>
                        ) : filtered.map(s => (
                            <div key={s.id} onClick={() => openSession(s)}
                                style={{ padding: "14px 18px", borderBottom: "1px solid #f8fafc", cursor: "pointer", transition: "background 0.15s", background: selectedSession?.id === s.id ? "#fef2f2" : "transparent" }}
                                onMouseEnter={(e) => { if (selectedSession?.id !== s.id) e.currentTarget.style.background = "#f8fafc"; }}
                                onMouseLeave={(e) => { if (selectedSession?.id !== s.id) e.currentTarget.style.background = "transparent"; }}>
                                <div style={{ fontWeight: "600", fontSize: "13px", marginBottom: "3px" }}>{s.name}</div>
                                <div style={{ fontSize: "12px", color: "#64748b" }}>{s.nim} · {s.prodi}</div>
                                <div style={{ fontSize: "11px", color: "#94a3b8", marginTop: "3px" }}>
                                    {s.chat_messages?.[0]?.count ?? 0} pesan · {new Date(s.created_at).toLocaleDateString("id-ID")}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Messages view */}
                <div style={{ ...S.card, overflow: "hidden", display: "flex", flexDirection: "column" }}>
                    {!selectedSession ? (
                        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: "10px", color: "#94a3b8" }}>
                            <IconChat size={36} color="#94a3b8" />
                            <div style={{ fontSize: "13px" }}>Pilih sesi untuk melihat percakapan</div>
                        </div>
                    ) : (
                        <>
                            <div style={{ padding: "16px 18px", borderBottom: "1px solid #f1f5f9", background: "#f8fafc" }}>
                                <div style={{ fontWeight: "700", fontSize: "14px" }}>{selectedSession.name}</div>
                                <div style={{ fontSize: "12px", color: "#64748b", display: "flex", alignItems: "center", gap: "4px" }}>
                                    {selectedSession.nim} · {selectedSession.prodi}
                                    {selectedSession.phone && (
                                        <span style={{ display: "inline-flex", alignItems: "center", gap: "3px" }}>
                                            · <IconPhone size={12} color="#64748b" /> {selectedSession.phone}
                                        </span>
                                    )}
                                </div>
                            </div>
                            <div style={{ flex: 1, overflowY: "auto", padding: "14px" }}>
                                {loadingMsgs ? (
                                    <div style={{ textAlign: "center", color: "#94a3b8", fontSize: "13px", padding: "20px" }}>Memuat pesan...</div>
                                ) : sessionMsgs.length === 0 ? (
                                    <div style={{ textAlign: "center", color: "#94a3b8", fontSize: "13px", padding: "20px" }}>Belum ada pesan.</div>
                                ) : sessionMsgs.map((m, i) => (
                                    <div key={i} style={{ marginBottom: "12px" }}>
                                        {m.role !== "user" && (
                                            <div style={{ display: "flex", alignItems: "center", gap: "5px", marginBottom: "4px" }}>
                                                <div style={{ width: "18px", height: "18px", borderRadius: "50%", background: "linear-gradient(135deg,#b91c1c,#7f1d1d)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "9px", color: "#fff", fontWeight: "bold" }}>A</div>
                                                <span style={{ fontSize: "10px", fontWeight: "700", color: "#64748b" }}>ARSY</span>
                                            </div>
                                        )}
                                        {m.role === "user" && (
                                            <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: "5px", marginBottom: "4px" }}>
                                                <span style={{ fontSize: "10px", fontWeight: "700", color: "#64748b" }}>MAHASISWA</span>
                                            </div>
                                        )}
                                        <div style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}>
                                            <div style={{ maxWidth: "80%", padding: "10px 14px", borderRadius: m.role === "user" ? "14px 14px 4px 14px" : "4px 14px 14px 14px", background: m.role === "user" ? "#1e293b" : "#fff", color: m.role === "user" ? "#fff" : "#1e293b", fontSize: "12px", lineHeight: "1.6", border: m.role === "user" ? "none" : "1px solid #e2e8f0", boxShadow: "0 1px 4px rgba(0,0,0,0.06)", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                                                {m.content}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}

// ── SERVICE CENTER (TICKETS) ──────────────────────────────────
function StatusBadge({ status }) {
    const map = {
        pending: ["#fffbeb", "#d97706", <IconHourglass size={12} color="#d97706" />],
        progress: ["#eff6ff", "#2563eb", <IconRefresh size={12} color="#2563eb" />],
        done: ["#f0fdf4", "#16a34a", <IconCheckCircle size={12} color="#16a34a" />]
    };
    const [bg, tc, icon] = map[status] ?? map.pending;
    return (
        <span style={{ background: bg, color: tc, borderRadius: "20px", padding: "3px 10px", fontSize: "11px", fontWeight: "700", display: "inline-flex", alignItems: "center", gap: "4px" }}>
            {icon} {status.charAt(0).toUpperCase() + status.slice(1)}
        </span>
    );
}

function ServiceCenter() {
    const [tickets, setTickets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filterStatus, setFilter] = useState("all");

    const load = async () => { setLoading(true); try { setTickets(await getAllTickets()); } catch (_) { } finally { setLoading(false); } };
    useEffect(() => { load(); }, []);

    const changeStatus = async (id, status) => {
        await updateTicketStatus(id, status);
        setTickets(prev => prev.map(t => t.id === id ? { ...t, status } : t));
    };

    const openWA = (phone, name, ticketNo) => {
        const msg = encodeURIComponent(`Halo ${name}, kami dari SSC Telkom University Surabaya menghubungi kamu terkait tiket ${ticketNo}. Ada yang bisa kami bantu lebih lanjut?`);
        const num = phone.replace(/\D/g, "").replace(/^0/, "62");
        window.open(`https://wa.me/${num}?text=${msg}`, "_blank");
    };

    const filtered = tickets.filter(t => filterStatus === "all" || t.status === filterStatus);

    return (
        <div>
            <h2 style={{ fontWeight: "800", fontSize: "22px", margin: "0 0 6px" }}>Service Center</h2>
            <p style={{ color: "#64748b", fontSize: "13px", margin: "0 0 20px" }}>Tiket bantuan yang membutuhkan tindak lanjut</p>

            <div style={{ display: "flex", gap: "8px", marginBottom: "20px" }}>
                {["all", "pending", "progress", "done"].map(s => (
                    <button key={s} onClick={() => setFilter(s)}
                        style={{
                            padding: "7px 16px", borderRadius: "8px", border: "1.5px solid", cursor: "pointer", fontWeight: "700", fontSize: "12px", transition: "all 0.15s",
                            borderColor: filterStatus === s ? "#1e293b" : "#e2e8f0",
                            background: filterStatus === s ? "#1e293b" : "#fff",
                            color: filterStatus === s ? "#fff" : "#64748b",
                        }}>
                        {s === "all" ? "Semua" : s.charAt(0).toUpperCase() + s.slice(1)}
                        <span style={{ marginLeft: "6px", background: filterStatus === s ? "rgba(255,255,255,0.2)" : "#f1f5f9", borderRadius: "10px", padding: "1px 6px", fontSize: "10px" }}>
                            {s === "all" ? tickets.length : tickets.filter(t => t.status === s).length}
                        </span>
                    </button>
                ))}
            </div>

            <div style={{ ...S.card, overflow: "hidden" }}>
                {loading ? <div style={{ padding: "40px", textAlign: "center", color: "#94a3b8" }}>Memuat tiket...</div>
                    : filtered.length === 0 ? (
                        <div style={{ padding: "40px", textAlign: "center" }}>
                            <div style={{ marginBottom: "10px", display: "flex", justifyContent: "center" }}><IconTicket size={36} color="#94a3b8" /></div>
                            <div style={{ color: "#64748b", fontSize: "13px" }}>Tidak ada tiket.</div>
                        </div>
                    ) : (
                        <table style={{ width: "100%", borderCollapse: "collapse" }}>
                            <thead>
                                <tr style={{ background: "#f8fafc" }}>
                                    {["No. Tiket", "Mahasiswa", "Prodi", "Pertanyaan Terakhir", "Status", "Aksi"].map(h => (
                                        <th key={h} style={{ padding: "10px 16px", textAlign: "left", fontSize: "10px", fontWeight: "700", color: "#64748b", textTransform: "uppercase", letterSpacing: "0.5px" }}>{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.map(t => (
                                    <tr key={t.id} style={{ borderBottom: "1px solid #f1f5f9" }}
                                        onMouseEnter={(e) => (e.currentTarget.style.background = "#f8fafc")}
                                        onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>
                                        <td style={{ padding: "13px 16px", fontSize: "12px", fontFamily: "monospace", fontWeight: "700", color: "#b91c1c" }}>{t.ticket_no}</td>
                                        <td style={{ padding: "13px 16px" }}>
                                            <div style={{ fontWeight: "600", fontSize: "13px" }}>{t.name}</div>
                                            <div style={{ fontSize: "11px", color: "#64748b" }}>{t.nim}</div>
                                        </td>
                                        <td style={{ padding: "13px 16px", fontSize: "12px", color: "#64748b" }}>{t.prodi}</td>
                                        <td style={{ padding: "13px 16px", fontSize: "12px", color: "#475569", maxWidth: "200px" }}>
                                            <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.last_message}</div>
                                        </td>
                                        <td style={{ padding: "13px 16px" }}>
                                            <select value={t.status} onChange={(e) => changeStatus(t.id, e.target.value)}
                                                style={{ padding: "5px 8px", border: "1.5px solid #e2e8f0", borderRadius: "7px", fontSize: "12px", fontWeight: "600", cursor: "pointer", outline: "none", background: "#fff" }}>
                                                <option value="pending">Pending</option>
                                                <option value="progress">Progress</option>
                                                <option value="done">Done</option>
                                            </select>
                                        </td>
                                        <td style={{ padding: "13px 16px" }}>
                                            {t.phone ? (
                                                <button onClick={() => openWA(t.phone, t.name, t.ticket_no)}
                                                    style={{ padding: "6px 12px", background: "#22c55e", color: "#fff", border: "none", borderRadius: "7px", fontSize: "12px", fontWeight: "700", cursor: "pointer", display: "flex", alignItems: "center", gap: "5px" }}>
                                                    <IconPhone size={14} color="#fff" /> WA
                                                </button>
                                            ) : <span style={{ fontSize: "11px", color: "#94a3b8" }}>No. WA kosong</span>}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
            </div>
        </div>
    );
}

// ── BOT SETTINGS ──────────────────────────────────────────────
function BotSettings() {
    const [settings, setSettings] = useState({ system_prompt: "", welcome_message: "", out_of_scope_msg: "", office_hours_start: "08:00", office_hours_end: "16:00" });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);

    useEffect(() => {
        getBotSettings().then(s => { setSettings(s); setLoading(false); }).catch(() => setLoading(false));
    }, []);

    const handleSave = async () => {
        setSaving(true);
        try { await saveBotSettings(settings); setSaved(true); setTimeout(() => setSaved(false), 3000); }
        catch (_) { alert("Gagal menyimpan."); }
        finally { setSaving(false); }
    };

    const Field = ({ label, name, type = "text", rows }) => (
        <div style={{ marginBottom: "20px" }}>
            <label style={S.label}>{label}</label>
            {rows ? (
                <textarea value={settings[name] ?? ""} onChange={(e) => setSettings(p => ({ ...p, [name]: e.target.value }))} rows={rows}
                    style={{ ...S.input, resize: "vertical", lineHeight: "1.6" }} onFocus={focusStyle} onBlur={blurStyle} />
            ) : (
                <input type={type} value={settings[name] ?? ""} onChange={(e) => setSettings(p => ({ ...p, [name]: e.target.value }))}
                    style={S.input} onFocus={focusStyle} onBlur={blurStyle} />
            )}
        </div>
    );

    if (loading) return <div style={{ padding: "40px", textAlign: "center", color: "#94a3b8" }}>Memuat pengaturan...</div>;

    return (
        <div>
            <h2 style={{ fontWeight: "800", fontSize: "22px", margin: "0 0 6px" }}>Bot Settings</h2>
            <p style={{ color: "#64748b", fontSize: "13px", margin: "0 0 28px" }}>Konfigurasi perilaku Arsy tanpa mengubah kode</p>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
                <div style={{ ...S.card, padding: "24px" }}>
                    <h3 style={{ fontWeight: "700", fontSize: "14px", margin: "0 0 18px", display: "flex", alignItems: "center", gap: "8px" }}>
                        <IconChat size={16} color="#1e293b" /> Pesan & Prompt
                    </h3>
                    <Field label="System Prompt (Karakter Arsy)" name="system_prompt" rows={5} />
                    <Field label="Welcome Message" name="welcome_message" rows={3} />
                    <Field label="Out-of-Scope Message" name="out_of_scope_msg" rows={3} />
                </div>
                <div>
                    <div style={{ ...S.card, padding: "24px", marginBottom: "20px" }}>
                        <h3 style={{ fontWeight: "700", fontSize: "14px", margin: "0 0 18px", display: "flex", alignItems: "center", gap: "8px" }}>
                            <IconClockTime size={16} color="#1e293b" /> Jam Layanan SSC
                        </h3>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                            <div>
                                <label style={S.label}>Jam Mulai</label>
                                <input type="time" value={settings.office_hours_start} onChange={(e) => setSettings(p => ({ ...p, office_hours_start: e.target.value }))} style={S.input} />
                            </div>
                            <div>
                                <label style={S.label}>Jam Selesai</label>
                                <input type="time" value={settings.office_hours_end} onChange={(e) => setSettings(p => ({ ...p, office_hours_end: e.target.value }))} style={S.input} />
                            </div>
                        </div>
                        <div style={{ marginTop: "14px", padding: "12px 14px", background: "#f0fdf4", borderRadius: "9px", fontSize: "12px", color: "#16a34a", display: "flex", alignItems: "center", gap: "6px" }}>
                            <IconCheckCircle size={14} color="#16a34a" /> Arsy akan memberitahu mahasiswa bahwa SSC melayani pukul {settings.office_hours_start}–{settings.office_hours_end} WIB
                        </div>
                    </div>
                    <div style={{ ...S.card, padding: "24px" }}>
                        <h3 style={{ fontWeight: "700", fontSize: "14px", margin: "0 0 14px", display: "flex", alignItems: "center", gap: "8px" }}>
                            <IconLightbulb size={16} color="#1e293b" /> Tips Prompt
                        </h3>
                        {["Gunakan {name} untuk menyebut nama mahasiswa di welcome message.", "Jelaskan batasan topik di system prompt agar Arsy tidak menjawab di luar cakupan.", "Out-of-scope message tampil otomatis saat Arsy tidak menemukan jawaban di knowledge base."].map((tip, i) => (
                            <div key={i} style={{ fontSize: "12px", color: "#64748b", marginBottom: "8px", paddingLeft: "12px", borderLeft: "3px solid #e2e8f0" }}>{tip}</div>
                        ))}
                    </div>
                </div>
            </div>

            <div style={{ marginTop: "20px", display: "flex", alignItems: "center", gap: "12px" }}>
                <button onClick={handleSave} disabled={saving} style={{ ...S.btn(), padding: "12px 28px", opacity: saving ? 0.7 : 1, display: "flex", alignItems: "center", gap: "6px" }}>
                    {saving ? "Menyimpan..." : <><IconSave size={14} color="#fff" /> Simpan Perubahan</>}
                </button>
                {saved && (
                    <span style={{ fontSize: "13px", color: "#16a34a", fontWeight: "600", display: "inline-flex", alignItems: "center", gap: "4px" }}>
                        <IconCheckCircle size={14} color="#16a34a" /> Berhasil disimpan!
                    </span>
                )}
            </div>
        </div>
    );
}

// ── MAIN ADMIN PAGE ───────────────────────────────────────────
export function AdminPage({ onBack }) {
    const [isLoggedIn, setIsLoggedIn] = useState(() => sessionStorage.getItem("arsy_admin") === "1");
    const [activeSection, setActiveSection] = useState("overview");
    const { docs, sessions, isLoadingDocs, uploadState, upload, deleteDoc, resetUploadState, fetchDocs } = useAdmin();
    const [tickets, setTickets] = useState([]);

    useEffect(() => {
        if (isLoggedIn) {
            getAllTickets().then(setTickets).catch(() => { });
        }
    }, [isLoggedIn]);

    const handleLogin = () => { sessionStorage.setItem("arsy_admin", "1"); setIsLoggedIn(true); };
    const handleLogout = () => { sessionStorage.removeItem("arsy_admin"); setIsLoggedIn(false); };

    if (!isLoggedIn) return <LoginPage onLogin={handleLogin} />;

    const renderSection = () => {
        switch (activeSection) {
            case "overview": return <Overview docs={docs} sessions={sessions} tickets={tickets} />;
            case "knowledge": return <KnowledgeBase docs={docs} isLoadingDocs={isLoadingDocs} uploadState={uploadState} upload={upload} deleteDoc={deleteDoc} resetUploadState={resetUploadState} fetchDocs={fetchDocs} />;
            case "history": return <ChatHistory sessions={sessions} />;
            case "tickets": return <ServiceCenter />;
            case "botsettings": return <BotSettings />;
            default: return null;
        }
    };

    return (
        <div style={{ display: "flex", minHeight: "100vh", background: "#f8fafc" }}>
            <Sidebar active={activeSection} setActive={setActiveSection} onLogout={handleLogout} onBack={onBack} />
            <main style={{ flex: 1, padding: "32px", overflowY: "auto" }}>
                {renderSection()}
            </main>
        </div>
    );
}