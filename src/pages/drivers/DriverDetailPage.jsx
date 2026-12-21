import {
    ArrowLeft,
    KeyRound,
    Pencil,
    UserCheck,
    UserX,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import { driversApi } from "../../api/driversApi";
import { DriverFormModal } from "../../components/drivers/DriverFormModal";
import { DriverStatusDialog } from "../../components/drivers/DriverStatusDialog";
import { ResetPasswordModal } from "../../components/settings/users/ResetPasswordModal";
import { Avatar } from "../../components/ui/Avatar";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { DataTable } from "../../components/ui/DataTable";
import { LoadingBlock } from "../../components/ui/LoadingBlock";
import { Pill } from "../../components/ui/Pill";
import { usePermissions } from "../../hooks/usePermissions";
import {
    DRIVER_STATUS_LABELS,
    formatPodDuration,
    getDriverDisplayStatus,
    getDriverStatusToggle,
} from "../../utils/drivers";
import { formatRelativeTime, formatTimestamp } from "../../utils/settings";

const TRIP_STATUS_LABELS = {
    ASSIGNED: "Driver assigned",
    ACCEPTED: "Trip accepted",
    IN_TRANSIT: "In transit",
    DELIVERED: "Awaiting POD",
    COMPLETED: "Completed",
    CANCELLED: "Cancelled",
    REJECTED: "Rejected",
    CONFIRMED: "Confirmed",
    PENDING_REVIEW: "Planner review",
};

const TRIP_STATUS_TONES = {
    ASSIGNED: "primary",
    ACCEPTED: "primary",
    IN_TRANSIT: "primary",
    DELIVERED: "danger",
    COMPLETED: "success",
    CANCELLED: "neutral",
    REJECTED: "neutral",
    CONFIRMED: "warning",
    PENDING_REVIEW: "warning",
};

function errorMessage(error, fallback) {
    const fieldErrors = error?.errors
        ?.map((entry) => entry.message)
        .filter(Boolean)
        .join(" ");
    return fieldErrors || error?.message || fallback;
}

function DetailRow({ label, children }) {
    return (
        <div className="flex items-baseline justify-between gap-4 border-b border-line-soft py-2.5 last:border-0 last:pb-0">
            <p className="m-0 shrink-0 text-[13px] text-ink-muted">{label}</p>
            <p className="m-0 min-w-0 text-right text-[14px] font-medium break-words text-ink">
                {children}
            </p>
        </div>
    );
}

function SectionCard({ title, children }) {
    return (
        <Card className="p-4">
            <h2 className="m-0 mb-2 text-[15px] font-bold text-ink">{title}</h2>
            {children}
        </Card>
    );
}

/**
 * Driver detail (the list's View button lands here). Shows the profile,
 * current assignment, POD state and recent trips — all from the enriched
 * GET /users/:id driver payload — with Edit, Reset password and
 * Activate/Deactivate actions (users.update) in the header.
 */
export function DriverDetailPage() {
    const { driverId } = useParams();
    const { can } = usePermissions();
    const canUpdateDriver = can("users.update");
    const canViewOrders = can("bookings.view");

    const [driver, setDriver] = useState(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [editOpen, setEditOpen] = useState(false);
    const [resetOpen, setResetOpen] = useState(false);
    const [statusDialogOpen, setStatusDialogOpen] = useState(false);
    const [statusUpdating, setStatusUpdating] = useState(false);

    const refreshDriver = useCallback(async () => {
        const fresh = await driversApi.getDriver(driverId);
        setDriver(fresh);
        return fresh;
    }, [driverId]);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            setLoading(true);
            try {
                const fresh = await driversApi.getDriver(driverId);
                if (cancelled) return;
                setDriver(fresh);
                setLoadError("");
            } catch (error) {
                console.error("Failed to fetch driver:", error);
                if (!cancelled) {
                    setDriver(null);
                    setLoadError(
                        errorMessage(error, "Could not load this driver."),
                    );
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [driverId]);

    // Confirmed from DriverStatusDialog: PATCH the new status, then refetch
    // so the operational pill and profile card stay accurate.
    const handleConfirmStatusToggle = async (nextStatus) => {
        if (!driver || statusUpdating) return;
        const isDeactivate = nextStatus === "INACTIVE";
        setStatusUpdating(true);
        try {
            await driversApi.updateDriverStatus(driver.id, nextStatus);
            setStatusDialogOpen(false);
            await refreshDriver();
            toast.success(
                isDeactivate
                    ? `${driver.name} has been deactivated.`
                    : `${driver.name} has been activated.`,
            );
        } catch (error) {
            setStatusDialogOpen(false);
            toast.error(
                errorMessage(
                    error,
                    "Could not update the driver status. Please try again.",
                ),
            );
        } finally {
            setStatusUpdating(false);
        }
    };

    if (loading) {
        return <LoadingBlock label="Loading driver…" />;
    }

    if (!driver) {
        return (
            <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
                <h1 className="m-0 text-[22px] font-bold text-ink">
                    Driver not found
                </h1>
                <p className="m-0 mt-1.5 text-[13px] text-ink-muted">
                    {loadError ||
                        "This driver may have been removed. Go back to the drivers list to pick another one."}
                </p>
                <Button to="/drivers" className="mt-4">
                    Back to drivers
                </Button>
            </div>
        );
    }

    const displayStatus = getDriverDisplayStatus(driver);
    const statusToggle = getDriverStatusToggle(driver);
    const monthLabel = driver.monthLabel ?? "";
    const ToggleIcon = statusToggle?.isDeactivate ? UserX : UserCheck;

    const tripColumns = [
        {
            key: "bookingCode",
            header: "Trip",
            className: "whitespace-nowrap font-semibold text-primary",
            render: (trip) =>
                canViewOrders ? (
                    <Link
                        to={`/orders/${trip.id}`}
                        className="no-underline hover:underline"
                        onClick={(event) => event.stopPropagation()}
                    >
                        {trip.bookingCode}
                    </Link>
                ) : (
                    trip.bookingCode
                ),
        },
        {
            key: "customerName",
            header: "Customer",
            render: (trip) => trip.customerName ?? "—",
        },
        {
            key: "truckNo",
            header: "Truck",
            className: "whitespace-nowrap font-semibold text-ink",
            render: (trip) => trip.truckNo ?? "—",
        },
        {
            key: "loadingAt",
            header: "Loading",
            className: "whitespace-nowrap text-ink-muted",
            render: (trip) => formatTimestamp(trip.loadingAt, "—"),
        },
        {
            key: "status",
            header: "Status",
            render: (trip) => (
                <Pill tone={TRIP_STATUS_TONES[trip.status] ?? "neutral"}>
                    {TRIP_STATUS_LABELS[trip.status] ?? trip.status}
                </Pill>
            ),
        },
    ];

    return (
        <div>
            <Link
                to="/drivers"
                className="mb-3 inline-flex items-center gap-1.5 text-[12px] font-semibold text-ink-muted no-underline transition-colors hover:text-primary"
            >
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.2} />
                Drivers
            </Link>

            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={driver.name} size="lg" />
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                            <h1 className="m-0 text-[24px] leading-8 font-bold tracking-[-0.02em] text-ink sm:text-[28px] sm:leading-9">
                                {driver.name}
                            </h1>
                            {displayStatus && (
                                <Pill tone={displayStatus.tone}>
                                    {displayStatus.label}
                                </Pill>
                            )}
                        </div>
                        <p className="m-0 mt-1 truncate text-[12.5px] leading-5 text-ink-muted">
                            {driver.email}
                            {driver.phone ? ` · ${driver.phone}` : ""}
                        </p>
                    </div>
                </div>

                {canUpdateDriver && (
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setEditOpen(true)}
                        >
                            <Pencil className="h-3.5 w-3.5" strokeWidth={2.2} />
                            Edit
                        </Button>
                        <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setResetOpen(true)}
                        >
                            <KeyRound className="h-3.5 w-3.5" strokeWidth={2.2} />
                            Reset password
                        </Button>
                        {statusToggle && (
                            <Button
                                variant={
                                    statusToggle.isDeactivate ? "danger" : "soft"
                                }
                                size="sm"
                                onClick={() => setStatusDialogOpen(true)}
                            >
                                <ToggleIcon
                                    className="h-3.5 w-3.5"
                                    strokeWidth={2.2}
                                />
                                {statusToggle.label}
                            </Button>
                        )}
                    </div>
                )}
            </div>

            <div className="grid items-start gap-4 lg:grid-cols-3">
                <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
                    <SectionCard title="Current assignment">
                        {driver.pendingPodTrip && (
                            <div className="mb-3 rounded-lg border border-danger-border bg-danger-soft/50 px-3.5 py-3">
                                <p className="m-0 text-[14px] font-semibold text-danger">
                                    POD pending · {driver.pendingPodTrip.bookingCode}
                                </p>
                                <p className="m-0 mt-1 text-[13px] leading-5 text-ink-soft">
                                    Delivered{" "}
                                    {formatTimestamp(
                                        driver.pendingPodTrip.deliveredAt,
                                        "—",
                                    )}
                                    {driver.pendingPodTrip.truckNo
                                        ? ` · Truck ${driver.pendingPodTrip.truckNo}`
                                        : ""}
                                    . New assignments are paused until the POD is
                                    uploaded.
                                </p>
                            </div>
                        )}
                        {driver.currentTrip ? (
                            <div>
                                <DetailRow label="Trip">
                                    {canViewOrders && driver.currentTrip.id ? (
                                        <Link
                                            to={`/orders/${driver.currentTrip.id}`}
                                            className="text-primary no-underline hover:underline"
                                        >
                                            {driver.currentTrip.bookingCode}
                                        </Link>
                                    ) : (
                                        driver.currentTrip.bookingCode
                                    )}
                                </DetailRow>
                                <DetailRow label="Status">
                                    {TRIP_STATUS_LABELS[
                                        driver.currentTrip.status
                                    ] ?? driver.currentTrip.status}
                                </DetailRow>
                                <DetailRow label="Truck">
                                    {driver.currentTrip.truckNo ?? "—"}
                                </DetailRow>
                                <DetailRow label="Loading">
                                    {formatTimestamp(
                                        driver.currentTrip.loadingAt,
                                        "—",
                                    )}
                                </DetailRow>
                            </div>
                        ) : (
                            !driver.pendingPodTrip && (
                                <p className="m-0 text-[13px] leading-5 text-ink-muted">
                                    No trip assigned right now.
                                </p>
                            )
                        )}
                    </SectionCard>

                    <Card className="overflow-hidden p-0">
                        <h2 className="m-0 border-b border-line-soft px-4 py-3 text-[15px] font-bold text-ink">
                            Recent trips
                        </h2>
                        <DataTable
                            columns={tripColumns}
                            rows={driver.recentTrips ?? []}
                            minWidth={640}
                            rowKey={(trip) => trip.id}
                            emptyTitle="No trips yet"
                            emptyDescription="Trips assigned to this driver will appear here."
                        />
                    </Card>
                </div>

                <div className="flex min-w-0 flex-col gap-4">
                    <SectionCard title="Profile">
                        <DetailRow label="Email">{driver.email}</DetailRow>
                        <DetailRow label="Phone">
                            {driver.phone ?? "—"}
                        </DetailRow>
                        <DetailRow label="Account status">
                            {DRIVER_STATUS_LABELS[driver.status] ??
                                driver.status}
                        </DetailRow>
                        <DetailRow label="Last active">
                            {formatRelativeTime(
                                driver.lastLoginAt,
                                "Never signed in",
                            )}
                        </DetailRow>
                        <DetailRow label="Joined">
                            {formatTimestamp(driver.createdAt, "—")}
                        </DetailRow>
                    </SectionCard>

                    <SectionCard title="Performance">
                        <DetailRow
                            label={
                                monthLabel
                                    ? `Trips · ${monthLabel}`
                                    : "Trips this month"
                            }
                        >
                            {driver.tripsThisMonth ?? 0}
                        </DetailRow>
                        <DetailRow label="Avg. POD upload">
                            {formatPodDuration(driver.avgPodUploadMinutes)}
                        </DetailRow>
                        <DetailRow label="Truck">
                            {driver.truckNo ?? "—"}
                        </DetailRow>
                    </SectionCard>
                </div>
            </div>

            {editOpen && (
                <DriverFormModal
                    open
                    mode="edit"
                    driver={driver}
                    onClose={() => setEditOpen(false)}
                    onSaved={async (_updated, message) => {
                        setEditOpen(false);
                        toast.success(message);
                        try {
                            await refreshDriver();
                        } catch {
                            // The edit itself succeeded; keep the stale
                            // detail rather than replacing it with an error.
                        }
                    }}
                />
            )}

            {resetOpen && (
                <ResetPasswordModal
                    open
                    user={driver}
                    onClose={() => setResetOpen(false)}
                    onSaved={(message) => toast.success(message)}
                />
            )}

            <DriverStatusDialog
                driver={statusDialogOpen ? driver : null}
                loading={statusUpdating}
                onClose={() => {
                    if (!statusUpdating) setStatusDialogOpen(false);
                }}
                onConfirm={handleConfirmStatusToggle}
            />
        </div>
    );
}

export default DriverDetailPage;
