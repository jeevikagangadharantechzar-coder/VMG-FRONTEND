import { X } from "lucide-react";
import { useEffect } from "react";
import { cn } from "../../utils/cn";

const MODAL_WIDTHS = {
    sm: "sm:max-w-md",
    md: "sm:max-w-lg",
    lg: "sm:max-w-2xl",
    xl: "sm:max-w-4xl",
};

export function Modal({
    open,
    onClose,
    title,
    description,
    children,
    footer,
    size = "md",
    className = "",
}) {
    useEffect(() => {
        if (!open) return undefined;

        const handleKeyDown = (event) => {
            if (event.key === "Escape") onClose();
        };

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [open, onClose]);

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-[1100] flex items-end justify-center p-0 sm:items-center sm:p-4">
            <button
                type="button"
                aria-label="Close dialog"
                onClick={onClose}
                className="absolute inset-0 cursor-default bg-ink/45 backdrop-blur-[1px]"
            />

            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="modal-title"
                className={cn(
                    "relative z-10 flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl border border-line-soft bg-surface shadow-xl sm:rounded-2xl",
                    MODAL_WIDTHS[size] ?? MODAL_WIDTHS.md,
                    className,
                )}
            >
                <div className="flex items-start justify-between gap-4 border-b border-line-soft px-5 py-4">
                    <div>
                        <h2 id="modal-title" className="m-0 text-[16px] font-bold text-ink">
                            {title}
                        </h2>
                        {description && (
                            <p className="m-0 mt-0.5 text-[12px] leading-4 text-ink-muted">
                                {description}
                            </p>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-control text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                        aria-label="Close dialog"
                    >
                        <X className="h-4 w-4" strokeWidth={2} />
                    </button>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>

                {footer && (
                    <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line-soft px-5 py-3.5">
                        {footer}
                    </div>
                )}
            </div>
        </div>
    );
}
