const VARIANTS = {
    primary:
        "border border-primary bg-primary text-white hover:border-primary-dark hover:bg-primary-dark",
    secondary:
        "border border-line bg-surface text-ink hover:border-primary-border hover:bg-surface-subtle",
    soft:
        "border border-transparent bg-primary-soft text-primary hover:bg-primary-soft-strong",
    danger:
        "border border-danger-border bg-danger-soft text-danger hover:border-danger hover:bg-danger hover:text-white",
    ghost:
        "border border-transparent bg-transparent text-primary hover:bg-primary-soft",
};

const SIZES = {
    sm: "h-9 gap-1.5 px-3 text-[13px]",
    md: "h-10 gap-2 px-5 text-[14px]",
    lg: "h-11 gap-2 px-6 text-[15px]",
};

export function buttonClassName({
    variant = "primary",
    size = "md",
    fullWidth = false,
    className = "",
} = {}) {
    return [
        "inline-flex items-center justify-center rounded-control font-semibold whitespace-nowrap transition-colors select-none",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 focus-visible:ring-offset-2",
        "disabled:pointer-events-none disabled:border-line-soft disabled:bg-surface-muted disabled:text-ink-muted disabled:opacity-100",
        VARIANTS[variant] ?? VARIANTS.primary,
        SIZES[size] ?? SIZES.md,
        fullWidth ? "w-full" : "",
        className,
    ]
        .filter(Boolean)
        .join(" ");
}
