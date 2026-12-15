import { apiClient } from "./client";
import { toQuery } from "./query";
import { listRoles } from "./rolesApi";
import {
    createUser,
    getUser,
    listUsers,
    resetUserPassword,
    updateUser,
    updateUserStatus,
} from "./usersApi";

/**
 * Admin Drivers API — drivers are users with the `driver` role, so every
 * call goes through the /users endpoints (user.routes.js):
 *
 *   GET    /users?roleId=<driver>&availability=&search=&page=&limit=
 *          (driver rows also carry booking-derived availability, truckNo,
 *           tripsThisMonth, avgPodUploadMinutes; meta carries tab `counts`
 *           and the fleet `summary` for the stat cards)
 *   POST   /users            { name, email, phone?, password, roleId }
 *   GET    /users/:id
 *   PUT    /users/:id        { name?, email?, phone?, status? }
 *   PATCH  /users/:id/status { status }
 *   PUT    /users/:id/password { newPassword, confirmPassword }
 *
 * The planner assign drawer instead uses the read-only planner list
 * `GET /drivers` (driver-admin.routes.js, permission drivers.view), which
 * adds canAssign / blockedReason / openTrips / awaitingPod per driver —
 * see listAssignableDrivers below.
 */

// The driver role id is resolved once per session (same lookup as the
// Dispatch assignment drawer) instead of hardcoding a seeded id.
let driverRoleIdPromise = null;

export function getDriverRoleId() {
    if (!driverRoleIdPromise) {
        driverRoleIdPromise = listRoles({ limit: 100 })
            .then(({ items }) => {
                const role = (items ?? []).find((r) => r.slug === "driver");
                if (!role) {
                    throw new Error("Driver role not found. Seed the default roles first.");
                }
                return role.id;
            })
            .catch((error) => {
                // Don't cache a failure (e.g. a transient 500) forever.
                driverRoleIdPromise = null;
                throw error;
            });
    }
    return driverRoleIdPromise;
}

// Planner assign list: GET /drivers?page=&limit=&search=&status=
// Read-only (driver-admin.routes.js). Returns only driver-role users with
// { id, name, phone, avatar, status, openTrips, awaitingPod, canAssign,
// blockedReason } — canAssign/blockedReason mirror the rules
// POST /bookings/:id/assign enforces (inactive account, POD pending).
export async function listAssignableDrivers({ page = 1, limit = 10, search, status } = {}) {
    const response = await apiClient(
        `/drivers${toQuery({ page, limit, search, status })}`,
    );
    return { items: response?.data ?? [], meta: response?.meta ?? null };
}

export async function listDrivers({ page = 1, limit = 10, search, status, availability } = {}) {
    const roleId = await getDriverRoleId();
    return listUsers({ page, limit, search, roleId, status, availability });
}

export async function createDriver(payload) {
    const roleId = await getDriverRoleId();
    return createUser({ ...payload, roleId });
}

export function getDriver(id) {
    return getUser(id);
}

export function updateDriver(id, payload) {
    return updateUser(id, payload);
}

export function updateDriverStatus(id, status) {
    return updateUserStatus(id, status);
}

export function resetDriverPassword(id, payload) {
    return resetUserPassword(id, payload);
}
