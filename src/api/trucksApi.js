import { apiClient } from "./client";
import { toQuery } from "./query";

const unwrap = (response) => response?.data ?? null;

async function request(path, options) {
    return unwrap(await apiClient(path, options));
}

export const trucksApi = {
    listTrucks: async ({
        page = 1,
        limit = 10,
        search,
        status,
        type,
        minCapacity,
        sortBy,
        sortOrder,
    } = {}) => {
        const response = await apiClient(
            `/trucks${toQuery({ page, limit, search, status, type, minCapacity, sortBy, sortOrder })}`,
        );
        return {
            items: response?.data ?? [],
            meta: response?.meta ?? null,
        };
    },

    getTruck: (id) => request(`/trucks/${id}`),

    createTruck: (payload) =>
        request("/trucks", { method: "POST", body: payload }),

    updateTruck: (id, payload) =>
        request(`/trucks/${id}`, { method: "PUT", body: payload }),

    updateTruckStatus: (id, status) =>
        request(`/trucks/${id}/status`, { method: "PATCH", body: { status } }),

    deleteTruck: (id) => request(`/trucks/${id}`, { method: "DELETE" }),
};
