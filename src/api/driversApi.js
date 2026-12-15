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
 *   GET    /users?roleId=<driver>&status=&search=&page=&limit=
 *   POST   /users            { name, email, phone?, password, roleId }
 *   GET    /users/:id
 *   PUT    /users/:id        { name?, email?, phone?, status? }
 *   PATCH  /users/:id/status { status }
 *   PUT    /users/:id/password { newPassword, confirmPassword }
 */

// The driver role id is resolved once per session (same lookup as
// AssignDriverDialog) instead of hardcoding a seeded id.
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

export async function listDrivers({ page = 1, limit = 10, search, status } = {}) {
    const roleId = await getDriverRoleId();
    return listUsers({ page, limit, search, roleId, status });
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
