import { Loader2 } from "lucide-react";

export function LoadingBlock({ label = "Loading…", className = "" }) {
    return (
        <div
            className={`flex min-h-[120px] flex-col items-center justify-center gap-2.5 py-8 ${className}`}
            role="status"
            aria-live="polite"
        >
            <Loader2
                className="h-5 w-5 animate-spin text-primary"
                strokeWidth={2}
                aria-hidden="true"
            />
            <span className="text-[12px] text-ink-muted">{label}</span>
        </div>
    );
}
