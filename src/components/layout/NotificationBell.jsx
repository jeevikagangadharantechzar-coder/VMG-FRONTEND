import { Bell, BellRing, CheckCheck } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
    listNotifications,
    markAllNotificationsRead,
    markNotificationRead,
} from "../../api/notificationsApi";
import { useClickOutside } from "../../hooks/useClickOutside";
import { cn } from "../../utils/cn";
import { enablePush, onForegroundMessage, showDesktopNotification } from "../../utils/webPush";

const POLL_MS = 60000; // fallback when push is blocked or Firebase is not set up

function timeAgo(iso) {
    const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (minutes < 1) return "just now";
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours} h ago`;
    return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

export function NotificationBell({ buttonClassName }) {
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);
    const [items, setItems] = useState([]);
    const [unread, setUnread] = useState(0);
    const [loaded, setLoaded] = useState(false);
    const [pushState, setPushState] = useState("unsupported");
    const menuRef = useRef(null);

    useClickOutside(menuRef, () => setOpen(false), open);

    useEffect(() => {
        if (!open) return undefined;
        const handleKeyDown = (event) => {
            if (event.key === "Escape") setOpen(false);
        };
        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [open]);

    const refresh = useCallback(
        () =>
            listNotifications({ limit: 10 })
                .then(({ items: list, meta }) => {
                    setItems(list);
                    setUnread(meta?.unread ?? 0);
                })
                .catch(() => {
                    // Keep the last list; the next poll retries.
                })
                .finally(() => setLoaded(true)),
        [],
    );

    useEffect(() => {
        let active = true;
        let unsubscribe = () => {};

        refresh();
        const timer = setInterval(refresh, POLL_MS);

        // Registers silently when the browser already allows notifications.
        enablePush()
            .then((state) => active && setPushState(state))
            .catch(() => {});

        onForegroundMessage(async (message) => {
            // Desktop popup like any other app; in-page toast only if the browser can't show one.
            const shown = await showDesktopNotification(message).catch(() => false);
            if (!shown) {
                toast(message.notification?.title ?? "New notification", {
                    description: message.notification?.body,
                });
            }
            refresh();
        }).then((stop) => {
            if (active) unsubscribe = stop;
            else stop();
        });

        return () => {
            active = false;
            clearInterval(timer);
            unsubscribe();
        };
    }, [refresh]);

    const openItem = async (item) => {
        setOpen(false);
        if (!item.read) {
            await markNotificationRead(item.id).catch(() => {});
            refresh();
        }
        if (item.link) navigate(item.link);
    };

    const readAll = async () => {
        await markAllNotificationsRead().catch(() => {});
        refresh();
    };

    const turnOnPush = async () => {
        const state = await enablePush({ ask: true }).catch(() => "unsupported");
        setPushState(state);
        if (state === "granted") toast.success("Desktop alerts are on.");
        if (state === "denied") {
            toast.error("Notifications are blocked. Allow them in the browser's site settings.");
        }
    };

    return (
        <div ref={menuRef} className="relative">
            <button
                type="button"
                className={buttonClassName}
                aria-label={unread ? `Notifications (${unread} unread)` : "Notifications"}
                aria-haspopup="menu"
                aria-expanded={open}
                onClick={() => {
                    setOpen((current) => !current);
                    if (!open) refresh();
                }}
            >
                <Bell className="h-[17px] w-[17px]" strokeWidth={1.9} aria-hidden="true" />
                {unread > 0 && (
                    <span
                        className="absolute -top-1.5 -right-1.5 min-w-[18px] rounded-full bg-danger px-1 text-center text-[10px] leading-[18px] font-bold text-white ring-2 ring-surface"
                        aria-hidden="true"
                    >
                        {unread > 99 ? "99+" : unread}
                    </span>
                )}
            </button>

            {open && (
                <div
                    role="menu"
                    aria-label="Notifications"
                    className="absolute right-0 z-50 mt-2 w-[360px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-line-soft bg-surface shadow-lg"
                >
                    <div className="flex items-center justify-between border-b border-line-soft px-4 py-3">
                        <p className="m-0 text-[13px] font-semibold text-ink">Notifications</p>
                        <button
                            type="button"
                            onClick={readAll}
                            disabled={!unread}
                            className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[12px] font-medium text-primary transition-colors hover:bg-primary-soft disabled:cursor-default disabled:text-ink-muted disabled:hover:bg-transparent"
                        >
                            <CheckCheck className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                            Mark all read
                        </button>
                    </div>

                    {pushState === "default" && (
                        <button
                            type="button"
                            onClick={turnOnPush}
                            className="flex w-full items-center gap-2 border-b border-line-soft bg-primary-soft px-4 py-2.5 text-left text-[12.5px] font-medium text-primary transition-colors hover:bg-primary-soft-strong"
                        >
                            <BellRing className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                            Turn on desktop alerts for new bookings
                        </button>
                    )}

                    <ul className="m-0 max-h-[420px] list-none overflow-y-auto p-0">
                        {loaded && items.length === 0 && (
                            <li className="px-4 py-8 text-center text-[13px] text-ink-muted">
                                No notifications yet
                            </li>
                        )}
                        {items.map((item) => (
                            <li key={item.id} className="border-b border-line-soft last:border-b-0">
                                <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => openItem(item)}
                                    className={cn(
                                        "flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-subtle focus:outline-none focus-visible:bg-surface-subtle",
                                        !item.read && "bg-primary-soft/50",
                                    )}
                                >
                                    <span
                                        className={cn(
                                            "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                                            item.read ? "bg-transparent" : "bg-primary",
                                        )}
                                        aria-hidden="true"
                                    />
                                    <span className="min-w-0">
                                        <span className="block text-[13px] font-semibold text-ink">
                                            {item.title}
                                        </span>
                                        <span className="block text-[12.5px] leading-[17px] text-ink-soft">
                                            {item.body}
                                        </span>
                                        <span className="mt-1 block text-[11.5px] text-ink-muted">
                                            {timeAgo(item.createdAt)}
                                        </span>
                                    </span>
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}
