import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { bookingsApi } from "../../api/bookingsApi";
import { dispatchApi } from "../../api/dispatchApi";
import { driversApi } from "../../api/driversApi";
import { trucksApi } from "../../api/trucksApi";
import { AssignTripDrawer } from "../../components/dispatch/AssignTripDrawer";
import { DispatchTable } from "../../components/dispatch/DispatchTable";
import { DispatchTabs } from "../../components/dispatch/DispatchTabs";
import { RejectedTripBanner } from "../../components/dispatch/RejectedTripBanner";
import { TripDetailsDialog } from "../../components/dispatch/TripDetailsDialog";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { PageHeader } from "../../components/ui/PageHeader";
import { Pagination } from "../../components/ui/Pagination";
import { usePermissions } from "../../hooks/usePermissions";
import { useRouteNoticeToast } from "../../hooks/useRouteNoticeToast";
import {
    toDispatchDriverOption,
    toDispatchTrip,
    toDispatchTruckOption,
} from "../../utils/dispatch";

const DEFAULT_PAGE_SIZE = 10;
const PAGE_SIZE_OPTIONS = [5, 10, 25, 50, 100];

function loadErrorMessage(error, fallback = "Could not load the dispatch queue.") {
    return error?.errors?.map((entry) => entry.message).filter(Boolean).join(" ") ||
        error?.message ||
        fallback;
}

// Drivers and trucks for the assignment drawer, loaded when it opens so the
// availability is current. A failed list must not block the drawer: it shows
// its own empty states. Drivers come from the planner assign list (GET
// /drivers), else from the /users-based list.
async function loadAssignLists() {
    const [drivers, trucks] = await Promise.all([
        driversApi.listAssignableDrivers({ limit: 100 })
            .catch(() => driversApi.listDrivers({ status: "ACTIVE", limit: 100 }))
            .catch(() => ({ items: [] })),
        trucksApi.listTrucks({ limit: 100 }).catch(() => ({ items: [] })),
    ]);
    return {
        drivers: (drivers.items ?? []).map(toDispatchDriverOption),
        trucks: (trucks.items ?? []).map(toDispatchTruckOption),
    };
}

const CLOSED_DRAWER = { open: false, trip: null, drivers: [], trucks: [] };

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
    const [loadError, setLoadError] = useState("");
    const [retryKey, setRetryKey] = useState(0);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
    // Loading is derived from the completed load key (same pattern as
    // OrderReviewPage) so the effect never sets state synchronously.
    const [loadedKey, setLoadedKey] = useState(-1);
    // Later refreshes keep the current rows on screen.
    const loading = loadedKey === -1;
    const [activeTab, setActiveTab] = useState("awaiting");
    const [counts, setCounts] = useState({});
    const [remindingId, setRemindingId] = useState(null);
    const [assignDialog, setAssignDialog] = useState(CLOSED_DRAWER);
    const [openingId, setOpeningId] = useState(null);
    const [sending, setSending] = useState(false);
    const [viewTrip, setViewTrip] = useState(null);

    // DS1 queue: the backend filters by tab, pages the rows, computes the
    // response window, decline details and remindedAt, and returns the tab badges.
    useEffect(() => {
        let cancelled = false;

        (async () => {
            try {
                const queueResult = await dispatchApi.listAll();
                if (cancelled) return;
                const queue = queueResult.items.map(toDispatchTrip);
                setCounts(queueResult.counts);
                setTrips(queue);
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
                        if (canAssign) {
                            const lists = await loadAssignLists();
                            if (!cancelled) setAssignDialog({ open: true, trip, ...lists });
                        }
                    }
                }
            } catch (error) {
                if (!cancelled) {
                    setLoadError(loadErrorMessage(error));
                    setTrips([]);
                }
            } finally {
                if (!cancelled) setLoadedKey(retryKey);
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [canAssign, requestedBookingId, retryKey]);

    const visibleTrips = useMemo(
        () => trips.filter((trip) => trip.tabs.includes(activeTab)),
        [trips, activeTab],
    );

    const handleTabChange = (tab) => {
        setActiveTab(tab);
        setPage(1);
    };

    const total = visibleTrips.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const currentPage = Math.min(page, totalPages);
    const startIndex = total === 0 ? 0 : (currentPage - 1) * pageSize + 1;
    const endIndex = Math.min(currentPage * pageSize, total);
    const pagedTrips = visibleTrips.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize,
    );

    const handlePageSizeChange = (size) => {
        setPageSize(size);
        setPage(1);
    };

    const rejectedTrip = visibleTrips.find(
        (trip) => trip.status === "rejected",
    );

    const openAssign = async (trip = null) => {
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
        setOpeningId(target.bookingId);
        const lists = await loadAssignLists();
        setOpeningId(null);
        setAssignDialog({ open: true, trip: target, ...lists });
    };

    const refresh = () => setRetryKey((key) => key + 1);

    const closeAssign = () => setAssignDialog(CLOSED_DRAWER);

    // O6: POST /bookings/:id/assign — driver & truck. The driver then has
    // the 3-hour response window to accept or reject with a reason.
    const handleAssign = async ({ driverId, truckId, truck, tripType }) => {
        const trip = assignDialog.trip;
        if (!trip?.bookingId) return;

        setSending(true);
        try {
            const result = await bookingsApi.assignOrder(trip.bookingId, { driverId, truckId, truckNo: truck, tripType });
            refresh();
            setActiveTab("awaiting");
            closeAssign();
            toast.success(
                `Sent to ${result.driver?.name ?? "driver"} · ${result.truckNo ?? truck}. They have 3 hours to confirm.`,
            );
        } catch (assignError) {
            toast.error(loadErrorMessage(assignError, "Could not assign the driver."));
        } finally {
            setSending(false);
        }
    };

    const handleConsole = (selection) => {
        closeAssign();
        navigate("/dispatch/assign/console", { state: selection });
    };

    const handleRemind = async (trip) => {
        if (!canAssign) {
            toast.error("You do not have permission to remind drivers.");
            return;
        }
        setRemindingId(trip.bookingId);
        try {
            await dispatchApi.remindDriver(trip.bookingId);
            toast.success(`Reminder for ${trip.id} sent to ${trip.driver}.`);
        } catch (error) {
            toast.error(loadErrorMessage(error, "Could not send the reminder."));
        } finally {
            setRemindingId(null);
            // Also after an error: the driver may have just answered.
            refresh();
        }
    };

    return (
        <div>
            <PageHeader
                eyebrow="Operations"
                title="Dispatch"
                description="Priced trips waiting for a driver & truck, and assigned trips waiting for driver confirmation. Drivers can reject only within a few hours (3 h) and must give a reason — rejected trips return here for reassignment."
                actions={
                    canAssign && (
                        <Button size="md" onClick={() => openAssign()} disabled={openingId != null}>
                            Assign trip
                        </Button>
                    )
                }
            />

            <DispatchTabs
                activeTab={activeTab}
                counts={counts}
                onChange={handleTabChange}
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
                            onClick={refresh}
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
                            trips={pagedTrips}
                            remindingId={remindingId}
                            openingId={openingId}
                            onReassign={(trip) => openAssign(trip)}
                            onRemind={handleRemind}
                            onView={setViewTrip}
                        />
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft px-4 py-3">
                        <p className="m-0 text-[12px] text-ink-muted" aria-live="polite">
                            {loading
                                ? "Loading dispatch queue…"
                                : total === 0
                                    ? "No trips in this queue"
                                    : `Showing ${startIndex}–${endIndex} of ${total} trips`}
                        </p>

                        <Pagination
                            page={currentPage}
                            totalPages={totalPages}
                            onChange={setPage}
                            pageSize={pageSize}
                            pageSizeOptions={PAGE_SIZE_OPTIONS}
                            onPageSizeChange={handlePageSizeChange}
                        />
                    </div>
                </Card>
            </div>

            {assignDialog.open && assignDialog.trip && (
                <AssignTripDrawer
                    key={assignDialog.trip.id}
                    trip={assignDialog.trip}
                    drivers={assignDialog.drivers}
                    trucks={assignDialog.trucks}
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
