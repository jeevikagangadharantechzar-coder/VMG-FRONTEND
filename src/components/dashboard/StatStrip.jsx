import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { cn } from "../../utils/cn";
import { Card } from "../ui/Card";
import { StatValue } from "../ui/StatValue";

// Numbers count up once on load; non-numeric values render as-is.
function AnimatedValue({ value }) {
    const numericValue = Number(value);
    const isNumeric = Number.isFinite(numericValue);
    const [display, setDisplay] = useState(0);

    useEffect(() => {
        if (!isNumeric) return undefined;
        let frame;
        const start = performance.now();
        const duration = 750;
        const tick = (now) => {
            const progress = Math.min(1, (now - start) / duration);
            setDisplay(Math.round(numericValue * (1 - Math.pow(1 - progress, 3))));
            if (progress < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [isNumeric, numericValue]);

    return isNumeric ? display : <StatValue value={value} />;
}

const ICON_TONES = {
    primary: "bg-primary-soft-strong text-primary",
    success: "bg-success-soft text-success",
    warning: "bg-warning-soft text-warning",
    danger: "bg-danger-border/70 text-danger",
    info: "bg-info-soft text-info",
};

// Key numbers as one strip instead of five separate cards. Each segment has
// a soft icon chip, label, big number and its note stacked underneath, and
// links to the page behind the number when the stat provides `to`.
export function StatStrip({ stats }) {
    return (
        <Card className="overflow-hidden">
            <div className="flex divide-x divide-line-soft overflow-x-auto">
                {stats.map((stat) => {
                    const Icon = stat.icon;
                    const content = (
                        <>
                            {Icon && (
                                <span
                                    className={cn(
                                        "grid h-9 w-9 shrink-0 place-items-center rounded-xl transition-transform duration-200 group-hover:scale-105",
                                        ICON_TONES[stat.tone] ?? ICON_TONES.primary,
                                    )}
                                    aria-hidden="true"
                                >
                                    <Icon className="h-[18px] w-[18px]" strokeWidth={2.2} />
                                </span>
                            )}
                            <span className="min-w-0">
                                <span className="block truncate text-[10.5px] leading-4 font-semibold tracking-[0.07em] text-ink-muted uppercase">
                                    {stat.label}
                                </span>
                                <span
                                    className={cn(
                                        "mt-0.5 block text-[24px] leading-7 font-bold tracking-[-0.02em] tabular-nums",
                                        stat.tone === "danger"
                                            ? "text-danger"
                                            : "text-ink",
                                    )}
                                >
                                    <AnimatedValue value={stat.value} />
                                </span>
                                {stat.note && (
                                    <span className="block truncate text-[11px] leading-4 text-ink-muted">
                                        {stat.note}
                                    </span>
                                )}
                            </span>
                        </>
                    );
                    const classes =
                        "group flex min-w-[172px] flex-1 items-center gap-3 px-4 py-3.5";

                    return stat.to ? (
                        <Link
                            key={stat.id}
                            to={stat.to}
                            title={`${stat.label}: ${stat.value}${stat.note ? ` — ${stat.note}` : ""}`}
                            className={cn(
                                classes,
                                "no-underline transition-colors hover:bg-surface-subtle focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 focus-visible:ring-inset",
                            )}
                        >
                            {content}
                        </Link>
                    ) : (
                        <div key={stat.id} className={classes}>
                            {content}
                        </div>
                    );
                })}
            </div>
        </Card>
    );
}
