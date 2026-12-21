import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { cn } from "../../utils/cn";
import { Card } from "../ui/Card";

const SEGMENT_COLORS = {
    review: "#f59e0b",
    awaiting: "#9ca3af",
    confirmed: "#0b63ce",
    transit: "#0b3b66",
    pod: "#a855f7",
    completed: "#22c55e",
};

const RADIUS = 40;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const GAP = 1.6; // small breathing gap between segments (in px of circumference)

// Animated donut: segments sweep in on mount, hovering a legend row
// highlights its segment and swaps the centre total for that status.
export function TripsByStatusCard({ items }) {
    const [mounted, setMounted] = useState(false);
    const [activeIndex, setActiveIndex] = useState(null);

    useEffect(() => {
        const frame = requestAnimationFrame(() => setMounted(true));
        return () => cancelAnimationFrame(frame);
    }, []);

    const total = items.reduce((sum, item) => sum + item.count, 0) || 1;
    const segments = items.reduce((acc, item) => {
        const fraction = item.count / total;
        const previous = acc[acc.length - 1];
        const start = previous ? previous.start + previous.fraction : 0;
        acc.push({ ...item, fraction, start });
        return acc;
    }, []);
    const active = activeIndex !== null ? segments[activeIndex] : null;

    return (
        <Card className="flex flex-col">
            <div className="flex items-baseline justify-between gap-3 px-4 pt-3.5 pb-1 sm:px-5">
                <h2 className="m-0 font-semibold text-ink">Trips by status</h2>
                <p className="m-0 text-[12px] text-ink-muted tabular-nums">
                    {total} trips
                </p>
            </div>

            <div className="flex items-center gap-3 px-3 pb-3 sm:px-4">
                <div
                    className="relative h-[144px] w-[144px] shrink-0"
                    role="img"
                    aria-label={segments
                        .map((segment) => `${segment.label}: ${segment.count}`)
                        .join(", ")}
                >
                    <svg
                        viewBox="0 0 100 100"
                        className={cn(
                            "h-full w-full transition-all duration-700",
                            mounted ? "scale-100 opacity-100" : "scale-95 opacity-0",
                        )}
                        aria-hidden="true"
                    >
                        <circle
                            cx="50"
                            cy="50"
                            r={RADIUS}
                            fill="none"
                            stroke="#eef2f6"
                            strokeWidth="13"
                        />
                        <g transform="rotate(-90 50 50)">
                            {segments.map((segment, index) => {
                                const length = Math.max(
                                    0,
                                    segment.fraction * CIRCUMFERENCE - GAP,
                                );
                                const isActive = activeIndex === index;
                                return (
                                    <circle
                                        key={segment.label}
                                        cx="50"
                                        cy="50"
                                        r={RADIUS}
                                        fill="none"
                                        stroke={
                                            SEGMENT_COLORS[segment.tone] ?? "#014991"
                                        }
                                        strokeWidth={isActive ? 17 : 13}
                                        strokeDasharray={
                                            mounted
                                                ? `${length} ${CIRCUMFERENCE - length}`
                                                : `0 ${CIRCUMFERENCE}`
                                        }
                                        strokeDashoffset={
                                            -segment.start * CIRCUMFERENCE
                                        }
                                        opacity={
                                            activeIndex === null || isActive ? 1 : 0.25
                                        }
                                        style={{
                                            transition: `stroke-dasharray 0.9s cubic-bezier(0.22, 1, 0.36, 1) ${index * 110}ms, stroke-width 0.25s ease, opacity 0.25s ease`,
                                        }}
                                    />
                                );
                            })}
                        </g>
                    </svg>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
                        <span className="text-[26px] leading-7 font-bold tracking-[-0.02em] text-ink tabular-nums">
                            {active ? active.count : total}
                        </span>
                        <span className="mt-0.5 max-w-full truncate text-[11px] leading-4 font-medium text-ink-muted">
                            {active
                                ? `${active.label} · ${Math.round(active.fraction * 100)}%`
                                : "trips"}
                        </span>
                    </div>
                </div>

                <ul className="m-0 min-w-0 flex-1 list-none p-0">
                    {segments.map((segment, index) => {
                        const classes = cn(
                            "flex items-center gap-2 rounded-md px-2 py-[5px] text-[12px] no-underline transition-colors",
                            activeIndex === index
                                ? "bg-surface-subtle"
                                : "hover:bg-surface-subtle",
                        );
                        const content = (
                            <>
                                <span
                                    className="h-2 w-2 shrink-0 rounded-full"
                                    style={{
                                        backgroundColor:
                                            SEGMENT_COLORS[segment.tone] ?? "#014991",
                                    }}
                                    aria-hidden="true"
                                />
                                <span className="min-w-0 flex-1 truncate text-ink-soft">
                                    {segment.label}
                                </span>
                                <span className="w-9 shrink-0 text-right text-ink-muted tabular-nums">
                                    {Math.round(segment.fraction * 100)}%
                                </span>
                                <span className="w-6 shrink-0 text-right font-semibold text-ink tabular-nums">
                                    {segment.count}
                                </span>
                            </>
                        );
                        const hoverProps = {
                            onMouseEnter: () => setActiveIndex(index),
                            onMouseLeave: () => setActiveIndex(null),
                            onFocus: () => setActiveIndex(index),
                            onBlur: () => setActiveIndex(null),
                        };

                        return (
                            <li key={segment.label}>
                                {segment.to ? (
                                    <Link
                                        to={segment.to}
                                        title={`View ${segment.label.toLowerCase()} trips`}
                                        className={classes}
                                        {...hoverProps}
                                    >
                                        {content}
                                    </Link>
                                ) : (
                                    <div className={classes} {...hoverProps}>
                                        {content}
                                    </div>
                                )}
                            </li>
                        );
                    })}
                </ul>
            </div>
        </Card>
    );
}
