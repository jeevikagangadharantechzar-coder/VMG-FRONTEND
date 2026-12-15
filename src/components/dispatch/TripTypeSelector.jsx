import { TRIP_TYPES } from "../../data/dispatchData";
import { cn } from "../../utils/cn";

/**
 * Segmented One way / Two way / Console control. The planner sets this; the
 * customer app never chooses it.
 */
export function TripTypeSelector({ value, onChange, className = "" }) {
    return (
        <div
            className={cn(
                "flex rounded-xl bg-surface-muted p-1",
                className,
            )}
            role="group"
            aria-label="Trip type"
        >
            {TRIP_TYPES.map((type) => {
                const isActive = type.id === value;

                return (
                    <button
                        key={type.id}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => onChange(type.id)}
                        className={cn(
                            "flex-1 rounded-lg px-3 py-2 text-[12px] font-semibold transition-colors",
                            "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25",
                            isActive
                                ? "border border-line-soft bg-surface text-ink shadow-sm"
                                : "border border-transparent text-ink-soft hover:text-ink",
                        )}
                    >
                        {type.label}
                    </button>
                );
            })}
        </div>
    );
}
