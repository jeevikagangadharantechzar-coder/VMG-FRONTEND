import { Select } from "../../ui/Select";
import { TextField } from "../../ui/TextField";
import { ToggleSwitch } from "../../ui/ToggleSwitch";
import { Card } from "../../ui/Card";

const STATUS_OPTIONS = [
    { value: "ACTIVE", label: "Active" },
    { value: "INACTIVE", label: "Inactive" },
];

const CUSTOMER_TYPE_OPTIONS = [
    { value: "QUOTED", label: "QUOTED" },
    { value: "CONTRACT", label: "CONTRACT" },
];

function SelectField({ id, label, value, onChange, options }) {
    return (
        <div className="flex flex-col gap-1.5">
            <label
                htmlFor={id}
                className="text-[13px] leading-[18px] font-semibold text-ink-soft"
            >
                {label}
            </label>
            <Select
                id={id}
                label={label}
                value={value}
                onChange={(event) => onChange(event.target.value)}
                options={options}
                size="md"
            />
        </div>
    );
}

/** The fields the customer is not allowed to edit; completed by VMG on approval. */
export function VmgSettingsCard({ settings, onChange }) {
    const set = (key) => (value) => onChange(key, value);

    return (
        <Card className="overflow-hidden">
            <div className="border-b border-line-soft px-5 py-4">
                <h2 className="m-0 text-[17px] leading-6 font-semibold text-ink">
                    Set by VMG
                </h2>
                <p className="m-0 mt-0.5 text-[12.5px] leading-[18px] text-ink-muted">
                    Fields the customer cannot edit
                </p>
            </div>

            <div className="px-5 py-5">
                <div className="flex flex-col gap-4">
                    <TextField
                        id="vmg-customer-id"
                        label="Customer ID"
                        value={settings.customerId}
                        readOnly
                        hint="Auto-generated on approval"
                    />

                    <SelectField
                        id="vmg-status"
                        label="Status"
                        value={settings.status}
                        onChange={set("status")}
                        options={STATUS_OPTIONS}
                    />

                    <SelectField
                        id="vmg-customer-type"
                        label="Customer type"
                        value={settings.customerType}
                        onChange={set("customerType")}
                        options={CUSTOMER_TYPE_OPTIONS}
                    />

                    <div className="grid grid-cols-2 gap-3">
                        <TextField
                            id="vmg-sales-commission"
                            label="Sales commission (%)"
                            type="number"
                            min="0"
                            step="0.1"
                            value={settings.salesCommission}
                            onChange={(event) =>
                                set("salesCommission")(event.target.value)
                            }
                        />
                        <TextField
                            id="vmg-fixed-commission"
                            label="Fixed commission fee (RM)"
                            type="number"
                            min="0"
                            step="0.01"
                            value={settings.fixedCommissionFee}
                            onChange={(event) =>
                                set("fixedCommissionFee")(event.target.value)
                            }
                        />
                    </div>

                    <TextField
                        id="vmg-invoice-prefix"
                        label="Invoice prefix"
                        value={settings.invoicePrefix}
                        onChange={(event) =>
                            set("invoicePrefix")(event.target.value)
                        }
                    />
                </div>

                <div className="mt-5 flex items-center justify-between gap-4">
                    <span className="text-[14px] font-medium text-ink">
                        Customer is also vendor
                    </span>
                    <ToggleSwitch
                        id="vmg-is-vendor"
                        label="Customer is also vendor"
                        checked={settings.isVendor}
                        onChange={set("isVendor")}
                        tone="success"
                    />
                </div>
            </div>
        </Card>
    );
}
