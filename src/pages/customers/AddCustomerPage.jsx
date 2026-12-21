import { Building2, Upload, User, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ContactSection } from "../../components/customers/create/ContactSection";
import { CustomerSectionCard } from "../../components/customers/detail/CustomerSectionCard";
import { SelectField } from "../../components/settings/shared/SelectField";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { PasswordField } from "../../components/ui/PasswordField";
import { PasswordRequirements } from "../../components/ui/PasswordRequirements";
import { TextField } from "../../components/ui/TextField";
import { usePasswordPolicy } from "../../hooks/usePasswordPolicy";
import { ToggleSwitch } from "../../components/ui/ToggleSwitch";
import { customersApi } from "../../api/customersApi";
import { cn } from "../../utils/cn";
import { resolveAssetUrl } from "../../utils/assetUrl";
import {
    buildCreateCustomerPayload,
    buildUpdateCustomerPayload,
    customerToForm,
    emptyCustomerForm,
    FALLBACK_REGISTRATION_OPTIONS,
    normalizeRegistrationOptions,
    validateCustomerForm,
} from "../../utils/customerForm";

const FIELD_GRID = "grid grid-cols-1 gap-3 sm:grid-cols-2";
const PICTURE_TYPES = ["image/jpeg", "image/png", "image/webp"];

const CUSTOMER_TYPES = [
    {
        value: "COMPANY",
        label: "Company",
        description: "Businesses sending freight regularly",
        Icon: Building2,
    },
    {
        value: "INDIVIDUAL",
        label: "Individual",
        description: "Personal or one-off shipments",
        Icon: User,
    },
];

// One section per tab, so each step of the form is easy to handle on its own.
// Creating a customer ends with the Login tab (email + temporary password,
// like adding a driver): the backend emails those credentials to the
// customer. The "Set by VMG" panel is still not shown on this form.
const COMPANY_TABS = [
    { id: "profile", label: "Company profile" },
    { id: "address", label: "Address & phone" },
    { id: "billing", label: "Billing & tax" },
    { id: "operation", label: "Operation contacts" },
    { id: "finance", label: "Finance contacts" },
    { id: "pod", label: "POD contacts" },
];

const INDIVIDUAL_TABS = [
    { id: "profile", label: "Personal details" },
    { id: "address", label: "Address & phone" },
];

// Create only: every admin-created customer gets sign-in credentials.
const LOGIN_TAB = { id: "login", label: "Login" };

const CONTACT_GROUPS = [
    { key: "operation", title: "Operation contacts", description: "Full name, mail, mobile, phone, ext, fax" },
    { key: "finance", title: "Finance contacts", description: "Full name, mail, mobile, phone, ext, fax" },
    { key: "pod", title: "POD contacts", description: "Full name, mail, mobile, phone, ext, fax" },
];

/** Which tab owns a validation error path (also used for backend errors). */
function tabForErrorPath(path) {
    if (path.startsWith("company.") || path.startsWith("personal.")) return "profile";
    if (path.startsWith("address.") || path.startsWith("phone.")) return "address";
    if (path.startsWith("billing.")) return "billing";
    if (path.startsWith("contacts.operation.")) return "operation";
    if (path.startsWith("contacts.finance.")) return "finance";
    if (path.startsWith("contacts.pod.")) return "pod";
    // Frontend login fields are "loginEmail"/"loginPassword*"; backend
    // validation errors arrive as plain "email"/"password".
    if (path === "email" || path === "password" || path.startsWith("login")) return "login";
    return "profile";
}

/** Label + switch row, same pattern as the POD settings on the approval page. */
function ToggleRow({ id, label, description, checked, onChange }) {
    return (
        <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
                <label
                    htmlFor={id}
                    className="cursor-pointer text-[13px] leading-[18px] font-semibold text-ink-soft"
                >
                    {label}
                </label>
                {description && (
                    <p className="m-0 mt-0.5 text-[12px] leading-4 text-ink-muted">
                        {description}
                    </p>
                )}
            </div>
            <ToggleSwitch id={id} label={label} checked={checked} onChange={onChange} tone="success" />
        </div>
    );
}

export function AddCustomerPage() {
    const { customerId } = useParams();
    const isEdit = Boolean(customerId);
    const navigate = useNavigate();
    const location = useLocation();

    const returnTo = !isEdit ? location.state?.returnTo : undefined;
    const pictureInputRef = useRef(null);
    const formRef = useRef(null);
    const originalPictureRef = useRef("");

    const [form, setForm] = useState(() => {
        const initial = emptyCustomerForm();
        const prefillName = !customerId ? location.state?.prefillName?.trim() : "";
        if (prefillName) {
            initial.company.businessName = prefillName;
            initial.personal.fullName = prefillName;
        }
        return initial;
    });
    const [options, setOptions] = useState(FALLBACK_REGISTRATION_OPTIONS);
    const [errors, setErrors] = useState({});
    const [formError, setFormError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [activeTab, setActiveTab] = useState("profile");
    const [loadingCustomer, setLoadingCustomer] = useState(isEdit);
    const [loadError, setLoadError] = useState("");
    const [customerCode, setCustomerCode] = useState("");

    const policy = usePasswordPolicy();
    const isCompany = form.customerType === "COMPANY";
    // Edit mode has no Login tab: login credentials are only set on create.
    const tabs = [
        ...(isCompany ? COMPANY_TABS : INDIVIDUAL_TABS),
        ...(isEdit ? [] : [LOGIN_TAB]),
    ];
    const activeTabIndex = Math.max(
        0,
        tabs.findIndex((tab) => tab.id === activeTab),
    );

    // Error counts per tab, shown as a dot on the tab label.
    const errorCountsByTab = Object.keys(errors).reduce((counts, path) => {
        const tab = tabForErrorPath(path);
        counts[tab] = (counts[tab] ?? 0) + 1;
        return counts;
    }, {});

    // Edit mode: prefill the form from GET /api/customers/:id.
    useEffect(() => {
        if (!isEdit) return undefined;
        let cancelled = false;
        (async () => {
            try {
                const data = await customersApi.getCustomer(customerId);
                if (cancelled) return;
                setForm(customerToForm(data));
                setCustomerCode(data?.customerCode ?? "");
                originalPictureRef.current = data?.profilePicture ?? "";
            } catch (error) {
                console.error("Failed to fetch customer:", error);
                if (!cancelled) {
                    setLoadError(error?.message || "Unable to load this customer.");
                }
            } finally {
                if (!cancelled) setLoadingCustomer(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [customerId, isEdit]);

    // Dropdown values must come from the backend lists (it rejects values
    // outside them), so load them and fall back to the seeded defaults.
    useEffect(() => {
        let cancelled = false;
        customersApi.getRegistrationOptions()
            .then((data) => {
                if (cancelled || !data) return;
                const next = normalizeRegistrationOptions(data);
                setOptions(next);
                // Keep any preselected value that the server list no longer offers.
                setForm((current) => {
                    // Edit mode keeps the customer's stored dropdown values
                    // as fetched; never silently swap them for list defaults.
                    if (isEdit) return current;
                    const patchDefaults = (value, list) =>
                        list.some((option) => option.value === value)
                            ? value
                            : (list[0]?.value ?? value);
                    return {
                        ...current,
                        address: {
                            ...current.address,
                            country: patchDefaults(current.address.country, next.countries),
                        },
                        billing: {
                            ...current.billing,
                            currency: patchDefaults(current.billing.currency, next.currencies),
                            creditTermsDays: patchDefaults(current.billing.creditTermsDays, next.creditTermsDays),
                            invoiceFrequency: patchDefaults(current.billing.invoiceFrequency, next.invoiceFrequencies),
                            billingCycle: patchDefaults(current.billing.billingCycle, next.billingCycles),
                            einvoiceIdType: patchDefaults(current.billing.einvoiceIdType, next.einvoiceIdTypes),
                        },
                    };
                });
            })
            .catch(() => {
                // Seeded fallback options stay in place.
            });
        return () => {
            cancelled = true;
        };
    }, [isEdit]);

    const clearError = (path) =>
        setErrors((current) => {
            if (!current[path]) return current;
            const next = { ...current };
            delete next[path];
            return next;
        });

    const update = (section, field, value) => {
        setForm((current) => ({
            ...current,
            [section]: { ...current[section], [field]: value },
        }));
        clearError(`${section}.${field}`);
    };

    const updateTop = (field, value) => {
        setForm((current) => ({ ...current, [field]: value }));
        clearError(field);
    };

    const updateContact = (groupKey, priority, field, value) => {
        setForm((current) => ({
            ...current,
            contacts: {
                ...current.contacts,
                [groupKey]: {
                    ...current.contacts[groupKey],
                    [priority]: { ...current.contacts[groupKey][priority], [field]: value },
                },
            },
        }));
        clearError(`contacts.${groupKey}.${priority}.${field}`);
    };

    const toggleSecondary = (groupKey, value) => {
        setForm((current) => ({
            ...current,
            contacts: {
                ...current.contacts,
                [groupKey]: { ...current.contacts[groupKey], showSecondary: value },
            },
        }));
    };

    const handleCustomerType = (value) => {
        if (isEdit) return; // customer type cannot change via the update API
        updateTop("customerType", value);
        // If the open tab does not exist for this type (e.g. Billing for an
        // individual), fall back to the first tab.
        const allowedTabs = [
            ...(value === "COMPANY" ? COMPANY_TABS : INDIVIDUAL_TABS),
            ...(isEdit ? [] : [LOGIN_TAB]),
        ];
        if (!allowedTabs.some((tab) => tab.id === activeTab)) {
            setActiveTab(allowedTabs[0].id);
        }
    };

    const goToTab = (index) => {
        const tab = tabs[index];
        if (tab) setActiveTab(tab.id);
    };

    // Continue moves to the next tab only after this tab's fields pass
    // validation; if there are errors, stay here and highlight them.
    const handleContinue = () => {
        const fieldErrors = validateCustomerForm(form, { partial: isEdit, passwordPolicy: policy });
        const currentTabHasError = Object.keys(fieldErrors).some(
            (path) => tabForErrorPath(path) === activeTab,
        );
        if (currentTabHasError) {
            setErrors(fieldErrors);
            setFormError("Please fix the highlighted fields, then try again.");
            return;
        }
        // This tab is clean — drop its stale errors, keep any other tabs'.
        setErrors((current) =>
            Object.fromEntries(
                Object.entries(current).filter(
                    ([path]) => tabForErrorPath(path) !== activeTab,
                ),
            ),
        );
        setFormError("");
        goToTab(activeTabIndex + 1);
    };

    const handlePicture = (event) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;
        if (!PICTURE_TYPES.includes(file.type)) {
            setFormError("Profile picture must be a JPG, PNG or WEBP image.");
            return;
        }
        if (file.size > 2 * 1024 * 1024) {
            setFormError("Profile picture must be 2 MB or smaller.");
            return;
        }
        setFormError("");
        const reader = new FileReader();
        reader.onload = () => updateTop("profilePicture", String(reader.result ?? ""));
        reader.readAsDataURL(file);
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        const fieldErrors = validateCustomerForm(form, { partial: isEdit, passwordPolicy: policy });
        if (Object.keys(fieldErrors).length) {
            setErrors(fieldErrors);
            setFormError("Please fix the highlighted fields, then try again.");
            setActiveTab(tabForErrorPath(Object.keys(fieldErrors)[0]));
            formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
            return;
        }

        setSubmitting(true);
        setFormError("");
        try {
            if (isEdit) {
                // C11: PUT /api/customers/:id with the partial update payload.
                const updated = await customersApi.updateCustomer(
                    customerId,
                    buildUpdateCustomerPayload(form),
                );
                // The picture is a separate endpoint and the PUT body must not
                // carry it; only call it for a newly picked image (a data URL).
                // Removing a picture has no API — it can only be replaced.
                if (
                    form.profilePicture &&
                    form.profilePicture !== originalPictureRef.current &&
                    form.profilePicture.startsWith("data:")
                ) {
                    await customersApi.updateCustomerProfilePicture(customerId, form.profilePicture);
                }
                navigate(`/customers/${customerId}`, {
                    state: {
                        notice: `${updated?.displayName || "Customer"} updated.`,
                        noticeTone: "success",
                    },
                });
            } else {
                const created = await customersApi.createCustomer(buildCreateCustomerPayload(form));
                if (returnTo && created?.id) {
                    // Back to the caller (New trip) with the new customer
                    // preselected; replace so Back does not revisit the form.
                    const separator = returnTo.includes("?") ? "&" : "?";
                    navigate(`${returnTo}${separator}customerId=${created.id}`, { replace: true });
                } else {
                    const name = created?.displayName || "Customer";
                    const code = created?.customerCode ? ` Customer ID ${created.customerCode} assigned.` : "";
                    const loginEmail = form.loginEmail.trim();
                    const credentials = loginEmail ? ` Login details will be emailed to ${loginEmail}.` : "";
                    navigate("/customers", {
                        state: {
                            notice: `${name} created and active.${code}${credentials}`,
                            noticeTone: "success",
                        },
                    });
                }
            }
        } catch (error) {
            // Backend validation errors carry fields like "body.company.businessName".
            const apiErrors = Array.isArray(error?.errors) ? error.errors : [];
            if (apiErrors.length) {
                const mapped = {};
                for (const item of apiErrors) {
                    const path = String(item.field ?? "").replace(/^body\./, "");
                    if (path) mapped[path] = item.message;
                }
                setErrors((current) => ({ ...current, ...mapped }));
                if (Object.keys(mapped).length) {
                    setActiveTab(tabForErrorPath(Object.keys(mapped)[0]));
                }
            }
            setFormError(
                error?.message ||
                (isEdit ? "Unable to update this customer." : "Unable to create this customer."),
            );
            formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        } finally {
            setSubmitting(false);
        }
    };

    const selectedStateZone = options.states.find(
        (state) => state.value === form.address.state,
    )?.zone;

    const textField = (section) => (field, label, props = {}) => (
        <TextField
            id={`add-${section}-${field}`}
            label={label}
            value={form[section][field]}
            onChange={(event) => update(section, field, event.target.value)}
            error={errors[`${section}.${field}`]}
            {...props}
        />
    );
    const companyField = textField("company");
    const personalField = textField("personal");
    const addressField = textField("address");
    const phoneField = textField("phone");
    const billingField = textField("billing");

    const billingSelect = (field, label, list) => (
        <SelectField
            id={`add-billing-${field}`}
            label={label}
            value={form.billing[field]}
            onChange={(event) => update("billing", field, event.target.value)}
            options={list}
            error={errors[`billing.${field}`]}
        />
    );

    if (isEdit && loadingCustomer) {
        return (
            <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
                <p className="m-0 text-[13px] text-ink-muted">
                    Loading customer...
                </p>
            </div>
        );
    }

    if (isEdit && loadError) {
        return (
            <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
                <h1 className="m-0 text-[22px] font-bold text-ink">
                    Customer not found
                </h1>
                <p className="m-0 mt-1.5 text-[13px] text-ink-muted">
                    {loadError}
                </p>
                <Button to="/customers" className="mt-4">
                    Back to customers
                </Button>
            </div>
        );
    }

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
                    {isEdit && customerCode ? (
                        <>
                            <Link
                                to={`/customers/${customerId}`}
                                className="text-ink-muted no-underline transition-colors hover:text-primary"
                            >
                                {customerCode}
                            </Link>
                            <span className="font-normal text-ink-muted/70">/</span>
                            <span className="text-ink-muted">Edit customer</span>
                        </>
                    ) : (
                        <span className="text-ink-muted">
                            {isEdit ? "Edit customer" : "Add customer"}
                        </span>
                    )}
                </nav>

                <div className="min-w-0">
                    <h1 className="m-0 text-[24px] leading-8 font-bold tracking-[-0.02em] text-ink sm:text-[28px] sm:leading-9">
                        {isEdit ? "Edit customer" : "Add customer"}
                    </h1>
                    <p className="m-0 mt-1 max-w-3xl text-[12.5px] leading-5 text-ink-muted">
                        {isEdit
                            ? "Update the customer's details. Changes save straight away — no approval step."
                            : "Customers added by admin are active straight away — they get a Customer ID and login details by email immediately, no approval step."}
                    </p>
                </div>
            </div>

            <form ref={formRef} onSubmit={handleSubmit} noValidate>
                {formError && (
                    <Alert type="error" className="mb-4">
                        {formError}
                    </Alert>
                )}

                {/* Customer type */}
                <div className="mb-4 grid gap-3 sm:grid-cols-2" role="group" aria-label="Customer type">
                    {CUSTOMER_TYPES.map(({ value, label, description, Icon }) => {
                        const selected = form.customerType === value;
                        return (
                            <button
                                key={value}
                                type="button"
                                aria-pressed={selected}
                                disabled={isEdit}
                                onClick={() => handleCustomerType(value)}
                                className={`flex items-center gap-3 rounded-xl border px-4 py-3.5 text-left transition-colors focus:ring-2 focus:ring-primary/25 focus:outline-none ${selected
                                    ? "border-primary bg-primary-soft"
                                    : "border-line-soft bg-surface hover:border-primary-border"
                                    } ${isEdit ? "cursor-not-allowed opacity-60" : ""}`}
                            >
                                <span
                                    className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${selected ? "bg-primary text-white" : "bg-surface-muted text-ink-muted"
                                        }`}
                                >
                                    <Icon className="h-5 w-5" strokeWidth={2} />
                                </span>
                                <span className="min-w-0">
                                    <span className="block text-[14px] font-bold text-ink">{label}</span>
                                    <span className="block text-[12px] leading-4 text-ink-muted">{description}</span>
                                </span>
                            </button>
                        );
                    })}
                </div>
                {isEdit && (
                    <p className="m-0 mb-4 text-[12px] leading-4 text-ink-muted">
                        Customer type cannot be changed after a customer is created.
                    </p>
                )}

                {/* Section tabs — one section at a time */}
                <div
                    className="mb-4 flex gap-2 overflow-x-auto border-b border-line-soft"
                    role="tablist"
                    aria-label="Customer sections"
                >
                    {tabs.map((tab) => {
                        const isActive = tab.id === activeTab;
                        const hasError = (errorCountsByTab[tab.id] ?? 0) > 0;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                role="tab"
                                aria-selected={isActive}
                                onClick={() => setActiveTab(tab.id)}
                                className={cn(
                                    "relative inline-flex shrink-0 items-center gap-2 px-3 pt-2 pb-2.5 text-[15px] font-semibold transition-colors",
                                    "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25",
                                    isActive ? "text-primary" : "text-ink-muted hover:text-ink",
                                )}
                            >
                                {tab.label}
                                {hasError && (
                                    <span
                                        className="h-1.5 w-1.5 shrink-0 rounded-full bg-danger"
                                        title="Has errors"
                                        aria-label="Has errors"
                                    />
                                )}
                                {isActive && (
                                    <span
                                        className="absolute right-0 bottom-[-1px] left-0 h-0.5 rounded-full bg-primary"
                                        aria-hidden="true"
                                    />
                                )}
                            </button>
                        );
                    })}
                </div>

                {activeTab === "profile" && (
                    isCompany ? (
                        <CustomerSectionCard
                            title="Company profile"
                            description="Registered business details"
                        >
                            <div className="flex flex-col gap-4">
                                <div className="flex flex-wrap items-center gap-4">
                                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line-soft bg-surface">
                                        {form.profilePicture ? (
                                            <img
                                                src={resolveAssetUrl(form.profilePicture)}
                                                alt="Customer profile picture preview"
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <Building2 className="h-6 w-6 text-ink-muted" strokeWidth={1.8} />
                                        )}
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <Button
                                            type="button"
                                            variant="secondary"
                                            size="sm"
                                            onClick={() => pictureInputRef.current?.click()}
                                        >
                                            <Upload className="h-3.5 w-3.5" strokeWidth={2.2} />
                                            {form.profilePicture ? "Replace picture" : "Upload picture"}
                                        </Button>
                                        {/* No remove in edit mode: the API can only replace a picture, not delete it. */}
                                        {form.profilePicture && !isEdit && (
                                            <Button
                                                type="button"
                                                variant="secondary"
                                                size="sm"
                                                onClick={() => updateTop("profilePicture", "")}
                                            >
                                                <X className="h-3.5 w-3.5" strokeWidth={2.2} />
                                                Remove
                                            </Button>
                                        )}
                                        <input
                                            ref={pictureInputRef}
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp"
                                            className="hidden"
                                            aria-label="Upload profile picture"
                                            onChange={handlePicture}
                                        />
                                    </div>
                                    <p className="m-0 w-full text-[12px] leading-4 text-ink-muted">
                                        Optional. JPG, PNG or WEBP, up to 2 MB.
                                    </p>
                                </div>

                                <div className={FIELD_GRID}>
                                    {companyField("businessName", "Business name", {
                                        placeholder: "e.g. CHUAN SIN SDN BHD",
                                        autoComplete: "organization",
                                        autoFocus: true,
                                    })}
                                    {companyField("branchName", "Branch name (optional)", {
                                        placeholder: "e.g. IPOH 2",
                                    })}
                                    {companyField("natureOfBusiness", "Nature of business (optional)", {
                                        placeholder: "e.g. BOTTLED WATER SUPPLIER",
                                    })}
                                    {companyField("companyRegistration", "Company registration no", {
                                        placeholder: "e.g. 197701001996",
                                    })}
                                    {companyField("website", "Website (optional)", {
                                        type: "url",
                                        placeholder: "https://www.example.com",
                                    })}
                                </div>
                            </div>
                        </CustomerSectionCard>
                    ) : (
                        <CustomerSectionCard
                            title="Personal details"
                            description="The individual customer, not a company"
                        >
                            <div className={FIELD_GRID}>
                                {personalField("fullName", "Full name", {
                                    placeholder: "e.g. Aisyah binti Rahman",
                                    autoComplete: "name",
                                    autoFocus: true,
                                })}
                                {personalField("icPassportNo", "IC / passport no", {
                                    placeholder: "e.g. 900514-08-5522",
                                    hint: "Used as the e-Invoice ID.",
                                })}
                                {personalField("mobileNo", "Mobile no", {
                                    type: "tel",
                                    placeholder: "e.g. 0123456789",
                                    autoComplete: "tel",
                                })}
                                {personalField("alternatePhone", "Alternate phone (optional)", {
                                    type: "tel",
                                    placeholder: "Optional",
                                })}
                            </div>
                        </CustomerSectionCard>
                    )
                )}

                {activeTab === "address" && (
                    <CustomerSectionCard title="Address & phone" description="Registered address">
                        <div className="flex flex-col gap-3">
                            <div className={FIELD_GRID}>
                                {addressField("addressLine1", "Address line 1", {
                                    placeholder: "e.g. LOT 898, JALAN RESERVOIR",
                                    autoComplete: "street-address",
                                })}
                                {addressField("addressLine2", "Address line 2 (optional)", {
                                    placeholder: "Optional",
                                })}
                            </div>
                            <div className={FIELD_GRID}>
                                <SelectField
                                    id="add-address-country"
                                    label="Country"
                                    value={form.address.country}
                                    onChange={(event) => update("address", "country", event.target.value)}
                                    options={options.countries}
                                    error={errors["address.country"]}
                                />
                                <SelectField
                                    id="add-address-state"
                                    label="State"
                                    value={form.address.state}
                                    onChange={(event) => update("address", "state", event.target.value)}
                                    options={[
                                        { value: "", label: "Select a state" },
                                        ...options.states,
                                    ]}
                                    error={errors["address.state"]}
                                    hint={
                                        selectedStateZone
                                            ? `Zone ${selectedStateZone} is set automatically from the state.`
                                            : undefined
                                    }
                                />
                                {addressField("city", "City", {
                                    placeholder: "e.g. IPOH",
                                    autoComplete: "address-level2",
                                })}
                                {addressField("postalCode", "Postal code", {
                                    placeholder: "e.g. 30010",
                                    autoComplete: "postal-code",
                                })}
                            </div>

                            {isCompany && (
                                <div className={FIELD_GRID}>
                                    {phoneField("primaryPhone", "Primary phone", {
                                        type: "tel",
                                        placeholder: "e.g. 6058012663",
                                        autoComplete: "tel",
                                    })}
                                    {phoneField("secondaryPhone", "Secondary phone (optional)", {
                                        type: "tel",
                                        placeholder: "Optional",
                                    })}
                                    {phoneField("fax", "Fax (optional)", {
                                        type: "tel",
                                        placeholder: "Optional",
                                    })}
                                </div>
                            )}
                        </div>
                    </CustomerSectionCard>
                )}

                {isCompany && activeTab === "billing" && (
                    <CustomerSectionCard
                        title="Billing & tax"
                        description="Invoice and tax details for this customer"
                    >
                        <div className="flex flex-col gap-4">
                            <div className={FIELD_GRID}>
                                {billingSelect("currency", "Currency", options.currencies)}
                                {billingSelect("creditTermsDays", "Credit terms", options.creditTermsDays)}
                                {billingSelect("invoiceFrequency", "Invoice frequency", options.invoiceFrequencies)}
                                {billingSelect("billingCycle", "Billing cycle", options.billingCycles)}
                                {billingField("tinNumber", "TIN number", {
                                    placeholder: "e.g. C884925000",
                                    hint: "Required for e-invoicing.",
                                })}
                                {billingSelect("einvoiceIdType", "e-Invoice ID type", options.einvoiceIdTypes)}
                                {billingField("einvoiceIdValue", "e-Invoice ID value", {
                                    placeholder: "e.g. C884925000",
                                })}
                                {billingField("sstNumber", "SST number (optional)", {
                                    placeholder: "Optional",
                                })}
                                {billingField("tonnage", "Tonnage / month (optional)", {
                                    type: "number",
                                    min: "0",
                                    step: "any",
                                    placeholder: "e.g. 400",
                                })}
                            </div>
                            <ToggleRow
                                id="add-billing-service-tax"
                                label="Service tax B2B exempted"
                                checked={form.billing.serviceTaxB2bExempted}
                                onChange={(value) => update("billing", "serviceTaxB2bExempted", value)}
                            />
                        </div>
                    </CustomerSectionCard>
                )}

                {isCompany &&
                    CONTACT_GROUPS.map((group) =>
                        activeTab === group.key ? (
                            <ContactSection
                                key={group.key}
                                title={group.title}
                                description={group.description}
                                groupKey={group.key}
                                group={form.contacts[group.key]}
                                errors={errors}
                                onChange={(priority, field, value) =>
                                    updateContact(group.key, priority, field, value)
                                }
                                onToggleSecondary={(value) => toggleSecondary(group.key, value)}
                            />
                        ) : null,
                    )}

                {/* Login details (create only) — emailed to the customer. */}
                {!isEdit && activeTab === "login" && (
                    <CustomerSectionCard
                        title="Customer login"
                        description="Sign-in details for the customer app"
                    >
                        <div className="flex flex-col gap-4">
                            <div className={FIELD_GRID}>
                                <TextField
                                    id="add-login-email"
                                    label="Email"
                                    type="email"
                                    placeholder="e.g. customer@example.com"
                                    autoComplete="email"
                                    value={form.loginEmail}
                                    onChange={(event) => updateTop("loginEmail", event.target.value)}
                                    error={errors.loginEmail ?? errors.email}
                                />
                            </div>
                            <div className="flex flex-col gap-3 rounded-lg border border-line-soft bg-surface-subtle p-3.5">
                                <div className={FIELD_GRID}>
                                    <PasswordField
                                        id="add-login-password"
                                        label="Temporary password"
                                        value={form.loginPassword}
                                        onChange={(event) => updateTop("loginPassword", event.target.value)}
                                        error={errors.loginPassword ?? errors.password}
                                        autoComplete="new-password"
                                        placeholder="Create a password"
                                    />
                                    <PasswordField
                                        id="add-login-password-confirm"
                                        label="Confirm password"
                                        value={form.loginPasswordConfirm}
                                        onChange={(event) => updateTop("loginPasswordConfirm", event.target.value)}
                                        error={errors.loginPasswordConfirm}
                                        autoComplete="new-password"
                                        placeholder="Repeat the password"
                                    />
                                </div>
                                <PasswordRequirements password={form.loginPassword} policy={policy} />
                                <p className="m-0 text-[13px] leading-4 text-ink-muted">
                                    These login details are emailed to the customer when
                                    the account is created. Make sure the email address
                                    is correct, and ask the customer to change the
                                    password after their first sign-in.
                                </p>
                            </div>
                        </div>
                    </CustomerSectionCard>
                )}

                {!isCompany && (
                    <Alert type="info">
                        Individuals are billed per trip (single invoice after each trip).
                        Billing and contact groups do not apply.
                    </Alert>
                )}

                <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
                    <Button
                        type="button"
                        variant="secondary"
                        onClick={() => goToTab(activeTabIndex - 1)}
                        disabled={activeTabIndex === 0}
                    >
                        Back
                    </Button>
                    {activeTabIndex < tabs.length - 1 && (
                        <Button type="button" onClick={handleContinue}>
                            Continue
                        </Button>
                    )}
                    <Button
                        variant="secondary"
                        to={isEdit ? `/customers/${customerId}` : (returnTo ?? "/customers")}
                    >
                        Cancel
                    </Button>
                    {/* Submit appears only on the final section. */}
                    {activeTabIndex === tabs.length - 1 && (
                        <Button type="submit" loading={submitting}>
                            {isEdit ? "Save changes" : "Create customer"}
                        </Button>
                    )}
                </div>
            </form>
        </div>
    );
}

export default AddCustomerPage;
