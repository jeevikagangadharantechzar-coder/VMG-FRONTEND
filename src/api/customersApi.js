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

    // GET /api/customers and filter values are dropped by toQuery
    listCustomers: async ({ page = 1, limit = 10, search, status, type, zone, state } = {}) => {
        const response = await apiClient(
            `/customers${toQuery({ page, limit, search, status, type, zone, state })}`,
        );
        return { items: response?.data ?? [], meta: response?.meta ?? null };
    },

    // GET /api/customers/:id
    getCustomer: (id) => request(`/customers/${id}`),

    // POST /api/customers
    createCustomer: (payload) =>
        request("/customers", { method: "POST", body: payload }),

    // PUT /api/customers/:id
    updateCustomer: (id, payload) =>
        request(`/customers/${id}`, { method: "PUT", body: payload }),

    // PUT /api/customers/:id/profile-picture
    updateCustomerProfilePicture: (id, pictureUrl) =>
        request(`/customers/${id}/profile-picture`, {
            method: "PUT",
            body: { profilePicture: pictureUrl },
        }),

    // POST /api/customers/:id/approve
    approveCustomer: (id, vmgInput) =>
        request(`/customers/${id}/approve`, {
            method: "POST",
            body: vmgInput ?? {},
        }),

    // POST /api/customers/:id/reject
    rejectCustomer: (id, reason) =>
        request(`/customers/${id}/reject`, {
            method: "POST",
            body: { reason },
        }),

    // PATCH /api/customers/:id/status
    updateCustomerStatus: (id, status) =>
        request(`/customers/${id}/status`, {
            method: "PATCH",
            body: { status },
        }),

    // DELETE /api/customers/:id
    deleteCustomer: (id) => request(`/customers/${id}`, { method: "DELETE" }),

    // POST /api/customers/:id/notify — (re)send the pending-approval notification to admins
    notifyCustomer: (id) => request(`/customers/${id}/notify`, { method: "POST" }),
};
