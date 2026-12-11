import { cn } from "../../utils/cn";

export function PageHeader({
    eyebrow,
    title,
    description,
    actions,
    className = "",
}) {
    return (
        <div
            className={cn(
                "mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between",
                className,
            )}
        >
            <div className="min-w-0">
                {eyebrow && (
                    <p className="m-0 mb-1 text-[11px] font-bold tracking-[0.09em] text-primary uppercase">
                        {eyebrow}
                    </p>
                )}
                <h1 className="m-0 text-[26px] leading-[32px] font-bold tracking-[-0.02em] text-ink sm:text-[30px] sm:leading-[36px]">
                    {title}
                </h1>
                {description && (
                    <p className="m-0 mt-1.5 max-w-2xl text-[13.5px] leading-5 text-ink-muted">
                        {description}
                    </p>
                )}
            </div>

            {actions && (
                <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
            )}
        </div>
    );
}
