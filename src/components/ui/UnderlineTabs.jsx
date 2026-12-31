import { cn } from "../../utils/cn";

/**
 * Page tabs with an underline on the active one and optional live counts.
 *   <UnderlineTabs tabs={[{ id: "unpaid", label: "Unpaid" }]} activeTab="unpaid" counts={{ unpaid: 3 }} onChange={setTab} label="Invoices" />
 */
export function UnderlineTabs({ tabs, activeTab, counts = {}, onChange, label }) {
    return (
        <div className="flex gap-1 overflow-x-auto border-b border-line-soft" role="tablist" aria-label={label}>
            {tabs.map((tab) => {
                const isActive = tab.id === activeTab;
                const count = counts[tab.id];
                return (
                    <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => onChange(tab.id)}
                        className={cn(
                            "relative inline-flex shrink-0 items-center gap-2 px-3 py-2.5 text-[13px] font-semibold transition-colors",
                            "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25",
                            isActive ? "text-primary" : "text-ink-muted hover:text-ink",
                        )}
                    >
                        {tab.label}
                        {typeof count === "number" && (
                            <span className="inline-flex h-[17px] min-w-[17px] items-center justify-center rounded-full px-1 text-[10px] font-bold">
                                {count}
                            </span>
                        )}
                        {isActive && (
                            <span className="absolute right-0 bottom-[-1px] left-0 h-0.5 rounded-full bg-primary" aria-hidden="true" />
                        )}
                    </button>
                );
            })}
        </div>
    );
}
