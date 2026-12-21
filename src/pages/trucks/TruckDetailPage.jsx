import {
    ArrowLeft,
    CheckCircle2,
    Pencil,
    Trash2,
    Wrench,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { settingsApi } from "../../api/settingsApi";
import { trucksApi } from "../../api/trucksApi";
import { TruckDeleteDialog } from "../../components/trucks/TruckDeleteDialog";
import { TruckFormModal } from "../../components/trucks/TruckFormModal";
import { TruckStatusDialog } from "../../components/trucks/TruckStatusDialog";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { LoadingBlock } from "../../components/ui/LoadingBlock";
import { Pill } from "../../components/ui/Pill";
import { usePermissions } from "../../hooks/usePermissions";
import { formatTimestamp } from "../../utils/settings";
import {
    DEFAULT_TRUCK_TYPES,
    TRUCK_STATUS_LABELS,
    formatCapacity,
    formatTruckDate,
    formatTruckType,
    getTruckDisplayStatus,
    getTruckStatusAction,
    normalizeTruckTypes,
} from "../../utils/trucks";
import { cn } from "../../utils/cn";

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

function ExpiryValue({ date, expired }) {
    if (!date) return "—";
    return (
        <>
            <span className={cn(expired && "font-semibold text-danger")}>
                {formatTruckDate(date)}
            </span>
            {expired && (
                <span className="font-medium text-danger"> · Expired</span>
            )}
        </>
    );
}

/**
 * Truck detail (T3: GET /trucks/:id) — the list's View button and row
 * click land here. Shows the truck record and document expiries from
 * the API payload, with Edit (PUT), status (PATCH) and Delete actions
 * in the header, gated like the list.
 */
export function TruckDetailPage() {
    const { truckId } = useParams();
    const navigate = useNavigate();
    const { can } = usePermissions();
    const canUpdateTruck = can("trucks.update");
    const canDeleteTruck = can("trucks.delete");
    const canViewSettings = can("settings.view");

    const [truck, setTruck] = useState(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [editOpen, setEditOpen] = useState(false);
    const [statusOpen, setStatusOpen] = useState(false);
    const [statusUpdating, setStatusUpdating] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);

    // The edit form's type dropdown reads the same `truck.types`
    // setting as the list page; seeded defaults until/unless it loads.
    const [truckTypes, setTruckTypes] = useState(DEFAULT_TRUCK_TYPES);

    const refreshTruck = useCallback(async () => {
        const fresh = await trucksApi.getTruck(truckId);
        setTruck(fresh);
        return fresh;
    }, [truckId]);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            setLoading(true);
            try {
                const fresh = await trucksApi.getTruck(truckId);
                if (cancelled) return;
                setTruck(fresh);
                setLoadError("");
            } catch (error) {
                console.error("Failed to fetch truck:", error);
                if (!cancelled) {
                    setTruck(null);
                    setLoadError(
                        errorMessage(error, "Could not load this truck."),
                    );
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [truckId]);

    useEffect(() => {
        if (!canViewSettings) return undefined;
        let cancelled = false;
        settingsApi.getGroupedSettings()
            .then((grouped) => {
                if (cancelled) return;
                setTruckTypes(
                    normalizeTruckTypes(grouped?.truck?.["truck.types"]),
                );
            })
            .catch((error) => {
                console.error("Failed to fetch truck types:", error);
            });
        return () => {
            cancelled = true;
        };
    }, [canViewSettings]);

    // Confirmed from TruckStatusDialog: PATCH the new status, then
    // refetch so the pill and cards stay accurate (T5).
    const handleConfirmStatus = async (nextStatus) => {
        if (!truck || statusUpdating) return;
        setStatusUpdating(true);
        try {
            await trucksApi.updateTruckStatus(truck.id, nextStatus);
            setStatusOpen(false);
            await refreshTruck();
            toast.success(
                nextStatus === "MAINTENANCE"
                    ? `${truck.truckNo} is now under maintenance.`
                    : nextStatus === "INACTIVE"
                      ? `${truck.truckNo} has been deactivated.`
                      : `${truck.truckNo} is active again.`,
            );
        } catch (error) {
            setStatusOpen(false);
            toast.error(
                errorMessage(
                    error,
                    "Could not update the truck status. Please try again.",
                ),
            );
        } finally {
            setStatusUpdating(false);
        }
    };

    const handleConfirmDelete = async () => {
        if (!truck || deleting) return;
        setDeleting(true);
        try {
            await trucksApi.deleteTruck(truck.id);
            setDeleteOpen(false);
            toast.success(`${truck.truckNo} deleted.`);
            navigate("/trucks");
        } catch (error) {
            setDeleteOpen(false);
            toast.error(
                errorMessage(
                    error,
                    "Could not delete this truck. Please try again.",
                ),
            );
        } finally {
            setDeleting(false);
        }
    };

    if (loading) {
        return <LoadingBlock label="Loading truck…" />;
    }

    if (!truck) {
        return (
            <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
                <h1 className="m-0 text-[22px] font-bold text-ink">
                    Truck not found
                </h1>
                <p className="m-0 mt-1.5 text-[13px] text-ink-muted">
                    {loadError ||
                        "This truck may have been removed. Go back to the trucks list to pick another one."}
                </p>
                <Button to="/trucks" className="mt-4">
                    Back to trucks
                </Button>
            </div>
        );
    }

    const displayStatus = getTruckDisplayStatus(truck);
    const statusAction = getTruckStatusAction(truck);
    const StatusIcon = statusAction?.isMaintenance ? Wrench : CheckCircle2;
    const openTrips = Number(truck.openTrips ?? 0);
    const expiredDocs = [
        truck.roadTaxExpired ? "road tax" : null,
        truck.insuranceExpired ? "insurance" : null,
    ].filter(Boolean);

    return (
        <div>
            <Link
                to="/trucks"
                className="mb-3 inline-flex items-center gap-1.5 text-[12px] font-semibold text-ink-muted no-underline transition-colors hover:text-primary"
            >
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.2} />
                Trucks
            </Link>

            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                        <h1 className="m-0 text-[24px] leading-8 font-bold tracking-[-0.02em] text-ink sm:text-[28px] sm:leading-9">
                            {truck.truckNo}
                        </h1>
                        {displayStatus && (
                            <Pill tone={displayStatus.tone}>
                                {displayStatus.label}
                            </Pill>
                        )}
                    </div>
                    <p className="m-0 mt-1 truncate text-[12.5px] leading-5 text-ink-muted">
                        {formatCapacity(truck.capacityTonnes)} ·{" "}
                        {formatTruckType(truck.type)}
                        {openTrips > 0
                            ? ` · ${openTrips} open trip${openTrips === 1 ? "" : "s"}`
                            : ""}
                    </p>
                </div>

                {(canUpdateTruck || canDeleteTruck) && (
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {canUpdateTruck && (
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => setEditOpen(true)}
                            >
                                <Pencil className="h-3.5 w-3.5" strokeWidth={2.2} />
                                Edit
                            </Button>
                        )}
                        {canUpdateTruck && statusAction && (
                            <Button
                                variant={
                                    statusAction.isMaintenance
                                        ? "secondary"
                                        : "soft"
                                }
                                size="sm"
                                onClick={() => setStatusOpen(true)}
                            >
                                <StatusIcon
                                    className="h-3.5 w-3.5"
                                    strokeWidth={2.2}
                                />
                                {statusAction.confirmLabel}
                            </Button>
                        )}
                        {canDeleteTruck && (
                            <Button
                                variant="danger"
                                size="sm"
                                disabled={openTrips > 0}
                                title={
                                    openTrips > 0
                                        ? "This truck is on an open trip"
                                        : undefined
                                }
                                onClick={() => setDeleteOpen(true)}
                            >
                                <Trash2 className="h-3.5 w-3.5" strokeWidth={2.2} />
                                Delete
                            </Button>
                        )}
                    </div>
                )}
            </div>

            <div className="grid items-start gap-4 lg:grid-cols-3">
                <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
                    <SectionCard title="Truck details">
                        <DetailRow label="Truck number">
                            {truck.truckNo}
                        </DetailRow>
                        <DetailRow label="Type">
                            {formatTruckType(truck.type)}
                        </DetailRow>
                        <DetailRow label="Capacity">
                            {formatCapacity(truck.capacityTonnes)}
                        </DetailRow>
                        <DetailRow label="Status">
                            {truck.statusLabel ??
                                TRUCK_STATUS_LABELS[truck.status] ??
                                truck.status}
                        </DetailRow>
                        <DetailRow label="Availability">
                            {displayStatus?.label ?? "—"}
                        </DetailRow>
                        <DetailRow label="Open trips">{openTrips}</DetailRow>
                    </SectionCard>

                    <SectionCard title="Documents">
                        {expiredDocs.length > 0 && (
                            <div className="mb-3">
                                <Alert type="error">
                                    {expiredDocs.join(" and ")} expired — renew
                                    before assigning this truck to a trip.
                                </Alert>
                            </div>
                        )}
                        <DetailRow label="Road tax expiry">
                            <ExpiryValue
                                date={truck.roadTaxExpiry}
                                expired={truck.roadTaxExpired}
                            />
                        </DetailRow>
                        <DetailRow label="Insurance expiry">
                            <ExpiryValue
                                date={truck.insuranceExpiry}
                                expired={truck.insuranceExpired}
                            />
                        </DetailRow>
                    </SectionCard>

                    <SectionCard title="Notes">
                        {truck.notes ? (
                            <p className="m-0 text-[14px] leading-5 whitespace-pre-wrap text-ink-soft">
                                {truck.notes}
                            </p>
                        ) : (
                            <p className="m-0 text-[13px] leading-5 text-ink-muted">
                                No notes recorded for this truck.
                            </p>
                        )}
                    </SectionCard>
                </div>

                <div className="flex min-w-0 flex-col gap-4">
                    <SectionCard title="Record">
                        <DetailRow label="Truck ID">#{truck.id}</DetailRow>
                        <DetailRow label="Created">
                            {formatTimestamp(truck.createdAt, "—")}
                        </DetailRow>
                        <DetailRow label="Last updated">
                            {formatTimestamp(truck.updatedAt, "—")}
                        </DetailRow>
                    </SectionCard>
                </div>
            </div>

            {editOpen && (
                <TruckFormModal
                    open
                    mode="edit"
                    truck={truck}
                    truckTypes={truckTypes}
                    onClose={() => setEditOpen(false)}
                    onSaved={async (_updated, message) => {
                        setEditOpen(false);
                        toast.success(message);
                        try {
                            await refreshTruck();
                        } catch {
                            // The edit itself succeeded; keep the stale
                            // detail rather than replacing it with an error.
                        }
                    }}
                />
            )}

            {statusOpen && (
                <TruckStatusDialog
                    truck={truck}
                    loading={statusUpdating}
                    onClose={() => {
                        if (!statusUpdating) setStatusOpen(false);
                    }}
                    onConfirm={handleConfirmStatus}
                />
            )}

            {deleteOpen && (
                <TruckDeleteDialog
                    truck={truck}
                    loading={deleting}
                    onClose={() => {
                        if (!deleting) setDeleteOpen(false);
                    }}
                    onConfirm={handleConfirmDelete}
                />
            )}
        </div>
    );
}

export default TruckDetailPage;
