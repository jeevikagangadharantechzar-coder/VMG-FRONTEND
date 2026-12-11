const INPUT_CLASS =
    "h-10 w-full rounded-control border border-line bg-surface px-3 text-[15px] leading-[20px] font-normal text-ink placeholder:text-ink-muted/60 focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-muted";
const ERROR_CLASS = "border-danger focus:border-danger focus:ring-danger/15";

export function Input({ error, className = "", ...props }) {
    return (
        <input
            className={`${INPUT_CLASS} ${error ? ERROR_CLASS : ""} ${className}`}
            aria-invalid={error ? "true" : undefined}
            {...props}
        />
    );
}
