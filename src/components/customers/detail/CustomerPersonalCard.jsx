import { CUSTOMER_STATUS_LABELS } from "../../../data/customersData";
import { CustomerSectionCard } from "./CustomerSectionCard";
import { ProfileField } from "./ProfileField";

const FIELD_GRID =
    "grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2 xl:grid-cols-3";

const hasValue = (value) =>
    value !== null && value !== undefined && value !== "";

/**
 * Personal details for an INDIVIDUAL customer (mirrors the "Personal
 * details" tab on the add-customer form). Shown instead of the company
 * profile — individuals have no business/branch/registration fields.
 */
export function CustomerPersonalCard({ customer }) {
    if (customer.customerType !== "INDIVIDUAL") return null;

    const { personal } = customer;
    const customerTypeLabel =
        customerTypeLabelFor(customer.customerType);

    const hasAnyValue = [
        customer.customerId,
        personal?.fullName,
        personal?.icPassportNo,
        personal?.mobileNo,
        personal?.alternatePhone,
        personal?.email,
        customerTypeLabel,
        CUSTOMER_STATUS_LABELS[customer.status] ?? customer.status,
    ].some(hasValue);
    if (!hasAnyValue) return null;

    return (
        <CustomerSectionCard title="Personal details">
            <dl className={FIELD_GRID}>
                <ProfileField label="Customer ID" value={customer.customerId} />
                <ProfileField label="Full name" value={personal?.fullName} />
                <ProfileField label="Customer type" value={customerTypeLabel} />
                <ProfileField
                    label="IC / passport no"
                    value={personal?.icPassportNo}
                />
                <ProfileField label="Mobile no" value={personal?.mobileNo} />
                <ProfileField
                    label="Alternate phone"
                    value={personal?.alternatePhone}
                />
                <ProfileField label="Email" value={personal?.email} />
                <ProfileField
                    label="Status"
                    value={
                        CUSTOMER_STATUS_LABELS[customer.status] ?? customer.status
                    }
                />
            </dl>
        </CustomerSectionCard>
    );
}

function customerTypeLabelFor(customerType) {
    if (customerType === "INDIVIDUAL") return "Individual";
    if (customerType === "COMPANY") return "Company";
    return customerType ?? null;
}
