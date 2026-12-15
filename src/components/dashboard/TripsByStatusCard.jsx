import { StatValue } from "../ui/StatValue";
import { Card } from "../ui/Card";

const BAR_TONES = {
    review: "bg-status-review",
    awaiting: "bg-status-awaiting",
    confirmed: "bg-status-confirmed",
    transit: "bg-status-transit",
    pod: "bg-status-pod",
    completed: "bg-status-completed",
};

const BAR_CAPACITY = 20;

export function TripsByStatusCard({ items }) {
    const max = Math.max(BAR_CAPACITY, ...items.map((item) => item.count));

    return (
        <Card className="flex flex-col">
            <div className="px-4 py-4 sm:px-5">
                <h2 className="m-0 font-semibold text-ink">Trips by status</h2>
                <p className="m-0 mt-0.5 flex items-center gap-1.5 text-[13px] text-ink-muted">
                    <span
                        className="inline-block h-1.5 w-1.5 rounded-full bg-success"
                        aria-hidden="true"
                    />
                    Live count
                </p>
            </div>

            <ul className="m-0 flex list-none flex-col gap-0.5 p-0 px-2 pb-3">
                {items.map((item) => (
                    <li key={item.label} className="rounded-lg px-2.5 py-2">
                        <div className="flex items-center justify-between gap-3 text-[12px]">
                            <span className="text-ink-soft">{item.label}</span>
                            <span className="font-semibold text-ink tabular-nums">
                                <StatValue value={item.count} />
                            </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-line-soft">
                            <div
                                className={`h-full rounded-full ${
                                    BAR_TONES[item.tone] ?? "bg-primary"
                                }`}
                                style={{
                                    width: `${Math.max(4, (item.count / max) * 100)}%`,
                                }}
                            />
                        </div>
                    </li>
                ))}
            </ul>
        </Card>
    );
}
