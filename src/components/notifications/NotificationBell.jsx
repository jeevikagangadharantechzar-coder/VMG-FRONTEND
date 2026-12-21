import { Bell } from "lucide-react";
import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useClickOutside } from "../../hooks/useClickOutside";
import { notificationRoute, useNotifications } from "../../notifications/NotificationsContext.js";
import { cn } from "../../utils/cn";

const ICON_BUTTON_CLASS =
    "relative inline-flex h-9 w-9 items-center justify-center rounded-control border border-line-soft bg-surface text-ink-soft transition-colors hover:border-primary-border hover:bg-surface-subtle focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25";

/** Topbar bell: live unread count (SSE) + dropdown inbox. Click opens the request page. */
export function NotificationBell() {
    const notifications = useNotifications();
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);
    const rootRef = useRef(null);
    useClickOutside(rootRef, () => setOpen(false), open);

    const unread = notifications?.summary?.unread ?? 0;
    const items = notifications?.items ?? [];

    const turnOnDesktopAlerts = async () => {
        const state = await notifications?.turnOnPush?.();
        if (state === "granted") toast.success("Desktop alerts are on.");
        if (state === "denied") toast.error("Notifications are blocked. Allow them in the browser's site settings.");
    };

    const openNotification = async (item) => {
        // Mark read first so the badge decrements right away, then navigate.
        await notifications?.markRead?.(item.id).catch(() => {});
        setOpen(false);
        navigate(notificationRoute(item));
    };

    return (
        <div className="relative" ref={rootRef}>
            <button
                type="button"
                className={ICON_BUTTON_CLASS}
                aria-label={unread ? `Notifications (${unread} unread)` : "Notifications"}
                onClick={() => {
                    setOpen((value) => !value);
                    notifications?.refresh?.();
                }}
            >
                <Bell className="h-[17px] w-[17px]" strokeWidth={1.9} aria-hidden="true" />
                {unread > 0 ? (
                    <span className="absolute -top-1.5 -right-1.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white ring-2 ring-surface">
                        {unread > 99 ? "99+" : unread}
                    </span>
                ) : null}
            </button>

            {open ? (
                <div className="absolute right-0 top-full z-40 mt-2 w-[340px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-line-soft bg-surface shadow-card">
                    <div className="flex items-center justify-between border-b border-line-soft px-4 py-3">
                        <p className="m-0 text-[13px] font-semibold text-ink">Notifications</p>
                        {unread > 0 ? (
                            <button
                                type="button"
                                className="text-[12px] font-medium text-primary hover:underline"
                                onClick={() => notifications?.markAllRead?.()}
                            >
                                Mark all read
                            </button>
                        ) : null}
                    </div>

                    {notifications?.pushState === "default" ? (
                        <button
                            type="button"
                            className="block w-full border-b border-line-soft bg-surface-subtle px-4 py-2 text-left text-[12px] font-medium text-primary hover:underline"
                            onClick={turnOnDesktopAlerts}
                        >
                            Turn on desktop alerts for new bookings
                        </button>
                    ) : null}

                    <div className="max-h-[380px] overflow-y-auto">
                        {items.length === 0 ? (
                            <p className="m-0 px-4 py-8 text-center text-[12.5px] text-ink-muted">
                                No notifications yet. New customer registrations and bookings will appear here.
                            </p>
                        ) : (
                            items.map((item) => (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => openNotification(item)}
                                    className="flex w-full gap-2.5 border-b border-line-soft px-4 py-3 text-left transition-colors last:border-b-0 hover:bg-surface-subtle"
                                >
                                    <span
                                        className={cn(
                                            "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                                            item.isRead ? "bg-line" : "bg-danger",
                                        )}
                                        aria-hidden="true"
                                    />
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-[12.5px] font-semibold text-ink">
                                            {item.title}
                                        </span>
                                        <span className="block text-[12px] leading-snug text-ink-muted">
                                            {item.body}
                                        </span>
                                        <span className="mt-0.5 block text-[11px] text-ink-muted">
                                            {item.createdAt ? new Date(item.createdAt).toLocaleString() : ""}
                                        </span>
                                    </span>
                                </button>
                            ))
                        )}
                    </div>
                </div>
            ) : null}
        </div>
    );
}
