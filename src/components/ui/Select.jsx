import { ChevronDown } from "lucide-react";
import { cn } from "../../utils/cn";

const SIZES = {
    sm: "h-9 text-[12px]",
    md: "h-10 text-[13px]",
};

export function Select({
    id,
    label,
    prefix,
    value,
    onChange,
    options,
    className = "",
    size = "sm",
    disabled = false,
}) {
    return (
        <div className={cn("relative", className)}>
            <select
                id={id}
                aria-label={label}
                value={value}
                onChange={onChange}
                disabled={disabled}
                className={cn(
                    "w-full cursor-pointer appearance-none rounded-control border border-line-soft bg-surface pr-8 pl-3 font-medium text-ink-soft transition-colors hover:border-primary-border focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-muted",
                    SIZES[size] ?? SIZES.sm,
                )}
            >
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {prefix ? `${prefix}: ${option.label}` : option.label}
                    </option>
                ))}
            </select>
            <ChevronDown
                className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
                strokeWidth={2}
                aria-hidden="true"
            />
        </div>
    );
}
