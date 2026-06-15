// src/App.jsx
import { useState } from "react";
import { LandingPage } from "./pages/LandingPage";
import { AdminPage } from "./pages/AdminPage";
import { ChatWidget } from "./components/ChatWidget";
import { IconMessageCircle } from "./components/Icons";

const GLOBAL_STYLES = `
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
    background: #f8fafc;
    color: #1e293b;
    -webkit-font-smoothing: antialiased;
  }

  html { scroll-behavior: smooth; }

  @keyframes slideUp {
    from { opacity: 0; transform: translateY(20px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(8px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50%       { opacity: 0.4; }
  }
  @keyframes bounce {
    0%, 100% { transform: translateY(0); }
    50%       { transform: translateY(-4px); }
  }

  ::-webkit-scrollbar { width: 5px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 99px; }
`;

function Navbar({ onAdminClick }) {
  const smoothScroll = (id) => (e) => {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <nav style={{
      position: "sticky", top: 0, zIndex: 100,
      background: "rgba(255,255,255,0.9)", backdropFilter: "blur(12px)",
      borderBottom: "1px solid #f1f5f9",
    }}>
      <div style={{ maxWidth: "1140px", margin: "0 auto", padding: "0 24px", height: "60px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        {/* Logo */}
        <div style={{ fontWeight: "800", fontSize: "22px", letterSpacing: "-0.5px", cursor: "pointer", display: "flex", alignItems: "center", gap: "3px" }}
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
          Arsy
          <span style={{ width: "6px", height: "6px", background: "#b91c1c", borderRadius: "50%", display: "inline-block", marginBottom: "10px" }} />
        </div>

        {/* Links */}
        <div style={{ display: "flex", gap: "4px", alignItems: "center" }}>
          <a href="#fitur" onClick={smoothScroll("fitur")} style={{ color: "#64748b", textDecoration: "none", fontSize: "14px", fontWeight: "500", padding: "6px 14px", borderRadius: "8px", transition: "color 0.15s" }}
            onMouseEnter={(e) => (e.target.style.color = "#1e293b")}
            onMouseLeave={(e) => (e.target.style.color = "#64748b")}>
            Fitur
          </a>
          <a href="#faq" onClick={smoothScroll("faq")} style={{ color: "#64748b", textDecoration: "none", fontSize: "14px", fontWeight: "500", padding: "6px 14px", borderRadius: "8px", transition: "color 0.15s" }}
            onMouseEnter={(e) => (e.target.style.color = "#1e293b")}
            onMouseLeave={(e) => (e.target.style.color = "#64748b")}>
            FAQ
          </a>
          <button onClick={onAdminClick}
            style={{ padding: "8px 18px", background: "#1e293b", color: "#fff", border: "none", borderRadius: "8px", fontWeight: "600", fontSize: "13px", cursor: "pointer", transition: "background 0.15s" }}
            onMouseEnter={(e) => (e.target.style.background = "#334155")}
            onMouseLeave={(e) => (e.target.style.background = "#1e293b")}>
            Admin Panel
          </button>
        </div>
      </div>
    </nav>
  );
}

export default function App() {
  const [route, setRoute] = useState("landing"); // 'landing' | 'admin'
  const [chatOpen, setChatOpen] = useState(false);

  // Admin page renders its own full-page layout (with sidebar)
  if (route === "admin") {
    return (
      <>
        <style>{GLOBAL_STYLES}</style>
        <AdminPage onBack={() => setRoute("landing")} />
      </>
    );
  }

  return (
    <>
      <style>{GLOBAL_STYLES}</style>
      <div style={{ minHeight: "100vh", background: "#f8fafc" }}>
        <Navbar onAdminClick={() => setRoute("admin")} />

        <main style={{ maxWidth: "1140px", margin: "0 auto", padding: "0 24px" }}>
          <LandingPage onOpenChat={() => setChatOpen(true)} />
        </main>

        {/* Floating chat button */}
        {!chatOpen && (
          <button onClick={() => setChatOpen(true)}
            style={{ position: "fixed", bottom: "28px", right: "28px", width: "54px", height: "54px", borderRadius: "50%", background: "linear-gradient(135deg,#b91c1c,#991b1b)", border: "none", color: "#fff", fontSize: "22px", cursor: "pointer", boxShadow: "0 4px 20px rgba(185,28,28,0.35)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 999, animation: "slideUp 0.5s ease", transition: "transform 0.2s, box-shadow 0.2s" }}
            onMouseEnter={(e) => { e.currentTarget.style.transform = "scale(1.1)"; e.currentTarget.style.boxShadow = "0 8px 28px rgba(185,28,28,0.45)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.transform = "scale(1)"; e.currentTarget.style.boxShadow = "0 4px 20px rgba(185,28,28,0.35)"; }}
            title="Tanya Arsy">
            <IconMessageCircle size={24} color="#fff" />
          </button>
        )}

        {chatOpen && <ChatWidget onClose={() => setChatOpen(false)} />}
      </div>
    </>
  );
}