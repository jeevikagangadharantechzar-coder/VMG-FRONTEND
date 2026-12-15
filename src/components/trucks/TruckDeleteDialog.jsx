import { ConfirmDialog } from "../ui/ConfirmDialog";

/**
 * Confirmation for deleting a truck (DELETE /trucks/:id — soft delete;
 * the backend rejects while the truck is on an open trip). Pass the
 * truck to show, or null to keep it closed.
 */
export function TruckDeleteDialog({ truck, loading = false, onClose, onConfirm }) {
    const truckNo = truck?.truckNo ?? "this truck";

    return (
        <ConfirmDialog
            open={Boolean(truck)}
            title="Delete truck"
            description="This removes the truck from Master data."
            confirmLabel="Delete truck"
            tone="danger"
            loading={loading}
            onClose={onClose}
            onConfirm={onConfirm}
        >
            <p className="m-0">
                Delete <strong className="text-ink">{truckNo}</strong>? The truck
                will be removed from Master data and its number freed up for
                reuse. This cannot be undone.
            </p>
        </ConfirmDialog>
    );
}
