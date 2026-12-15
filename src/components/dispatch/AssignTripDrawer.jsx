import { ArrowRight, Info, Send, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { cn } from "../../utils/cn";
import { Button } from "../ui/Button";
import { TripTypeSelector } from "./TripTypeSelector";

const LABEL_CLASS =
    "m-0 mb-2 text-[10.5px] font-bold tracking-[0.08em] text-ink-muted uppercase";

const BADGE_CLASS = {
    success: "bg-success-soft text-success",
    primary: "bg-primary-soft text-primary",
    danger: "bg-danger-soft text-danger",
};

const BADGE_DOT_CLASS = {
    success: "bg-success",
    primary: "bg-primary",
    danger: "bg-danger",
};

function Radio({ checked, disabled }) {
    return (
        <span
            className={cn(
                "flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border transition-colors",
                checked
                    ? "border-primary bg-primary"
                    : disabled
                        ? "border-line-soft bg-surface-muted"
                        : "border-line bg-surface",
            )}
            aria-hidden="true"
        >
            {checked && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
        </span>
    );
}

function AvailabilityBadge({ badge }) {
    return (
        <span
            className={cn(
                "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[13px] leading-4 font-semibold whitespace-nowrap",
                BADGE_CLASS[badge.tone] ?? BADGE_CLASS.primary,
            )}
        >
            <span
                className={cn(
                    "h-1 w-1 rounded-full",
                    BADGE_DOT_CLASS[badge.tone] ?? BADGE_DOT_CLASS.primary,
                )}
                aria-hidden="true"
            />
            {badge.label}
        </span>
    );
}

/**
 * Right-hand assignment drawer. The planner confirms the trip type, picks an
 * available driver and truck, then sends the trip for confirmation.
 */
export function AssignTripDrawer({ trip, drivers, trucks, onClose, onSend, onConsole }) {
    const driverOptions = useMemo(() => {
        if (trip?.driver && !drivers.some((driver) => driver.name === trip.driver)) {
            return [
                ...drivers,
                {
                    name: trip.driver,
                    detail: "Currently assigned to this trip",
                    status: "available",
                    badge: { label: "Available", tone: "success" },
                },
            ];
        }
        return drivers;
    }, [drivers, trip]);

    const truckOptions = useMemo(() => {
        const base = ["WXY 4821", "WPK 1182"]
            .map((value) => trucks.find((truck) => truck.value === value))
            .filter(Boolean);

        if (trip?.truck && !base.some((truck) => truck.value === trip.truck)) {
            const current = trucks.find((truck) => truck.value === trip.truck);
            if (current) base.push(current);
        }

        if (!base.some((truck) => truck.available)) {
            const fallback = trucks.find(
                (truck) => truck.available && !base.some((item) => item.value === truck.value),
            );
            if (fallback) base.push(fallback);
        }

        return base;
    }, [trucks, trip]);

    const initialDriver =
        driverOptions.find(
            (driver) => driver.name === trip?.driver && driver.status === "available",
        )?.name ?? driverOptions.find((driver) => driver.status === "available")?.name ?? "";

    const initialTruck =
        truckOptions.find(
            (truck) => truck.value === trip?.truck && truck.available,
        )?.value ?? truckOptions.find((truck) => truck.available)?.value ?? "";

    const [tripType, setTripType] = useState("one-way");
    const [driver, setDriver] = useState(initialDriver);
    const [truck, setTruck] = useState(initialTruck);

    useEffect(() => {
        const handleKeyDown = (event) => {
            if (event.key === "Escape") onClose();
        };

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [onClose]);

    const selectedTruck = truckOptions.find((item) => item.value === truck);
    const firstName = driver.split(" ")[0];
    const isConsole = tripType === "console";
    const canSend = Boolean(driver && truck);

    const handleAction = () => {
        if (!canSend) return;

        if (isConsole) {
            onConsole?.({
                trip,
                driver,
                truck,
                truckSize: selectedTruck?.size,
            });
            return;
        }

        onSend?.({
            driver,
            truck,
            truckSize: selectedTruck?.size,
            tripType,
        });
    };

    return (
        <div className="fixed inset-0 z-[60]">
            <button
                type="button"
                aria-label="Close assignment"
                onClick={onClose}
                className="absolute inset-0 cursor-default bg-ink/40 backdrop-blur-[1px]"
            />

            <aside
                role="dialog"
                aria-modal="true"
                aria-labelledby="assign-drawer-title"
                className="absolute top-0 right-0 flex h-full w-full max-w-[580px] flex-col border-l border-line-soft bg-surface shadow-2xl animate-[drawer-in_0.22s_ease-out]"
            >
                <header className="flex items-start justify-between gap-4 border-b border-line-soft px-6 py-4">
                    <div className="min-w-0">
                        <h2
                            id="assign-drawer-title"
                            className="m-0 text-[20px] font-bold text-ink"
                        >
                            Assign driver &amp; truck
                        </h2>
                        <p className="m-0 mt-1 text-[13px] leading-4 text-ink-muted">
                            {trip?.orderId} · {trip?.pickup} · {trip?.cargo} ·{" "}
                            {trip?.from} → {trip?.to}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-control text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                        aria-label="Close assignment"
                    >
                        <X className="h-4 w-4" strokeWidth={2} />
                    </button>
                </header>

                <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
                    <section>
                        <p className={LABEL_CLASS}>
                            Trip type <span aria-hidden="true">·</span> Set by planner
                        </p>
                        <TripTypeSelector value={tripType} onChange={setTripType} />
                        <p className="m-0 mt-2 text-[12px] leading-4 text-ink-muted">
                            Customers do not choose a trip type. Set it here from route,
                            booking needs and vehicle availability.
                        </p>
                    </section>

                    <section>
                        <p className={LABEL_CLASS}>Driver</p>
                        <div
                            className="flex flex-col gap-2"
                            role="radiogroup"
                            aria-label="Driver"
                        >
                            {driverOptions.map((option) => {
                                const enabled = option.status === "available";
                                const checked = option.name === driver;

                                return (
                                    <button
                                        key={option.name}
                                        type="button"
                                        role="radio"
                                        aria-checked={checked}
                                        disabled={!enabled}
                                        onClick={() => setDriver(option.name)}
                                        className={cn(
                                            "flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors",
                                            "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25",
                                            checked
                                                ? "border-primary bg-primary-soft/50"
                                                : "border-line-soft bg-surface",
                                            enabled && !checked && "hover:border-primary-border",
                                            !enabled &&
                                            "cursor-not-allowed border-line-soft bg-surface-subtle",
                                        )}
                                    >
                                        <Radio checked={checked} disabled={!enabled} />

                                        <span className="min-w-0 flex-1">
                                            <span
                                                className={cn(
                                                    "block text-[15px] leading-4 font-semibold",
                                                    enabled ? "text-ink" : "text-ink-muted",
                                                )}
                                            >
                                                {option.name}
                                            </span>
                                            <span
                                                className={cn(
                                                    "mt-0.5 block text-[13px] leading-4",
                                                    option.status === "pod-pending"
                                                        ? "text-danger"
                                                        : "text-ink-muted",
                                                )}
                                            >
                                                {option.detail}
                                            </span>
                                        </span>

                                        <AvailabilityBadge badge={option.badge} />
                                    </button>
                                );
                            })}
                        </div>
                    </section>

                    <section>
                        <p className={LABEL_CLASS}>Truck</p>
                        <div
                            className="flex flex-col gap-2"
                            role="radiogroup"
                            aria-label="Truck"
                        >
                            {truckOptions.map((option) => {
                                const checked = option.value === truck;
                                const enabled = option.available;

                                return (
                                    <button
                                        key={option.value}
                                        type="button"
                                        role="radio"
                                        aria-checked={checked}
                                        disabled={!enabled}
                                        onClick={() => setTruck(option.value)}
                                        className={cn(
                                            "flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors",
                                            "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25",
                                            checked
                                                ? "border-primary bg-primary-soft/50"
                                                : "border-line-soft bg-surface",
                                            enabled && !checked && "hover:border-primary-border",
                                            !enabled &&
                                            "cursor-not-allowed border-line-soft bg-surface-subtle",
                                        )}
                                    >
                                        <Radio checked={checked} disabled={!enabled} />

                                        <span className="min-w-0 flex-1">
                                            <span
                                                className={cn(
                                                    "block text-[15px] leading-4 font-semibold",
                                                    enabled ? "text-ink" : "text-ink-muted",
                                                )}
                                            >
                                                {option.title}
                                            </span>
                                            <span className="mt-0.5 block text-[13px] leading-4 text-ink-muted">
                                                {option.detail}
                                            </span>
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </section>

                    <div className="flex items-start gap-2.5 rounded-xl border border-primary-border/70 bg-primary-soft/60 px-3.5 py-3">
                        <Info
                            className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                            strokeWidth={2}
                            aria-hidden="true"
                        />
                        <p className="m-0 text-[12px] leading-[18px] text-ink-soft">
                            <strong className="font-semibold text-ink">
                                {firstName || "The driver"}
                            </strong>{" "}
                            is notified now and has{" "}
                            <strong className="font-semibold text-ink">3 hours</strong> to
                            accept or reject with a reason. On acceptance, truck and
                            driver details are sent to the customer.
                        </p>
                    </div>
                </div>

                <footer className="flex items-center justify-end gap-2 border-t border-line-soft px-6 py-4">
                    <Button variant="secondary" size="sm" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button
                        size="sm"
                        onClick={handleAction}
                        disabled={!canSend}
                        aria-label={
                            isConsole ? "Continue to console setup" : "Send to driver"
                        }
                    >
                        {isConsole ? (
                            <>
                                Continue to console
                                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.4} />
                            </>
                        ) : (
                            <>
                                <Send className="h-3.5 w-3.5" strokeWidth={2.2} />
                                Send to driver
                            </>
                        )}
                    </Button>
                </footer>
            </aside>
        </div>
    );
}
