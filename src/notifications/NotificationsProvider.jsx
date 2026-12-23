import { useCallback, useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { API_BASE_URL } from "../api/client";
import { notificationsApi } from "../api/notificationsApi";
import { selectAuth } from "../store/slices/authSlice";
import { liveEvents } from "../utils/liveEvents";
import { enablePush, onForegroundMessage, showDesktopNotification } from "../utils/webPush";
import { NotificationsContext, notificationRoute } from "./NotificationsContext.js";

/**
 * Live admin-panel notifications (web only — no mobile/Firebase push needed):
 * backend SSE stream (GET /notifications/stream) + inbox/summary refetch on each event,
 * with a 30s poll as a safety net. Panel closed = notifications wait in the DB inbox.
 * Desktop (Windows) popups come from Firebase web push (src/utils/webPush.js), also
 * when the panel tab is in the background; the user turns them on from the bell.
 */
export function NotificationsProvider({ children }) {
    const token = useSelector(selectAuth).token;
    const navigate = useNavigate();
    const [summary, setSummary] = useState({ unread: 0, pendingCustomers: 0, pendingBookings: 0, dispatchWaiting: 0 });
    const [items, setItems] = useState([]);
    // "granted" | "default" | "denied" | "unsupported" (browser notification permission)
    const [pushState, setPushState] = useState("unsupported");
    const navigateRef = useRef(navigate);
    navigateRef.current = navigate;

    const refresh = useCallback(async () => {
        if (!token) return;
        const next = await notificationsApi.getSummary().catch(() => null);
        if (!next) return;
        setSummary(next);
        setItems(next.items ?? []);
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
                for (; ;) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    buffer += decoder.decode(value, { stream: true });
                    let index;
                    while ((index = buffer.indexOf("\n\n")) >= 0) {
                        const chunk = buffer.slice(0, index);
                        buffer = buffer.slice(index + 2);
                        const event = /^event: (\w+)/.exec(chunk)?.[1];
                        if (event !== "notification" && event !== "location") continue;
                        const dataLine = chunk.split("\n").find((line) => line.startsWith("data:"));
                        if (!dataLine) continue;
                        let notification;
                        try {
                            notification = JSON.parse(dataLine.slice(5).trim());
                        } catch {
                            continue;
                        }
                        // Truck positions go to the Live tracking page, without a toast.
                        if (event === "location") {
                            liveEvents.dispatchEvent(new CustomEvent("location", { detail: notification }));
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

    // Firebase web push: registers this browser silently when notifications are
    // already allowed, and shows a desktop popup for pushes that arrive while the
    // tab is open (the browser shows nothing itself then).
    useEffect(() => {
        if (!token) return undefined;
        let active = true;
        let stop = () => { };
        enablePush()
            .then((state) => active && setPushState(state))
            .catch(() => { });
        onForegroundMessage((message) => {
            showDesktopNotification(message).catch(() => { });
        }).then((unsubscribe) => {
            if (active) stop = unsubscribe;
            else unsubscribe();
        });
        return () => {
            active = false;
            stop();
        };
    }, [token]);

    // From a click only: shows the browser's "Allow notifications?" prompt.
    const turnOnPush = useCallback(async () => {
        const state = await enablePush({ ask: true }).catch(() => "unsupported");
        setPushState(state);
        return state;
    }, []);

    const markRead = useCallback(
        async (id) => {
            // The bell only lists unread notifications: a read one goes away at once.
            setItems((current) => current.filter((item) => item.id !== id));
            await notificationsApi.markRead(id).catch(() => { });
            refresh();
        },
        [refresh],
    );

    const markAllRead = useCallback(async () => {
        setItems([]);
        await notificationsApi.markAllRead().catch(() => { });
        refresh();
    }, [refresh]);

    return (
        <NotificationsContext.Provider value={{ summary, items, refresh, markRead, markAllRead, pushState, turnOnPush }}>
            {children}
        </NotificationsContext.Provider>
    );
}
