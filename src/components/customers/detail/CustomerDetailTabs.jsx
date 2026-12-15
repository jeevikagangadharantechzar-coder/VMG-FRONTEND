import { CUSTOMER_DETAIL_TABS } from "../../../data/customersData";
import { cn } from "../../../utils/cn";

/** Profile · Trips · Invoices · Tickets tabs for a single customer. */
export function CustomerDetailTabs({ activeTab, counts, onChange }) {
    return (
        <div
            className="flex gap-2 overflow-x-auto border-b border-line-soft"
            role="tablist"
            aria-label="Customer detail"
        >
            {CUSTOMER_DETAIL_TABS.map((tab) => {
                const isActive = tab.id === activeTab;
                const count = counts?.[tab.id];

                return (
                    <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => onChange(tab.id)}
                        className={cn(
                            "relative inline-flex shrink-0 items-center gap-2 px-3 pt-2 pb-2.5 text-[15px] font-semibold transition-colors",
                            "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25",
                            isActive ? "text-primary" : "text-ink-muted hover:text-ink",
                        )}
                    >
                        {tab.label}
                        {count !== null && count !== undefined && (
                            <span
                                className={cn(
                                    "text-[15px] font-semibold",
                                    isActive ? "text-primary" : "text-ink-muted",
                                )}
                            >
                                {count}
                            </span>
                        )}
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
