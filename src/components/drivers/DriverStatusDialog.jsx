import { getDriverStatusToggle } from "../../utils/drivers";
import { ConfirmDialog } from "../ui/ConfirmDialog";

/**
 * Confirmation for activating / deactivating a driver
 * (PATCH /users/:id/status). Pass the driver to show, or null to keep
 * it closed. `onConfirm` receives the next API status.
 */
export function DriverStatusDialog({ driver, loading = false, onClose, onConfirm }) {
    const toggle = getDriverStatusToggle(driver);
    const name = driver?.name ?? "this driver";
    const isDeactivate = toggle?.isDeactivate ?? true;

    return (
        <ConfirmDialog
            open={Boolean(driver && toggle)}
            title={isDeactivate ? "Deactivate driver" : "Activate driver"}
            description={
                isDeactivate
                    ? `${name} will be moved to Inactive.`
                    : `${name} will be moved to Active.`
            }
            confirmLabel={toggle?.label ?? "Confirm"}
            tone={isDeactivate ? "danger" : "primary"}
            loading={loading}
            onClose={onClose}
            onConfirm={() => toggle && onConfirm(toggle.nextStatus)}
        >
            {isDeactivate ? (
                <p className="m-0">
                    Deactivate <strong className="text-ink">{name}</strong>? Their
                    driver login will be disabled and they cannot be assigned new trips
                    until the account is activated again. Their record is kept.
                </p>
            ) : (
                <p className="m-0">
                    Activate <strong className="text-ink">{name}</strong>? Their
                    driver login will be enabled again, so they can sign in and accept
                    assigned trips.
                </p>
            )}
        </ConfirmDialog>
    );
}
