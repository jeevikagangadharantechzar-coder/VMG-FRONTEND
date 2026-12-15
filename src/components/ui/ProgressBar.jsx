const TONES = {
    primary: "bg-primary",
    success: "bg-success",
    warning: "bg-warning",
    danger: "bg-danger",
};

export function ProgressBar({ value = 0, max = 100, tone = "primary", className = "" }) {
    const safeMax = Number(max) > 0 ? Number(max) : 1;
    const percent = Math.min(100, Math.max(0, (Number(value) / safeMax) * 100));

    return (
        <div className={`h-1 w-full overflow-hidden rounded-full bg-line-soft ${className}`}>
            <div
                className={`h-full rounded-full transition-[width] duration-300 ${TONES[tone] ?? TONES.primary}`}
                style={{ width: `${percent}%` }}
            />
        </div>
    );
}
