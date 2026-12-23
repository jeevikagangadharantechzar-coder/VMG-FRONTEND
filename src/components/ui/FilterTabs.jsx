import { cn } from "../../utils/cn";

/**
 * Shared segmented filter tabs. The active tab is a filled primary pill with
 * a light count badge so it is clearly distinguishable from inactive tabs.
 *
 * tabs: [{ id, label, count?, showError? }]
 */
export function FilterTabs({ tabs, activeTab, onChange, ariaLabel, className }) {
    return (
        <div
            className={cn(
                "inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-line-soft bg-surface-muted p-1",
                className,
            )}
            role="tablist"
            aria-label={ariaLabel}
        >
            {tabs.map((tab) => {
                const isActive = tab.id === activeTab;
                const hasCount = typeof tab.count === "number";

                return (
                    <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => onChange(tab.id)}
                        className={cn(
                            "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] leading-4 font-semibold whitespace-nowrap transition-all",
                            "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
                            isActive
                                ? "bg-primary text-white shadow-sm"
                                : "text-ink-muted hover:bg-surface hover:text-ink",
                        )}
                    >
                        {tab.label}
                        {tab.showError && (
                            <span
                                className={cn(
                                    "h-1.5 w-1.5 shrink-0 rounded-full",
                                    isActive ? "bg-white" : "bg-danger",
                                )}
                                title="Has errors"
                                aria-label="Has errors"
                            />
                        )}
                        {hasCount && (
                            <span
                                className={cn(
                                    "inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1.5 text-[10.5px] leading-none font-bold",
                                    isActive
                                        ? "bg-white/20 text-white"
                                        : "bg-surface text-ink-muted shadow-sm",
                                )}
                            >
                                {tab.count}
                            </span>
                        )}
                    </button>
                );
            })}
        </div>
    );
}
