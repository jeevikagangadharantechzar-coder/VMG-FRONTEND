import { ORDER_TABS } from "../../data/ordersData";
import { cn } from "../../utils/cn";

/** Status tabs with live counts. */
export function OrdersTabs({ activeTab, counts, onChange }) {
    return (
        <div
            className="flex gap-1 overflow-x-auto border-b border-line-soft"
            role="tablist"
            aria-label="Order status"
        >
            {ORDER_TABS.map((tab) => {
                const isActive = tab.id === activeTab;
                return (
                    <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => onChange(tab.id)}
                        className={cn(
                            "relative inline-flex shrink-0 items-center gap-2 px-3 pt-2 pb-2.5 text-[12.5px] font-semibold transition-colors",
                            "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25",
                            isActive ? "text-primary" : "text-ink-muted hover:text-ink",
                        )}
                    >
                        {tab.label}
                        <span
                            className={cn(
                                "inline-flex h-[17px] min-w-[17px] items-center justify-center rounded-full px-1 text-[10px] font-bold",
                                isActive
                                    ? "bg-primary-soft text-primary"
                                    : "bg-surface-muted text-ink-muted",
                            )}
                        >
                            {counts[tab.id] ?? 0}
                        </span>
                        {isActive && (
                            <span
                                className="absolute right-0 bottom-[-1px] left-0 h-0.5 rounded-full bg-primary"
                                aria-hidden="true"
                            />
                        )}
                    </button>
                );
            })}
        </div>
    );
}
