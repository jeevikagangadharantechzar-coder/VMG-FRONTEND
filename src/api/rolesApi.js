import { apiClient } from "./client";
import { toQuery } from "./query";

const unwrap = (response) => response?.data ?? null;

async function request(path, options) {
    return unwrap(await apiClient(path, options));
}

export const rolesApi = {
    // GET /api/roles
    listRoles: async ({
        page = 1,
        limit = 100,
        search,
        isActive,
    } = {}) => {
        const response = await apiClient(
            `/roles${toQuery({ page, limit, search, isActive })}`,
        );
        return { items: response?.data ?? [], meta: response?.meta ?? null };
    },

    // GET /api/roles/:id
    getRole: (id) => request(`/roles/${id}`),

    createRole: (payload) =>
        request("/roles", { method: "POST", body: payload }),

    updateRole: (id, payload) =>
        request(`/roles/${id}`, { method: "PUT", body: payload }),

    // PUT /api/roles/:id/permissions
    setRolePermissions: (id, permissions) =>
        request(`/roles/${id}/permissions`, {
            method: "PUT",
            body: { permissions },
        }),

    deleteRole: (id) => request(`/roles/${id}`, { method: "DELETE" }),
};
