// src/pages/LandingPage.jsx
import { useState } from "react";
import {
    IconSearch, IconFolder, IconDatabase, IconClock, IconTicket, IconShield,
    IconDocument, IconZap, IconQuestion, IconHash, IconSearchDoc, IconSparkles,
    IconBot, IconPhone, IconHourglass
} from "../components/Icons";

// Gunakan foto kampus Telkom University Surabaya
// Ganti URL ini dengan foto kampus kamu yang sebenarnya
const CAMPUS_PHOTO = "https://images.unsplash.com/photo-1562774053-701939374585?w=1400&q=80";

const FEATURES = [
    { icon: <IconSearch size={26} color="#b91c1c" />, title: "RAG Architecture", desc: "Arsy tidak mengarang jawaban. Setiap respons diambil langsung dari dokumen resmi SSC yang telah diindeks menggunakan vector embedding.", color: "#fef2f2", accent: "#b91c1c" },
    { icon: <IconFolder size={26} color="#0284c7" />, title: "Knowledge Base Resmi", desc: "Admin SSC dapat mengupload dokumen baru kapan saja. Arsy langsung memprosesnya menjadi chunks yang bisa dicari secara semantik.", color: "#f0f9ff", accent: "#0284c7" },
    { icon: <IconDatabase size={26} color="#16a34a" />, title: "Histori Tersimpan", desc: "Setiap sesi konsultasi disimpan di database. Tim SSC dapat memonitor topik yang paling sering ditanyakan mahasiswa.", color: "#f0fdf4", accent: "#16a34a" },
    { icon: <IconClock size={26} color="#9333ea" />, title: "Layanan 24/7", desc: "Tidak perlu menunggu jam kerja. Arsy siap membantu urusan akademikmu kapan saja, di mana saja.", color: "#fdf4ff", accent: "#9333ea" },
    { icon: <IconTicket size={26} color="#d97706" />, title: "Tiket Otomatis", desc: "Jika Arsy tidak bisa menjawab, tiket bantuan dibuat otomatis dan tim SSC akan menghubungimu melalui WhatsApp.", color: "#fffbeb", accent: "#d97706" },
    { icon: <IconShield size={26} color="#475569" />, title: "Data Aman", desc: "Data konsultasi kamu disimpan secara aman di server Supabase dan hanya dapat diakses oleh tim SSC yang berwenang.", color: "#f8fafc", accent: "#475569" },
];

const STEPS = [
    { step: "01", icon: <IconQuestion size={26} color="#fca5a5" />, title: "Kamu Bertanya", desc: "Ketik pertanyaan akademik apapun" },
    { step: "02", icon: <IconHash size={26} color="#fca5a5" />, title: "Embedding", desc: "Pertanyaan diubah jadi vector matematis" },
    { step: "03", icon: <IconSearchDoc size={26} color="#fca5a5" />, title: "Retrieval", desc: "Dokumen paling relevan dicari di database" },
    { step: "04", icon: <IconSparkles size={26} color="#fca5a5" />, title: "Jawaban Akurat", desc: "AI menjawab berdasarkan konteks dokumen" },
];

const FAQS = [
    { q: "Apa itu Arsy?", a: "Arsy adalah asisten akademik digital SSC Telkom University Surabaya yang menggunakan teknologi RAG (Retrieval-Augmented Generation). Arsy menjawab berdasarkan dokumen resmi SSC." },
    { q: "Bagaimana cara kerja RAG?", a: "Ketika kamu bertanya, Arsy mengubah pertanyaanmu menjadi vector matematis, lalu mencari bagian dokumen yang paling mirip secara semantik, kemudian menggunakannya sebagai konteks jawaban." },
    { q: "Apakah Arsy menyimpan data saya?", a: "Kami menyimpan nama, NIM, dan program studi hanya untuk keperluan statistik layanan SSC. Data chat tidak dibagikan ke pihak ketiga." },
    { q: "Bagaimana jika Arsy tidak bisa menjawab?", a: "Arsy akan membuat tiket bantuan secara otomatis dan staf SSC akan menghubungimu melalui WhatsApp untuk membantu lebih lanjut." },
    { q: "Kapan SSC bisa dihubungi?", a: "SSC melayani konsultasi pada hari Senin–Jumat pukul 08.00–16.00 WIB. Di luar jam tersebut, Arsy tetap siap membantu secara otomatis." },
];

function FAQItem({ faq }) {
    const [open, setOpen] = useState(false);
    return (
        <div style={{ borderBottom: "1px solid #f1f5f9" }}>
            <button onClick={() => setOpen(o => !o)} style={{ width: "100%", textAlign: "left", padding: "18px 0", background: "transparent", border: "none", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px" }}>
                <span style={{ fontWeight: "600", fontSize: "15px", color: "#1e293b" }}>{faq.q}</span>
                <span style={{ fontSize: "20px", color: "#94a3b8", transform: open ? "rotate(45deg)" : "rotate(0)", transition: "transform 0.2s", flexShrink: 0 }}>+</span>
            </button>
            {open && <div style={{ paddingBottom: "16px", fontSize: "14px", color: "#64748b", lineHeight: "1.7" }}>{faq.a}</div>}
        </div>
    );
}

const scrollTo = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
};

const STATS_BAR = [
    { icon: <IconDocument size={20} color="#b91c1c" />, title: "Dokumen SSC", sub: "Terindeks lengkap" },
    { icon: <IconZap size={20} color="#d97706" />, title: "Respons Cepat", sub: "< 3 detik" },
    { icon: <IconShield size={20} color="#16a34a" />, title: "Data Aman", sub: "Encrypted & private" },
];

const TICKET_FLOW_STEPS = [
    { icon: <IconBot size={18} color="#b91c1c" />, text: "Arsy tidak menemukan jawaban" },
    { icon: <IconTicket size={18} color="#b91c1c" />, text: "Tiket dibuat otomatis" },
    { icon: <IconPhone size={18} color="#b91c1c" />, text: "Tim SSC menghubungi via WA" },
];

export function LandingPage({ onOpenChat }) {
    return (
        <div style={{ maxWidth: "1100px", margin: "0 auto" }}>

            {/* ── HERO ─────────────────────────────────────────────── */}
            <section style={{ position: "relative", marginBottom: "0", borderRadius: "20px", overflow: "hidden", marginTop: "8px" }}>
                {/* Campus photo background — only behind the text area */}
                <div style={{
                    position: "relative",
                    backgroundImage: `url(${CAMPUS_PHOTO})`,
                    backgroundSize: "cover",
                    backgroundPosition: "center 30%",
                    minHeight: "520px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: "20px",
                }}>
                    {/* Dark overlay */}
                    <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.7) 60%, rgba(248,250,252,0) 100%)", borderRadius: "20px" }} />

                    {/* Hero content */}
                    <div style={{ position: "relative", zIndex: 1, textAlign: "center", padding: "60px 24px 100px" }}>
                        <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "rgba(255,255,255,0.15)", backdropFilter: "blur(8px)", border: "1px solid rgba(255,255,255,0.25)", borderRadius: "20px", padding: "6px 14px", fontSize: "11px", fontWeight: "700", color: "#fff", marginBottom: "24px", letterSpacing: "1px" }}>
                            <span style={{ width: "6px", height: "6px", background: "#22c55e", borderRadius: "50%", display: "inline-block" }} />
                            ARSY IS ONLINE · SSC TELKOM UNIVERSITY SURABAYA
                        </div>
                        <h1 style={{ fontSize: "clamp(36px,5vw,64px)", fontWeight: "800", lineHeight: "1.1", margin: "0 0 20px", color: "#fff", letterSpacing: "-1px" }}>
                            Asisten Akademik<br />
                            <span style={{ color: "#fca5a5" }}>SSC</span> yang Pintar.
                        </h1>
                        <p style={{ fontSize: "17px", color: "rgba(255,255,255,0.8)", maxWidth: "500px", margin: "0 auto 36px", lineHeight: "1.6" }}>
                            Tanya apa saja tentang akademik Telkom University Surabaya.
                        </p>
                        <div style={{ display: "flex", justifyContent: "center", gap: "12px", flexWrap: "wrap" }}>
                            <button onClick={onOpenChat} style={{ padding: "13px 28px", background: "#b91c1c", color: "#fff", border: "none", borderRadius: "10px", fontWeight: "700", fontSize: "15px", cursor: "pointer", boxShadow: "0 4px 20px rgba(185,28,28,0.4)", transition: "all 0.2s" }}
                                onMouseEnter={(e) => { e.target.style.background = "#991b1b"; e.target.style.transform = "translateY(-2px)"; }}
                                onMouseLeave={(e) => { e.target.style.background = "#b91c1c"; e.target.style.transform = "translateY(0)"; }}>
                                Tanya Arsy Sekarang →
                            </button>
                            <button onClick={() => scrollTo("fitur")} style={{ padding: "13px 24px", background: "rgba(255,255,255,0.15)", backdropFilter: "blur(8px)", color: "#fff", border: "1.5px solid rgba(255,255,255,0.3)", borderRadius: "10px", fontWeight: "600", fontSize: "15px", cursor: "pointer", transition: "all 0.2s" }}
                                onMouseEnter={(e) => { e.target.style.background = "rgba(255,255,255,0.25)"; }}
                                onMouseLeave={(e) => { e.target.style.background = "rgba(255,255,255,0.15)"; }}>
                                Pelajari Fitur
                            </button>
                        </div>
                    </div>
                </div>

                {/* Stats bar below hero */}
                <div style={{ background: "#fff", borderRadius: "0 0 20px 20px", padding: "20px 32px", display: "grid", gridTemplateColumns: "repeat(3,1fr)", borderTop: "1px solid #f1f5f9", boxShadow: "0 4px 16px rgba(0,0,0,0.06)" }}>
                    {STATS_BAR.map(({ icon, title, sub }) => (
                        <div key={title} style={{ textAlign: "center", padding: "4px", display: "flex", flexDirection: "column", alignItems: "center" }}>
                            <div style={{ marginBottom: "6px", display: "flex", alignItems: "center", justifyContent: "center" }}>{icon}</div>
                            <div style={{ fontWeight: "700", fontSize: "14px" }}>{title}</div>
                            <div style={{ color: "#94a3b8", fontSize: "12px" }}>{sub}</div>
                        </div>
                    ))}
                </div>
            </section>

            {/* ── FEATURES ─────────────────────────────────────────── */}
            <section id="fitur" style={{ padding: "80px 0 60px" }}>
                <div style={{ textAlign: "center", marginBottom: "48px" }}>
                    <div style={{ display: "inline-block", background: "#fef2f2", color: "#b91c1c", borderRadius: "20px", padding: "5px 14px", fontSize: "12px", fontWeight: "700", marginBottom: "14px", letterSpacing: "0.5px" }}>FITUR UNGGULAN</div>
                    <h2 style={{ fontWeight: "800", fontSize: "34px", margin: "0 0 12px", letterSpacing: "-0.5px" }}>Kenapa Arsy?</h2>
                    <p style={{ color: "#64748b", fontSize: "15px", maxWidth: "480px", margin: "0 auto" }}>Bukan chatbot biasa. Dibangun dengan RAG agar jawaban selalu akurat dan dapat dipertanggungjawabkan.</p>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: "18px" }}>
                    {FEATURES.map(f => (
                        <div key={f.title} style={{ background: f.color, borderRadius: "14px", padding: "24px", border: "1px solid rgba(0,0,0,0.03)", transition: "transform 0.2s, box-shadow 0.2s" }}
                            onMouseEnter={(e) => { e.currentTarget.style.transform = "translateY(-3px)"; e.currentTarget.style.boxShadow = "0 8px 24px rgba(0,0,0,0.08)"; }}
                            onMouseLeave={(e) => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = "none"; }}>
                            <div style={{ marginBottom: "12px", display: "flex", alignItems: "center" }}>{f.icon}</div>
                            <h3 style={{ fontWeight: "700", fontSize: "15px", margin: "0 0 8px", color: f.accent }}>{f.title}</h3>
                            <p style={{ fontSize: "13px", color: "#475569", lineHeight: "1.6", margin: 0 }}>{f.desc}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* ── HOW IT WORKS ─────────────────────────────────────── */}
            <section style={{ padding: "0 0 80px" }}>
                <div style={{ background: "#1e293b", borderRadius: "20px", padding: "56px 48px", textAlign: "center" }}>
                    <div style={{ display: "inline-block", background: "rgba(185,28,28,0.2)", color: "#fca5a5", borderRadius: "20px", padding: "5px 14px", fontSize: "12px", fontWeight: "700", marginBottom: "16px", letterSpacing: "0.5px" }}>CARA KERJA</div>
                    <h2 style={{ fontWeight: "800", fontSize: "30px", color: "#fff", margin: "0 0 12px", letterSpacing: "-0.5px" }}>RAG Pipeline</h2>
                    <p style={{ color: "#94a3b8", fontSize: "14px", marginBottom: "48px" }}>4 langkah untuk jawaban yang akurat dan terpercaya</p>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: "0", position: "relative" }}>
                        {STEPS.map((s, i) => (
                            <div key={s.step} style={{ padding: "0 16px", position: "relative" }}>
                                {i < 3 && <div style={{ position: "absolute", right: 0, top: "40px", color: "#334155", fontSize: "20px", zIndex: 1 }}>→</div>}
                                <div style={{ width: "64px", height: "64px", borderRadius: "50%", background: "rgba(185,28,28,0.15)", border: "2px solid rgba(185,28,28,0.3)", margin: "0 auto 16px", display: "flex", alignItems: "center", justifyContent: "center" }}>{s.icon}</div>
                                <div style={{ fontFamily: "monospace", fontSize: "10px", fontWeight: "700", color: "#b91c1c", marginBottom: "8px", letterSpacing: "1px" }}>STEP {s.step}</div>
                                <div style={{ fontWeight: "700", fontSize: "14px", color: "#fff", marginBottom: "6px" }}>{s.title}</div>
                                <div style={{ fontSize: "12px", color: "#64748b", lineHeight: "1.5" }}>{s.desc}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ── TICKET FLOW ───────────────────────────────────────── */}
            <section style={{ marginBottom: "80px" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", alignItems: "center" }}>
                    <div>
                        <div style={{ display: "inline-block", background: "#fffbeb", color: "#d97706", borderRadius: "20px", padding: "5px 14px", fontSize: "12px", fontWeight: "700", marginBottom: "16px", letterSpacing: "0.5px" }}>SERVICE CENTER</div>
                        <h2 style={{ fontWeight: "800", fontSize: "30px", margin: "0 0 14px", letterSpacing: "-0.5px" }}>Tidak bisa dijawab?<br />Tiket otomatis!</h2>
                        <p style={{ color: "#64748b", fontSize: "14px", lineHeight: "1.7", margin: "0 0 24px" }}>Ketika Arsy tidak menemukan jawaban di knowledge base, sistem akan otomatis membuat tiket bantuan. Tim SSC akan segera menghubungimu via WhatsApp.</p>
                        {TICKET_FLOW_STEPS.map(({ icon, text }) => (
                            <div key={text} style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "12px" }}>
                                <div style={{ width: "36px", height: "36px", background: "#fef2f2", borderRadius: "9px", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{icon}</div>
                                <div style={{ fontWeight: "600", fontSize: "14px", color: "#1e293b" }}>{text}</div>
                            </div>
                        ))}
                    </div>
                    <div style={{ background: "#f8fafc", borderRadius: "16px", padding: "28px", border: "1px solid #e2e8f0" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                            <span style={{ fontWeight: "700", fontSize: "13px" }}>Contoh Tiket</span>
                            <span style={{ background: "#fffbeb", color: "#d97706", borderRadius: "20px", padding: "3px 10px", fontSize: "11px", fontWeight: "700", display: "inline-flex", alignItems: "center", gap: "4px" }}>
                                <IconHourglass size={12} color="#d97706" /> Pending
                            </span>
                        </div>
                        {[["No. Tiket", "TKT-20240609-0001"], ["Nama", "Ahmad Nunu Gustama"], ["NIM", "1204230051"], ["Prodi", "Sistem Informasi"], ["Pertanyaan", "Bagaimana prosedur cuti akademik?"]].map(([k, v]) => (
                            <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #e2e8f0", fontSize: "13px" }}>
                                <span style={{ color: "#64748b" }}>{k}</span>
                                <span style={{ fontWeight: "600", color: k === "No. Tiket" ? "#b91c1c" : "#1e293b", fontFamily: k === "No. Tiket" ? "monospace" : "inherit" }}>{v}</span>
                            </div>
                        ))}
                        <button style={{ width: "100%", marginTop: "16px", padding: "11px", background: "#22c55e", color: "#fff", border: "none", borderRadius: "9px", fontWeight: "700", fontSize: "13px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}>
                            <IconPhone size={16} color="#fff" /> Hubungi via WhatsApp
                        </button>
                    </div>
                </div>
            </section>

            {/* ── FAQ ──────────────────────────────────────────────── */}
            <section id="faq" style={{ marginBottom: "80px" }}>
                <div style={{ textAlign: "center", marginBottom: "40px" }}>
                    <div style={{ display: "inline-block", background: "#f0f9ff", color: "#0284c7", borderRadius: "20px", padding: "5px 14px", fontSize: "12px", fontWeight: "700", marginBottom: "14px", letterSpacing: "0.5px" }}>FAQ</div>
                    <h2 style={{ fontWeight: "800", fontSize: "30px", margin: 0, letterSpacing: "-0.5px" }}>Pertanyaan Umum</h2>
                </div>
                <div style={{ background: "#fff", borderRadius: "16px", padding: "8px 40px 8px", border: "1px solid #e2e8f0", boxShadow: "0 2px 12px rgba(0,0,0,0.04)" }}>
                    {FAQS.map((faq, i) => <FAQItem key={i} faq={faq} />)}
                </div>
            </section>

            {/* ── CTA ──────────────────────────────────────────────── */}
            <section style={{ marginBottom: "80px", background: "linear-gradient(135deg,#b91c1c,#7f1d1d)", borderRadius: "20px", padding: "60px 40px", textAlign: "center", position: "relative", overflow: "hidden" }}>
                <div style={{ position: "absolute", top: "-60px", right: "-60px", width: "200px", height: "200px", background: "rgba(255,255,255,0.06)", borderRadius: "50%" }} />
                <div style={{ position: "absolute", bottom: "-40px", left: "-40px", width: "160px", height: "160px", background: "rgba(255,255,255,0.04)", borderRadius: "50%" }} />
                <div style={{ position: "relative", zIndex: 1 }}>
                    <h2 style={{ fontWeight: "800", fontSize: "32px", color: "#fff", margin: "0 0 14px", letterSpacing: "-0.5px" }}>Siap Konsultasi Sekarang?</h2>
                    <p style={{ color: "rgba(255,255,255,0.75)", fontSize: "15px", marginBottom: "28px" }}>Arsy siap membantu 24/7. Tidak perlu menunggu jam kerja.</p>
                    <button onClick={onOpenChat} style={{ padding: "14px 32px", background: "#fff", color: "#b91c1c", border: "none", borderRadius: "10px", fontWeight: "800", fontSize: "15px", cursor: "pointer", boxShadow: "0 4px 20px rgba(0,0,0,0.15)", transition: "all 0.2s" }}
                        onMouseEnter={(e) => { e.target.style.transform = "translateY(-2px)"; e.target.style.boxShadow = "0 8px 28px rgba(0,0,0,0.2)"; }}
                        onMouseLeave={(e) => { e.target.style.transform = "translateY(0)"; e.target.style.boxShadow = "0 4px 20px rgba(0,0,0,0.15)"; }}>
                        Mulai Chat dengan Arsy →
                    </button>
                </div>
            </section>
        </div>
    );
}