import { DISPATCH_TABS } from "../../data/dispatchData";
import { cn } from "../../utils/cn";

/** Dispatch queue tabs — active tab is underlined, counts are live. */
export function DispatchTabs({ activeTab, counts, onChange }) {
    return (
        <div
            className="flex gap-1 overflow-x-auto border-b border-line-soft"
            role="tablist"
            aria-label="Dispatch queue"
        >
            {DISPATCH_TABS.map((tab) => {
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
                            <span
                                className={cn(
                                    "inline-flex h-[17px] min-w-[17px] items-center justify-center rounded-full px-1 text-[10px] font-bold",
                                    isActive
                                        ? "text-primary"
                                        : "text-ink-muted",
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
