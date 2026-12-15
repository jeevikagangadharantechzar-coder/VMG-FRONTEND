import { Card } from "../../ui/Card";
import { TextField } from "../../ui/TextField";
import { ToggleSwitch } from "../../ui/ToggleSwitch";

const MAIL_OPTIONS = [
    { key: "podMailDetails", label: "POD mail details" },
    { key: "sendPodAsLink", label: "Send POD as link" },
    { key: "sendInvoiceAsLink", label: "Send invoice as link" },
    {
        key: "sendCustomBondInPlanMail",
        label: "Send custom bond details in plan mail",
    },
];

/** POD turnaround times and mail preferences set by VMG for the customer. */
export function PodSettingsCard({ settings, onChange }) {
    return (
        <Card className="overflow-hidden">
            <div className="border-b border-line-soft px-5 py-4">
                <h2 className="m-0 text-[17px] leading-6 font-semibold text-ink">
                    POD &amp; mail settings
                </h2>
                <p className="m-0 mt-0.5 text-[12.5px] leading-[18px] text-ink-muted">
                    Set by VMG for this customer
                </p>
            </div>

            <div className="px-5 py-5">
                <div className="grid grid-cols-2 gap-3">
                    <TextField
                        id="vmg-pod-local"
                        label="POD local (hrs)"
                        type="number"
                        min="0"
                        value={settings.podLocalHours}
                        onChange={(event) =>
                            onChange("podLocalHours", event.target.value)
                        }
                    />
                    <TextField
                        id="vmg-pod-outstation"
                        label="POD outstation (hrs)"
                        type="number"
                        min="0"
                        value={settings.podOutstationHours}
                        onChange={(event) =>
                            onChange("podOutstationHours", event.target.value)
                        }
                    />
                </div>

                <div className="mt-5 flex flex-col gap-4">
                    {MAIL_OPTIONS.map((option) => (
                        <div
                            key={option.key}
                            className="flex items-center justify-between gap-4"
                        >
                            <label
                                htmlFor={`vmg-${option.key}`}
                                className="cursor-pointer text-[14px] leading-5 text-ink"
                            >
                                {option.label}
                            </label>
                            <ToggleSwitch
                                id={`vmg-${option.key}`}
                                label={option.label}
                                checked={settings[option.key]}
                                onChange={(value) => onChange(option.key, value)}
                                tone="success"
                            />
                        </div>
                    ))}
                </div>
            </div>
        </Card>
    );
}
