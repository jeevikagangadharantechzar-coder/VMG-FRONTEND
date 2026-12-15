import { useEffect, useState } from "react";
import { listRoles } from "../../../api/rolesApi";
import { listUsers } from "../../../api/usersApi";
import { Alert } from "../../ui/Alert";
import { Button } from "../../ui/Button";
import { Modal } from "../../ui/Modal";
import { Select } from "../../ui/Select";
import { TextField } from "../../ui/TextField";

/**
 * O6 — assign driver & truck (POST /bookings/:id/assign).
 *
 * The driver dropdown loads ACTIVE driver users when the signed-in role
 * may list users (`users.view`). Roles without it (e.g. the seeded
 * planner) get a Driver ID field instead — the API validates that the id
 * belongs to an active driver and returns a precise error otherwise.
 */
export function AssignDriverDialog({ open, order, loading, onClose, onAssign }) {
    const [drivers, setDrivers] = useState(null); // null = not loaded yet
    const [driversError, setDriversError] = useState("");
    const [driverId, setDriverId] = useState("");
    const [truckNo, setTruckNo] = useState(order?.truckNo ?? "");
    const [error, setError] = useState("");

    // Reset the fields each time the dialog opens — adjusted during
    // render per the React docs pattern.
    const [wasOpen, setWasOpen] = useState(false);
    if (open !== wasOpen) {
        setWasOpen(open);
        if (open) {
            setDrivers(null);
            setDriversError("");
            setError("");
            setTruckNo(order?.truckNo ?? "");
            setDriverId(order?.driver?.id ? String(order.driver.id) : "");
        }
    }

    useEffect(() => {
        if (!open) return undefined;
        let cancelled = false;
        (async () => {
            try {
                const { items: roles } = await listRoles({ limit: 100 });
                const driverRole = (roles ?? []).find((role) => role.slug === "driver");
                if (!driverRole) throw new Error("Driver role not found.");
                const { items } = await listUsers({
                    page: 1,
                    limit: 100,
                    roleId: driverRole.id,
                    status: "ACTIVE",
                });
                if (!cancelled) setDrivers(items ?? []);
            } catch (loadError) {
                if (!cancelled) {
                    setDrivers([]);
                    setDriversError(
                        loadError?.status === 403
                            ? "Your role cannot list drivers. Enter the driver ID instead — the server verifies it before assigning."
                            : loadError?.message || "Could not load drivers.",
                    );
                }
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [open]);

    const hasDriverList = (drivers?.length ?? 0) > 0;

    const handleSubmit = (event) => {
        event.preventDefault();
        if (!driverId || !truckNo.trim()) {
            setError("Choose a driver and enter the truck number.");
            return;
        }
        onAssign({ driverId: Number(driverId), truckNo: truckNo.trim() });
    };

    return (
        <Modal
            open={open}
            onClose={onClose}
            title="Assign driver & truck"
            description={`${order?.id ?? ""} · ${order?.customer ?? ""}`}
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={loading}>
                        Cancel
                    </Button>
                    <Button type="submit" form="assign-driver-form" loading={loading}>
                        Assign driver
                    </Button>
                </>
            }
        >
            <form
                id="assign-driver-form"
                className="flex flex-col gap-4"
                onSubmit={handleSubmit}
                noValidate
            >
                {driversError && <Alert type="warning">{driversError}</Alert>}

                {hasDriverList ? (
                    <div className="flex flex-col gap-1.5">
                        <label
                            htmlFor="assign-driver"
                            className="text-[13px] leading-[18px] font-semibold text-ink-soft"
                        >
                            Driver
                        </label>
                        <Select
                            id="assign-driver"
                            label="Driver"
                            value={driverId}
                            onChange={(event) => {
                                setDriverId(event.target.value);
                                setError("");
                            }}
                            options={[
                                { value: "", label: "Select a driver" },
                                ...drivers.map((driver) => ({
                                    value: String(driver.id),
                                    label: driver.phone
                                        ? `${driver.name} · ${driver.phone}`
                                        : driver.name,
                                })),
                            ]}
                        />
                    </div>
                ) : (
                    <TextField
                        id="assign-driver-id"
                        label="Driver ID"
                        type="number"
                        min="1"
                        placeholder="e.g. 42"
                        value={driverId}
                        onChange={(event) => {
                            setDriverId(event.target.value);
                            setError("");
                        }}
                        hint={
                            drivers === null
                                ? "Loading drivers…"
                                : "ID of an active driver account."
                        }
                    />
                )}

                <TextField
                    id="assign-truck-no"
                    label="Truck number"
                    placeholder="e.g. WXY 4821"
                    value={truckNo}
                    onChange={(event) => {
                        setTruckNo(event.target.value);
                        setError("");
                    }}
                />

                {order?.driver && (
                    <p className="m-0 text-[12px] leading-4 text-ink-muted">
                        Currently assigned: {order.driver.name}
                        {order.truckNo ? ` · ${order.truckNo}` : ""}. Assigning again
                        replaces the driver; they must accept the trip.
                    </p>
                )}

                {error && (
                    <p className="m-0 rounded-control bg-danger-soft px-3 py-2 text-[12px] text-danger">
                        {error}
                    </p>
                )}
            </form>
        </Modal>
    );
}
