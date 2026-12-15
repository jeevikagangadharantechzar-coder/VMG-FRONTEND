import { CheckCircle2, Route, Truck, Wrench } from "lucide-react";
import { capacitiesNote } from "../../utils/trucks";
import { StatCard } from "../dashboard/StatCard";

/**
 * Fleet KPI cards at the top of the Trucks page (reference layout).
 * Values come from an unfiltered fetch of the whole fleet (see
 * TrucksPage), so they stay put while the table below is
 * searched/filtered/paged — In use vs Available needs the per-truck
 * openTrips split that the status counts alone cannot give.
 */
export function TrucksStats({ summary }) {
    const loaded = Boolean(summary);
    const stats = [
        {
            id: "fleet",
            label: "Fleet",
            value: summary?.fleet ?? "—",
            note: loaded ? capacitiesNote(summary.capacities) : "Loading…",
            icon: Truck,
            tone: "primary",
        },
        {
            id: "inUse",
            label: "In use",
            value: summary?.inUse ?? "—",
            note: "On active trips",
            icon: Route,
            tone: "primary",
        },
        {
            id: "available",
            label: "Available",
            value: summary?.available ?? "—",
            note: "Ready to assign",
            icon: CheckCircle2,
            tone: "primary",
        },
        {
            id: "maintenance",
            label: "Maintenance",
            value: summary?.maintenance ?? "—",
            note:
                summary?.maintenance === 0 ? "All trucks running" : "Out of service",
            icon: Wrench,
            tone: "primary",
        },
    ];

    return (
        <section
            aria-label="Fleet metrics"
            className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
        >
            {stats.map((stat) => (
                <StatCard key={stat.id} {...stat} />
            ))}
        </section>
    );
}
