import { cn } from "../../utils/cn";

const CHECKED_TONES = {
    primary: "bg-primary",
    success: "bg-status-completed",
};

export function ToggleSwitch({
    id,
    checked,
    onChange,
    disabled = false,
    label,
    tone = "primary",
    className = "",
}) {
    return (
        <button
            id={id}
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={label}
            disabled={disabled}
            onClick={() => onChange?.(!checked)}
            className={cn(
                "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60",
                checked ? CHECKED_TONES[tone] ?? CHECKED_TONES.primary : "bg-line",
                className,
            )}
        >
            <span
                className={cn(
                    "absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform",
                    checked && "translate-x-5",
                )}
                aria-hidden="true"
            />
        </button>
    );
}
