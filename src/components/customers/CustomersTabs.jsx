import { CUSTOMER_TABS } from "../../data/customersData";
import { cn } from "../../utils/cn";

/** Customer status tabs with live counts and an underline on the active tab. */
export function CustomersTabs({ activeTab, onChange, counts }) {
    return (
        <div
            className="flex gap-1 overflow-x-auto border-b border-line-soft"
            role="tablist"
            aria-label="Customer status"
        >
            {CUSTOMER_TABS.map((tab) => {
                const isActive = tab.id === activeTab;
                return (
                    <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => onChange(tab.id)}
                        className={cn(
                            "relative inline-flex shrink-0 items-center gap-1.5 px-3 pt-2 pb-2.5 text-[15px] font-semibold transition-colors",
                            "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25",
                            isActive ? "text-primary" : "text-ink-muted hover:text-ink",
                        )}
                    >
                        {tab.label}
                        <span
                            className={cn(
                                "text-[15px] font-semibold",
                                isActive ? "text-primary" : "text-ink-muted",
                            )}
                        >
                            {counts?.[tab.id] ?? tab.count}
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
