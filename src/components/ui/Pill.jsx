import { cn } from "../../utils/cn";

const TONES = {
    primary: "bg-primary-soft text-primary",
    success: "bg-success-soft text-success",
    warning: "bg-warning-soft text-warning",
    danger: "bg-danger-soft text-danger",
    neutral: "bg-surface-muted text-ink-soft",
};

const DOTS = {
    primary: "bg-primary",
    success: "bg-success",
    warning: "bg-warning",
    danger: "bg-danger",
    neutral: "bg-ink-muted",
};

/** Filled rounded label with a leading status dot. */
export function Pill({ tone = "neutral", children, className = "" }) {
    return (
        <span
            className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] leading-4 font-medium whitespace-nowrap",
                TONES[tone] ?? TONES.neutral,
                className,
            )}
        >
            <span
                className={cn("h-1.5 w-1.5 shrink-0 rounded-full", DOTS[tone] ?? DOTS.neutral)}
                aria-hidden="true"
            />
            {children}
        </span>
    );
}
