// src/hooks/useChat.js
import { useState, useCallback } from "react";
import { askArsy } from "../lib/rag";
import { createChatSession, saveChatMessage, createTicket, getBotSettings } from "../lib/supabase";

export function useChat() {
    const [sessionId, setSessionId] = useState(null);
    const [messages, setMessages] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [userData, setUserData] = useState(null);

    const initSession = useCallback(async (formData) => {
        try {
            const id = await createChatSession(formData);
            setSessionId(id);
            setUserData(formData);

            // Load welcome message from bot settings
            let welcomeText = `Halo **${formData.name}**! 👋 Saya Arsy, asisten akademik SSC Telkom University Surabaya. Ada yang bisa saya bantu hari ini?`;
            try {
                const settings = await getBotSettings();
                if (settings?.welcome_message) {
                    welcomeText = settings.welcome_message.replace("{name}", formData.name);
                }
            } catch (_) { }

            const welcome = { role: "assistant", content: welcomeText, sources: [], timestamp: new Date() };
            setMessages([welcome]);
            await saveChatMessage({ session_id: id, role: "assistant", content: welcome.content });
            return id;
        } catch (err) {
            const msg = err?.message || "";
            if (msg.includes("permission") || msg.includes("RLS") || msg.includes("row-level")) {
                setError("RLS Error: Jalankan rls_fix.sql di Supabase SQL Editor terlebih dahulu.");
            } else if (msg.includes("JWT") || msg.includes("invalid")) {
                setError("API Key tidak valid. Periksa VITE_SUPABASE_ANON_KEY di .env");
            } else {
                setError("Gagal memulai sesi: " + (msg || "Periksa konfigurasi .env dan Supabase"));
            }
            console.error("initSession error:", err);
            throw err;
        }
    }, []);

    const sendMessage = useCallback(async (userInput) => {
        if (!userInput.trim() || isLoading) return;

        const userMsg = { role: "user", content: userInput, timestamp: new Date() };
        setMessages((prev) => [...prev, userMsg]);
        setIsLoading(true);
        setError(null);

        try {
            if (sessionId) {
                await saveChatMessage({ session_id: sessionId, role: "user", content: userInput });
            }

            const history = messages.slice(-8).map((m) => ({ role: m.role, content: m.content }));
            const { answer, sources, needsTicket } = await askArsy(userInput, history);

            let finalAnswer = answer;

            // Auto-create ticket jika bot tidak bisa menjawab atau user minta tiket
            if (needsTicket && userData && sessionId) {
                try {
                    const ticketNo = await createTicket({
                        session_id: sessionId,
                        name: userData.name,
                        nim: userData.nim,
                        prodi: userData.prodi,
                        phone: userData.phone || "",
                        last_message: userInput,
                    });
                    if (ticketNo) {
                        finalAnswer += `\n\nNomor tiket kamu: **${ticketNo}**. Tim SSC akan segera menindaklanjuti.`;
                    }
                } catch (ticketErr) {
                    console.warn("Ticket creation failed:", ticketErr.message);
                }
            }

            const assistantMsg = { role: "assistant", content: finalAnswer, sources, timestamp: new Date() };
            setMessages((prev) => [...prev, assistantMsg]);

            if (sessionId) {
                await saveChatMessage({ session_id: sessionId, role: "assistant", content: finalAnswer, sources });
            }
        } catch (err) {
            console.error("sendMessage error:", err);
            const errMsg = err?.message || "";
            let displayMsg = "Maaf, terjadi kesalahan teknis. Silakan coba lagi.";
            if (errMsg.includes("API Key") || errMsg.includes("API_KEY") || errMsg.includes("embedding")) {
                displayMsg = `⚠️ ${errMsg}`;
            } else if (errMsg.includes("quota") || errMsg.includes("RESOURCE_EXHAUSTED")) {
                displayMsg = "Kuota API habis. Silakan coba lagi nanti.";
            } else if (errMsg.includes("fetch") || errMsg.includes("network") || errMsg.includes("Failed to fetch")) {
                displayMsg = "Tidak dapat terhubung ke server. Periksa koneksi internet kamu.";
            }
            setMessages((prev) => [...prev, {
                role: "assistant",
                content: displayMsg,
                sources: [],
                timestamp: new Date(),
            }]);
        } finally {
            setIsLoading(false);
        }
    }, [sessionId, messages, isLoading, userData]);

    const reset = useCallback(() => {
        setSessionId(null); setMessages([]); setError(null);
        setIsLoading(false); setUserData(null);
    }, []);

    return { sessionId, messages, isLoading, error, initSession, sendMessage, reset };
}