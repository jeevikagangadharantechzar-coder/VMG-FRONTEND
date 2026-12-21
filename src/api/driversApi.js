import { apiClient } from "./client";
import { toQuery } from "./query";
import { rolesApi } from "./rolesApi";
import { usersApi } from "./usersApi";

let driverRoleIdPromise = null;

export const driversApi = {
    getDriverRoleId: () => {
        if (!driverRoleIdPromise) {
            driverRoleIdPromise = rolesApi.listRoles({ limit: 100 }).then(({ items }) => {
                const role = (items ?? []).find((r) => r.slug === "driver");
                if (!role) {
                    throw new Error("Driver role not found. Seed the default roles first.");
                }
                return role.id;
            })
                .catch((error) => {
                    driverRoleIdPromise = null;
                    throw error;
                });
        }
        return driverRoleIdPromise;
    },

    // Planner assign list: GET /drivers
    listAssignableDrivers: async ({ page = 1, limit = 10, search, status } = {}) => {
        const response = await apiClient(
            `/drivers${toQuery({ page, limit, search, status })}`,
        );
        return { items: response?.data ?? [], meta: response?.meta ?? null };
    },

    listDrivers: async ({ page = 1, limit = 10, search, status, availability } = {}) => {
        const roleId = await driversApi.getDriverRoleId();
        return usersApi.listUsers({ page, limit, search, roleId, status, availability });
    },

    createDriver: async (payload) => {
        const roleId = await driversApi.getDriverRoleId();
        return usersApi.createUser({ ...payload, roleId });
    },

    getDriver: (id) => usersApi.getUser(id),

    updateDriver: (id, payload) => usersApi.updateUser(id, payload),

    updateDriverStatus: (id, status) => usersApi.updateUserStatus(id, status),

    resetDriverPassword: (id, payload) => usersApi.resetUserPassword(id, payload),
};