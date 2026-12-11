import { apiClient } from "./client";
import { toQuery } from "./query";

const unwrap = (response) => response?.data ?? null;

async function request(path, options) {
    return unwrap(await apiClient(path, options));
}

// GET /api/roles
export async function listRoles({
    page = 1,
    limit = 100,
    search,
    isActive,
} = {}) {
    const response = await apiClient(
        `/roles${toQuery({ page, limit, search, isActive })}`,
    );
    return { items: response?.data ?? [], meta: response?.meta ?? null };
}

// GET /api/roles/:id 
export function getRole(id) {
    return request(`/roles/${id}`);
}

export function createRole(payload) {
    return request("/roles", { method: "POST", body: payload });
}

export function updateRole(id, payload) {
    return request(`/roles/${id}`, { method: "PUT", body: payload });
}

// PUT /api/roles/:id/permissions
export function setRolePermissions(id, permissions) {
    return request(`/roles/${id}/permissions`, {
        method: "PUT",
        body: { permissions },
    });
}

export function deleteRole(id) {
    return request(`/roles/${id}`, { method: "DELETE" });
}
