import { apiClient } from "./client";
import { toQuery } from "./query";

const unwrap = (response) => response?.data ?? null;

async function request(path, options) {
    return unwrap(await apiClient(path, options));
}

// GET /api/users
export async function listUsers({
    page = 1,
    limit = 10,
    search,
    roleId,
    status,
    availability,
} = {}) {
    const response = await apiClient(
        `/users${toQuery({ page, limit, search, roleId, status, availability })}`,
    );
    return { items: response?.data ?? [], meta: response?.meta ?? null };
}

export function getUser(id) {
    return request(`/users/${id}`);
}

export function createUser(payload) {
    return request("/users", { method: "POST", body: payload });
}

export function updateUser(id, payload) {
    return request(`/users/${id}`, { method: "PUT", body: payload });
}

export function updateUserStatus(id, status) {
    return request(`/users/${id}/status`, {
        method: "PATCH",
        body: { status },
    });
}

export function resetUserPassword(id, payload) {
    return request(`/users/${id}/password`, { method: "PUT", body: payload });
}

export function deleteUser(id) {
    return request(`/users/${id}`, { method: "DELETE" });
}