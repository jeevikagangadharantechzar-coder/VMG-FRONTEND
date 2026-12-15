import { CUSTOMER_STATUS_LABELS } from "../../../data/customersData";
import { CustomerSectionCard } from "./CustomerSectionCard";
import { ProfileField } from "./ProfileField";

const FIELD_GRID =
    "grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2 xl:grid-cols-3";

const hasValue = (value) =>
    value !== null && value !== undefined && value !== "";

/** Company account details (business name, registration, category). Company customers only. */
export function CustomerProfileCard({ customer }) {
    // Individuals use CustomerPersonalCard instead — no business fields.
    if (customer.customerType === "INDIVIDUAL") return null;

    const { company } = customer;

    const hasAnyValue = [
        customer.customerId,
        company.isVendor,
        company.businessName,
        customer.branchName,
        company.customerType,
        company.natureOfBusiness,
        CUSTOMER_STATUS_LABELS[customer.status] ?? customer.status,
        company.website,
        company.companyRegistration,
    ].some(hasValue);
    if (!hasAnyValue) return null;

    return (
        <CustomerSectionCard title="Company profile">
            <dl className={FIELD_GRID}>
                <ProfileField label="Customer ID" value={customer.customerId} />
                <ProfileField
                    label="Customer is also vendor"
                    value={company.isVendor}
                />
                <ProfileField label="Business name" value={company.businessName} />
                <ProfileField label="Branch name" value={customer.branchName} />
                <ProfileField label="Customer type" value={company.customerType} />
                <ProfileField
                    label="Nature of business"
                    value={company.natureOfBusiness}
                />
                <ProfileField
                    label="Status"
                    value={
                        CUSTOMER_STATUS_LABELS[customer.status] ?? customer.status
                    }
                />
                <ProfileField
                    label="Website / URL"
                    value={company.website}
                    href={company.website}
                />
                <ProfileField
                    label="Company registration"
                    value={company.companyRegistration}
                />
            </dl>
        </CustomerSectionCard>
    );
}
