import { ArrowLeft } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import { podsApi } from "../../api/podsApi";
import { PodPhotoViewer } from "../../components/pods/PodPhotoViewer";
import { PodRejectDialog } from "../../components/pods/PodRejectDialog";
import { PodStopCard } from "../../components/pods/PodStopCard";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { LoadingBlock } from "../../components/ui/LoadingBlock";
import { Pill } from "../../components/ui/Pill";
import { ProgressBar } from "../../components/ui/ProgressBar";
import { usePermissions } from "../../hooks/usePermissions";
import { useNotifications } from "../../notifications/NotificationsContext.js";
import { formatDateTime } from "../../utils/orders";
import { POD_WAITING_FOR, dropoffsOf, endpointTitle, podErrorMessage } from "../../utils/pods";

function Fact({ label, children }) {
    return (
        <div className="min-w-0">
            <p className="m-0 text-[11px] font-bold tracking-[0.06em] text-ink-muted uppercase">{label}</p>
            <p className="m-0 mt-0.5 text-[13px] leading-5 font-semibold break-words text-ink">{children || "—"}</p>
        </div>
    );
}

export function PodReviewPage() {
    const { tripId } = useParams();
    const { can } = usePermissions();
    const canVerify = can("pods.verify");
    const notifications = useNotifications();

    const [trip, setTrip] = useState(null);
    const [loadError, setLoadError] = useState("");
    const [retryKey, setRetryKey] = useState(0);
    const [loadedKey, setLoadedKey] = useState(null);
    const requestKey = `${tripId}|${retryKey}`;
    const loading = loadedKey !== requestKey && !trip;

    const [busyStopId, setBusyStopId] = useState(null);
    const [approvingAll, setApprovingAll] = useState(false);
    const [rejectStop, setRejectStop] = useState(null);
    const [rejecting, setRejecting] = useState(false);
    const [viewer, setViewer] = useState(null);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const next = await podsApi.get(tripId);
                if (cancelled) return;
                setTrip(next);
                setLoadError("");
            } catch (error) {
                if (!cancelled) setLoadError(podErrorMessage(error, "Could not load this trip."));
            } finally {
                if (!cancelled) setLoadedKey(requestKey);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [tripId, requestKey]);

    const stops = useMemo(() => dropoffsOf(trip), [trip]);
    const summary = trip?.podSummary;
    const canReview = canVerify && Boolean(trip?.canReview);

    // After every action: show the server's message, take its fresh trip,
    // and refresh the sidebar badge / bell.
    const applyResult = (response) => {
        if (response?.data) setTrip(response.data);
        toast.success(response?.message ?? "Saved");
        notifications?.refresh?.();
    };

    const handleError = (error, fallback) => {
        toast.error(podErrorMessage(error, fallback));
        // The POD may have changed meanwhile (e.g. the driver uploaded again).
        setRetryKey((key) => key + 1);
    };

    const approve = async (stop) => {
        setBusyStopId(stop.id);
        try {
            applyResult(await podsApi.approve(trip.id, stop.id));
        } catch (error) {
            handleError(error, "Could not approve the POD.");
        } finally {
            setBusyStopId(null);
        }
    };

    const approveAll = async () => {
        setApprovingAll(true);
        try {
            applyResult(await podsApi.approveAll(trip.id));
        } catch (error) {
            handleError(error, "Could not approve the PODs.");
        } finally {
            setApprovingAll(false);
        }
    };

    const reject = async (reason) => {
        setRejecting(true);
        try {
            applyResult(await podsApi.reject(trip.id, rejectStop.id, reason));
            setRejectStop(null);
        } catch (error) {
            handleError(error, "Could not reject the POD.");
        } finally {
            setRejecting(false);
        }
    };

    const openPhoto = useCallback(
        (photos, index, stop) => setViewer({ photos, index, title: `${stop.fullLabel} · ${stop.locationName || stop.address}` }),
        [],
    );
    const changePhoto = useCallback((index) => setViewer((current) => current && { ...current, index }), []);

    const backLink = (
        <Link
            to="/pods"
            className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink-muted transition-colors hover:text-primary"
        >
            <ArrowLeft className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            POD review
        </Link>
    );

    if (loading) {
        return (
            <div>
                {backLink}
                <LoadingBlock label="Loading PODs…" />
            </div>
        );
    }

    if (!trip) {
        return (
            <div>
                {backLink}
                <div className="flex flex-wrap items-center gap-3">
                    <Alert type="error" className="min-w-0 flex-1">
                        {loadError || "Trip not found."}
                    </Alert>
                    <Button variant="secondary" size="sm" onClick={() => setRetryKey((key) => key + 1)}>
                        Retry
                    </Button>
                </div>
            </div>
        );
    }

    const waiting = POD_WAITING_FOR[summary?.waitingFor] ?? POD_WAITING_FOR.DRIVER;
    const busy = busyStopId != null || approvingAll || rejecting;

    let notice = null;
    if (trip.status === "COMPLETED") {
        notice = { type: "success", text: `Every POD is approved. This trip was completed ${formatDateTime(trip.dates?.completedAt)}.` };
    } else if (trip.status !== "DELIVERED") {
        notice = { type: "info", text: "The trip is not delivered yet. PODs can be reviewed after the driver marks it delivered." };
    } else if (!canVerify) {
        notice = { type: "info", text: "You can view these PODs. Approving or rejecting needs the POD verify permission." };
    } else if (summary?.waitingFor === "DRIVER") {
        notice = { type: "info", text: "Nothing to review right now. Waiting for the driver to upload the missing or rejected PODs." };
    }

    return (
        <div>
            {backLink}

            <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                    <p className="m-0 mb-1 text-[11px] font-bold tracking-[0.09em] text-primary uppercase">POD review</p>
                    <div className="flex flex-wrap items-center gap-2.5">
                        <h1 className="m-0 text-[26px] leading-[32px] font-bold tracking-[-0.02em] text-ink">
                            {trip.bookingCode}
                        </h1>
                        <Pill tone={waiting.tone}>{waiting.label}</Pill>
                    </div>
                    <p className="m-0 mt-1 text-[13.5px] text-ink-muted">
                        {endpointTitle(trip.from)} → {endpointTitle(trip.to)} · {trip.counts?.label}
                    </p>
                </div>
                {canReview && summary?.pending > 0 && (
                    <Button onClick={approveAll} loading={approvingAll} disabled={busy && !approvingAll}>
                        {summary.pending === 1 ? "Approve 1 POD" : `Approve all ${summary.pending} PODs`}
                    </Button>
                )}
            </div>

            <Card className="mb-4 p-4 sm:p-5">
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
                    <Fact label="Customer">{trip.customer?.displayName}</Fact>
                    <Fact label="Driver">{trip.driver?.name}</Fact>
                    <Fact label="Truck">{trip.truckNo}</Fact>
                    <Fact label="Delivered">{trip.dates?.deliveredAt && formatDateTime(trip.dates.deliveredAt)}</Fact>
                    <div className="min-w-0">
                        <p className="m-0 text-[11px] font-bold tracking-[0.06em] text-ink-muted uppercase">PODs</p>
                        <p className="m-0 mt-0.5 text-[13px] leading-5 font-semibold text-ink">{summary?.label}</p>
                        <ProgressBar
                            value={summary?.approved ?? 0}
                            max={summary?.dropoffs || 1}
                            tone={summary?.allApproved ? "success" : "primary"}
                            className="mt-1.5 max-w-[140px]"
                        />
                    </div>
                </div>
            </Card>

            {notice && (
                <Alert type={notice.type} className="mb-4">
                    {notice.text}
                </Alert>
            )}

            <div className="flex flex-col gap-3">
                {stops.map((stop) => (
                    <PodStopCard
                        key={stop.id}
                        stop={stop}
                        canReview={canReview}
                        busy={busy}
                        onApprove={approve}
                        onReject={setRejectStop}
                        onOpenPhoto={openPhoto}
                    />
                ))}
                {stops.length === 0 && (
                    <Card className="px-4 py-10 text-center text-[13px] text-ink-muted">This trip has no drop-offs.</Card>
                )}
            </div>

            <PodRejectDialog
                key={rejectStop?.id ?? "none"}
                stop={rejectStop}
                sending={rejecting}
                onClose={() => setRejectStop(null)}
                onReject={reject}
            />

            <PodPhotoViewer viewer={viewer} onChange={changePhoto} onClose={() => setViewer(null)} />
        </div>
    );
}

export default PodReviewPage;
