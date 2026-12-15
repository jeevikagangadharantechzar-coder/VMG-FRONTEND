import { Bell, CalendarDays, CircleHelp, Menu } from "lucide-react";
import { useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
    resetFilters,
    setActiveTab,
    setSearch,
} from "../../store/slices/ordersSlice";
import { toggleMobileSidebar } from "../../store/slices/uiSlice";
import { formatHeaderDate } from "../../utils/date";
import { IconButton } from "../ui/IconButton";
import { TopbarSearch } from "./TopbarSearch";

const ICON_BUTTON_CLASS =
    "relative inline-flex h-9 w-9 items-center justify-center rounded-control border border-line-soft bg-surface text-ink-soft transition-colors hover:border-primary-border hover:bg-surface-subtle focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25";

export function Topbar() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [query, setQuery] = useState("");

    const handleSearch = (term) => {
        if (!term) return;

        // Search the full order list so a term is never hidden by the current
        // tab or filters.
        dispatch(resetFilters());
        dispatch(setActiveTab("all"));
        dispatch(setSearch(term));
        navigate("/orders");
    };

    return (
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-line-soft bg-surface/95 px-4 backdrop-blur sm:px-6 lg:px-8">
            <IconButton
                label="Open navigation menu"
                onClick={() => dispatch(toggleMobileSidebar())}
                className="lg:hidden"
            >
                <Menu className="h-4 w-4" strokeWidth={2} />
            </IconButton>

            <TopbarSearch
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onSubmit={handleSearch}
            />

            <div className="ml-auto flex items-center gap-2">
                <span className="hidden h-9 items-center gap-2 rounded-control border border-line-soft bg-surface px-3 text-[11.5px] font-medium text-ink-soft sm:inline-flex">
                    <CalendarDays
                        className="h-4 w-4 text-ink-muted"
                        strokeWidth={1.9}
                        aria-hidden="true"
                    />
                    {formatHeaderDate()}
                </span>

                <button
                    type="button"
                    className={ICON_BUTTON_CLASS}
                    aria-label="Notifications (3 unread)"
                >
                    <Bell className="h-[17px] w-[17px]" strokeWidth={1.9} aria-hidden="true" />
                    <span
                        className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-danger ring-2 ring-surface"
                        aria-hidden="true"
                    />
                </button>

                <button type="button" className={ICON_BUTTON_CLASS} aria-label="Help and support">
                    <CircleHelp
                        className="h-[17px] w-[17px]"
                        strokeWidth={1.9}
                        aria-hidden="true"
                    />
                </button>
            </div>
        </header>
    );
}
