import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AssignTripDrawer } from "../../components/dispatch/AssignTripDrawer";
import { DispatchTable } from "../../components/dispatch/DispatchTable";
import { DispatchTabs } from "../../components/dispatch/DispatchTabs";
import { RejectedTripBanner } from "../../components/dispatch/RejectedTripBanner";
import { TripDetailsDialog } from "../../components/dispatch/TripDetailsDialog";
import { Button } from "../../components/ui/Button";
import { useRouteNoticeToast } from "../../hooks/useRouteNoticeToast";
import { Card } from "../../components/ui/Card";
import { PageHeader } from "../../components/ui/PageHeader";
import {
    DISPATCH_DRIVERS,
    DISPATCH_TRIPS,
    DISPATCH_TRUCKS,
} from "../../data/dispatchData";

export function DispatchPage() {
    const navigate = useNavigate();
    // One-shot toast for notices handed over via navigate(state)
    // (e.g. after sending a console from the Assign page).
    useRouteNoticeToast();
    const [trips, setTrips] = useState(DISPATCH_TRIPS);
    const [activeTab, setActiveTab] = useState("awaiting");
    const [remindedIds, setRemindedIds] = useState([]);
    const [assignDialog, setAssignDialog] = useState({ open: false, trip: null });
    const [viewTrip, setViewTrip] = useState(null);

    const counts = useMemo(
        () => ({
            awaiting: trips.filter((trip) => trip.status === "awaiting").length,
            confirmed: trips.filter((trip) => trip.status === "confirmed").length,
            rejected: trips.filter((trip) => trip.status === "rejected").length,
        }),
        [trips],
    );

    const visibleTrips = useMemo(
        () => trips.filter((trip) => trip.tabs.includes(activeTab)),
        [trips, activeTab],
    );

    const rejectedTrip = visibleTrips.find((trip) => trip.status === "rejected");

    const openAssign = (trip = null) => {
        const target =
            trip ??
            trips.find((item) => item.status === "awaiting") ??
            trips.find((item) => item.status !== "confirmed") ??
            trips[0] ??
            null;
        setAssignDialog({ open: true, trip: target });
    };

    const closeAssign = () => setAssignDialog({ open: false, trip: null });

    const handleAssign = ({ driver, truck, truckSize }) => {
        const tripId = assignDialog.trip?.id;
        if (!tripId) return;

        setTrips((current) =>
            current.map((trip) =>
                trip.id === tripId
                    ? {
                        ...trip,
                        driver,
                        truck,
                        truckNote: `${truck} · ${truckSize ?? "lorry"}`,
                        status: "awaiting",
                        window: {
                            label: "3 h 00 m left",
                            tone: "primary",
                            progress: 0,
                        },
                        confirmedNote: null,
                        rejection: null,
                        tabs: ["awaiting", "all"],
                    }
                    : trip,
            ),
        );
        setRemindedIds((current) => current.filter((id) => id !== tripId));
        closeAssign();
    };

    const handleConsole = ({ trip, driver, truck, truckSize }) => {
        closeAssign();
        navigate("/dispatch/assign/console", {
            state: {
                trip,
                driver,
                truck,
                truckSize,
                tripType: "console",
            },
        });
    };

    const handleRemind = (trip) => {
        setRemindedIds((current) =>
            current.includes(trip.id) ? current : [...current, trip.id],
        );
    };

    return (
        <div>
            <PageHeader
                eyebrow="Operations"
                title="Dispatch"
                description="Assigned trips waiting for driver confirmation. Drivers can reject only within a few hours (3 h) and must give a reason."
                actions={
                    <Button size="md" onClick={() => openAssign()}>
                        Assign trip
                    </Button>
                }
            />

            <DispatchTabs
                activeTab={activeTab}
                counts={counts}
                onChange={setActiveTab}
            />

            <div className="mt-4 flex flex-col gap-3">
                {rejectedTrip && (
                    <RejectedTripBanner
                        trip={rejectedTrip}
                        onReassign={(trip) => openAssign(trip)}
                    />
                )}

                <Card className="overflow-hidden">
                    <DispatchTable
                        trips={visibleTrips}
                        remindedIds={remindedIds}
                        onReassign={(trip) => openAssign(trip)}
                        onRemind={handleRemind}
                        onView={setViewTrip}
                    />

                    <div className="border-t border-line-soft px-4 py-3">
                        <p className="m-0 text-[12px] text-ink-muted" aria-live="polite">
                            Rejected trips return to assignment for a new driver and truck.
                        </p>
                    </div>
                </Card>
            </div>

            {assignDialog.open && assignDialog.trip && (
                <AssignTripDrawer
                    key={assignDialog.trip.id}
                    trip={assignDialog.trip}
                    drivers={DISPATCH_DRIVERS}
                    trucks={DISPATCH_TRUCKS}
                    onClose={closeAssign}
                    onSend={handleAssign}
                    onConsole={handleConsole}
                />
            )}

            <TripDetailsDialog trip={viewTrip} onClose={() => setViewTrip(null)} />
        </div>
    );
}

export default DispatchPage;
