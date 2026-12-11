const TONES = {
    primary: "border-primary-border bg-primary-soft text-primary",
    success: "border-success-border bg-success-soft text-success",
    warning: "border-warning-border bg-warning-soft text-warning",
    danger: "border-danger-border bg-danger-soft text-danger",
    info: "border-info-border bg-info-soft text-info",
    neutral: "border-line-soft bg-surface-muted text-ink-muted",
};

export function StatusBadge({ tone = "neutral", children, className = "" }) {
    return (
        <span
            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${TONES[tone] ?? TONES.neutral
                } ${className}`}
        >
            {children}
        </span>
    );
}
