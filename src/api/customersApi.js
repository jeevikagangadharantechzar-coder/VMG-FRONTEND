import { apiClient } from "./client";
import { toQuery } from "./query";

// Backend responses are { success, message, data, meta? } — unwrap `data`
// here (same pattern as usersApi.js) so pages receive the payload directly.
const unwrap = (response) => response?.data ?? null;

async function request(path, options) {
    return unwrap(await apiClient(path, options));
}

// GET /api/customers/registration-options (public): dropdown lists the
// backend validates create/register payloads against, plus passwordPolicy.
export async function getRegistrationOptions() {
    const response = await apiClient("/customers/registration-options", {
        auth: false,
        skipAuthRedirect: true,
    });
    return response?.data ?? null;
}

// C8: GET /api/customers?page=&limit=&search=&status=&type=&zone=&state=
// Empty/"all" filter values are dropped by toQuery, so unset filters are
// simply omitted from the request.
export async function listCustomers({
    page = 1,
    limit = 10,
    search,
    status,
    type,
    zone,
    state,
} = {}) {
    const response = await apiClient(
        `/customers${toQuery({ page, limit, search, status, type, zone, state })}`,
    );
    return { items: response?.data ?? [], meta: response?.meta ?? null };
}

// C9: GET /api/customers/:id
export function getCustomer(id) {
    return request(`/customers/${id}`);
}

// C10: POST /api/customers
export function createCustomer(payload) {
    return request("/customers", { method: "POST", body: payload });
}

// C11: PUT /api/customers/:id
export function updateCustomer(id, payload) {
    return request(`/customers/${id}`, { method: "PUT", body: payload });
}

// C12: PUT /api/customers/:id/profile-picture (JSON { profilePicture: <base64 data URL> })
export function updateCustomerProfilePicture(id, pictureUrl) {
    return request(`/customers/${id}/profile-picture`, {
        method: "PUT",
        body: { profilePicture: pictureUrl },
    });
}

// C14: POST /api/customers/:id/approve — body is the "Set by VMG" panel (all optional)
export function approveCustomer(id, vmgInput) {
    return request(`/customers/${id}/approve`, {
        method: "POST",
        body: vmgInput ?? {},
    });
}

// C13: POST /api/customers/:id/reject
export function rejectCustomer(id, reason) {
    return request(`/customers/${id}/reject`, {
        method: "POST",
        body: { reason },
    });
}

// C15: PATCH /api/customers/:id/status
export function updateCustomerStatus(id, status) {
    return request(`/customers/${id}/status`, {
        method: "PATCH",
        body: { status },
    });
}

// C16: DELETE /api/customers/:id (soft delete)
export function deleteCustomer(id) {
    return request(`/customers/${id}`, { method: "DELETE" });
}
