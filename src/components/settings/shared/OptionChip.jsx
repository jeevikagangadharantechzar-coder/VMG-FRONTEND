import { Check } from "lucide-react";
import { cn } from "../../../utils/cn";

//  Multi-select pill used for trip and goods catalogues
export function OptionChip({ selected, onClick, disabled = false, children }) {
    return (
        <button
            type="button"
            aria-pressed={selected}
            onClick={onClick}
            disabled={disabled}
            className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 disabled:cursor-not-allowed disabled:opacity-60",
                selected
                    ? "border-primary-border bg-primary-soft text-primary"
                    : "border-line-soft bg-surface text-ink-muted hover:border-primary-border hover:bg-surface-subtle hover:text-ink-soft",
            )}
        >
            <span
                className={cn(
                    "grid h-3.5 w-3.5 place-items-center rounded-full border",
                    selected
                        ? "border-primary bg-primary text-white"
                        : "border-line bg-surface",
                )}
                aria-hidden="true"
            >
                {selected && <Check className="h-2 w-2" strokeWidth={3.5} />}
            </span>
            {children}
        </button>
    );
}
