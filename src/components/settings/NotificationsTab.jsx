import { BellRing, Save } from "lucide-react";
import { useState } from "react";
import { Alert } from "../ui/Alert";
import { Button } from "../ui/Button";
import { Checkbox } from "../ui/Checkbox";
import { TextField } from "../ui/TextField";
import { ToggleSwitch } from "../ui/ToggleSwitch";
import {
    DIGEST_OPTIONS,
    NOTIFICATION_EVENTS,
    getSetting,
    normalizeNotificationPreferences,
} from "../../utils/settings";
import { SelectField } from "./SelectField";
import { SettingsCard } from "./SettingsCard";

function toForm(settings) {
    return normalizeNotificationPreferences(
        getSetting(settings, "notification.preferences", null),
    );
}

export function NotificationsTab({ settings, loading, onSave, canUpdate }) {
    const [form, setForm] = useState(() => toForm(settings));
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const update = (name, value) => {
        setForm((current) => ({ ...current, [name]: value }));
        setError("");
        setNotice("");
    };

    const setChannel = (eventKey, channel, value) => {
        setForm((current) => ({
            ...current,
            events: {
                ...current.events,
                [eventKey]: { ...current.events[eventKey], [channel]: value },
            },
        }));
        setError("");
        setNotice("");
    };

    const setAllChannels = (value) => {
        setForm((current) => ({
            ...current,
            events: Object.fromEntries(
                Object.keys(current.events).map((key) => [
                    key,
                    { email: value, inApp: value },
                ]),
            ),
        }));
        setError("");
        setNotice("");
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (form.quietHoursEnabled && form.quietHoursStart === form.quietHoursEnd) {
            setError("Quiet hours need different start and end times.");
            return;
        }

        setSaving(true);
        setError("");
        setNotice("");
        try {
            await onSave({ "notification.preferences": form });
            setNotice("Notification preferences saved.");
        } catch (requestError) {
            setError(
                requestError.message || "Unable to save notification preferences.",
            );
        } finally {
            setSaving(false);
        }
    };

    const allOn = NOTIFICATION_EVENTS.every((event) => {
        const saved = form.events[event.key];
        return saved?.email && saved?.inApp;
    });

    return (
        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
            {(error || notice) && (
                <div>
                    {error ? (
                        <Alert type="error">{error}</Alert>
                    ) : (
                        <Alert type="success">{notice}</Alert>
                    )}
                </div>
            )}

            <SettingsCard
                title="Event notifications"
                description="Pick the events that should reach the team by email or inside the app."
                actions={
                    <>
                        <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setAllChannels(true)}
                            disabled={loading || !canUpdate || allOn}
                        >
                            Enable all
                        </Button>
                        <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setAllChannels(false)}
                            disabled={loading || !canUpdate}
                        >
                            Mute all
                        </Button>
                    </>
                }
                bodyClassName="p-0"
            >
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[620px] border-collapse text-left">
                        <thead>
                            <tr className="border-b border-line-soft bg-surface-subtle">
                                <th
                                    scope="col"
                                    className="px-5 py-2.5 text-[10px] font-bold tracking-[0.06em] text-ink-muted uppercase"
                                >
                                    Event
                                </th>
                                <th
                                    scope="col"
                                    className="w-[110px] px-4 py-2.5 text-center text-[10px] font-bold tracking-[0.06em] text-ink-muted uppercase"
                                >
                                    Email
                                </th>
                                <th
                                    scope="col"
                                    className="w-[110px] px-4 py-2.5 text-center text-[10px] font-bold tracking-[0.06em] text-ink-muted uppercase"
                                >
                                    In-app
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {NOTIFICATION_EVENTS.map((event) => {
                                const channels = form.events[event.key] ?? {
                                    email: false,
                                    inApp: false,
                                };
                                return (
                                    <tr
                                        key={event.key}
                                        className="border-b border-line-soft last:border-0"
                                    >
                                        <td className="px-5 py-3">
                                            <div className="flex items-start gap-2.5">
                                                <span
                                                    className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary"
                                                    aria-hidden="true"
                                                >
                                                    <BellRing className="h-3.5 w-3.5" strokeWidth={2} />
                                                </span>
                                                <div className="min-w-0">
                                                    <p className="m-0 text-[13px] font-semibold text-ink">
                                                        {event.label}
                                                    </p>
                                                    <p className="m-0 mt-0.5 text-[11.5px] leading-[17px] text-ink-muted">
                                                        {event.description}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <Checkbox
                                                id={`notify-${event.key}-email`}
                                                size="sm"
                                                label=""
                                                ariaLabel={`Email me for ${event.label}`}
                                                checked={Boolean(channels.email)}
                                                onChange={(changeEvent) =>
                                                    setChannel(
                                                        event.key,
                                                        "email",
                                                        changeEvent.target.checked,
                                                    )
                                                }
                                                disabled={loading || !canUpdate}
                                            />
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <Checkbox
                                                id={`notify-${event.key}-inapp`}
                                                size="sm"
                                                label=""
                                                ariaLabel={`Show an in-app alert for ${event.label}`}
                                                checked={Boolean(channels.inApp)}
                                                onChange={(changeEvent) =>
                                                    setChannel(
                                                        event.key,
                                                        "inApp",
                                                        changeEvent.target.checked,
                                                    )
                                                }
                                                disabled={loading || !canUpdate}
                                            />
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </SettingsCard>

            <SettingsCard
                title="Digest & quiet hours"
                description="Batch routine updates together and pause alerts outside working hours."
            >
                <div className="grid gap-4 sm:grid-cols-2">
                    <SelectField
                        id="notification-digest"
                        label="Email digest"
                        value={form.digest}
                        onChange={(event) => update("digest", event.target.value)}
                        options={DIGEST_OPTIONS}
                        disabled={loading || !canUpdate}
                        hint="Controls how often summary emails are sent."
                    />
                    <TextField
                        id="notification-recipients"
                        label="Digest recipients"
                        placeholder="ops@vmg.com, finance@vmg.com"
                        value={form.recipients}
                        onChange={(event) => update("recipients", event.target.value)}
                        hint="Comma-separated. Leave blank to use company email."
                        disabled={loading || !canUpdate}
                    />
                </div>

                <div className="mt-4 flex flex-col gap-3 border-t border-line-soft pt-4">
                    <div className="flex items-start justify-between gap-4 rounded-lg border border-line-soft bg-surface-subtle px-3.5 py-3">
                        <div className="min-w-0">
                            <p className="m-0 text-[13px] font-semibold text-ink">
                                Quiet hours
                            </p>
                            <p className="m-0 mt-0.5 text-[12px] leading-[18px] text-ink-muted">
                                Hold non-urgent emails and in-app alerts overnight.
                            </p>
                        </div>
                        <ToggleSwitch
                            id="notification-quiet-hours"
                            label="Quiet hours"
                            checked={form.quietHoursEnabled}
                            onChange={(value) => update("quietHoursEnabled", value)}
                            disabled={loading || !canUpdate}
                        />
                    </div>

                    {form.quietHoursEnabled && (
                        <div className="grid gap-3 sm:grid-cols-2">
                            <TextField
                                id="quiet-start"
                                label="Quiet hours start"
                                type="time"
                                value={form.quietHoursStart}
                                onChange={(event) =>
                                    update("quietHoursStart", event.target.value)
                                }
                                disabled={loading || !canUpdate}
                            />
                            <TextField
                                id="quiet-end"
                                label="Quiet hours end"
                                type="time"
                                value={form.quietHoursEnd}
                                onChange={(event) =>
                                    update("quietHoursEnd", event.target.value)
                                }
                                disabled={loading || !canUpdate}
                            />
                        </div>
                    )}
                </div>
            </SettingsCard>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line-soft bg-surface px-4 py-3">
                <p className="m-0 text-[11.5px] text-ink-muted">
                    Urgent dispatch and driver alerts are always delivered in-app.
                </p>
                <Button type="submit" loading={saving} disabled={loading || !canUpdate}>
                    <Save className="h-4 w-4" strokeWidth={2.2} />
                    Save notifications
                </Button>
            </div>
        </form>
    );
}
