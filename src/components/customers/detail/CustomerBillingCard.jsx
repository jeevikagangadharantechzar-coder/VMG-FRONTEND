import { CustomerSectionCard } from "./CustomerSectionCard";
import { ProfileField } from "./ProfileField";

const FIELD_GRID =
    "grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2 xl:grid-cols-3";

const hasValue = (value) =>
    value !== null && value !== undefined && value !== "";

/** Billing, tax and e-invoice configuration. */
export function CustomerBillingCard({ customer }) {
    const { billing } = customer;

    // Individuals are billed per trip (locked backend defaults: SINGLE /
    // INDIVIDUAL / 0 days) — show only that summary in one row instead of
    // the company tax fields (SST/TIN, B2B exemption, tonnage, commissions).
    if (customer.customerType === "INDIVIDUAL") {
        const billingCycle =
            billing.billingCycle === "SINGLE"
                ? "Single (pay per trip)"
                : billing.billingCycle;
        const hasAnyValue = [billingCycle, billing.creditTerms, billing.currency].some(
            hasValue,
        );
        if (!hasAnyValue) return null;

        return (
            <CustomerSectionCard title="Billing">
                <dl className={FIELD_GRID}>
                    <ProfileField label="Billing cycle" value={billingCycle} />
                    <ProfileField
                        label="Credit terms"
                        value={billing.creditTerms}
                    />
                    <ProfileField label="Currency" value={billing.currency} />
                </dl>
            </CustomerSectionCard>
        );
    }

    const hasAnyValue = Object.values(billing).some(hasValue);
    if (!hasAnyValue) return null;

    return (
        <CustomerSectionCard title="Billing & tax">
            <dl className={FIELD_GRID}>
                <ProfileField
                    label="Invoice prefix"
                    value={billing.invoicePrefix}
                />
                <ProfileField label="Currency" value={billing.currency} />
                <ProfileField label="SST number" value={billing.sstNumber} />
                <ProfileField label="TIN number" value={billing.tinNumber} />
                <ProfileField
                    label="e-Invoice ID type"
                    value={billing.einvoiceIdType}
                />
                <ProfileField
                    label="e-Invoice ID value"
                    value={billing.einvoiceIdValue}
                />
                <ProfileField label="Credit terms" value={billing.creditTerms} />
                <ProfileField
                    label="Invoice frequency"
                    value={billing.invoiceFrequency}
                />
                <ProfileField label="Billing cycle" value={billing.billingCycle} />
                <ProfileField
                    label="Service tax B2B exempted"
                    value={billing.serviceTaxB2bExempted}
                />
                <ProfileField
                    label="Sales commission"
                    value={billing.salesCommission}
                />
                <ProfileField
                    label="Fixed commission fee"
                    value={billing.fixedCommissionFee}
                />
                <ProfileField label="Tonnage" value={billing.tonnage} />
            </dl>
        </CustomerSectionCard>
    );
}
