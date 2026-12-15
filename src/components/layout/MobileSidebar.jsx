import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation } from "react-router-dom";
import { useClickOutside } from "../../hooks/useClickOutside";
import {
    closeMobileSidebar,
    selectMobileSidebarOpen,
} from "../../store/slices/uiSlice";
import { cn } from "../../utils/cn";
import { SidebarContent } from "./SidebarContent";

export function MobileSidebar() {
    const dispatch = useDispatch();
    const open = useSelector(selectMobileSidebarOpen);
    const location = useLocation();
    const panelRef = useRef(null);

    const close = () => dispatch(closeMobileSidebar());

    useClickOutside(panelRef, () => {
        if (open) close();
    }, open);

    useEffect(() => {
        close();
    }, [location.pathname]);

    useEffect(() => {
        if (!open) return undefined;

        const handleKeyDown = (event) => {
            if (event.key === "Escape") close();
        };

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [open]);

    return (
        <div
            className={cn(
                "fixed inset-0 z-50 lg:hidden",
                open ? "pointer-events-auto" : "pointer-events-none",
            )}
            aria-hidden={!open}
            inert={!open}
        >
            <div
                className={cn(
                    "absolute inset-0 bg-ink/40 transition-opacity duration-200",
                    open ? "opacity-100" : "opacity-0",
                )}
                aria-hidden="true"
            />

            <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-label="Navigation menu"
                className={cn(
                    "absolute inset-y-0 left-0 w-[280px] max-w-[85vw] border-r border-line-soft bg-surface shadow-xl transition-transform duration-200",
                    open ? "translate-x-0" : "-translate-x-full",
                )}
            >
                <button
                    type="button"
                    onClick={close}
                    className="absolute top-4 right-3 z-10 inline-flex h-8 w-8 items-center justify-center rounded-control text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                    aria-label="Close navigation menu"
                >
                    <X className="h-4 w-4" strokeWidth={2} />
                </button>

                <SidebarContent onNavigate={close} />
            </div>
        </div>
    );
}
