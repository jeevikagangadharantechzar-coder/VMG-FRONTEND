import { Search } from "lucide-react";
import { cn } from "../../utils/cn";

export function SearchInput({
    value,
    onChange,
    placeholder = "Search",
    label = "Search",
    className = "",
}) {
    return (
        <div className={cn("relative min-w-0", className)}>
            <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted"
                strokeWidth={2}
                aria-hidden="true"
            />
            <input
                type="search"
                value={value}
                onChange={onChange}
                placeholder={placeholder}
                aria-label={label}
                className="h-9 w-full rounded-control border border-line-soft bg-surface pr-3 pl-9 text-[12px] text-ink placeholder:text-ink-muted focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none"
            />
        </div>
    );
}
