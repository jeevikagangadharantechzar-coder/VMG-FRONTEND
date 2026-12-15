import { Download, Plus } from "lucide-react";
import { useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { NewOrderDialog } from "../components/orders/NewOrderDialog";
import { NeedsActionCard } from "../components/dashboard/NeedsActionCard";
// import { OpenDispatchCard } from "../components/dashboard/OpenDispatchCard";
import { RevenueCard } from "../components/dashboard/RevenueCard";
import { StatCard } from "../components/dashboard/StatCard";
import { TodaysTripsCard } from "../components/dashboard/TodaysTripsCard";
import { TripsByStatusCard } from "../components/dashboard/TripsByStatusCard";
import { Button } from "../components/ui/Button";
import {
    DASHBOARD_STATS,
    NEEDS_ACTION,
    REVENUE,
    TODAYS_TRIPS,
    TRIPS_BY_STATUS,
} from "../data/dashboardData";
import { selectUser } from "../store/slices/authSlice";
import { formatLongDate, getGreeting } from "../utils/date";
import { downloadDashboardCsv } from "../utils/dashboardExport";

// Operations dashboard overview. Demo data lives in `data/dashboardData.js`

export function DashboardPage() {
    const user = useSelector(selectUser);
    const navigate = useNavigate();
    const [newOrderOpen, setNewOrderOpen] = useState(false);

    const firstName = user?.name?.trim().split(/\s+/)[0] || "there";

    return (
        <div>
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                    <h1 className="m-0 text-[24px] leading-[30px] font-bold tracking-[-0.02em] text-ink sm:text-[27px] sm:leading-[34px]">
                        {getGreeting()}, {firstName}
                    </h1>
                    <p className="m-0 mt-1.5 text-[13px] leading-5 text-ink-muted">
                        {formatLongDate()} · Here&apos;s what needs attention today.
                    </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => downloadDashboardCsv()}
                    >
                        <Download className="h-3.5 w-3.5" strokeWidth={2} />
                        Export
                    </Button>
                    <Button size="sm" onClick={() => setNewOrderOpen(true)}>
                        <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
                        New order
                    </Button>
                </div>
            </div>

            <section
                aria-label="Key metrics"
                className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
            >
                {DASHBOARD_STATS.map((stat) => (
                    <StatCard key={stat.id} {...stat} />
                ))}
            </section>

            <section
                aria-label="Needs action and trip pipeline"
                className="mt-4 grid gap-4 xl:grid-cols-3"
            >
                <div className="min-w-0 xl:col-span-2">
                    <NeedsActionCard items={NEEDS_ACTION} />
                </div>
                <TripsByStatusCard items={TRIPS_BY_STATUS} />
            </section>

            <section
                aria-label="Today's trips, dispatch and revenue"
                className="mt-4 grid gap-4 xl:grid-cols-3"
            >
                <div className="min-w-0 xl:col-span-2">
                    <TodaysTripsCard trips={TODAYS_TRIPS} />
                </div>
                <div className="flex min-w-0 flex-col gap-4">
                    {/* <OpenDispatchCard trips={OPEN_DISPATCH} /> */}
                    <RevenueCard revenue={REVENUE} />
                </div>
            </section>

            <NewOrderDialog
                open={newOrderOpen}
                onClose={() => setNewOrderOpen(false)}
                onCreated={(id) => navigate(`/orders/${id}`)}
            />
        </div>
    );
}

export default DashboardPage;
