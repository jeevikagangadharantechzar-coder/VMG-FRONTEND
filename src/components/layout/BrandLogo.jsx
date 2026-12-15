import { Link } from "react-router-dom";
import { cn } from "../../utils/cn";
import { VmgLogo } from "../ui/VmgLogo";

export function BrandLogo({ compact = false, className = "" }) {
    return (
        <Link
            to="/"
            className={cn(
                "flex items-center gap-1 no-underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25",
                compact ? "justify-center" : "",
                className,
            )}
            aria-label="VMG Transport dashboard"
        >
            <VmgLogo
                className={cn(
                    "shrink-0",
                    compact ? "h-7 w-[53px]" : "h-8 w-[60px]",
                )}
            />

            {!compact && (
                <span className="flex min-w-0 flex-col">
                    <span className="truncate text-[17px] font-bold tracking-[-0.01em] text-ink">
                        VMG Transport
                    </span>
                    <span className="truncate text-[12px] font-medium text-ink-muted">
                        Operations portal
                    </span>
                </span>
            )}
        </Link>
    );
}
