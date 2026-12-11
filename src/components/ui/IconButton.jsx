export function IconButton({
    label,
    children,
    className = "",
    type = "button",
    ...props
}) {
    return (
        <button
            type={type}
            aria-label={label}
            title={label}
            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-control border border-line bg-surface text-ink-soft transition-colors hover:border-primary-border hover:bg-surface-subtle focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
            {...props}
        >
            {children}
        </button>
    );
}
