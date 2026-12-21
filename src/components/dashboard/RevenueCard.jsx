import { useEffect, useState } from "react";
import { Card } from "../ui/Card";

function useCountUp(target, duration = 900) {
    const [value, setValue] = useState(0);

    useEffect(() => {
        let frame;
        const start = performance.now();
        const tick = (now) => {
            const progress = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - progress, 3);
            setValue(target * eased);
            if (progress < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [target, duration]);

    return value;
}

export function RevenueCard({ revenue }) {
    const { months } = revenue;
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        const frame = requestAnimationFrame(() => setMounted(true));
        return () => cancelAnimationFrame(frame);
    }, []);

    const max = Math.max(
        1,
        ...months.flatMap((month) => [month.invoiced, month.collected]),
    );

    // Keep the currency prefix and format only the digits.
    const totalMatch = String(revenue.total).match(/^(.*?)([\d,.]+)$/);
    const totalPrefix = totalMatch?.[1] ?? "";
    const totalValue = Number((totalMatch?.[2] ?? "0").replace(/,/g, ""));
    const formatTotal = (value) =>
        `${totalPrefix}${Math.round(value).toLocaleString("en-US")}`;
    const animatedTotal = useCountUp(totalValue);

    const latest = months[months.length - 1];
    const collectionRate = latest
        ? Math.round((latest.collected / latest.invoiced) * 100)
        : 0;

    const barStyle = (value, delay) => ({
        height: mounted ? `${Math.max(4, (value / max) * 100)}%` : "3px",
        transition: `height 0.7s cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms`,
    });

    return (
        <Card className="flex flex-col">
            <div className="px-4 pt-3.5 pb-2 sm:px-5">
                <div className="flex items-start justify-between gap-3">
                    <h2 className="m-0 font-semibold text-ink">Revenue — December</h2>
                    <span className="inline-flex items-center rounded-full bg-success-soft px-1.5 py-0.5 text-[10.5px] font-bold text-success">
                        {revenue.change} {revenue.comparison}
                    </span>
                </div>

                <p className="m-0 mt-2 text-[20px] leading-6 font-bold tracking-[-0.02em] text-ink tabular-nums">
                    {formatTotal(animatedTotal)}
                </p>
                {latest && (
                    <p className="m-0 mt-1 text-[12px] leading-4 text-ink-muted">
                        {latest.label} collected{" "}
                        <span className="font-semibold text-ink-soft">
                            {collectionRate}%
                        </span>{" "}
                        of invoiced (RM {latest.collected}k of RM {latest.invoiced}k)
                    </p>
                )}
            </div>

            <div className="flex items-end gap-2 px-4 pb-1 sm:gap-3 sm:px-5">
                {months.map((month, index) => (
                    <div
                        key={month.label}
                        className="group relative flex min-w-0 flex-1 flex-col items-center gap-1.5"
                    >
                        <span
                            className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1.5 -translate-x-1/2 rounded-md bg-ink px-2 py-1.5 text-[10px] leading-4 font-medium whitespace-nowrap text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100"
                            role="tooltip"
                        >
                            <span className="flex items-center gap-1.5">
                                <span className="h-1.5 w-1.5 rounded-sm bg-primary-soft-strong" />
                                Invoiced · RM {month.invoiced}k
                            </span>
                            <span className="mt-0.5 flex items-center gap-1.5">
                                <span className="h-1.5 w-1.5 rounded-sm bg-status-completed" />
                                Collected · RM {month.collected}k
                            </span>
                        </span>
                        <div className="flex h-14 w-full items-end justify-center gap-1">
                            <span
                                className="w-full max-w-[9px] cursor-pointer rounded-t-[3px] bg-primary transition-[filter] hover:brightness-150"
                                style={barStyle(month.invoiced, index * 80)}
                                title={`Invoiced: RM ${month.invoiced}k`}
                            />
                            <span
                                className="w-full max-w-[9px] cursor-pointer rounded-t-[3px] bg-success transition-[filter] hover:brightness-125"
                                style={barStyle(month.collected, index * 80 + 120)}
                                title={`Collected: RM ${month.collected}k`}
                            />
                        </div>
                        <span className="text-[10px] font-medium text-ink-muted">
                            {month.label}
                        </span>
                    </div>
                ))}
            </div>

            <div className="flex items-center gap-4 border-t border-line-soft px-4 py-2 text-[10.5px] font-medium text-ink-muted sm:px-5">
                <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-sm bg-primary" aria-hidden="true" />
                    Invoiced
                </span>
                <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-sm bg-success" aria-hidden="true" />
                    Collected
                </span>
                <span className="ml-auto hidden text-ink-muted/70 sm:block">
                    Hover bars for amounts
                </span>
            </div>
        </Card>
    );
}
