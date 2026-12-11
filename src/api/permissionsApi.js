import { apiClient } from "./client";
import { toQuery } from "./query";

const unwrap = (response) => response?.data ?? null;

async function request(path, options) {
    return unwrap(await apiClient(path, options));
}

// GET /api/permissions?grouped=true -> [{ module, permissions: [...] }] 
export async function listPermissions({ module, grouped = true } = {}) {
    const response = await apiClient(
        `/permissions${toQuery({ module, grouped: grouped ? "true" : "false" })}`,
    );
    return response?.data ?? [];
}

export function createPermission(payload) {
    return request("/permissions", { method: "POST", body: payload });
}

export function updatePermission(id, payload) {
    return request(`/permissions/${id}`, { method: "PUT", body: payload });
}

export function deletePermission(id) {
    return request(`/permissions/${id}`, { method: "DELETE" });
}
