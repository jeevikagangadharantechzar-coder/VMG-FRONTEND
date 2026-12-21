import { ChevronRight, GitMerge } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useDispatch } from "react-redux";
import { Link, useNavigate, useParams } from "react-router-dom";
import { bookingsApi } from "../../api/bookingsApi";
import { ConversionPreviewCard } from "../../components/orders/matches/ConversionPreviewCard";
import { MatchingTripsCard } from "../../components/orders/matches/MatchingTripsCard";
import { NewBookingCard } from "../../components/orders/matches/NewBookingCard";
import { Button } from "../../components/ui/Button";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { ORDER_STATUS_LABELS } from "../../data/ordersData";
import { usePermissions } from "../../hooks/usePermissions";
import { bumpRefreshKey } from "../../store/slices/ordersSlice";
import { formatOrderRoute, formatPickup, ORDER_STATUS_TONES } from "../../utils/orders";
import { getTripMatches } from "../../utils/tripMatches";

const CONFIRMABLE_STATUSES = ["PENDING_REVIEW", "CONFIRMED", "ASSIGNED", "ACCEPTED"];

function OrderMatchesContent({ order }) {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { can } = usePermissions();
    const [candidates, setCandidates] = useState([]);
    const [converting, setConverting] = useState(false);
    const [error, setError] = useState("");

    // Candidate trips: open bookings that already have a truck (O1).
    useEffect(() => {
        let cancelled = false;
        bookingsApi.listOrders({ status: "ASSIGNED,ACCEPTED,IN_TRANSIT", limit: 100 })
            .then(({ items }) => {
                if (!cancelled) setCandidates(items ?? []);
            })
            .catch(() => {
                if (!cancelled) setCandidates([]);
            });
        return () => {
            cancelled = true;
        };
    }, []);

    const matches = useMemo(() => getTripMatches(order, candidates), [order, candidates]);
    const [selectedId, setSelectedId] = useState(null);
    const selectedTrip = matches.find((trip) => trip.id === selectedId) ?? matches[0] ?? null;

    const backPath = `/orders/${order.bookingId}`;

    if (order.tripType !== "1 way") {
        return (
            <div className="mx-auto flex max-w-lg flex-col items-center py-16 text-center">
                <h1 className="m-0 text-[22px] font-bold text-ink">
                    This trip is not a one-way trip
                </h1>
                <p className="m-0 mt-1.5 text-[13px] leading-5 text-ink-muted">
                    {order.id} · {order.customer} · {formatOrderRoute(order)} is a{" "}
                    {order.tripType || "unpriced"} booking, so there is nothing to join.
                </p>
                <Button to={backPath} className="mt-4">
                    Back to trip
                </Button>
            </div>
        );
    }

    // Converting = O5 confirm with trip type TWO_WAY at the order's price.
    // The backend has no trip-join endpoint, so the pairing itself is not
    // stored — this sets the trip type that dispatch then works from.
    const canConvert =
        can("trips.convert") &&
        CONFIRMABLE_STATUSES.includes(order.apiStatus) &&
        order.price != null;

    const convertToTwoWay = async () => {
        if (!selectedTrip || !canConvert || converting) return;
        setConverting(true);
        setError("");
        try {
            await bookingsApi.confirmOrder(order.bookingId, {
                tripType: "2 way",
                price: order.price,
                plannerNote: order.plannerNote || undefined,
            });
            dispatch(bumpRefreshKey());
            toast.success(
                `${order.id} converted to two-way with ${selectedTrip.id} as leg 1.`,
            );
            navigate(backPath);
        } catch (convertError) {
            setError(
                convertError?.errors
                    ?.map((entry) => entry.message)
                    .filter(Boolean)
                    .join(" ") ||
                    convertError?.message ||
                    "Could not convert this trip.",
            );
        } finally {
            setConverting(false);
        }
    };

    return (
        <div>
            <div className="mb-5">
                <nav
                    aria-label="Breadcrumb"
                    className="mb-2 flex flex-wrap items-center gap-1 text-[13px] text-ink-muted"
                >
                    <Link
                        to="/orders"
                        className="font-medium text-ink-muted no-underline transition-colors hover:text-primary"
                    >
                        Trips
                    </Link>
                    <ChevronRight className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
                    <Link
                        to={backPath}
                        className="font-medium text-ink-muted no-underline transition-colors hover:text-primary"
                    >
                        {order.id}
                    </Link>
                    <ChevronRight className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
                    <span className="font-semibold text-ink-soft">Assignment</span>
                </nav>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                            <h1 className="m-0 text-[28px] leading-7 font-bold tracking-[-0.02em] text-ink sm:text-[26px] sm:leading-8">
                                Join an existing one-way trip?
                            </h1>
                            <StatusBadge tone={ORDER_STATUS_TONES[order.status]}>
                                {ORDER_STATUS_LABELS[order.status] ?? order.status}
                            </StatusBadge>
                        </div>
                        <p className="m-0 mt-1 text-[15px] leading-5 text-ink-muted">
                            {order.id} · {order.customer} · {formatOrderRoute(order)} ·
                            Loading {formatPickup(order.pickupAt)} · {order.weight}{" "}
                            {order.goodsType}
                        </p>
                        {order.price == null && (
                            <p className="m-0 mt-1 text-[12px] text-ink-muted">
                                Confirm a price on the review screen before converting —
                                conversion saves the trip as two-way at that price.
                            </p>
                        )}
                        {error && (
                            <p className="m-0 mt-1 text-[12px] font-semibold text-danger">
                                {error}
                            </p>
                        )}
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => navigate(backPath)}
                        >
                            Assign as new trip
                        </Button>
                        <Button
                            size="sm"
                            onClick={convertToTwoWay}
                            disabled={!selectedTrip || !canConvert}
                            loading={converting}
                        >
                            <GitMerge className="h-3.5 w-3.5" strokeWidth={2.2} />
                            Convert to two-way
                        </Button>
                    </div>
                </div>
            </div>

            <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
                <div className="flex min-w-0 flex-col gap-4">
                    <MatchingTripsCard
                        order={order}
                        matches={matches}
                        selectedId={selectedTrip?.id ?? null}
                        onSelect={setSelectedId}
                    />
                    <NewBookingCard order={order} />
                </div>

                <div className="flex min-w-0 flex-col gap-4">
                    <ConversionPreviewCard order={order} trip={selectedTrip} />
                </div>
            </div>
        </div>
    );
}

/** Pick a one-way trip to join, then convert the booking into a second leg. */
export function OrderMatchesPage() {
    const { orderId } = useParams();
    // Fetch result keyed by the requested id: `loading` is derived, so the
    // effect never sets state synchronously.
    const [fetched, setFetched] = useState(null);

    useEffect(() => {
        let cancelled = false;
        bookingsApi.getOrder(orderId)
            .then((result) => {
                if (!cancelled) setFetched({ orderId, order: result, error: "" });
            })
            .catch((fetchError) => {
                if (!cancelled) {
                    setFetched({
                        orderId,
                        order: null,
                        error:
                            fetchError?.status === 404
                                ? "This trip could not be found. It may have been removed."
                                : fetchError?.message || "Could not load this trip.",
                    });
                }
            });
        return () => {
            cancelled = true;
        };
    }, [orderId]);

    const loading = fetched?.orderId !== orderId;
    const order = fetched?.order ?? null;
    const loadError = fetched?.error ?? "";

    if (loading) {
        return (
            <div className="flex items-center justify-center gap-3 py-20">
                <span
                    className="h-6 w-6 animate-spin rounded-full border-2 border-primary/20 border-t-primary"
                    aria-hidden="true"
                />
                <p className="m-0 text-[13px] text-ink-muted">Loading trip…</p>
            </div>
        );
    }

    if (!order) {
        return (
            <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
                <h1 className="m-0 text-[22px] font-bold text-ink">Trip not found</h1>
                <p className="m-0 mt-1.5 text-[13px] text-ink-muted">
                    {loadError || "Go back to the trips list to pick another one."}
                </p>
                <Button to="/orders" className="mt-4">
                    Back to trips
                </Button>
            </div>
        );
    }

    return <OrderMatchesContent key={order.bookingId} order={order} />;
}
