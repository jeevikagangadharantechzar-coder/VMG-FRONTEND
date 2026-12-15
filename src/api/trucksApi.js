import { apiClient } from "./client";
import { toQuery } from "./query";

// Admin web — Trucks (Master data), backend module: Trucks (/api/trucks,
// truck.routes.js). Added when the backend renamed the old "vehicles"
// module to "trucks" (permission `vehicles.*` -> `trucks.*`).
// Backend responses are { success, message, data, meta? } — unwrap `data`
// here (same pattern as bookingsApi.js) so pages receive the payload.
const unwrap = (response) => response?.data ?? null;

async function request(path, options) {
    return unwrap(await apiClient(path, options));
}

// GET /api/trucks?page=&limit=&search=&status=&type=&minCapacity=
// `status` is ACTIVE | MAINTENANCE | INACTIVE; `type` is one of the
// `truck.types` setting codes (LORRY, BOX_TRUCK, ...); `minCapacity` keeps
// only trucks that can carry at least that many tonnes. meta carries
// total/page/limit/totalPages plus `counts` per status (tab badges).
// Items also carry openTrips (trips this truck is currently given to) and
// roadTaxExpired / insuranceExpired flags.
export async function listTrucks({
    page = 1,
    limit = 10,
    search,
    status,
    type,
    minCapacity,
    sortBy,
    sortOrder,
} = {}) {
    const response = await apiClient(
        `/trucks${toQuery({ page, limit, search, status, type, minCapacity, sortBy, sortOrder })}`,
    );
    return {
        items: response?.data ?? [],
        meta: response?.meta ?? null,
    };
}

// GET /api/trucks/:id
export function getTruck(id) {
    return request(`/trucks/${id}`);
}

// POST /api/trucks — { truckNo, type, capacityTonnes, roadTaxExpiry?,
// insuranceExpiry?, notes?, status? } (dates are YYYY-MM-DD; type must be
// one of the `truck.types` settings).
export function createTruck(payload) {
    return request("/trucks", { method: "POST", body: payload });
}

// PUT /api/trucks/:id — partial truck fields.
export function updateTruck(id, payload) {
    return request(`/trucks/${id}`, { method: "PUT", body: payload });
}

// PATCH /api/trucks/:id/status — { status: ACTIVE | MAINTENANCE | INACTIVE }
export function updateTruckStatus(id, status) {
    return request(`/trucks/${id}/status`, { method: "PATCH", body: { status } });
}

// DELETE /api/trucks/:id (soft delete; fails while the truck is on an open trip)
export function deleteTruck(id) {
    return request(`/trucks/${id}`, { method: "DELETE" });
}
