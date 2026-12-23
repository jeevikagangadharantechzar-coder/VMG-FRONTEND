import { apiClient } from "./client";
import { toQuery } from "./query";

const unwrap = (response) => response?.data ?? null;

async function request(path, options) {
    return unwrap(await apiClient(path, options));
}

export const customersApi = {
    getRegistrationOptions: async () => {
        const response = await apiClient("/customers/registration-options", {
            auth: false,
            skipAuthRedirect: true,
        });
        return response?.data ?? null;
    },

    listCustomers: async ({ page = 1, limit = 10, search, status, type, zone, state } = {}) => {
        const response = await apiClient(
            `/customers${toQuery({ page, limit, search, status, type, zone, state })}`,
        );
        return { items: response?.data ?? [], meta: response?.meta ?? null };
    },

    getCustomer: (id) => request(`/customers/${id}`),

    createCustomer: (payload) =>
        request("/customers", { method: "POST", body: payload }),

    updateCustomer: (id, payload) =>
        request(`/customers/${id}`, { method: "PUT", body: payload }),

    updateCustomerProfilePicture: (id, pictureUrl) =>
        request(`/customers/${id}/profile-picture`, {
            method: "PUT",
            body: { profilePicture: pictureUrl },
        }),

    approveCustomer: (id, vmgInput) =>
        request(`/customers/${id}/approve`, {
            method: "POST",
            body: vmgInput ?? {},
        }),

    rejectCustomer: (id, reason) =>
        request(`/customers/${id}/reject`, {
            method: "POST",
            body: { reason },
        }),

    updateCustomerStatus: (id, status) =>
        request(`/customers/${id}/status`, {
            method: "PATCH",
            body: { status },
        }),

    deleteCustomer: (id) => request(`/customers/${id}`, { method: "DELETE" }),

    notifyCustomer: (id) => request(`/customers/${id}/notify`, { method: "POST" }),
};
