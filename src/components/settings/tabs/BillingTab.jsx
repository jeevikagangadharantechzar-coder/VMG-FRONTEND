import { Save } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Alert } from "../../ui/Alert";
import { Button } from "../../ui/Button";
import { TextField } from "../../ui/TextField";
import {
    CURRENCY_OPTIONS,
    TIMEZONE_OPTIONS,
    getSetting,
    toNumber,
} from "../../../utils/settings";
import { SelectField } from "../shared/SelectField";
import { SettingsCard } from "../cards/SettingsCard";

function toForm(settings) {
    return {
        companyName: String(getSetting(settings, "general.company_name", "")),
        companyEmail: String(getSetting(settings, "general.company_email", "")),
        companyPhone: String(getSetting(settings, "general.company_phone", "")),
        currency: String(getSetting(settings, "general.currency", "MYR")),
        timezone: String(
            getSetting(settings, "general.timezone", "Asia/Kuala_Lumpur"),
        ),
        invoicePrefix: String(getSetting(settings, "billing.invoice_prefix", "INV")),
        creditTermsDays: String(
            getSetting(settings, "billing.default_credit_terms_days", 30),
        ),
        serviceTax: String(getSetting(settings, "billing.service_tax_percent", 6)),
        bankDetails: String(getSetting(settings, "billing.bank_details", "")),
    };
}

// Company profile and billing defaults (grouped as `general.*` / `billing.*`)
export function BillingTab({ settings, loading, onSave, canUpdate }) {
    const [form, setForm] = useState(() => toForm(settings));
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const update = (name, value) => {
        setForm((current) => ({ ...current, [name]: value }));
        setError("");
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!form.companyName.trim()) {
            setError("Company name is required on invoices and trip documents.");
            return;
        }
        if (
            form.companyEmail.trim() &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.companyEmail.trim())
        ) {
            setError("Enter a valid company email address.");
            return;
        }
        if (!/^[A-Za-z0-9-]{2,10}$/.test(form.invoicePrefix.trim())) {
            setError("Invoice prefix must be 2 to 10 letters, numbers or dashes.");
            return;
        }
        const creditTerms = toNumber(form.creditTermsDays, -1);
        if (creditTerms < 0 || creditTerms > 180) {
            setError("Credit terms must be between 0 and 180 days.");
            return;
        }

        const serviceTax = toNumber(form.serviceTax, -1);
        if (serviceTax < 0 || serviceTax > 100) {
            setError("Service tax must be between 0 and 100 %.");
            return;
        }

        setSaving(true);
        setError("");
        try {
            await onSave({
                "general.company_name": form.companyName.trim(),
                "general.company_email": form.companyEmail.trim(),
                "general.company_phone": form.companyPhone.trim(),
                "general.currency": form.currency,
                "general.timezone": form.timezone,
                "billing.invoice_prefix": form.invoicePrefix.trim().toUpperCase(),
                "billing.default_credit_terms_days": creditTerms,
                "billing.service_tax_percent": serviceTax,
                "billing.bank_details": form.bankDetails.trim(),
            });
            toast.success("Billing settings saved.");
        } catch (requestError) {
            setError(requestError.message || "Unable to save the billing settings.");
        } finally {
            setSaving(false);
        }
    };

    const previewNumber = `${form.invoicePrefix.trim().toUpperCase() || "INV"}-${new Date().getFullYear()}-0001`;

    return (
        <form id="settings-form" className="flex flex-col gap-4" onSubmit={handleSubmit}>
            {error && (
                <div>
                    <Alert type="error">{error}</Alert>
                </div>
            )}

            <div className="grid gap-4 xl:grid-cols-2">
                <SettingsCard
                    title="Company details"
                    description="Shown on invoices, POD documents and customer emails."
                >
                    <div className="grid gap-4">
                        <TextField
                            id="company-name"
                            label="Company name"
                            placeholder="VMG Transport"
                            value={form.companyName}
                            onChange={(event) => update("companyName", event.target.value)}
                            disabled={loading || !canUpdate}
                        />
                        <div className="grid gap-3 sm:grid-cols-2">
                            <TextField
                                id="company-email"
                                label="Company email"
                                type="email"
                                placeholder="ops@vmg.com"
                                value={form.companyEmail}
                                onChange={(event) => update("companyEmail", event.target.value)}
                                disabled={loading || !canUpdate}
                            />
                            <TextField
                                id="company-phone"
                                label="Company phone"
                                type="tel"
                                placeholder="+60 3-1234 5678"
                                value={form.companyPhone}
                                onChange={(event) => update("companyPhone", event.target.value)}
                                disabled={loading || !canUpdate}
                            />
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                            <SelectField
                                id="company-currency"
                                label="Default currency"
                                value={form.currency}
                                onChange={(event) => update("currency", event.target.value)}
                                options={CURRENCY_OPTIONS}
                                disabled={loading || !canUpdate}
                            />
                            <SelectField
                                id="company-timezone"
                                label="Timezone"
                                value={form.timezone}
                                onChange={(event) => update("timezone", event.target.value)}
                                options={TIMEZONE_OPTIONS}
                                disabled={loading || !canUpdate}
                            />
                        </div>
                    </div>
                </SettingsCard>

                <SettingsCard
                    title="Billing defaults"
                    description="Invoice numbering and the payment window offered to customers."
                >
                    <div className="grid gap-4">
                        <TextField
                            id="billing-invoice-prefix"
                            label="Invoice prefix"
                            placeholder="INV"
                            value={form.invoicePrefix}
                            onChange={(event) => update("invoicePrefix", event.target.value)}
                            hint="Appears at the start of every invoice number."
                            disabled={loading || !canUpdate}
                        />

                        <TextField
                            id="billing-credit-terms"
                            label="Default credit terms"
                            type="number"
                            min="0"
                            max="180"
                            value={form.creditTermsDays}
                            onChange={(event) => update("creditTermsDays", event.target.value)}
                            hint="Invoices use each customer's own credit terms (set on the customer)."
                            disabled={loading || !canUpdate}
                        />

                        <TextField
                            id="billing-service-tax"
                            label="Service tax (SST) %"
                            type="number"
                            min="0"
                            max="100"
                            step="0.01"
                            value={form.serviceTax}
                            onChange={(event) => update("serviceTax", event.target.value)}
                            hint="Added to every invoice. Customers marked as service tax exempted pay 0."
                            disabled={loading || !canUpdate}
                        />

                        <div className="flex flex-col gap-1.5">
                            <label htmlFor="billing-bank-details" className="text-[13px] leading-[18px] font-semibold text-ink-soft">
                                Bank details on invoices
                            </label>
                            <textarea
                                id="billing-bank-details"
                                rows={3}
                                maxLength={500}
                                value={form.bankDetails}
                                onChange={(event) => update("bankDetails", event.target.value)}
                                placeholder={"Maybank · VMG Transport Sdn Bhd\nAccount 5123 4567 8901"}
                                disabled={loading || !canUpdate}
                                className="w-full resize-none rounded-control border border-line bg-surface px-3 py-2.5 text-[14px] leading-5 text-ink placeholder:text-ink-muted/60 focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none disabled:cursor-not-allowed disabled:bg-surface-muted"
                            />
                            <p className="m-0 text-[12px] leading-4 text-ink-muted">Printed on invoices and in invoice emails.</p>
                        </div>

                        <div className="rounded-lg border border-line-soft bg-surface-subtle px-3.5 py-3">
                            <p className="m-0 text-[10.5px] font-bold tracking-[0.06em] text-ink-muted uppercase">
                                Next invoice number
                            </p>
                            <p className="m-0 mt-1 text-[15px] font-bold tracking-[-0.01em] text-primary">
                                {previewNumber}
                            </p>
                            <p className="m-0 mt-1 text-[13px] leading-4 text-ink-muted">
                                Format: prefix, year, then a running number. A customer's own invoice prefix is used instead when set.
                            </p>
                        </div>
                    </div>
                </SettingsCard>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line-soft bg-surface px-4 py-3">
                <p className="m-0 text-[13px] text-ink-muted">
                    Company details feed invoices, emails and printed trip documents.
                </p>
                <Button type="submit" loading={saving} disabled={loading || !canUpdate}>
                    <Save className="h-4 w-4" strokeWidth={2.2} />
                    Save billing settings
                </Button>
            </div>
        </form>
    );
}
