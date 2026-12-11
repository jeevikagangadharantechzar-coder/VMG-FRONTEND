import { SETTINGS_TABS } from "../../config/settingsTabs";
import { cn } from "../../utils/cn";

export function SettingsTabs({ activeTab, onChange }) {
    return (
        <div
            className="flex gap-1 overflow-x-auto border-b border-line-soft"
            role="tablist"
            aria-label="Settings sections"
        >
            {SETTINGS_TABS.map((tab) => {
                const Icon = tab.icon;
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
                        <Icon className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                        {tab.label}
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
