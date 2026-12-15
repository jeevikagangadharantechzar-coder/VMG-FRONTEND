import { cn } from "../../../utils/cn";

export function SettingsCard({
    title,
    description,
    actions,
    children,
    className = "",
    bodyClassName = "",
}) {
    return (
        <section
            className={cn(
                "min-w-0 overflow-hidden rounded-xl border border-line-soft bg-surface shadow-card",
                className,
            )}
        >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line-soft px-5 py-4">
                <div className="min-w-0">
                    <h2 className="m-0 text-[17px] leading-[22px] font-semibold text-ink">
                        {title}
                    </h2>
                    {description && (
                        <p className="m-0 mt-0.5 text-[13px] leading-[19px] text-ink-muted">
                            {description}
                        </p>
                    )}
                </div>
                {actions && (
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {actions}
                    </div>
                )}
            </div>

            <div className={cn("px-5 py-4", bodyClassName)}>{children}</div>
        </section>
    );
}