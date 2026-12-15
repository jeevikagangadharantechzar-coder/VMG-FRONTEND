import { CustomerSectionCard } from "./CustomerSectionCard";
import { ProfileField } from "./ProfileField";

const FIELD_GRID =
    "grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2 xl:grid-cols-3";

const hasValue = (value) =>
    value !== null && value !== undefined && value !== "";

/** Registered address plus the customer's phone numbers. */
export function CustomerAddressCard({ customer }) {
    const { address, phone } = customer;
    // An individual's mobile/alternate phone lives on the personal card
    // (same split as the add-customer form), so don't repeat them here.
    const isIndividual = customer.customerType === "INDIVIDUAL";

    const hasAnyValue = [
        address.addressLine1,
        address.addressLine2,
        address.country,
        address.zone,
        address.state,
        address.city,
        address.postalCode,
        ...(isIndividual
            ? []
            : [phone.primaryPhone, phone.secondaryPhone, phone.fax]),
    ].some(hasValue);
    if (!hasAnyValue) return null;

    return (
        <CustomerSectionCard
            title={isIndividual ? "Address" : "Address & phone"}
        >
            <dl className={FIELD_GRID}>
                <ProfileField label="Address line 1" value={address.addressLine1} />
                <ProfileField label="Address line 2" value={address.addressLine2} />
                <ProfileField label="Country" value={address.country} />
                <ProfileField label="Zone" value={address.zone} />
                <ProfileField label="State" value={address.state} />
                <ProfileField label="City" value={address.city} />
                <ProfileField label="Postal code" value={address.postalCode} />
                {!isIndividual && (
                    <>
                        <ProfileField
                            label="Primary phone no"
                            value={phone.primaryPhone}
                        />
                        <ProfileField
                            label="Secondary phone no"
                            value={phone.secondaryPhone}
                        />
                        <ProfileField label="Fax" value={phone.fax} />
                    </>
                )}
            </dl>
        </CustomerSectionCard>
    );
}
