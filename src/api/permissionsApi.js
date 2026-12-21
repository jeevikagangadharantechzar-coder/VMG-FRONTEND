import { apiClient } from "./client";
import { toQuery } from "./query";

const unwrap = (response) => response?.data ?? null;

async function request(path, options) {
    return unwrap(await apiClient(path, options));
}

export const permissionsApi = {
    // GET /api/permissions?grouped=true
    listPermissions: async ({ module, grouped = true } = {}) => {
        const response = await apiClient(`/permissions${toQuery({ module, grouped: grouped ? "true" : "false" })}`);
        return response?.data ?? [];
    },

    createPermission: (payload) =>
        request("/permissions", { method: "POST", body: payload }),

    updatePermission: (id, payload) =>
        request(`/permissions/${id}`, { method: "PUT", body: payload }),

    deletePermission: (id) =>
        request(`/permissions/${id}`, { method: "DELETE" }),
};