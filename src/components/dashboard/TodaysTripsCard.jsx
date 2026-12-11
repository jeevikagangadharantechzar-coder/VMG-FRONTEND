import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { formatLongDate } from "../../utils/date";
import { Card } from "../ui/Card";
import { StatusBadge } from "../ui/StatusBadge";

// Today's dispatch table. 
export function TodaysTripsCard({ trips }) {
    return (
        <Card className="overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-4 py-4 sm:px-5">
                <div>
                    <h2 className="m-0 font-semibold text-ink">
                        Today&apos;s trips
                    </h2>
                    <p className="m-0 mt-0.5 text-[13px] text-ink-muted">
                        Dispatch plan for {formatLongDate()}
                    </p>
                </div>
                <Link
                    to="/dispatch"
                    className="inline-flex shrink-0 items-center gap-1 text-[12px] font-semibold text-primary no-underline hover:underline"
                >
                    View all trips
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                </Link>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] border-collapse text-left">
                    <thead>
                        <tr className="border-y border-line-soft bg-surface-subtle">
                            {["Time", "Trip", "Customer", "Route", "Driver", "Status"].map(
                                (heading) => (
                                    <th
                                        key={heading}
                                        scope="col"
                                        className="px-4 py-2.5 text-[10px] font-bold tracking-[0.06em] text-ink-muted uppercase sm:px-5"
                                    >
                                        {heading}
                                    </th>
                                ),
                            )}
                        </tr>
                    </thead>
                    <tbody>
                        {trips.map((trip) => (
                            <tr
                                key={trip.id}
                                className="border-b border-line-soft last:border-0 hover:bg-surface-subtle/70"
                            >
                                <td className="px-4 py-3 text-[12px] text-ink-muted sm:px-5">
                                    {trip.time}
                                </td>
                                <td className="px-4 py-3 text-[12px] font-semibold text-ink sm:px-5">
                                    {trip.id}
                                </td>
                                <td className="px-4 py-3 text-[12px] text-ink-soft sm:px-5">
                                    {trip.customer}
                                </td>
                                <td className="px-4 py-3 text-[12px] text-ink-soft sm:px-5">
                                    {trip.route}
                                </td>
                                <td className="px-4 py-3 text-[12px] text-ink-soft sm:px-5">
                                    {trip.driver}
                                </td>
                                <td className="px-4 py-3 sm:px-5">
                                    <StatusBadge tone={trip.tone}>{trip.status}</StatusBadge>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </Card>
    );
}
