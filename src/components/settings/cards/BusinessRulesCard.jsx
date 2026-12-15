import { ToggleSwitch } from "../../ui/ToggleSwitch";
import { SettingsCard } from "./SettingsCard";

function RuleToggle({ id, label, checked, onChange, disabled }) {
    return (
        <div className="flex items-center justify-between gap-3 py-2">
            <span className="m-0 text-[13px] leading-5 text-ink-soft">{label}</span>
            <ToggleSwitch
                id={id}
                label={label}
                checked={checked}
                onChange={onChange}
                disabled={disabled}
            />
        </div>
    );
}

/** Business rules shown beside the users table. */
export function BusinessRulesCard({
    form,
    onChange,
    loading,
    canUpdate,
    error,
}) {
    const disabled = loading || !canUpdate;

    return (
        <SettingsCard
            title="Business rules"
            description="Applied across orders, POD, billing and salary."
        >
            <div className="flex flex-col gap-3">
                {error && <p className="m-0 text-[13px] text-danger">{error}</p>}

                <div className="grid grid-cols-2 gap-3">
                    <label className="flex min-w-0 flex-col gap-1.5">
                        <span className="text-[13px] leading-[18px] font-semibold text-ink-soft">
                            Driver reject window (hrs)
                        </span>
                        <input
                            type="number"
                            min="0"
                            max="72"
                            value={form.driverRejectWindowHours}
                            onChange={(event) =>
                                onChange("driverRejectWindowHours", event.target.value)
                            }
                            disabled={disabled}
                            className="h-10 w-full rounded-control border border-line bg-surface px-3 text-[13px] text-ink focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none disabled:cursor-not-allowed disabled:bg-surface-muted"
                        />
                    </label>

                    <label className="flex min-w-0 flex-col gap-1.5">
                        <span className="text-[13px] leading-[18px] font-semibold text-ink-soft">
                            POD reminder every (hrs)
                        </span>
                        <input
                            type="number"
                            min="1"
                            max="720"
                            value={form.podReminderHours}
                            onChange={(event) =>
                                onChange("podReminderHours", event.target.value)
                            }
                            disabled={disabled}
                            className="h-10 w-full rounded-control border border-line bg-surface px-3 text-[13px] text-ink focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none disabled:cursor-not-allowed disabled:bg-surface-muted"
                        />
                    </label>
                </div>

                <div className="divide-y divide-line-soft">
                    <RuleToggle
                        id="rule-reject-reason"
                        label="Require reason when a driver rejects"
                        checked={form.requireRejectReason}
                        onChange={(value) => onChange("requireRejectReason", value)}
                        disabled={disabled}
                    />
                    <RuleToggle
                        id="rule-pause-pending"
                        label="Pause new trips while POD is pending (admin can approve)"
                        checked={form.pauseWhilePending}
                        onChange={(value) => onChange("pauseWhilePending", value)}
                        disabled={disabled}
                    />
                    <RuleToggle
                        id="rule-timestamped-photo"
                        label="Timestamped photo at pickup and drop"
                        checked={form.timestampedPhotos}
                        onChange={(value) => onChange("timestampedPhotos", value)}
                        disabled={disabled}
                    />
                    <RuleToggle
                        id="rule-pod-pdf"
                        label="Save POD as PDF with clarity tool"
                        checked={form.podPdfClarity}
                        onChange={(value) => onChange("podPdfClarity", value)}
                        disabled={disabled}
                    />
                    <RuleToggle
                        id="rule-bill-completed"
                        label="Bill only Completed trips"
                        checked={form.billOnlyCompleted}
                        onChange={(value) => onChange("billOnlyCompleted", value)}
                        disabled={disabled}
                    />
                </div>
            </div>
        </SettingsCard>
    );
}
