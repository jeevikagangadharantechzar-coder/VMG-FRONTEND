import { AlertCircle, CheckCircle2, Info } from "lucide-react";

const STYLES = {
    error: {
        container: "border-danger-border bg-danger-soft text-danger",
        Icon: AlertCircle,
    },
    success: {
        container: "border-success-border bg-success-soft text-success",
        Icon: CheckCircle2,
    },
    info: {
        container: "border-info-border bg-info-soft text-info",
        Icon: Info,
    },
    warning: {
        container: "border-warning-border bg-warning-soft text-warning",
        Icon: AlertCircle,
    },
};

/**
 * Persistent inline banner for form errors and info that must stay visible
 * until the user fixes the input. Transient action feedback ("saved",
 * "created", "updated") belongs in Sonner toasts (`toast.success(...)`),
 * not here.
 */
export function Alert({ type = "error", children, className = "" }) {
    const { container, Icon } = STYLES[type] ?? STYLES.info;

    return (
        <div
            className={`flex items-start gap-2.5 rounded-control border px-3.5 py-3 text-[13px] leading-[19px] ${container} ${className}`}
            role={type === "error" ? "alert" : "status"}
        >
            <Icon className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <div className="min-w-0">{children}</div>
        </div>
    );
}
