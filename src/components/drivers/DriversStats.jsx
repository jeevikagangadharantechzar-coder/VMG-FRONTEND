import { FileClock, Timer, Truck, Users } from "lucide-react";
import { formatPodDuration } from "../../utils/drivers";
import { StatCard } from "../dashboard/StatCard";

/**
 * Fleet KPI cards at the top of the Drivers page (reference layout).
 * Values come from `meta.summary` on the drivers list response — computed
 * over the whole fleet on the backend, so they stay put while the table
 * below is searched/filtered/paged.
 */
export function DriversStats({ summary }) {
    const pendingNote = summary?.firstPodPending
        ? `${summary.firstPodPending.driverName} · ${summary.firstPodPending.bookingCode}`
        : summary
          ? "No trips awaiting POD"
          : "Loading…";

    const stats = [
        {
            id: "active",
            label: "Active drivers",
            value: summary?.activeDrivers ?? "—",
            note: summary ? `${summary.available} available today` : "Loading…",
            icon: Users,
            tone: "primary",
        },
        {
            id: "onTrip",
            label: "On trip",
            value: summary?.onTrip ?? "—",
            note: "Live on the map",
            icon: Truck,
            tone: "primary",
        },
        {
            id: "podPending",
            label: "POD pending",
            value: summary?.podPending ?? "—",
            note: pendingNote,
            icon: FileClock,
            tone: "primary",
        },
        {
            id: "avgPod",
            label: "Avg. POD upload",
            value: formatPodDuration(summary?.avgPodUploadMinutes),
            note: "No time limit · mandatory",
            icon: Timer,
            tone: "primary",
        },
    ];

    return (
        <section
            aria-label="Driver metrics"
            className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
        >
            {stats.map((stat) => (
                <StatCard key={stat.id} {...stat} />
            ))}
        </section>
    );
}
