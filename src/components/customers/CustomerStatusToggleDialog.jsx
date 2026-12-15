import { getCustomerStatusToggle } from "../../data/customersData";
import { ConfirmDialog } from "../ui/ConfirmDialog";

/**
 * Confirmation for activating / deactivating a customer (PATCH
 * /customers/:id/status). Pass the customer to show (table row shapes use
 * `name`, the detail record uses `displayName`), or null to keep it closed.
 * `onConfirm` receives the next API status ("ACTIVE" | "INACTIVE").
 */
export function CustomerStatusToggleDialog({
    customer,
    loading = false,
    onClose,
    onConfirm,
}) {
    const toggle = getCustomerStatusToggle(customer);
    const name = customer?.name ?? customer?.displayName ?? "this customer";
    const isDeactivate = toggle?.isDeactivate ?? true;

    return (
        <ConfirmDialog
            open={Boolean(customer && toggle)}
            title={isDeactivate ? "Deactivate customer" : "Activate customer"}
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
                    customer login will be disabled — they will not be able to sign
                    in or book trips until the account is activated again. The
                    customer record itself is kept.
                </p>
            ) : (
                <p className="m-0">
                    Activate <strong className="text-ink">{name}</strong>? Their
                    customer login will be enabled again, so they can sign in and
                    book trips.
                </p>
            )}
        </ConfirmDialog>
    );
}
