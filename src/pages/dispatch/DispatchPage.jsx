import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { bookingsApi } from "../../api/bookingsApi";
import { driversApi } from "../../api/driversApi";
import { trucksApi } from "../../api/trucksApi";
import { AssignTripDrawer } from "../../components/dispatch/AssignTripDrawer";
import { DispatchTable } from "../../components/dispatch/DispatchTable";
import { DispatchTabs } from "../../components/dispatch/DispatchTabs";
import { RejectedTripBanner } from "../../components/dispatch/RejectedTripBanner";
import { TripDetailsDialog } from "../../components/dispatch/TripDetailsDialog";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { usePermissions } from "../../hooks/usePermissions";
import { useRouteNoticeToast } from "../../hooks/useRouteNoticeToast";
import { Card } from "../../components/ui/Card";
import { PageHeader } from "../../components/ui/PageHeader";
import {
    getDriverDecline,
    toDispatchDriverOption,
    toDispatchTrip,
    toDispatchTruckOption,
} from "../../utils/dispatch";

// Statuses that belong in the dispatch queue: priced trips waiting for a
// driver & truck (CONFIRMED), assigned trips waiting for the driver to
// accept within 3 h (ASSIGNED), and trips the driver has accepted
// (ACCEPTED). Trips only arrive here after price confirmation on the
// Trips page — assignment itself happens on this page, never there.
const QUEUE_STATUSES = "CONFIRMED,ASSIGNED,ACCEPTED";

function loadErrorMessage(error) {
    return error?.errors?.map((entry) => entry.message).filter(Boolean).join(" ") ||
        error?.message ||
        "Could not load the dispatch queue.";
}

export function DispatchPage() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { can } = usePermissions();
    const canAssign = can("trips.assign");

    // One-shot toast for notices handed over via navigate(state)
    // (e.g. after sending a console from the Assign page).
    useRouteNoticeToast();

    // Trips page hands off here with ?bookingId=… after price confirmation;
    // that trip's assignment drawer opens automatically once loaded.
    const requestedBookingId = searchParams.get("bookingId");
    const handoffHandledRef = useRef(false);

    const [trips, setTrips] = useState([]);
    const [drivers, setDrivers] = useState([]);
    const [trucks, setTrucks] = useState([]);
    const [loadError, setLoadError] = useState("");
    const [retryKey, setRetryKey] = useState(0);
    // Loading is derived from the completed load key (same pattern as
    // OrderReviewPage) so the effect never sets state synchronously.
    const [loadedKey, setLoadedKey] = useState(-1);
    const loading = loadedKey !== retryKey;
    const [activeTab, setActiveTab] = useState("awaiting");
    const [remindedIds, setRemindedIds] = useState([]);
    const [assignDialog, setAssignDialog] = useState({ open: false, trip: null });
    const [sending, setSending] = useState(false);
    const [viewTrip, setViewTrip] = useState(null);

    useEffect(() => {
        let cancelled = false;

        (async () => {
            try {
                // Driver/truck-list failures must not blank the queue — the
                // drawer shows its own empty states if they did not load.
                // Drivers come from the planner assign list (GET /drivers,
                // with canAssign/blockedReason); fall back to the /users-based
                // admin list shape if that endpoint is unavailable. Trucks
                // come from the Trucks master list (GET /trucks).
                const [bookingsResult, driversResult, trucksResult] = await Promise.all([
                    bookingsApi.listOrders({ status: QUEUE_STATUSES, page: 1, limit: 100 }),
                    driversApi.listAssignableDrivers({ limit: 100 })
                        .catch(() => driversApi.listDrivers({ status: "ACTIVE", limit: 100 }))
                        .catch(() => ({ items: [] })),
                    trucksApi.listTrucks({ limit: 100 }).catch(() => ({ items: [] })),
                ]);
                const bookings = bookingsResult.items ?? [];

                // Driver declines return the booking to CONFIRMED, so the
                // Rejected · reassign tab can only be recognised from each
                // CONFIRMED trip's timeline (decline = last assignment
                // event). The queue is small; failures just mean the trip
                // is treated as never-assigned.
                const confirmed = bookings.filter((b) => b.apiStatus === "CONFIRMED");
                const declines = new Map();
                const details = await Promise.allSettled(
                    confirmed.map((booking) => bookingsApi.getOrder(booking.bookingId)),
                );
                details.forEach((result, index) => {
                    if (result.status !== "fulfilled") return;
                    const decline = getDriverDecline(result.value.timeline);
                    if (decline) declines.set(confirmed[index].bookingId, decline);
                });

                if (cancelled) return;
                const queue = bookings.map((booking) =>
                    toDispatchTrip(booking, declines.get(booking.bookingId) ?? null),
                );
                setTrips(queue);
                setDrivers((driversResult.items ?? []).map(toDispatchDriverOption));
                setTrucks((trucksResult.items ?? []).map(toDispatchTruckOption));
                setLoadError("");

                // Trip handed over from the Trips page (?bookingId=…): switch
                // to its tab and open its assignment drawer, once.
                if (requestedBookingId && !handoffHandledRef.current) {
                    handoffHandledRef.current = true;
                    const trip = queue.find(
                        (item) => String(item.bookingId) === String(requestedBookingId),
                    );
                    if (!trip) {
                        toast.warning("That trip is no longer in the dispatch queue.");
                    } else {
                        setActiveTab(
                            trip.tabs.includes("rejected") ? "rejected" : trip.tabs[0],
                        );
                        if (canAssign) setAssignDialog({ open: true, trip });
                    }
                }
            } catch (error) {
                if (!cancelled) setLoadError(loadErrorMessage(error));
            } finally {
                if (!cancelled) setLoadedKey(retryKey);
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [canAssign, requestedBookingId, retryKey]);

    const counts = useMemo(
        () => ({
            awaiting: trips.filter((trip) => trip.tabs.includes("awaiting")).length,
            confirmed: trips.filter((trip) => trip.tabs.includes("confirmed")).length,
            rejected: trips.filter((trip) => trip.tabs.includes("rejected")).length,
        }),
        [trips],
    );

    const visibleTrips = useMemo(
        () => trips.filter((trip) => trip.tabs.includes(activeTab)),
        [trips, activeTab],
    );

    const rejectedTrip = visibleTrips.find(
        (trip) => trip.status === "rejected",
    );

    const openAssign = (trip = null) => {
        if (!canAssign) {
            toast.error("You do not have permission to assign trips.");
            return;
        }
        const target =
            trip ??
            trips.find((item) => item.status === "unassigned") ??
            trips.find((item) => item.status === "rejected") ??
            null;
        if (!target) {
            toast.info(
                "No priced trips are waiting for a driver. Confirm a trip price on the Trips page first, then assign it here.",
            );
            return;
        }
        setAssignDialog({ open: true, trip: target });
    };

    const closeAssign = () => setAssignDialog({ open: false, trip: null });

    // O6: POST /bookings/:id/assign — driver & truck. The driver then has
    // the 3-hour response window to accept or reject with a reason.
    const handleAssign = async ({ driverId, truckId, truck }) => {
        const trip = assignDialog.trip;
        if (!trip?.bookingId) return;

        setSending(true);
        try {
            const result = await bookingsApi.assignOrder(trip.bookingId, { driverId, truckId, truckNo: truck });
            const updated = toDispatchTrip(result);
            setTrips((current) =>
                current.map((item) =>
                    item.bookingId === trip.bookingId ? updated : item,
                ),
            );
            setRemindedIds((current) => current.filter((id) => id !== trip.id));
            setActiveTab("awaiting");
            closeAssign();
            toast.success(
                `Sent to ${result.driver?.name ?? "driver"} · ${result.truckNo ?? truck}. They have 3 hours to confirm.`,
            );
        } catch (assignError) {
            toast.error(loadErrorMessage(assignError) || "Could not assign the driver.");
        } finally {
            setSending(false);
        }
    };

    const handleConsole = ({ trip, driver, truck, truckId, truckSize }) => {
        closeAssign();
        navigate("/dispatch/assign/console", {
            state: {
                trip,
                driver,
                truck,
                truckId,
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
                description="Priced trips waiting for a driver & truck, and assigned trips waiting for driver confirmation. Drivers can reject only within a few hours (3 h) and must give a reason — rejected trips return here for reassignment."
                actions={
                    canAssign && (
                        <Button size="md" onClick={() => openAssign()}>
                            Assign trip
                        </Button>
                    )
                }
            />

            <DispatchTabs
                activeTab={activeTab}
                counts={counts}
                onChange={setActiveTab}
            />

            <div className="mt-4 flex flex-col gap-3">
                {!loading && loadError && (
                    <div className="flex flex-wrap items-center gap-3">
                        <Alert type="error" className="min-w-0 flex-1">
                            {loadError}
                        </Alert>
                        <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setRetryKey((key) => key + 1)}
                        >
                            Retry
                        </Button>
                    </div>
                )}

                {rejectedTrip && (
                    <RejectedTripBanner
                        trip={rejectedTrip}
                        onReassign={(trip) => openAssign(trip)}
                    />
                )}

                <Card className="overflow-hidden">
                    {loading ? (
                        <p className="m-0 px-4 py-10 text-center text-[13px] text-ink-muted" aria-live="polite">
                            Loading dispatch queue…
                        </p>
                    ) : (
                        <DispatchTable
                            trips={visibleTrips}
                            remindedIds={remindedIds}
                            onReassign={(trip) => openAssign(trip)}
                            onRemind={handleRemind}
                            onView={setViewTrip}
                        />
                    )}

                    <div className="border-t border-line-soft px-4 py-3">
                        <p className="m-0 text-[12px] text-ink-muted" aria-live="polite">
                            Assigning sends the trip to the driver, who has 3 hours to
                            accept or reject with a reason. Rejected trips return to
                            assignment for a new driver and truck.
                        </p>
                    </div>
                </Card>
            </div>

            {assignDialog.open && assignDialog.trip && (
                <AssignTripDrawer
                    key={assignDialog.trip.id}
                    trip={assignDialog.trip}
                    drivers={drivers}
                    trucks={trucks}
                    sending={sending}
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
