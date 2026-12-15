import { ChevronsUpDown, KeyRound, LogOut } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { useClickOutside } from "../../hooks/useClickOutside";
import { logoutUser, selectAuth } from "../../store/slices/authSlice";
import { cn } from "../../utils/cn";
import { Avatar } from "../ui/Avatar";

export function SidebarUser({ collapsed = false }) {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { user } = useSelector(selectAuth);
    const [open, setOpen] = useState(false);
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

    const displayName = user?.name || user?.email || "Staff";
    const roleName = user?.role?.name ?? user?.role?.slug ?? "Staff";

    const handleLogout = async () => {
        setOpen(false);
        await dispatch(logoutUser());
        navigate("/login", { replace: true });
    };

    return (
        <div ref={menuRef} className="relative border-t border-line-soft p-2.5">
            <button
                type="button"
                onClick={() => setOpen((current) => !current)}
                className={cn(
                    "flex w-full items-center gap-2.5 rounded-lg border border-transparent px-1.5 py-1.5 text-left transition-colors",
                    "hover:border-line-soft hover:bg-surface-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25",
                    open && "border-line-soft bg-surface-muted",
                    collapsed && "justify-center px-0",
                )}
                aria-haspopup="menu"
                aria-expanded={open}
                title={collapsed ? displayName : undefined}
            >
                <Avatar name={displayName} size="md" />
                {!collapsed && (
                    <>
                        <span className="min-w-0 flex-1 leading-tight">
                            <span className="block truncate text-[12.5px] font-semibold text-ink">
                                {displayName}
                            </span>
                            <span className="block truncate text-[10.5px] text-ink-muted">
                                {roleName}
                            </span>
                        </span>
                        <ChevronsUpDown
                            className="h-3.5 w-3.5 shrink-0 text-ink-muted"
                            strokeWidth={2}
                            aria-hidden="true"
                        />
                    </>
                )}
            </button>

            {open && (
                <div
                    role="menu"
                    aria-label="Account menu"
                    className={cn(
                        "absolute z-50 w-56 overflow-hidden rounded-xl border border-line-soft bg-surface shadow-lg",
                        collapsed
                            ? "bottom-2 left-[calc(100%+8px)]"
                            : "right-2.5 bottom-[calc(100%+6px)] left-2.5 w-auto",
                    )}
                >
                    {!collapsed && (
                        <div className="border-b border-line-soft px-3.5 py-2.5">
                            <p className="m-0 truncate text-[12px] font-semibold text-ink">
                                {displayName}
                            </p>
                            <p className="m-0 truncate text-[11px] text-ink-muted">
                                {user?.email}
                            </p>
                        </div>
                    )}

                    <div className="p-1.5">
                        <Link
                            to="/change-password"
                            role="menuitem"
                            onClick={() => setOpen(false)}
                            className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12.5px] font-medium text-ink-soft no-underline transition-colors hover:bg-primary-soft hover:text-primary focus:outline-none focus-visible:bg-primary-soft"
                        >
                            <KeyRound className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
                            Change password
                        </Link>
                        <button
                            type="button"
                            role="menuitem"
                            onClick={handleLogout}
                            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[12.5px] font-medium text-danger transition-colors hover:bg-danger-soft focus:outline-none focus-visible:bg-danger-soft"
                        >
                            <LogOut className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
                            Sign out
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}