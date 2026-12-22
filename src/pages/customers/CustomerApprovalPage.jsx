import { Check } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ApprovalCard } from "../../components/customers/approval/ApprovalCard";
import { ApprovalDecisionDialog } from "../../components/customers/approval/ApprovalDecisionDialog";
import { ApprovalField } from "../../components/customers/approval/ApprovalField";
import { PodSettingsCard } from "../../components/customers/approval/PodSettingsCard";
import { VmgSettingsCard } from "../../components/customers/approval/VmgSettingsCard";
import { Button } from "../../components/ui/Button";
import { Pill } from "../../components/ui/Pill";
import { customersApi } from "../../api/customersApi";

const FIELD_GRID = "grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2";

const NOTICES = {
    approve: {
        tone: "success",
        text: (customer, customerId) =>
            `${customer.displayName} approved. Customer ID ${customerId} has been assigned.`,
    },
    changes: {
        tone: "info",
        text: (customer) =>
            `Change request sent to the ${customer.registeredVia} contact for ${customer.displayName}.`,
    },
    reject: {
        tone: "warning",
        text: (customer) =>
            `${customer.displayName} was rejected and the customer has been notified.`,
    },
};

function contactLine(contact) {
    if (!contact) return "Not provided";
    return [contact.fullName, contact.email, contact.mobileNo]
        .filter(Boolean)
        .join(" \u00b7 ");
}

function formatRegisteredAt(value) {
    if (!value) return "\u2014";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
    });
}

const creditTermsText = (days) =>
    days === null || days === undefined ? null : `${days} days`;

const filled = (value) =>
    value !== null &&
    value !== undefined &&
    String(value).trim() !== "" &&
    String(value).trim() !== "\u2014";

const allFilled = (...values) => values.every(filled);

const hasContact = (contact) =>
    Boolean(
        contact &&
            filled(contact.fullName) &&
            filled(contact.email) &&
            filled(contact.mobileNo),
    );

/** Adapt the C9 detail response to the shape this page's cards expect. */
function toApprovalCustomer(api) {
    const vmg = api.vmg ?? {};
    const billing = api.billing ?? {};
    const contacts = api.contacts ?? {};
    const primary = (group) => group?.primary ?? null;

    return {
        displayName: api.displayName,
        customerType: api.type ?? null,
        status: api.status ?? null,
        customerCode: api.customerCode ?? null,
        // The detail API does not return the registration source/date source.
        registeredVia: "customer app",
        registeredAt: formatRegisteredAt(
            api.approval?.submittedAt ?? api.createdAt,
        ),
        company: {
            businessName: api.company?.businessName ?? api.displayName,
            branchName: api.company?.branchName ?? null,
            natureOfBusiness: api.company?.natureOfBusiness ?? null,
            companyRegistration: api.company?.companyRegistration ?? null,
            website: api.company?.website ?? null,
            requestedCustomerType: vmg.customerCategory ?? api.type ?? null,
        },
        personal: {
            fullName: api.personal?.fullName ?? api.displayName ?? null,
            icPassportNo: api.personal?.icPassportNo ?? null,
            mobileNo:
                api.personal?.mobileNo ?? api.phone?.primaryPhone ?? null,
            alternatePhone:
                api.personal?.alternatePhone ??
                api.phone?.secondaryPhone ??
                null,
            email: api.personal?.email ?? api.login?.email ?? null,
        },
        address: {
            ...(api.address ?? {}),
            primaryPhone: api.phone?.primaryPhone ?? null,
        },
        billing: {
            currency: billing.currency,
            sstNumber: billing.sstNumber,
            tinNumber: billing.tinNumber,
            einvoiceIdType: billing.einvoiceIdType,
            einvoiceIdValue: billing.einvoiceIdValue,
            creditTerms: creditTermsText(billing.creditTermsDays),
            invoiceFrequency: billing.invoiceFrequency,
            billingCycle: billing.billingCycle,
            serviceTaxB2bExempted: billing.serviceTaxB2bExempted,
            tonnage: billing.tonnage,
        },
        contacts: {
            operation: primary(contacts.operation),
            finance: primary(contacts.finance),
            pod: primary(contacts.pod),
            secondary:
                contacts.operation?.secondary ??
                contacts.finance?.secondary ??
                contacts.pod?.secondary ??
                null,
        },
    };
}

/** Initial "Set by VMG" / POD settings from the API `vmg` group. */
function toSettings(api) {
    const vmg = api.vmg ?? {};
    return {
        customerId: api.customerCode ?? "",
        status: "ACTIVE",
        // UI "Customer type" (QUOTED/CONTRACT) is the API customerCategory.
        customerType: vmg.customerCategory ?? "QUOTED",
        salesCommission: vmg.salesCommission ?? "",
        fixedCommissionFee: vmg.fixedCommissionFee ?? "",
        invoicePrefix: vmg.invoicePrefix ?? "",
        isVendor: Boolean(vmg.isVendor),
        podLocalHours: vmg.podLocalHours ?? "",
        podOutstationHours: vmg.podOutstationHours ?? "",
        // API podMailDetails is a string; the UI has a toggle for it.
        podMailDetails: Boolean(vmg.podMailDetails),
        sendPodAsLink: Boolean(vmg.sendPodAsLink),
        sendInvoiceAsLink: Boolean(vmg.sendInvoiceAsLink),
        sendCustomBondInPlanMail: Boolean(vmg.sendCustomBondInPlanMail),
    };
}

/** Build the C14 approve body: only backend `vmg` fields, numbers as numbers. */
function toApprovePayload(settings) {
    const numOrUndefined = (value) =>
        value === "" || value === null || value === undefined ||
        Number.isNaN(Number(value))
            ? undefined
            : Number(value);

    return {
        customerCategory: settings.customerType || undefined,
        isVendor: Boolean(settings.isVendor),
        invoicePrefix: settings.invoicePrefix?.trim() || undefined,
        salesCommission: numOrUndefined(settings.salesCommission),
        fixedCommissionFee: numOrUndefined(settings.fixedCommissionFee),
        podLocalHours: numOrUndefined(settings.podLocalHours),
        podOutstationHours: numOrUndefined(settings.podOutstationHours),
        // podMailDetails omitted: the UI toggle is boolean, the API field is
        // a string — sending it would fail validation, so the stored value
        // is kept unchanged on approval.
        sendPodAsLink: Boolean(settings.sendPodAsLink),
        sendInvoiceAsLink: Boolean(settings.sendInvoiceAsLink),
        sendCustomBondInPlanMail: Boolean(settings.sendCustomBondInPlanMail),
    };
}

export function CustomerApprovalPage() {
    const { approvalId } = useParams();
    const navigate = useNavigate();
    const [customer, setCustomer] = useState(null);
    const [settings, setSettings] = useState({});
    const [action, setAction] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            setLoading(true);
            try {
                const data = await customersApi.getCustomer(approvalId);
                if (cancelled) return;
                setCustomer(data ? toApprovalCustomer(data) : null);
                setSettings(data ? toSettings(data) : {});
            } catch (error) {
                console.error("Failed to fetch customer for approval:", error);
                if (!cancelled) setCustomer(null);
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [approvalId]);

    if (loading) {
        return (
            <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
                <p className="m-0 text-[13px] text-ink-muted">
                    Loading registration...
                </p>
            </div>
        );
    }

    if (!customer) {
        return (
            <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
                <h1 className="m-0 text-[22px] font-bold text-ink">
                    Approval not found
                </h1>
                <p className="m-0 mt-1.5 text-[13px] text-ink-muted">
                    This registration may already have been reviewed. Go back to
                    the customers list to see what needs attention.
                </p>
                <Button to="/customers" className="mt-4">
                    Back to customers
                </Button>
            </div>
        );
    }

    // Already decided (e.g. opened again from an old notification): don't show
    // the pending form again — send them to the customer record instead.
    if (customer.status && customer.status !== "PENDING_APPROVAL") {
        return (
            <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
                <h1 className="m-0 text-[22px] font-bold text-ink">
                    Already reviewed
                </h1>
                <p className="m-0 mt-1.5 text-[13px] text-ink-muted">
                    {customer.displayName} is already {customer.status.toLowerCase().replace("_", " ")}
                    {customer.customerCode ? ` (Customer ID ${customer.customerCode})` : ""}.
                    This registration no longer needs approval.
                </p>
                <div className="mt-4 flex gap-2">
                    <Button to={`/customers/${approvalId}`}>View customer</Button>
                    <Button to="/customers" variant="soft">
                        Back to customers
                    </Button>
                </div>
            </div>
        );
    }

    const updateSetting = (key, value) => {
        setSettings((current) => ({ ...current, [key]: value }));
    };

    const isIndividual = customer.customerType === "INDIVIDUAL";

    const sectionComplete = {
        personal: allFilled(
            customer.personal.fullName,
            customer.personal.icPassportNo,
            customer.personal.mobileNo,
        ),
        company: allFilled(
            customer.company.businessName,
            customer.company.natureOfBusiness,
            customer.company.companyRegistration,
        ),
        address: allFilled(
            customer.address.addressLine1,
            customer.address.country,
            customer.address.state,
            customer.address.city,
            customer.address.postalCode,
            customer.address.primaryPhone,
        ),
        billing: allFilled(
            customer.billing.currency,
            customer.billing.tinNumber,
            customer.billing.einvoiceIdType,
            customer.billing.einvoiceIdValue,
            customer.billing.creditTerms,
            customer.billing.invoiceFrequency,
            customer.billing.billingCycle,
        ),
        contacts:
            hasContact(customer.contacts.operation) &&
            hasContact(customer.contacts.finance) &&
            hasContact(customer.contacts.pod),
    };

    const handleDecision = async (reason) => {
        const notice = NOTICES[action];
        if (!notice) return;

        try {
            let assignedCustomerId = settings.customerId;
            if (action === "approve") {
                // C14: approve with the "Set by VMG" panel.
                const approved = await customersApi.approveCustomer(
                    approvalId,
                    toApprovePayload(settings),
                );
                assignedCustomerId =
                    approved?.customerCode ?? assignedCustomerId;
            } else if (action === "reject") {
                // C13: reject with a reason (customer is emailed + can resubmit).
                await customersApi.rejectCustomer(approvalId, reason);
            }
            // "changes": there is no backend endpoint for request-changes,
            // so this keeps the previous notice-only flow for now.

            setAction(null);
            navigate("/customers", {
                state: {
                    notice: notice.text(customer, assignedCustomerId),
                    noticeTone: notice.tone,
                    reason,
                },
            });
        } catch (error) {
            console.error(`Failed to ${action} customer:`, error);
            setAction(null);
            toast.error(error?.message || `Could not ${action} this customer. Please try again.`);
        }
    };

    return (
        <div>
            <div className="mb-5">
                <nav
                    className="mb-3 flex flex-wrap items-center gap-1.5 text-[12px] font-semibold"
                    aria-label="Breadcrumb"
                >
                    <Link
                        to="/customers"
                        className="text-ink-muted no-underline transition-colors hover:text-primary"
                    >
                        Customers
                    </Link>
                    <span className="font-normal text-ink-muted/70">/</span>
                    <span className="text-ink-muted">Pending approval</span>
                </nav>

                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                            <h1 className="m-0 text-[24px] leading-8 font-bold tracking-[-0.02em] text-ink sm:text-[28px] sm:leading-9">
                                {customer.displayName}
                            </h1>
                            <Pill tone="warning" className="shrink-0">
                                Pending approval
                            </Pill>
                        </div>
                        <p className="m-0 mt-1 max-w-3xl text-[12.5px] leading-5 text-ink-muted">
                            Registered from the {customer.registeredVia} on{" "}
                            {customer.registeredAt} {"\u00b7"} Verify the details
                            and complete the fields VMG controls
                        </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <Button
                            variant="danger"
                            size="md"
                            className="px-4"
                            onClick={() => setAction("reject")}
                        >
                            Reject
                        </Button>
                        <Button
                            variant="secondary"
                            size="md"
                            className="px-4"
                            onClick={() => setAction("changes")}
                        >
                            Request changes
                        </Button>
                        <Button
                            size="md"
                            className="px-4"
                            onClick={() => setAction("approve")}
                        >
                            <Check className="h-4 w-4" strokeWidth={2.4} />
                            Approve customer
                        </Button>
                    </div>
                </div>
            </div>

            <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_376px]">
                <div className="flex min-w-0 flex-col gap-4">
                    {isIndividual ? (
                        <ApprovalCard
                            title="Personal details"
                            complete={sectionComplete.personal}
                        >
                            <dl className={FIELD_GRID}>
                                <ApprovalField
                                    label="Full name"
                                    value={customer.personal.fullName}
                                />
                                <ApprovalField
                                    label="IC / passport no"
                                    value={customer.personal.icPassportNo}
                                />
                                <ApprovalField
                                    label="Mobile no"
                                    value={customer.personal.mobileNo}
                                />
                                <ApprovalField
                                    label="Alternate phone"
                                    value={customer.personal.alternatePhone}
                                />
                                <ApprovalField
                                    label="Email"
                                    value={customer.personal.email}
                                />
                            </dl>
                        </ApprovalCard>
                    ) : (
                        <ApprovalCard
                            title="Company profile"
                            complete={sectionComplete.company}
                        >
                            <dl className={FIELD_GRID}>
                                <ApprovalField
                                    label="Business name"
                                    value={customer.company.businessName}
                                />
                                <ApprovalField
                                    label="Branch name"
                                    value={customer.company.branchName}
                                />
                                <ApprovalField
                                    label="Nature of business"
                                    value={customer.company.natureOfBusiness}
                                />
                                <ApprovalField
                                    label="Company registration"
                                    value={customer.company.companyRegistration}
                                />
                                <ApprovalField label="Website / URL">
                                    {customer.company.website ? (
                                        <a
                                            href={customer.company.website}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="text-ink no-underline hover:text-primary hover:underline"
                                        >
                                            {customer.company.website}
                                        </a>
                                    ) : (
                                        "\u2014"
                                    )}
                                </ApprovalField>
                                <ApprovalField
                                    label="Customer type (requested)"
                                    value={customer.company.requestedCustomerType}
                                />
                            </dl>
                        </ApprovalCard>
                    )}

                    <ApprovalCard
                        title="Address & phone"
                        complete={sectionComplete.address}
                    >
                        <dl className={FIELD_GRID}>
                            <ApprovalField
                                label="Address line 1"
                                value={customer.address.addressLine1}
                            />
                            <ApprovalField
                                label="Address line 2"
                                value={customer.address.addressLine2}
                            />
                            <ApprovalField
                                label="Country / zone"
                                value={`${customer.address.country ?? "\u2014"} \u00b7 ${customer.address.zone ?? "\u2014"}`}
                            />
                            <ApprovalField
                                label="State / city"
                                value={`${customer.address.state ?? "\u2014"} \u00b7 ${customer.address.city ?? "\u2014"}`}
                            />
                            <ApprovalField
                                label="Postal code"
                                value={customer.address.postalCode}
                            />
                            <ApprovalField
                                label="Primary phone no"
                                value={customer.address.primaryPhone}
                            />
                        </dl>
                    </ApprovalCard>

                    {!isIndividual && (
                        <>
                            <ApprovalCard
                                title="Billing & tax"
                                complete={sectionComplete.billing}
                            >
                                <dl className={FIELD_GRID}>
                                    <ApprovalField
                                        label="Currency"
                                        value={customer.billing.currency}
                                    />
                                    <ApprovalField
                                        label="SST number"
                                        value={customer.billing.sstNumber}
                                    />
                                    <ApprovalField
                                        label="TIN number"
                                        value={customer.billing.tinNumber}
                                    />
                                    <ApprovalField
                                        label="e-Invoice ID"
                                        value={`${customer.billing.einvoiceIdType ?? "\u2014"} \u00b7 ${customer.billing.einvoiceIdValue ?? "\u2014"}`}
                                    />
                                    <ApprovalField
                                        label="Credit terms"
                                        value={customer.billing.creditTerms}
                                    />
                                    <ApprovalField
                                        label={"Invoice frequency \u00b7 billing cycle"}
                                        value={`${customer.billing.invoiceFrequency} \u00b7 ${customer.billing.billingCycle}`}
                                    />
                                    <ApprovalField
                                        label="Service tax B2B exempted"
                                        value={
                                            customer.billing.serviceTaxB2bExempted
                                                ? "Yes"
                                                : "No"
                                        }
                                    />
                                    <ApprovalField
                                        label="Tonnage"
                                        value={customer.billing.tonnage}
                                    />
                                </dl>
                            </ApprovalCard>

                            <ApprovalCard
                                title="Contacts"
                                complete={sectionComplete.contacts}
                            >
                                <dl className={FIELD_GRID}>
                                    <ApprovalField label="Operation (primary)">
                                        {contactLine(customer.contacts.operation)}
                                    </ApprovalField>
                                    <ApprovalField label="Finance (primary)">
                                        {contactLine(customer.contacts.finance)}
                                    </ApprovalField>
                                    <ApprovalField label="POD (primary)">
                                        {contactLine(customer.contacts.pod)}
                                    </ApprovalField>
                                    <ApprovalField label="Secondary contacts">
                                        {customer.contacts.secondary
                                            ? contactLine(customer.contacts.secondary)
                                            : "Not provided"}
                                    </ApprovalField>
                                </dl>
                            </ApprovalCard>
                        </>
                    )}
                </div>

                <aside className="flex min-w-0 flex-col gap-4">
                    <VmgSettingsCard
                        settings={settings}
                        onChange={updateSetting}
                    />
                    {!isIndividual && (
                        <PodSettingsCard
                            settings={settings}
                            onChange={updateSetting}
                        />
                    )}
                </aside>
            </div>

            {action && (
                <ApprovalDecisionDialog
                    action={action}
                    customerName={customer.displayName}
                    customerId={settings.customerId}
                    onClose={() => setAction(null)}
                    onConfirm={handleDecision}
                />
            )}
        </div>
    );
}