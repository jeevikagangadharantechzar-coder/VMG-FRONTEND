import { isPasswordValid } from "./passwordPolicy";
import { isValidEmail } from "./validators";

const PHONE_PATTERN = /^[+0-9\s-]{6,20}$/;
const POSTAL_PATTERN = /^[0-9A-Za-z -]{3,10}$/;

export const blankContact = () => ({
    fullName: "",
    email: "",
    mobileNo: "",
    phoneNo: "",
    ext: "",
    faxNo: "",
});

const blankContactGroup = () => ({
    primary: blankContact(),
    secondary: blankContact(),
    showSecondary: false,
});

export function emptyCustomerForm() {
    return {
        customerType: "COMPANY",
        profilePicture: "",
        company: {
            businessName: "",
            branchName: "",
            natureOfBusiness: "",
            companyRegistration: "",
            website: "",
        },
        personal: {
            fullName: "",
            icPassportNo: "",
            mobileNo: "",
            alternatePhone: "",
        },
        address: {
            addressLine1: "",
            addressLine2: "",
            country: "MALAYSIA",
            state: "",
            city: "",
            postalCode: "",
        },
        phone: {
            primaryPhone: "",
            secondaryPhone: "",
            fax: "",
        },
        billing: {
            currency: "MYR",
            creditTermsDays: "30",
            invoiceFrequency: "SUMMARY",
            billingCycle: "MONTHLY",
            sstNumber: "",
            tinNumber: "",
            einvoiceIdType: "BRN",
            einvoiceIdValue: "",
            serviceTaxB2bExempted: false,
            tonnage: "",
        },
        contacts: {
            operation: blankContactGroup(),
            finance: blankContactGroup(),
            pod: blankContactGroup(),
        },
        loginEmail: "",
        loginPassword: "",
        loginPasswordConfirm: "",
        vmg: {
            customerCategory: "",
            isVendor: false,
            invoicePrefix: "",
            salesCommission: "",
            fixedCommissionFee: "",
            podLocalHours: "",
            podOutstationHours: "",
            sendPodAsLink: false,
            sendInvoiceAsLink: false,
            sendCustomBondInPlanMail: false,
        },
    };
}

export const FALLBACK_REGISTRATION_OPTIONS = {
    currencies: [{ value: "MYR", label: "MYR - Malaysian Ringgit" }],
    creditTermsDays: [0, 7, 14, 30, 45, 60, 90].map((days) => ({
        value: String(days),
        label: `${days} days`,
    })),
    invoiceFrequencies: [
        { value: "SUMMARY", label: "Summary" },
        { value: "INDIVIDUAL", label: "Individual (per trip)" },
    ],
    billingCycles: [
        { value: "SINGLE", label: "Single (pay per trip)" },
        { value: "WEEKLY", label: "Weekly" },
        { value: "MONTHLY", label: "Monthly" },
    ],
    einvoiceIdTypes: [
        { value: "BRN", label: "Business registration no (BRN)" },
        { value: "NRIC", label: "NRIC" },
        { value: "PASSPORT", label: "Passport" },
        { value: "ARMY", label: "Army ID" },
    ],
    countries: [{ value: "MALAYSIA", label: "MALAYSIA" }],
    zones: ["NORTH", "CENTRAL", "SOUTH", "EAST COAST", "EAST MALAYSIA"].map(
        (zone) => ({ value: zone, label: zone }),
    ),
    states: [
        { name: "PERLIS", zone: "NORTH" },
        { name: "KEDAH", zone: "NORTH" },
        { name: "PULAU PINANG", zone: "NORTH" },
        { name: "PERAK", zone: "NORTH" },
        { name: "SELANGOR", zone: "CENTRAL" },
        { name: "KUALA LUMPUR", zone: "CENTRAL" },
        { name: "PUTRAJAYA", zone: "CENTRAL" },
        { name: "NEGERI SEMBILAN", zone: "CENTRAL" },
        { name: "MELAKA", zone: "SOUTH" },
        { name: "JOHOR", zone: "SOUTH" },
        { name: "PAHANG", zone: "EAST COAST" },
        { name: "TERENGGANU", zone: "EAST COAST" },
        { name: "KELANTAN", zone: "EAST COAST" },
        { name: "SABAH", zone: "EAST MALAYSIA" },
        { name: "SARAWAK", zone: "EAST MALAYSIA" },
        { name: "LABUAN", zone: "EAST MALAYSIA" },
    ].map((state) => ({
        value: state.name,
        label: state.name,
        zone: state.zone,
    })),
    categories: [
        { value: "QUOTED", label: "QUOTED" },
        { value: "CONTRACT", label: "CONTRACT" },
    ],
};

/** One raw backend option (string, number or { value/name, label }) -> { value, label } strings. */
function toOption(item, labelFor) {
    if (item && typeof item === "object") {
        const value = item.value ?? item.name ?? "";
        return { value: String(value), label: item.label ?? String(value) };
    }
    return { value: String(item), label: labelFor ? labelFor(item) : String(item) };
}

const toOptions = (list, labelFor) =>
    (Array.isArray(list) ? list : []).map((item) => toOption(item, labelFor));

/**
 * Normalise GET /customers/registration-options data for <Select> dropdowns.
 * Sends are coerced by the backend (creditTermsDays), so string values are safe.
 * Empty/missing lists fall back to the seeded defaults.
 */
export function normalizeRegistrationOptions(raw) {
    if (!raw || typeof raw !== "object") return FALLBACK_REGISTRATION_OPTIONS;
    const pick = (list, fallback, labelFor) => {
        const options = toOptions(list, labelFor);
        return options.length ? options : fallback;
    };
    return {
        currencies: pick(raw.currencies, FALLBACK_REGISTRATION_OPTIONS.currencies),
        creditTermsDays: pick(raw.creditTermsDays, FALLBACK_REGISTRATION_OPTIONS.creditTermsDays, (d) => `${d} days`),
        invoiceFrequencies: pick(raw.invoiceFrequencies, FALLBACK_REGISTRATION_OPTIONS.invoiceFrequencies),
        billingCycles: pick(raw.billingCycles, FALLBACK_REGISTRATION_OPTIONS.billingCycles),
        einvoiceIdTypes: pick(raw.einvoiceIdTypes, FALLBACK_REGISTRATION_OPTIONS.einvoiceIdTypes),
        countries: pick(raw.countries, FALLBACK_REGISTRATION_OPTIONS.countries),
        zones: pick(raw.zones, FALLBACK_REGISTRATION_OPTIONS.zones),
        states: Array.isArray(raw.states) && raw.states.length
            ? raw.states.map((state) =>
                typeof state === "object" && state !== null
                    ? {
                        value: String(state.name ?? state.value ?? ""),
                        label: String(state.label ?? state.name ?? state.value ?? ""),
                        zone: state.zone ?? null,
                    }
                    : toOption(state),
            )
            : FALLBACK_REGISTRATION_OPTIONS.states,
        categories: pick(raw.categories, FALLBACK_REGISTRATION_OPTIONS.categories),
    };
}

const trimmed = (value) => String(value ?? "").trim();

/** Drop empty optional strings (the backend also treats "" as "not provided"). */
function compactStrings(group) {
    return Object.fromEntries(
        Object.entries(group).filter(([, value]) => value !== undefined && value !== ""),
    );
}

const numberOrUndefined = (value) => {
    const text = trimmed(value);
    if (text === "") return undefined;
    const number = Number(text);
    return Number.isFinite(number) ? number : undefined;
};

function contactPayload(contact) {
    return compactStrings({
        fullName: trimmed(contact?.fullName),
        email: trimmed(contact?.email),
        mobileNo: trimmed(contact?.mobileNo),
        phoneNo: trimmed(contact?.phoneNo),
        ext: trimmed(contact?.ext),
        faxNo: trimmed(contact?.faxNo),
    });
}

const isBlankContact = (contact) =>
    !contact || Object.values(contact).every((value) => trimmed(value) === "");

/** Build the POST /customers body from the form state. */
export function buildCreateCustomerPayload(form) {
    const payload = { customerType: form.customerType };
    const isCompany = form.customerType === "COMPANY";

    if (isCompany) {
        payload.company = compactStrings({
            businessName: trimmed(form.company.businessName),
            branchName: trimmed(form.company.branchName),
            natureOfBusiness: trimmed(form.company.natureOfBusiness),
            companyRegistration: trimmed(form.company.companyRegistration),
            website: trimmed(form.company.website),
        });
        payload.phone = compactStrings({
            primaryPhone: trimmed(form.phone.primaryPhone),
            secondaryPhone: trimmed(form.phone.secondaryPhone),
            fax: trimmed(form.phone.fax),
        });
        payload.billing = {
            ...compactStrings({
                currency: trimmed(form.billing.currency),
                invoiceFrequency: trimmed(form.billing.invoiceFrequency),
                billingCycle: trimmed(form.billing.billingCycle),
                sstNumber: trimmed(form.billing.sstNumber),
                tinNumber: trimmed(form.billing.tinNumber),
                einvoiceIdType: trimmed(form.billing.einvoiceIdType),
                einvoiceIdValue: trimmed(form.billing.einvoiceIdValue),
            }),
            creditTermsDays: Number(form.billing.creditTermsDays),
            serviceTaxB2bExempted: Boolean(form.billing.serviceTaxB2bExempted),
            ...(numberOrUndefined(form.billing.tonnage) !== undefined
                ? { tonnage: numberOrUndefined(form.billing.tonnage) }
                : {}),
        };
        payload.contacts = Object.fromEntries(
            Object.entries(form.contacts).map(([type, group]) => [
                type,
                {
                    primary: contactPayload(group.primary),
                    // An all-empty secondary counts as "not provided" on the backend.
                    secondary: isBlankContact(group.secondary)
                        ? null
                        : contactPayload(group.secondary),
                },
            ]),
        );
    } else {
        payload.personal = compactStrings({
            fullName: trimmed(form.personal.fullName),
            icPassportNo: trimmed(form.personal.icPassportNo),
            mobileNo: trimmed(form.personal.mobileNo),
            alternatePhone: trimmed(form.personal.alternatePhone),
        });
    }

    // zone is intentionally not sent: the backend derives it from the state.
    payload.address = compactStrings({
        addressLine1: trimmed(form.address.addressLine1),
        addressLine2: trimmed(form.address.addressLine2),
        country: trimmed(form.address.country),
        state: trimmed(form.address.state),
        city: trimmed(form.address.city),
        postalCode: trimmed(form.address.postalCode),
    });

    if (form.profilePicture) {
        payload.profilePicture = form.profilePicture;
    }

    // Login is required on admin create (like adding a driver): the backend
    // creates the customer's sign-in from email + password and emails those
    // credentials to the customer. No "Set by VMG" fields are sent — the
    // backend applies its VMG defaults (POD hours / invoice prefix from
    // settings) where configured.
    payload.email = trimmed(form.loginEmail);
    payload.password = form.loginPassword ?? "";

    return payload;
}

const str = (value) => (value === null || value === undefined ? "" : String(value));

/**
 * Map a GET /api/customers/:id response (backend C9 grouped shape) onto the
 * form state, so the Add form can prefill itself in edit mode. Missing/null
 * fields become "" — dropdowns keep the customer's stored values rather than
 * the create-form defaults.
 */
export function customerToForm(api) {
    const form = emptyCustomerForm();
    if (!api || typeof api !== "object") return form;

    form.customerType = api.type === "INDIVIDUAL" ? "INDIVIDUAL" : "COMPANY";
    form.profilePicture = str(api.profilePicture);

    const company = api.company ?? {};
    form.company = {
        businessName: str(company.businessName),
        branchName: str(company.branchName),
        natureOfBusiness: str(company.natureOfBusiness),
        companyRegistration: str(company.companyRegistration),
        website: str(company.website),
    };

    const personal = api.personal ?? {};
    form.personal = {
        fullName: str(personal.fullName),
        icPassportNo: str(personal.icPassportNo),
        // Personal phones live in the phone group on the backend too.
        mobileNo: str(personal.mobileNo ?? api.phone?.primaryPhone),
        alternatePhone: str(personal.alternatePhone ?? api.phone?.secondaryPhone),
    };

    const address = api.address ?? {};
    form.address = {
        addressLine1: str(address.addressLine1),
        addressLine2: str(address.addressLine2),
        country: str(address.country),
        state: str(address.state),
        city: str(address.city),
        postalCode: str(address.postalCode),
    };

    const phone = api.phone ?? {};
    form.phone = {
        primaryPhone: str(phone.primaryPhone),
        secondaryPhone: str(phone.secondaryPhone),
        fax: str(phone.fax),
    };

    const billing = api.billing ?? {};
    form.billing = {
        currency: str(billing.currency),
        creditTermsDays:
            billing.creditTermsDays === null || billing.creditTermsDays === undefined
                ? ""
                : String(billing.creditTermsDays),
        invoiceFrequency: str(billing.invoiceFrequency),
        billingCycle: str(billing.billingCycle),
        sstNumber: str(billing.sstNumber),
        tinNumber: str(billing.tinNumber),
        einvoiceIdType: str(billing.einvoiceIdType),
        einvoiceIdValue: str(billing.einvoiceIdValue),
        serviceTaxB2bExempted: Boolean(billing.serviceTaxB2bExempted),
        tonnage:
            billing.tonnage === null || billing.tonnage === undefined
                ? ""
                : String(billing.tonnage),
    };

    const contacts = api.contacts ?? {};
    for (const type of Object.keys(form.contacts)) {
        const group = contacts[type] ?? {};
        const toContact = (contact) => ({
            ...blankContact(),
            ...(contact
                ? Object.fromEntries(
                    Object.keys(blankContact()).map((field) => [field, str(contact[field])]),
                )
                : {}),
        });
        form.contacts[type] = {
            primary: toContact(group.primary),
            secondary: toContact(group.secondary),
            showSecondary: Boolean(group.secondary) && !isBlankContact(group.secondary),
        };
    }

    // Existing login (shown read-only in edit mode via api.login.email;
    // individuals also expose it as personal.email).
    form.loginEmail = str(api.login?.email ?? api.personal?.email);

    const vmg = api.vmg ?? {};
    form.vmg = {
        customerCategory: str(vmg.customerCategory),
        isVendor: Boolean(vmg.isVendor),
        invoicePrefix: str(vmg.invoicePrefix),
        salesCommission: str(vmg.salesCommission),
        fixedCommissionFee: str(vmg.fixedCommissionFee),
        podLocalHours: str(vmg.podLocalHours),
        podOutstationHours: str(vmg.podOutstationHours),
        sendPodAsLink: Boolean(vmg.sendPodAsLink),
        sendInvoiceAsLink: Boolean(vmg.sendInvoiceAsLink),
        sendCustomBondInPlanMail: Boolean(vmg.sendCustomBondInPlanMail),
    };

    return form;
}

/**
 * Build the PUT /api/customers/:id body (backend C11, `update` validator).
 * Same groups as create, but the update schema is partial and `.strict()`:
 *  - no `customerType` (a customer's type cannot change) and no
 *    `profilePicture` (that has its own PUT /:id/profile-picture endpoint);
 *  - a contacts group is only sent when its primary contact has data —
 *    sending an empty primary would fail validation, and omitting the group
 *    leaves the stored contacts untouched (groups sent replace the old ones);
 *  - an untouched credit-terms dropdown stays unset instead of becoming 0.
 */
export function buildUpdateCustomerPayload(form) {
    const payload = buildCreateCustomerPayload(form);
    delete payload.customerType;
    delete payload.profilePicture;
    // The update API is strict and does not accept login credentials:
    // a customer's login email/password are not changed from this form.
    delete payload.email;
    delete payload.password;

    if (payload.contacts) {
        payload.contacts = Object.fromEntries(
            Object.entries(payload.contacts).filter(
                ([, group]) => !isBlankContact(group.primary),
            ),
        );
        if (!Object.keys(payload.contacts).length) delete payload.contacts;
    }

    if (payload.billing && trimmed(form.billing.creditTermsDays) === "") {
        delete payload.billing.creditTermsDays;
    }

    return payload;
}

/**
 * Validate the form before submit. Returns { "group.field": "message" };
 * keys match the backend error fields minus the leading "body.".
 * `partial` (edit mode) mirrors the PUT schema: identity fields stay
 * required and any filled field is format-checked, but fields the stored
 * customer never had are not demanded just to save an unrelated change.
 */
export function validateCustomerForm(form, { partial = false, passwordPolicy } = {}) {
    const errors = {};
    const required = (path, value, label) => {
        if (!trimmed(value)) errors[path] = `${label} is required.`;
    };
    // In edit (partial) mode only non-identity fields become optional.
    const requiredUnlessPartial = (path, value, label) => {
        if (!partial) required(path, value, label);
    };
    const emailField = (path, value, label) => {
        required(path, value, label);
        if (!errors[path] && !isValidEmail(value)) {
            errors[path] = "Enter a valid email address.";
        }
    };
    const phoneField = (path, value, label, { requiredField = false } = {}) => {
        if (requiredField) required(path, value, label);
        if (!errors[path] && trimmed(value) && !PHONE_PATTERN.test(trimmed(value))) {
            errors[path] = "Enter a valid phone number.";
        }
    };
    const numberField = (path, value, label, { integer = false, max } = {}) => {
        if (!trimmed(value)) return;
        const number = Number(value);
        if (!Number.isFinite(number) || number < 0 || (integer && !Number.isInteger(number)) || (max !== undefined && number > max)) {
            errors[path] = `Enter a valid ${label}.`;
        }
    };

    if (form.customerType === "COMPANY") {
        required("company.businessName", form.company.businessName, "Business name");
        required("company.companyRegistration", form.company.companyRegistration, "Company registration no");
    } else {
        required("personal.fullName", form.personal.fullName, "Full name");
        required("personal.icPassportNo", form.personal.icPassportNo, "IC / passport no");
        phoneField("personal.mobileNo", form.personal.mobileNo, "Mobile no", { requiredField: true });
        phoneField("personal.alternatePhone", form.personal.alternatePhone, "Alternate phone");
    }

    requiredUnlessPartial("address.addressLine1", form.address.addressLine1, "Address line 1");
    requiredUnlessPartial("address.country", form.address.country, "Country");
    requiredUnlessPartial("address.state", form.address.state, "State");
    requiredUnlessPartial("address.city", form.address.city, "City");
    requiredUnlessPartial("address.postalCode", form.address.postalCode, "Postal code");
    if (
        !errors["address.postalCode"] &&
        trimmed(form.address.postalCode) &&
        !POSTAL_PATTERN.test(trimmed(form.address.postalCode))
    ) {
        errors["address.postalCode"] = "Enter a valid postal code.";
    }

    if (form.customerType === "COMPANY") {
        phoneField("phone.primaryPhone", form.phone.primaryPhone, "Primary phone", { requiredField: !partial });
        phoneField("phone.secondaryPhone", form.phone.secondaryPhone, "Secondary phone");
        phoneField("phone.fax", form.phone.fax, "Fax");

        requiredUnlessPartial("billing.currency", form.billing.currency, "Currency");
        requiredUnlessPartial("billing.invoiceFrequency", form.billing.invoiceFrequency, "Invoice frequency");
        requiredUnlessPartial("billing.billingCycle", form.billing.billingCycle, "Billing cycle");
        requiredUnlessPartial("billing.tinNumber", form.billing.tinNumber, "TIN number");
        requiredUnlessPartial("billing.einvoiceIdType", form.billing.einvoiceIdType, "e-Invoice ID type");
        requiredUnlessPartial("billing.einvoiceIdValue", form.billing.einvoiceIdValue, "e-Invoice ID value");
        numberField("billing.tonnage", form.billing.tonnage, "tonnage");

        for (const [type, group] of Object.entries(form.contacts)) {
            // Edit mode: a group the customer never had stays optional; once
            // any primary field is filled, the group must be complete.
            validateContact(errors, `contacts.${type}.primary`, group.primary, {
                requiredField: !partial || !isBlankContact(group.primary),
                emailField,
                phoneField,
            });
            if (!isBlankContact(group.secondary)) {
                validateContact(errors, `contacts.${type}.secondary`, group.secondary, {
                    requiredField: true,
                    emailField,
                    phoneField,
                });
            }
        }
    }

    // Login is required when creating a customer (not in edit mode, where
    // the login tab is not shown and credentials are never sent). Checked
    // last so submit jumps to the earliest tab with an error.
    if (!partial) {
        emailField("loginEmail", form.loginEmail, "Email");
        if (!trimmed(form.loginPassword)) {
            errors.loginPassword = "Password is required.";
        } else if (!isPasswordValid(form.loginPassword, passwordPolicy)) {
            errors.loginPassword = "The password does not meet the password policy.";
        }
        if ((form.loginPassword ?? "") !== (form.loginPasswordConfirm ?? "")) {
            errors.loginPasswordConfirm = "Passwords do not match.";
        }
    }

    return errors;
}

function validateContact(errors, prefix, contact, { requiredField, emailField, phoneField }) {
    if (requiredField) {
        if (!trimmed(contact?.fullName)) errors[`${prefix}.fullName`] = "Full name is required.";
        emailField(`${prefix}.email`, contact?.email, "Email");
        phoneField(`${prefix}.mobileNo`, contact?.mobileNo, "Mobile no", { requiredField: true });
    }
    phoneField(`${prefix}.phoneNo`, contact?.phoneNo, "Phone no");
    phoneField(`${prefix}.faxNo`, contact?.faxNo, "Fax no");
}
