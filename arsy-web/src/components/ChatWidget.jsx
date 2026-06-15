// src/components/ChatWidget.jsx
import { useState, useRef, useEffect } from "react";
import { useChat } from "../hooks/useChat";
import {
    IconDocument, IconUser, IconGraduation, IconBook, IconPhone,
    IconWarning, IconHourglass, IconSend
} from "./Icons";

function SourceBadge({ source }) {
    const style = {
        display: "inline-flex", alignItems: "center", gap: "4px",
        fontSize: "10px", fontFamily: "monospace",
        background: source.fileUrl ? "rgba(185,28,28,0.08)" : "rgba(100,116,139,0.08)",
        color: source.fileUrl ? "#b91c1c" : "#64748b",
        border: `1px solid ${source.fileUrl ? "rgba(185,28,28,0.2)" : "rgba(100,116,139,0.2)"}`,
        borderRadius: "20px",
        padding: "2px 8px", fontWeight: "600",
        textDecoration: "none",
        cursor: source.fileUrl ? "pointer" : "default",
        transition: "all 0.2s",
    };

    if (source.fileUrl) {
        return (
            <a href={source.fileUrl} target="_blank" rel="noopener noreferrer" style={style}
                onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(185,28,28,0.15)"; e.currentTarget.style.transform = "scale(1.02)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(185,28,28,0.08)"; e.currentTarget.style.transform = "scale(1)"; }}>
                <IconDocument size={12} color="#b91c1c" /> {source.title} · {source.similarity}%
            </a>
        );
    }

    return (
        <span style={style}>
            <IconDocument size={12} color="#64748b" /> {source.title} · {source.similarity}%
        </span>
    );
}

function Message({ msg }) {
    const isUser = msg.role === "user";

    const renderLine = (line) => {
        // Parse: **bold**, [text](url), [Download: url], dan plain URLs
        const parts = [];
        // Regex: markdown link, bold, or plain URL
        const regex = /(\*\*(.*?)\*\*)|(\[([^\]]+)\]\(([^)]+)\))|(\[Download:\s*([^\]]+)\])|(https?:\/\/[^\s<>"'\)\]]+)/g;
        let lastIndex = 0;
        let match;

        while ((match = regex.exec(line)) !== null) {
            // Text sebelum match
            if (match.index > lastIndex) {
                parts.push(<span key={`t${lastIndex}`}>{line.slice(lastIndex, match.index)}</span>);
            }
            if (match[1]) {
                // **bold**
                parts.push(<strong key={`b${match.index}`}>{match[2]}</strong>);
            } else if (match[3]) {
                // [text](url)
                parts.push(
                    <a key={`a${match.index}`} href={match[5]} target="_blank" rel="noopener noreferrer"
                        style={{ color: isUser ? "#fca5a5" : "#b91c1c", textDecoration: "underline", fontWeight: "500" }}>
                        {match[4]}
                    </a>
                );
            } else if (match[6]) {
                // [Download: url]
                parts.push(
                    <a key={`d${match.index}`} href={match[7]?.trim()} target="_blank" rel="noopener noreferrer"
                        style={{ display: "inline-flex", alignItems: "center", gap: "4px", padding: "4px 10px", background: isUser ? "rgba(255,255,255,0.15)" : "#fef2f2", color: isUser ? "#fff" : "#b91c1c", borderRadius: "8px", fontSize: "11px", fontWeight: "600", textDecoration: "none", border: isUser ? "1px solid rgba(255,255,255,0.3)" : "1px solid #fecaca", margin: "2px 0" }}>
                        <IconDocument size={12} color={isUser ? "#fff" : "#b91c1c"} /> Download PDF
                    </a>
                );
            } else if (match[8]) {
                // plain URL
                parts.push(
                    <a key={`u${match.index}`} href={match[8]} target="_blank" rel="noopener noreferrer"
                        style={{ color: isUser ? "#fca5a5" : "#b91c1c", textDecoration: "underline", wordBreak: "break-all" }}>
                        {match[8].length > 50 ? match[8].slice(0, 50) + "..." : match[8]}
                    </a>
                );
            }
            lastIndex = match.index + match[0].length;
        }
        if (lastIndex < line.length) {
            parts.push(<span key={`e${lastIndex}`}>{line.slice(lastIndex)}</span>);
        }
        return parts.length > 0 ? parts : line;
    };

    const renderContent = (text) => {
        return text.split("\n").map((line, i) => (
            <span key={i} style={{ display: "block" }}>
                {line.startsWith("- ") || line.startsWith("• ")
                    ? <span style={{ paddingLeft: "12px" }}>• {renderLine(line.slice(2))}</span>
                    : line === "" ? <br /> : renderLine(line)
                }
            </span>
        ));
    };

    return (
        <div style={{ display: "flex", flexDirection: "column", alignItems: isUser ? "flex-end" : "flex-start", marginBottom: "14px" }}>
            {!isUser && (
                <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "5px" }}>
                    <div style={{ width: "22px", height: "22px", borderRadius: "50%", background: "linear-gradient(135deg, #b91c1c, #7f1d1d)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "11px", color: "#fff", fontWeight: "bold" }}>A</div>
                    <span style={{ fontSize: "10px", fontWeight: "700", color: "#64748b", letterSpacing: "0.5px" }}>ARSY</span>
                </div>
            )}
            <div style={{
                maxWidth: "85%", padding: "10px 14px",
                borderRadius: isUser ? "16px 16px 4px 16px" : "4px 16px 16px 16px",
                background: isUser ? "linear-gradient(135deg, #b91c1c, #991b1b)" : "#fff",
                color: isUser ? "#fff" : "#1e293b", fontSize: "13px", lineHeight: "1.6",
                boxShadow: isUser ? "0 2px 10px rgba(185,28,28,0.25)" : "0 1px 6px rgba(0,0,0,0.07)",
                border: isUser ? "none" : "1px solid #e2e8f0",
            }}>
                {renderContent(msg.content)}
            </div>
            {!isUser && msg.sources?.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "4px", marginTop: "5px", maxWidth: "85%" }}>
                    {msg.sources.map((s, i) => <SourceBadge key={i} source={s} />)}
                </div>
            )}
        </div>
    );
}

function UserForm({ onSubmit }) {
    const [form, setForm] = useState({ name: "", nim: "", prodi: "", phone: "" });
    const [loading, setLoading] = useState(false);
    const [err, setErr] = useState("");

    const handle = async (e) => {
        e.preventDefault();
        if (!form.name.trim() || !form.nim.trim() || !form.prodi.trim() || !form.phone.trim()) {
            setErr("Semua field wajib diisi termasuk No. WhatsApp.");
            return;
        }
        setErr(""); setLoading(true);
        try { await onSubmit(form); }
        catch (error) {
            console.error("Form submit error:", error);
            const msg = error?.message || "";
            if (msg.includes("permission") || msg.includes("RLS") || msg.includes("policy")) {
                setErr("Error database: Jalankan rls_fix.sql di Supabase SQL Editor.");
            } else if (msg.includes("JWT") || msg.includes("anon")) {
                setErr("Error: VITE_SUPABASE_ANON_KEY tidak valid.");
            } else {
                setErr("Gagal memulai sesi: " + (msg || "Periksa koneksi dan konfigurasi .env"));
            }
        }
        finally { setLoading(false); }
    };

    const fields = [
        { key: "name", placeholder: "Nama Lengkap *", icon: <IconUser size={16} color="#94a3b8" />, required: true },
        { key: "nim", placeholder: "NIM *", icon: <IconGraduation size={16} color="#94a3b8" />, required: true },
        { key: "prodi", placeholder: "Program Studi *", icon: <IconBook size={16} color="#94a3b8" />, required: true },
        { key: "phone", placeholder: "No. WhatsApp (contoh: 08123456789) *", icon: <IconPhone size={16} color="#94a3b8" />, required: true },
    ];

    return (
        <div style={{ padding: "28px 22px", flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", background: "linear-gradient(180deg,#fff9f9,#fff)" }}>
            <div style={{ textAlign: "center", marginBottom: "24px" }}>
                <div style={{ width: "52px", height: "52px", borderRadius: "50%", background: "linear-gradient(135deg,#b91c1c,#7f1d1d)", margin: "0 auto 14px", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 16px rgba(185,28,28,0.3)" }}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M18.11 12.68a3 3 0 0 0-4.24 0L12 14.56" />
                        <path d="m10.12 10.12 4-4a3 3 0 1 1 4.24 4.24" />
                        <path d="m14.56 12-4 4a3 3 0 1 1-4.24-4.24" />
                        <path d="m6.32 14.32-1.44-1.44a3 3 0 0 1 4.24-4.24l1.44 1.44" />
                        <path d="m9 17 1 1a3 3 0 0 0 4.24 0l.56-.56" />
                        <path d="M3 21c0 0 2.77-1.94 4-4" />
                    </svg>
                </div>
                <h3 style={{ fontWeight: "800", fontSize: "18px", margin: "0 0 6px" }}>Halo, Mahasiswa!</h3>
                <p style={{ fontSize: "12px", color: "#64748b", margin: 0 }}>Isi data diri untuk memulai konsultasi akademik</p>
            </div>

            <form onSubmit={handle} style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {fields.map(({ key, placeholder, icon }) => (
                    <div key={key} style={{ position: "relative" }}>
                        <span style={{ position: "absolute", left: "11px", top: "50%", transform: "translateY(-50%)", display: "flex", alignItems: "center" }}>{icon}</span>
                        <input
                            type={key === "phone" ? "tel" : "text"}
                            placeholder={placeholder}
                            value={form[key]}
                            onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                            style={{ width: "100%", padding: "11px 11px 11px 36px", border: "1.5px solid #e2e8f0", borderRadius: "9px", fontSize: "13px", outline: "none", boxSizing: "border-box", fontFamily: "inherit", transition: "border-color 0.2s" }}
                            onFocus={(e) => (e.target.style.borderColor = "#b91c1c")}
                            onBlur={(e) => (e.target.style.borderColor = "#e2e8f0")}
                        />
                    </div>
                ))}

                {err && (
                    <div style={{ fontSize: "12px", color: "#dc2626", padding: "8px 12px", background: "#fef2f2", borderRadius: "8px", border: "1px solid #fecaca", display: "flex", alignItems: "center", gap: "6px" }}>
                        <IconWarning size={14} color="#dc2626" /> {err}
                    </div>
                )}

                <button
                    type="submit"
                    disabled={loading || !form.name || !form.nim || !form.prodi || !form.phone}
                    style={{
                        marginTop: "6px", padding: "13px",
                        background: loading ? "#94a3b8" : "linear-gradient(135deg,#b91c1c,#991b1b)",
                        color: "#fff", border: "none", borderRadius: "9px",
                        fontWeight: "700", fontSize: "14px",
                        cursor: loading ? "not-allowed" : "pointer",
                        boxShadow: loading ? "none" : "0 4px 14px rgba(185,28,28,0.25)",
                        transition: "all 0.2s",
                        display: "flex", alignItems: "center", justifyContent: "center", gap: "6px",
                    }}
                >
                    {loading ? (
                        <><IconHourglass size={16} color="#fff" /> Memulai sesi...</>
                    ) : "Mulai Konsultasi →"}
                </button>
            </form>
        </div>
    );
}

export function ChatWidget({ onClose }) {
    const { messages, isLoading, error, initSession, sendMessage } = useChat();
    const [phase, setPhase] = useState("form");
    const [input, setInput] = useState("");
    const bottomRef = useRef(null);
    const inputRef = useRef(null);

    useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, isLoading]);

    const handleFormSubmit = async (userData) => {
        await initSession(userData);
        setPhase("chat");
        setTimeout(() => inputRef.current?.focus(), 150);
    };

    const handleSend = async () => {
        if (!input.trim() || isLoading) return;
        const msg = input; setInput("");
        await sendMessage(msg);
    };

    return (
        <div style={{
            position: "fixed", bottom: "24px", right: "24px",
            width: "370px", height: "600px", background: "#fff",
            borderRadius: "18px", display: "flex", flexDirection: "column",
            boxShadow: "0 20px 60px rgba(0,0,0,0.15),0 0 0 1px rgba(0,0,0,0.06)",
            zIndex: 1000, overflow: "hidden",
            animation: "slideUp 0.4s cubic-bezier(0.34,1.56,0.64,1)",
        }}>
            {/* Header */}
            <div style={{ background: "linear-gradient(135deg,#1e293b,#0f172a)", padding: "14px 18px", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <div style={{ width: "34px", height: "34px", borderRadius: "50%", background: "linear-gradient(135deg,#b91c1c,#7f1d1d)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "900", color: "#fff", fontSize: "15px" }}>A</div>
                    <div>
                        <div style={{ color: "#fff", fontWeight: "800", fontSize: "14px" }}>Arsy</div>
                        <div style={{ color: "#94a3b8", fontSize: "10px", display: "flex", alignItems: "center", gap: "4px" }}>
                            <span style={{ width: "5px", height: "5px", borderRadius: "50%", background: "#22c55e", display: "inline-block" }} />
                            SSC Academic Assistant
                        </div>
                    </div>
                </div>
                <button onClick={onClose} style={{ width: "26px", height: "26px", borderRadius: "50%", background: "rgba(255,255,255,0.1)", border: "none", color: "#fff", fontSize: "16px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>×</button>
            </div>

            {phase === "form" ? (
                <UserForm onSubmit={handleFormSubmit} />
            ) : (
                <>
                    <div style={{ flex: 1, overflowY: "auto", padding: "16px 14px", background: "#f8fafc", scrollbarWidth: "thin" }}>
                        {messages.map((m, i) => <Message key={i} msg={m} />)}
                        {isLoading && (
                            <div style={{ display: "flex", alignItems: "center", gap: "8px", padding: "2px 0" }}>
                                <div style={{ width: "22px", height: "22px", borderRadius: "50%", background: "linear-gradient(135deg,#b91c1c,#7f1d1d)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "11px", color: "#fff" }}>A</div>
                                <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "4px 16px 16px 16px", padding: "10px 14px", display: "flex", gap: "4px", boxShadow: "0 1px 6px rgba(0,0,0,0.06)" }}>
                                    {[0, 1, 2].map(i => (
                                        <span key={i} style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#94a3b8", animation: `bounce 1.2s ease-in-out ${i * 0.2}s infinite`, display: "inline-block" }} />
                                    ))}
                                </div>
                            </div>
                        )}
                        <div ref={bottomRef} />
                    </div>
                    <div style={{ padding: "10px 14px", borderTop: "1px solid #e2e8f0", background: "#fff", display: "flex", gap: "8px", flexShrink: 0 }}>
                        <input
                            ref={inputRef}
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
                            placeholder="Tanya tentang akademik SSC..."
                            style={{ flex: 1, padding: "9px 13px", border: "1.5px solid #e2e8f0", borderRadius: "9px", fontSize: "13px", outline: "none", fontFamily: "inherit", transition: "border-color 0.2s" }}
                            onFocus={(e) => (e.target.style.borderColor = "#b91c1c")}
                            onBlur={(e) => (e.target.style.borderColor = "#e2e8f0")}
                        />
                        <button
                            onClick={handleSend}
                            disabled={!input.trim() || isLoading}
                            style={{ width: "38px", height: "38px", borderRadius: "9px", background: !input.trim() || isLoading ? "#e2e8f0" : "linear-gradient(135deg,#b91c1c,#991b1b)", border: "none", color: !input.trim() || isLoading ? "#94a3b8" : "#fff", cursor: !input.trim() || isLoading ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "all 0.2s" }}
                        >
                            <IconSend size={16} />
                        </button>
                    </div>
                </>
            )}
        </div>
    );
}