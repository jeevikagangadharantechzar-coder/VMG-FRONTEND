import { Pencil, Plus, UserCheck, UserX } from "lucide-react";
import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { CustomerActivityTab } from "../../components/customers/detail/CustomerActivityTab";
import { CustomerAddressCard } from "../../components/customers/detail/CustomerAddressCard";
import { CustomerBillingCard } from "../../components/customers/detail/CustomerBillingCard";
import { CustomerContactCard } from "../../components/customers/detail/CustomerContactCard";
import { CustomerDetailTabs } from "../../components/customers/detail/CustomerDetailTabs";
import { CustomerPersonalCard } from "../../components/customers/detail/CustomerPersonalCard";
import { CustomerPodSettingsCard } from "../../components/customers/detail/CustomerPodSettingsCard";
import { CustomerProfileCard } from "../../components/customers/detail/CustomerProfileCard";
import { CustomerProfilePictureCard } from "../../components/customers/detail/CustomerProfilePictureCard";
import { CustomerStatusToggleDialog } from "../../components/customers/CustomerStatusToggleDialog";
import { Button } from "../../components/ui/Button";
import { Pill } from "../../components/ui/Pill";
import { customersApi } from "../../api/customersApi";
import { usePermissions } from "../../hooks/usePermissions";
import { useRouteNoticeToast } from "../../hooks/useRouteNoticeToast";
import { toast } from "sonner";
import {
    CUSTOMER_STATUS_LABELS,
    CUSTOMER_STATUS_TONES,
    getCustomerStatusToggle,
} from "../../data/customersData";

function titleCase(value = "") {
    return (value ?? "")
        .toLowerCase()
        .replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
}

// API status -> the lowercase keys the status labels/tones use.
const STATUS_TO_UI = {
    ACTIVE: "active",
    PENDING_APPROVAL: "pending",
    INACTIVE: "inactive",
    REJECTED: "rejected",
};

const EMPTY_CONTACTS = {
    operation: { primary: null, secondary: null },
    finance: { primary: null, secondary: null },
    pod: { primary: null, secondary: null },
};

/**
 * Adapt the C9 detail response to the shape the detail cards expect:
 *  - `type` (COMPANY | INDIVIDUAL) is kept as `customerType` so the page
 *    can show the company cards or the personal card.
 *  - vmg.invoicePrefix / commissions live in the API `vmg` group, but the
 *    billing card reads them from `billing`, so they are merged here.
 *  - vmg POD hours / mail settings become the card's `pod` group
 *    (podMailDetails stays the API string, e.g. the POD email).
 *  - creditTermsDays (API) becomes the card's "creditTerms" text.
 */
function toDetailCustomer(api) {
    if (!api) return null;
    const vmg = api.vmg ?? {};
    const billing = api.billing ?? {};
    // The API returns `company` only for COMPANY customers and `personal`
    // only for INDIVIDUAL ones (customer.service format()). Keep them
    // separate — inventing a company from the display name/city is what
    // made individuals show "Business name" / "Branch name" fields.
    const company = api.company ?? null;
    const personal = api.personal ?? null;

    return {
        // Only values the API actually returns are kept — anything missing
        // stays null so the cards hide it instead of showing a placeholder.
        customerId: api.customerCode ?? null,
        // COMPANY | INDIVIDUAL — drives which cards the profile tab shows.
        customerType: api.type ?? null,
        displayName: api.displayName,
        branchName: company?.branchName ?? null,
        // The detail API does not return the registration source.
        registeredVia: null,
        status: STATUS_TO_UI[api.status] ?? (api.status ?? "").toLowerCase(),
        // Raw API status — REJECTED also maps to "inactive" above, and only
        // true INACTIVE customers may be re-activated.
        apiStatus: api.status ?? null,
        profilePicture: api.profilePicture,
        // Trips/Invoices/Tickets counts are not in this API response.
        counts: { profile: null, trips: null, invoices: null, tickets: null },
        company: {
            businessName: company?.businessName ?? null,
            branchName: company?.branchName ?? null,
            natureOfBusiness: company?.natureOfBusiness ?? null,
            companyRegistration: company?.companyRegistration ?? null,
            website: company?.website ?? null,
            customerType: vmg.customerCategory ?? api.type,
            isVendor: vmg.isVendor ?? null,
        },
        // Personal fields are also stored as phone numbers on the backend
        // (mobile -> primaryPhone), so fall back to those if absent.
        personal: personal
            ? {
                  fullName: personal.fullName ?? api.displayName ?? null,
                  icPassportNo: personal.icPassportNo ?? null,
                  email: personal.email ?? null,
                  mobileNo:
                      personal.mobileNo ?? api.phone?.primaryPhone ?? null,
                  alternatePhone:
                      personal.alternatePhone ??
                      api.phone?.secondaryPhone ??
                      null,
              }
            : null,
        address: api.address ?? {},
        phone: api.phone ?? {},
        billing: {
            invoicePrefix: vmg.invoicePrefix,
            currency: billing.currency,
            sstNumber: billing.sstNumber,
            tinNumber: billing.tinNumber,
            einvoiceIdType: billing.einvoiceIdType,
            einvoiceIdValue: billing.einvoiceIdValue,
            creditTerms:
                billing.creditTermsDays === null ||
                billing.creditTermsDays === undefined
                    ? null
                    : `${billing.creditTermsDays} days`,
            invoiceFrequency: billing.invoiceFrequency,
            billingCycle: billing.billingCycle,
            serviceTaxB2bExempted: billing.serviceTaxB2bExempted,
            salesCommission: vmg.salesCommission,
            fixedCommissionFee: vmg.fixedCommissionFee,
            tonnage: billing.tonnage,
        },
        pod: {
            localHours: vmg.podLocalHours,
            outstationHours: vmg.podOutstationHours,
            // Keep the API string (e.g. POD email); null when not returned.
            mailDetails: vmg.podMailDetails ?? null,
            sendPodAsLink: vmg.sendPodAsLink,
            sendInvoiceAsLink: vmg.sendInvoiceAsLink,
            sendCustomBondInPlanMail: vmg.sendCustomBondInPlanMail,
        },
        contacts: api.contacts ?? EMPTY_CONTACTS,
    };
}

export function CustomerDetailPage() {
    const { customerId } = useParams();
    const { can } = usePermissions();
    const canUpdateCustomer = can("customers.update");
    // One-shot toast for notices handed over via navigate(state)
    // (e.g. "Rabiya updated." after editing).
    useRouteNoticeToast();
    const [customer, setCustomer] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState("profile");
    // Activate/Deactivate confirmation (PATCH .../status requires
    // customers.update, same gate as the Edit button).
    const [statusDialogOpen, setStatusDialogOpen] = useState(false);
    const [statusUpdating, setStatusUpdating] = useState(false);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            setLoading(true);
            try {
                const data = await customersApi.getCustomer(customerId);
                if (!cancelled) setCustomer(toDetailCustomer(data));
            } catch (error) {
                console.error("Failed to fetch customer:", error);
                if (!cancelled) setCustomer(null);
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [customerId]);

    const handleConfirmStatusToggle = async (nextStatus) => {
        if (statusUpdating) return;
        const isDeactivate = nextStatus === "INACTIVE";
        setStatusUpdating(true);
        try {
            await customersApi.updateCustomerStatus(customerId, nextStatus);
            setCustomer((prev) =>
                prev
                    ? {
                          ...prev,
                          apiStatus: nextStatus,
                          status: isDeactivate ? "inactive" : "active",
                      }
                    : prev,
            );
            setStatusDialogOpen(false);
            toast.success(
                isDeactivate
                    ? `${customer.displayName} has been deactivated.`
                    : `${customer.displayName} has been activated.`,
            );
        } catch (error) {
            setStatusDialogOpen(false);
            toast.error(
                error?.message ||
                    "Could not update the customer status. Please try again.",
            );
        } finally {
            setStatusUpdating(false);
        }
    };

    if (loading) {
        return (
            <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
                <p className="m-0 text-[13px] text-ink-muted">
                    Loading customer...
                </p>
            </div>
        );
    }

    if (!customer) {
        return (
            <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
                <h1 className="m-0 text-[22px] font-bold text-ink">
                    Customer not found
                </h1>
                <p className="m-0 mt-1.5 text-[13px] text-ink-muted">
                    This customer may have been removed. Go back to the customers
                    list to pick another one.
                </p>
                <Button to="/customers" className="mt-4">
                    Back to customers
                </Button>
            </div>
        );
    }

    const statusLabel =
        CUSTOMER_STATUS_LABELS[customer.status] ?? customer.status;
    const statusTone = CUSTOMER_STATUS_TONES[customer.status] ?? "neutral";
    // Null for pending/rejected customers — those use the approval flow.
    const statusToggle = getCustomerStatusToggle(customer);

    // Header sub-line: only the parts the API returned (no empty segments).
    const headerParts = [
        customer.customerId && `Customer ID ${customer.customerId}`,
        customer.branchName && titleCase(customer.branchName),
        customer.registeredVia && `registered via ${customer.registeredVia}`,
    ].filter(Boolean);

    const isIndividual = customer.customerType === "INDIVIDUAL";
    // The right rail (picture + operation/finance/POD contacts) renders
    // nothing for individuals — they have no contact groups. Only reserve
    // the 360px column when at least one of those cards will actually
    // show, otherwise on xl screens it leaves a blank hole next to the
    // profile cards (all the "empty space" in the screenshot).
    const hasRightRail =
        Boolean(customer.profilePicture) ||
        ["operation", "finance", "pod"].some(
            (key) =>
                customer.contacts?.[key]?.primary ||
                customer.contacts?.[key]?.secondary,
        );

    return (
        <div>
            <div className="mb-4">
                <Link
                    to="/customers"
                    className="mb-3 inline-flex items-center gap-1.5 text-[12px] font-semibold text-ink-muted no-underline transition-colors hover:text-primary"
                >
                    Customers
                    {customer.customerId && (
                        <span className="font-normal text-ink-muted/70">
                            / {customer.customerId}
                        </span>
                    )}
                </Link>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                            <h1 className="m-0 text-[24px] leading-8 font-bold tracking-[-0.02em] text-ink sm:text-[28px] sm:leading-9">
                                {customer.displayName}
                            </h1>
                            {customer.status && (
                                <Pill tone={statusTone}>{statusLabel}</Pill>
                            )}
                        </div>
                        {headerParts.length > 0 && (
                            <p className="m-0 mt-1 text-[12.5px] leading-5 text-ink-muted">
                                {headerParts.join(" \u00b7 ")}
                            </p>
                        )}
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {canUpdateCustomer && (
                            <Button
                                variant="secondary"
                                size="sm"
                                to={`/customers/${customerId}/edit`}
                            >
                                <Pencil className="h-3.5 w-3.5" strokeWidth={2.2} />
                                Edit
                            </Button>
                        )}
                        {canUpdateCustomer && statusToggle && (
                            <Button
                                variant={
                                    statusToggle.isDeactivate ? "danger" : "soft"
                                }
                                size="sm"
                                onClick={() => setStatusDialogOpen(true)}
                            >
                                {statusToggle.isDeactivate ? (
                                    <UserX
                                        className="h-3.5 w-3.5"
                                        strokeWidth={2.2}
                                    />
                                ) : (
                                    <UserCheck
                                        className="h-3.5 w-3.5"
                                        strokeWidth={2.2}
                                    />
                                )}
                                {statusToggle.label}
                            </Button>
                        )}
                        <Button size="sm" to={`/orders/new?customerId=${customerId}`}>
                            <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
                            New trip
                        </Button>
                    </div>
                </div>
            </div>

            <CustomerDetailTabs
                activeTab={activeTab}
                counts={customer.counts}
                onChange={setActiveTab}
            />

            {activeTab === "profile" ? (
                <div
                    className={`mt-5 grid gap-4 ${
                        hasRightRail
                            ? "xl:grid-cols-[minmax(0,1fr)_360px]"
                            : ""
                    }`}
                >
                    <div className="flex min-w-0 flex-col gap-4">
                        {isIndividual ? (
                            <CustomerPersonalCard customer={customer} />
                        ) : (
                            <CustomerProfileCard customer={customer} />
                        )}
                        <CustomerAddressCard customer={customer} />
                        <CustomerBillingCard customer={customer} />
                        {!isIndividual && (
                            <CustomerPodSettingsCard customer={customer} />
                        )}
                    </div>

                    {hasRightRail && (
                        <div className="flex min-w-0 flex-col gap-4">
                            <CustomerProfilePictureCard
                                picture={customer.profilePicture}
                            />
                            <CustomerContactCard
                                title="Operation contacts"
                                description="Full name, mail, mobile, phone, ext, fax"
                                group={customer.contacts.operation}
                                emptyLabel="operation"
                            />
                            <CustomerContactCard
                                title="Finance contacts"
                                description="Full name, mail, mobile, phone, ext, fax"
                                group={customer.contacts.finance}
                                emptyLabel="finance"
                            />
                            <CustomerContactCard
                                title="POD contacts"
                                description="Full name, mail, mobile, phone, ext, fax"
                                group={customer.contacts.pod}
                                emptyLabel="pod"
                            />
                        </div>
                    )}
                </div>
            ) : (
                <div className="mt-5">
                    <CustomerActivityTab tab={activeTab} />
                </div>
            )}

            <CustomerStatusToggleDialog
                customer={statusDialogOpen ? customer : null}
                loading={statusUpdating}
                onClose={() => {
                    if (!statusUpdating) setStatusDialogOpen(false);
                }}
                onConfirm={handleConfirmStatusToggle}
            />
        </div>
    );
}

export default CustomerDetailPage;
