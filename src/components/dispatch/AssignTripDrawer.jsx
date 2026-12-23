import { ArrowRight, Info, Send, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { TRIP_TYPES } from "../../data/dispatchData";
import { cn } from "../../utils/cn";
import { Button } from "../ui/Button";
import { TripTypeSelector } from "./TripTypeSelector";

const LABEL_CLASS =
    "m-0 mb-2 text-[10.5px] font-bold tracking-[0.08em] text-ink-muted uppercase";

const BADGE_CLASS = {
    success: "bg-success-soft text-success",
    primary: "bg-primary-soft text-primary",
    danger: "bg-danger-soft text-danger",
    neutral: "bg-surface-muted text-ink-soft",
};

const BADGE_DOT_CLASS = {
    success: "bg-success",
    primary: "bg-primary",
    danger: "bg-danger",
    neutral: "bg-ink-muted",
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
 * Right-hand assignment drawer — Dispatch only. The planner confirms the
 * trip type, picks an available driver and truck, then sends the trip for
 * confirmation (POST /bookings/:id/assign via DispatchPage). Drivers come
 * from GET /drivers (planner assign list) and trucks from the Trucks
 * master list (GET /trucks) — both real records identified by `id`; the
 * assign call sends truckId.
 */
export function AssignTripDrawer({ trip, drivers, trucks, optionsLoading = false, onClose, onSend, onConsole, sending = false }) {
    const driverValue = (driver) => String(driver.id ?? driver.name);

    const driverOptions = useMemo(() => {
        // Reassign: keep the currently assigned driver selectable even if
        // they no longer appear in the loaded list.
        if (
            trip?.driverId &&
            !drivers.some((driver) => String(driver.id) === String(trip.driverId))
        ) {
            return [
                ...drivers,
                {
                    id: trip.driverId,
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
        const options = [...trucks];

        // A real booking's current truck may not be one of the presets —
        // keep it selectable so a reassign can retain it.
        if (trip?.truck && !options.some((truck) => truck.value === trip.truck)) {
            options.push({
                value: trip.truck,
                title: `${trip.truck} · lorry`,
                detail: "Currently assigned to this trip",
                size: "",
                available: true,
            });
        }

        return options;
    }, [trucks, trip]);

    const initialDriver =
        driverOptions.find(
            (driver) =>
                trip?.driverId &&
                String(driver.id) === String(trip.driverId) &&
                driver.status === "available",
        )?.id ??
        driverOptions.find((driver) => driver.status === "available")?.id ??
        "";

    // T1 /trucks is called with minCapacity=trip tonnage, so the backend
    // already limits the list to trucks that can carry this load.
    const initialTruck =
        truckOptions.find(
            (truck) => truck.value === trip?.truck && truck.available,
        )?.value ?? truckOptions.find((truck) => truck.available)?.value ?? "";

    const [tripType, setTripType] = useState(
        () => TRIP_TYPES.find((type) => type.code === trip?.tripTypeCode)?.id ?? "one-way",
    );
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

    const selectedDriver = driverOptions.find(
        (option) => driverValue(option) === String(driver),
    );
    const selectedTruck = truckOptions.find((item) => item.value === truck);
    const firstName = selectedDriver?.name?.split(" ")[0] ?? "";
    const isConsole = tripType === "console";
    // Show the load tonnage as a highlighted chip in the header — the
    // planner's truck check depends on it, so it must stand out from the
    // rest of the trip meta.
    const cargoParts = String(trip?.cargo ?? "")
        .split(" · ")
        .filter(Boolean);
    const weightPart =
        cargoParts.find((part) => /^\d+(?:\.\d+)?\s*t$/i.test(part)) ?? null;
    const tonnageLabel =
        trip?.tonnage != null ? `${trip.tonnage} t` : weightPart;
    const cargoDetail = cargoParts
        .filter((part) => part !== weightPart && part !== tonnageLabel)
        .join(" · ");
    const canSend = Boolean(selectedDriver && truck) && !sending;

    const handleAction = () => {
        if (!canSend || !selectedDriver) return;

        if (isConsole) {
            onConsole?.({
                trip,
                driver: selectedDriver.name,
                driverId: selectedDriver.id,
                truck,
                truckId: selectedTruck?.truckId ?? selectedTruck?.id ?? null,
                truckTitle: selectedTruck?.title,
                truckCapacity: selectedTruck?.capacityTonnes ?? null,
            });
            return;
        }

        onSend?.({
            driverId: selectedDriver.id,
            driver: selectedDriver.name,
            truck,
            truckId: selectedTruck?.truckId ?? selectedTruck?.id ?? null,
            tripType: TRIP_TYPES.find((type) => type.id === tripType)?.code,
        });
    };

    return (
        <div className="fixed inset-0 z-[60]">
            <button
                type="button"
                aria-label="Close assignment"
                onClick={() => {
                    if (!sending) onClose();
                }}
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
                        <p className="m-0 mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[13px] leading-4 text-ink-muted">
                            <span>{trip?.orderId}</span>
                            <span aria-hidden="true">·</span>
                            <span>{trip?.pickup}</span>
                            {tonnageLabel && (
                                <>
                                    <span aria-hidden="true">·</span>
                                    <span className="inline-flex items-center rounded-md bg-primary-soft px-1.5 py-0.5 text-[12px] leading-none font-bold text-primary">
                                        {tonnageLabel}
                                    </span>
                                </>
                            )}
                            {cargoDetail && (
                                <>
                                    <span aria-hidden="true">·</span>
                                    <span>{cargoDetail}</span>
                                </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span>
                                {trip?.from} → {trip?.to}
                            </span>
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
                            {driverOptions.length === 0 && (
                                <p className="m-0 rounded-xl border border-line-soft bg-surface-subtle px-3.5 py-3 text-[12.5px] leading-5 text-ink-muted">
                                    {optionsLoading
                                        ? "Loading drivers…"
                                        : "No drivers could be loaded. Check that active driver accounts exist, then reopen this drawer."}
                                </p>
                            )}
                            {driverOptions.map((option) => {
                                const enabled = option.status === "available";
                                const checked = driverValue(option) === String(driver);

                                return (
                                    <button
                                        key={driverValue(option)}
                                        type="button"
                                        role="radio"
                                        aria-checked={checked}
                                        disabled={!enabled}
                                        onClick={() => setDriver(option.id ?? option.name)}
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
                            {truckOptions.length === 0 && (
                                <p className="m-0 rounded-xl border border-line-soft bg-surface-subtle px-3.5 py-3 text-[12.5px] leading-5 text-ink-muted">
                                    {optionsLoading
                                        ? "Loading trucks…"
                                        : "No active trucks can carry this load. Add a suitable truck under Master data > Trucks, then reopen this drawer."}
                                </p>
                            )}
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
                    <Button variant="secondary" size="sm" onClick={onClose} disabled={sending}>
                        Cancel
                    </Button>
                    <Button
                        size="sm"
                        onClick={handleAction}
                        loading={sending}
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
