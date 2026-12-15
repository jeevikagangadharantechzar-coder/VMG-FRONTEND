import { useState } from "react";
import {
    TRUCK_STATUS_LABELS,
    TRUCK_STATUS_OPTIONS,
    getTruckStatusAction,
} from "../../utils/trucks";
import { SelectField } from "../settings/shared/SelectField";
import { ConfirmDialog } from "../ui/ConfirmDialog";

/**
 * Confirmation for changing a truck's status
 * (PATCH /trucks/:id/status — T5: under maintenance / active again).
 * Defaults to the primary next action; any other status can be picked
 * explicitly. Pass the truck to show, or null to keep it closed.
 * `onConfirm` receives the next API status (ACTIVE | MAINTENANCE |
 * INACTIVE). Mounted per truck by the page, so the selection resets
 * every time it opens.
 */
export function TruckStatusDialog({ truck, loading = false, onClose, onConfirm }) {
    const action = getTruckStatusAction(truck);
    const [nextStatus, setNextStatus] = useState(action?.nextStatus ?? "ACTIVE");
    const truckNo = truck?.truckNo ?? "this truck";
    const openTrips = Number(truck?.openTrips ?? 0);
    const statusLabel = TRUCK_STATUS_LABELS[nextStatus] ?? nextStatus;
    const isDeactivate = nextStatus === "INACTIVE";
    const isMaintenance = nextStatus === "MAINTENANCE";
    const confirmLabel = isMaintenance
        ? "Send to maintenance"
        : isDeactivate
          ? "Deactivate"
          : truck?.status === "MAINTENANCE"
            ? "Back to active"
            : "Activate";

    return (
        <ConfirmDialog
            open={Boolean(truck && action)}
            title={confirmLabel}
            description={`${truckNo} will be moved to ${statusLabel}.`}
            confirmLabel={confirmLabel}
            tone={isDeactivate ? "danger" : "primary"}
            loading={loading}
            onClose={onClose}
            onConfirm={() => onConfirm(nextStatus)}
        >
            <div className="flex flex-col gap-3">
                <p className="m-0">
                    {isMaintenance ? (
                        <>
                            Send <strong className="text-ink">{truckNo}</strong>{" "}
                            under maintenance? It cannot be assigned to trips
                            until it is back to active.
                        </>
                    ) : isDeactivate ? (
                        <>
                            Deactivate <strong className="text-ink">{truckNo}</strong>?
                            It cannot be assigned to trips until it is activated
                            again. The truck record is kept.
                        </>
                    ) : (
                        <>
                            Activate <strong className="text-ink">{truckNo}</strong>?
                            It will be available for assignment again.
                        </>
                    )}
                </p>

                <SelectField
                    id="truck-status-next"
                    label="New status"
                    value={nextStatus}
                    onChange={(event) => setNextStatus(event.target.value)}
                    options={TRUCK_STATUS_OPTIONS.filter(
                        (option) => option.value !== truck?.status,
                    )}
                />

                {openTrips > 0 && nextStatus !== "ACTIVE" && (
                    <p className="m-0 font-medium text-danger">
                        This truck is on {openTrips} open trip{openTrips === 1 ? "" : "s"}.
                    </p>
                )}
            </div>
        </ConfirmDialog>
    );
}
