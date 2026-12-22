import { apiClient } from "./client";
import { toQuery } from "./query";

const unwrap = (response) => response?.data ?? null;

async function request(path, options) {
    return unwrap(await apiClient(path, options));
}

export const usersApi = {
    // GET /api/users
    listUsers: async ({
        page = 1,
        limit = 10,
        search,
        roleId,
        role, // role slug, instead of roleId
        status,
        availability,
    } = {}) => {
        const response = await apiClient(
            `/users${toQuery({ page, limit, search, roleId, role, status, availability })}`,
        );
        return { items: response?.data ?? [], meta: response?.meta ?? null };
    },

    getUser: (id) => request(`/users/${id}`),

    createUser: (payload) =>
        request("/users", { method: "POST", body: payload }),

    updateUser: (id, payload) =>
        request(`/users/${id}`, { method: "PUT", body: payload }),

    updateUserStatus: (id, status) =>
        request(`/users/${id}/status`, {
            method: "PATCH",
            body: { status },
        }),

    resetUserPassword: (id, payload) =>
        request(`/users/${id}/password`, { method: "PUT", body: payload }),

    deleteUser: (id) => request(`/users/${id}`, { method: "DELETE" }),
};