import { useCallback, useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { API_BASE_URL } from "../api/client";
import { notificationsApi } from "../api/notificationsApi";
import { selectAuth } from "../store/slices/authSlice";
import { NotificationsContext, notificationRoute } from "./NotificationsContext.js";

/**
 * Live admin-panel notifications (web only — no mobile/Firebase push needed):
 * backend SSE stream (GET /notifications/stream) + inbox/summary refetch on each event,
 * with a 30s poll as a safety net. Panel closed = notifications wait in the DB inbox.
 */
export function NotificationsProvider({ children }) {
    const token = useSelector(selectAuth).token;
    const navigate = useNavigate();
    const [summary, setSummary] = useState({ unread: 0, pendingCustomers: 0, pendingBookings: 0 });
    const [items, setItems] = useState([]);
    const navigateRef = useRef(navigate);
    navigateRef.current = navigate;

    const refresh = useCallback(async () => {
        if (!token) return;
        const [nextSummary, nextItems] = await Promise.all([
            notificationsApi.getSummary().catch(() => null),
            notificationsApi.list({ limit: 20 }).catch(() => null),
        ]);
        if (nextSummary) setSummary(nextSummary);
        if (nextItems) setItems(nextItems);
    }, [token]);

    useEffect(() => {
        if (!token) return undefined;
        refresh();
        const poll = setInterval(refresh, 30_000);
        const controller = new AbortController();
        let retry;

        (async function connect() {
            try {
                const response = await fetch(`${API_BASE_URL}/notifications/stream`, {
                    headers: { Authorization: `Bearer ${token}` },
                    signal: controller.signal,
                });
                if (!response.ok || !response.body) throw new Error("stream unavailable");
                const reader = response.body.getReader();
                const decoder = new TextDecoder();
                let buffer = "";
                for (;;) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    buffer += decoder.decode(value, { stream: true });
                    let index;
                    while ((index = buffer.indexOf("\n\n")) >= 0) {
                        const chunk = buffer.slice(0, index);
                        buffer = buffer.slice(index + 2);
                        if (!chunk.startsWith("event: notification")) continue;
                        const dataLine = chunk.split("\n").find((line) => line.startsWith("data:"));
                        if (!dataLine) continue;
                        let notification;
                        try {
                            notification = JSON.parse(dataLine.slice(5).trim());
                        } catch {
                            continue;
                        }
                        // Silent resolvers (request decided in another panel/tab): just refresh counts.
                        if (notification.type === "REFRESH") { refresh(); continue; }
                        const route = notificationRoute(notification);
                        toast.info(notification.title, {
                            description: notification.body,
                            action: route && route !== "/"
                                ? { label: "View", onClick: () => navigateRef.current(route) }
                                : undefined,
                        });
                        refresh();
                    }
                }
            } catch {
                // Aborted on unmount/token change, or network drop — reconnect below.
            }
            if (!controller.signal.aborted) retry = setTimeout(connect, 3000);
        })();

        return () => {
            controller.abort();
            clearInterval(poll);
            clearTimeout(retry);
        };
    }, [token, refresh]);

    const markRead = useCallback(
        async (id) => {
            await notificationsApi.markRead(id).catch(() => {});
            refresh();
        },
        [refresh],
    );

    const markAllRead = useCallback(async () => {
        await notificationsApi.markAllRead().catch(() => {});
        refresh();
    }, [refresh]);

    return (
        <NotificationsContext.Provider value={{ summary, items, refresh, markRead, markAllRead }}>
            {children}
        </NotificationsContext.Provider>
    );
}
