// src/hooks/useAdmin.js
import { useState, useCallback, useEffect } from "react";
import { uploadDocument } from "../lib/rag";
import { getDocumentStats, deleteDocumentByTitle, renameDocumentTitle, getAllSessions } from "../lib/supabase";

export function useAdmin() {
    const [docs, setDocs] = useState([]);
    const [sessions, setSessions] = useState([]);
    const [isLoadingDocs, setIsLoadingDocs] = useState(false);
    const [uploadState, setUploadState] = useState({
        isUploading: false, progress: 0, total: 0, error: null, success: false,
    });

    const fetchDocs = useCallback(async () => {
        setIsLoadingDocs(true);
        try { setDocs(await getDocumentStats()); }
        catch (err) { console.error("fetchDocs:", err); }
        finally { setIsLoadingDocs(false); }
    }, []);

    const fetchSessions = useCallback(async () => {
        try { setSessions(await getAllSessions()); }
        catch (err) { console.error("fetchSessions:", err); }
    }, []);

    useEffect(() => { fetchDocs(); fetchSessions(); }, [fetchDocs, fetchSessions]);

    const upload = useCallback(async ({ title, content, fileType = "text", pdfFile = null }) => {
        if (!title.trim() || !content.trim()) return;
        setUploadState({ isUploading: true, progress: 0, total: 0, error: null, success: false });
        try {
            await uploadDocument(title, content, (current, total) => {
                setUploadState((s) => ({ ...s, progress: current, total }));
            }, fileType, pdfFile);
            setUploadState((s) => ({ ...s, isUploading: false, success: true }));
            await fetchDocs();
        } catch (err) {
            console.error("upload:", err);
            setUploadState((s) => ({ ...s, isUploading: false, error: err.message ?? "Upload gagal" }));
            throw err;
        }
    }, [fetchDocs]);

    const deleteDoc = useCallback(async (title) => {
        try { await deleteDocumentByTitle(title); await fetchDocs(); }
        catch (err) { console.error("deleteDoc:", err); }
    }, [fetchDocs]);

    const renameDoc = useCallback(async (oldTitle, newTitle) => {
        try { await renameDocumentTitle(oldTitle, newTitle); await fetchDocs(); }
        catch (err) { console.error("renameDoc:", err); throw err; }
    }, [fetchDocs]);

    const resetUploadState = useCallback(() => {
        setUploadState({ isUploading: false, progress: 0, total: 0, error: null, success: false });
    }, []);

    return { docs, sessions, isLoadingDocs, uploadState, upload, deleteDoc, renameDoc, resetUploadState, fetchDocs, fetchSessions };
}