// countKey is the meta.counts key on the list response (backend status);
// the mock `count` is only used for CUSTOMER_TOTAL.
export const CUSTOMER_TABS = [
    { id: "all", label: "All", count: 43 },
    { id: "active", label: "Active", count: 38, countKey: "ACTIVE" },
    { id: "pending", label: "Pending approval", count: 1, countKey: "PENDING_APPROVAL" },
    { id: "rejected", label: "Rejected", count: 0, countKey: "REJECTED" },
    { id: "inactive", label: "Inactive", count: 4, countKey: "INACTIVE" },
];

export const CUSTOMERS = [
    {
        id: "CID00007",
        name: "CHUAN SIN SDN BHD",
        branch: "Taiping",
        type: "NON-QUOTED",
        billing: "Monthly · 60 days",
        contact: "Catherine",
        outstanding: 31240,
        status: "active",
    },
    {
        id: "CID00012",
        name: "SPRITZER IPOH",
        branch: "Ipoh",
        type: "QUOTED",
        billing: "Weekly · 30 days",
        contact: "Lim K. W.",
        outstanding: 8640,
        status: "active",
    },
    {
        id: "CID00015",
        name: "HUP SENG SDN BHD",
        branch: "Kulim",
        type: "NON-QUOTED",
        billing: "Single · 30 days",
        contact: "Aisyah",
        outstanding: 1310,
        status: "active",
    },
    {
        id: "CID00019",
        name: "AYAMAS FOOD CORP",
        branch: "Klang",
        type: "QUOTED",
        billing: "Monthly · 30 days",
        contact: "Daniel Ong",
        outstanding: 11090,
        status: "active",
    },
    {
        id: null,
        approvalId: "spritzer-ipoh-branch-2",
        name: "SPRITZER IPOH (BRANCH 2)",
        branch: "Ipoh",
        type: "new registration",
        billing: "Weekly · 30 days",
        contact: "Siti Hajar",
        outstanding: null,
        status: "pending",
    },
];

// Full record used by the customer approval page. Registered details are shown
// read-only; the VMG-controlled fields are completed by the approver.
export const CUSTOMER_APPROVALS = {
    "spritzer-ipoh-branch-2": {
        approvalId: "spritzer-ipoh-branch-2",
        displayName: "SPRITZER IPOH (BRANCH 2)",
        registeredVia: "customer app",
        registeredAt: "3 Dec 2026, 4:12 PM",
        status: "pending",
        company: {
            businessName: "SPRITZER IPOH",
            branchName: "IPOH 2",
            natureOfBusiness: "BOTTLED WATER DISTRIBUTOR",
            companyRegistration: "201901024417",
            website: "https://www.spritzer.com.my",
            requestedCustomerType: "QUOTED",
        },
        address: {
            addressLine1: "LOT 22, KAWASAN PERINDUSTRIAN",
            addressLine2: "JALAN KUALA KANGSAR",
            country: "MALAYSIA",
            zone: "NORTH",
            state: "PERAK",
            city: "IPOH",
            postalCode: "30010",
            primaryPhone: "6052557711",
        },
        billing: {
            currency: "MYR - Malaysian Ringgit",
            sstNumber: "A11-1808-31000212",
            tinNumber: "C997120415",
            einvoiceIdType: "BRN",
            einvoiceIdValue: "C997120415",
            creditTerms: "30 days",
            invoiceFrequency: "SUMMARY",
            billingCycle: "Weekly",
            serviceTaxB2bExempted: false,
            tonnage: "400 t / month",
        },
        contacts: {
            operation: {
                fullName: "Siti Hajar",
                email: "siti@spritzer.com.my",
                mobileNo: "0125583321",
            },
            finance: {
                fullName: "Daniel Lee",
                email: "finance@spritzer.com.my",
                mobileNo: "052557712",
            },
            pod: {
                fullName: "Siti Hajar",
                email: "siti@spritzer.com.my",
            },
            secondary: null,
        },
        vmg: {
            customerId: "CID00044",
            status: "ACTIVE",
            customerType: "QUOTED",
            salesCommission: "2.5",
            fixedCommissionFee: "0.00",
            invoicePrefix: "SPI-",
            isVendor: false,
            podLocalHours: "24",
            podOutstationHours: "72",
            podMailDetails: true,
            sendPodAsLink: true,
            sendInvoiceAsLink: false,
            sendCustomBondInPlanMail: false,
        },
    },
};

/** Approval record for a pending registration, or null when it does not exist. */
export function getCustomerApproval(approvalId) {
    return CUSTOMER_APPROVALS[approvalId] ?? null;
}

// Full profile used by the customer detail page. Keyed by Customer ID.
export const CUSTOMER_DETAILS = {
    CID00007: {
        customerId: "CID00007",
        displayName: "CHUAN SIN SDN BHD",
        branchName: "TAIPING",
        registeredVia: "customer app",
        status: "active",
        profilePicture: "vmg",
        counts: { profile: null, trips: 126, invoices: 38, tickets: 4 },
        company: {
            businessName: "CHUAN SIN SDN BHD",
            customerType: "NON-QUOTED",
            natureOfBusiness: "BOTTLED WATER SUPPLIER",
            website: "https://www.spritzer.com.my",
            companyRegistration: "197701001996",
            isVendor: false,
        },
        address: {
            addressLine1: "LOT 898, JALAN RESERVOIR",
            addressLine2: "OFF JALAN AIR KUNING",
            country: "MALAYSIA",
            zone: "NORTH",
            state: "PERAK",
            city: "TAIPING",
            postalCode: "34000",
        },
        phone: {
            primaryPhone: "6058012663",
            secondaryPhone: null,
            fax: null,
        },
        billing: {
            invoicePrefix: null,
            currency: "MYR - Malaysian Ringgit",
            sstNumber: "A11-1808-22000010",
            tinNumber: "C884925000",
            einvoiceIdType: "BRN",
            einvoiceIdValue: "C884925000",
            creditTerms: "60 days",
            invoiceFrequency: "SUMMARY",
            billingCycle: "Monthly",
            serviceTaxB2bExempted: false,
            salesCommission: null,
            fixedCommissionFee: null,
            tonnage: null,
        },
        pod: {
            localHours: 24,
            outstationHours: 72,
            mailDetails: true,
            sendPodAsLink: true,
            sendInvoiceAsLink: false,
            sendCustomBondInPlanMail: false,
        },
        contacts: {
            operation: {
                primary: {
                    fullName: "Catherine",
                    role: "Primary operation contact",
                    email: "idris@vmgtransport.com.my",
                    mobileNo: "6016212117",
                    phoneNo: "6016212117",
                    ext: null,
                    faxNo: null,
                },
                secondary: null,
            },
            finance: {
                primary: {
                    fullName: "CHIA ING YING",
                    role: "Primary finance contact",
                    email: null,
                    mobileNo: null,
                    phoneNo: "6058012663",
                    ext: null,
                    faxNo: null,
                },
                secondary: {
                    fullName: "NURUL AMERA",
                    role: "Secondary finance contact",
                    email: null,
                    mobileNo: null,
                    phoneNo: null,
                    ext: null,
                    faxNo: null,
                },
            },
            pod: {
                primary: {
                    fullName: "NURUL AMERA",
                    role: "Primary pod contact",
                    email: "nor.asiah@vmglogistics.com",
                    mobileNo: "6058012663",
                    phoneNo: "6058012663",
                    ext: null,
                    faxNo: null,
                },
                secondary: null,
            },
        },
    },
};

const EMPTY_CONTACTS = {
    operation: { primary: null, secondary: null },
    finance: { primary: null, secondary: null },
    pod: { primary: null, secondary: null },
};

function detailFromListItem(customer) {
    const [billingCycle, creditTerms] = customer.billing
        .split("·")
        .map((part) => part.trim());

    return {
        customerId: customer.id,
        displayName: customer.name,
        branchName: customer.branch.toUpperCase(),
        registeredVia: "admin desk",
        status: customer.status,
        profilePicture: null,
        counts: { profile: null, trips: 0, invoices: 0, tickets: 0 },
        company: {
            businessName: customer.name,
            customerType: customer.type,
            natureOfBusiness: null,
            website: null,
            companyRegistration: null,
            isVendor: false,
        },
        address: {
            addressLine1: null,
            addressLine2: null,
            country: null,
            zone: null,
            state: null,
            city: customer.branch,
            postalCode: null,
        },
        phone: {
            primaryPhone: null,
            secondaryPhone: null,
            fax: null,
        },
        billing: {
            invoicePrefix: null,
            currency: "MYR - Malaysian Ringgit",
            sstNumber: null,
            tinNumber: null,
            einvoiceIdType: null,
            einvoiceIdValue: null,
            creditTerms: creditTerms || null,
            invoiceFrequency: null,
            billingCycle: billingCycle || null,
            serviceTaxB2bExempted: false,
            salesCommission: null,
            fixedCommissionFee: null,
            tonnage: null,
        },
        pod: {
            localHours: null,
            outstationHours: null,
            mailDetails: false,
            sendPodAsLink: false,
            sendInvoiceAsLink: false,
            sendCustomBondInPlanMail: false,
        },
        contacts: EMPTY_CONTACTS,
    };
}

/** Detail record for the page; falls back to the list row for customers without a full profile. */
export function getCustomerDetail(customerId) {
    if (!customerId) return null;
    if (CUSTOMER_DETAILS[customerId]) return CUSTOMER_DETAILS[customerId];

    const listItem = CUSTOMERS.find((customer) => customer.id === customerId);
    return listItem ? detailFromListItem(listItem) : null;
}

export const CUSTOMER_DETAIL_TABS = [
    { id: "profile", label: "Profile" },
    { id: "trips", label: "Trips" },
    { id: "invoices", label: "Invoices" },
    { id: "tickets", label: "Tickets" },
];

export const CUSTOMER_STATUS_LABELS = {
    active: "Active",
    pending: "Pending approval",
    rejected: "Rejected",
    inactive: "Inactive",
    // API status values (C8/C9), kept as a safety net for raw API data.
    ACTIVE: "Active",
    PENDING_APPROVAL: "Pending approval",
    INACTIVE: "Inactive",
    REJECTED: "Rejected",
};

export const CUSTOMER_STATUS_TONES = {
    active: "success",
    pending: "warning",
    rejected: "danger",
    inactive: "neutral",
    ACTIVE: "success",
    PENDING_APPROVAL: "warning",
    INACTIVE: "neutral",
    REJECTED: "danger",
};

/**
 * Activate/Deactivate toggle for a customer row or detail record.
 * Derived from the API status (`apiStatus`) when present, falling back to
 * the lowercase UI status. Only approved customers can be toggled — the
 * backend PATCH /customers/:id/status needs a Customer ID, so pending and
 * rejected registrations return null instead (they use approve/reject).
 */
export function getCustomerStatusToggle(customer) {
    if (!customer) return null;
    const apiStatus =
        customer.apiStatus ??
        (customer.status === "active"
            ? "ACTIVE"
            : customer.status === "inactive"
              ? "INACTIVE"
              : null);
    if (apiStatus === "ACTIVE") {
        return { label: "Deactivate", nextStatus: "INACTIVE", isDeactivate: true };
    }
    if (apiStatus === "INACTIVE") {
        return { label: "Activate", nextStatus: "ACTIVE", isDeactivate: false };
    }
    return null;
}

// Total accounts across every tab (used for the "Showing X of Y" footer).
export const CUSTOMER_TOTAL = CUSTOMER_TABS.filter(
    (tab) => tab.id !== "all",
).reduce((sum, tab) => sum + tab.count, 0);
