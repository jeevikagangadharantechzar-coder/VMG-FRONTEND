import { CustomerSectionCard } from "./CustomerSectionCard";
import { ProfileField } from "./ProfileField";

const FIELD_GRID =
    "grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2 xl:grid-cols-3";

// null/undefined/"" means the API returned no value -> field stays hidden.
// Explicit booleans (true/false) are real values and show On/Off.
const onOff = (value) =>
    value === null || value === undefined || value === ""
        ? null
        : value
          ? "On"
          : "Off";

const hasValue = (value) =>
    value !== null && value !== undefined && value !== "";

/** POD turnaround times and the mail settings applied to this customer. Company customers only. */
export function CustomerPodSettingsCard({ customer }) {
    // Individuals have no POD contact/mail setup (only VMG defaults), so
    // this card would just show default hours and "Off" rows.
    if (customer.customerType === "INDIVIDUAL") return null;

    const { pod } = customer;

    const hasAnyPodValue = [
        pod.localHours,
        pod.outstationHours,
        pod.mailDetails,
        pod.sendPodAsLink,
        pod.sendInvoiceAsLink,
        pod.sendCustomBondInPlanMail,
    ].some(hasValue);
    if (!hasAnyPodValue) return null;

    // podMailDetails is a string in the API (e.g. an email) — show it as-is
    // when present; fall back to On/Off for boolean values.
    const mailDetailsValue =
        typeof pod.mailDetails === "string" && pod.mailDetails !== ""
            ? pod.mailDetails
            : onOff(pod.mailDetails);

    return (
        <CustomerSectionCard title="POD & mail settings">
            <dl className={FIELD_GRID}>
                <ProfileField label="POD local (hrs)" value={pod.localHours} />
                <ProfileField
                    label="POD outstation (hrs)"
                    value={pod.outstationHours}
                />
                <ProfileField
                    label="POD mail details"
                    value={mailDetailsValue}
                />
                <ProfileField
                    label="Send POD as link"
                    value={onOff(pod.sendPodAsLink)}
                />
                <ProfileField
                    label="Send invoice as link"
                    value={onOff(pod.sendInvoiceAsLink)}
                />
                <ProfileField
                    label="Send custom bond details in plan mail"
                    value={onOff(pod.sendCustomBondInPlanMail)}
                />
            </dl>
        </CustomerSectionCard>
    );
}
