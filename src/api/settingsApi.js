import { apiClient } from "./client";

const unwrap = (response) => response?.data ?? null;

// Public endpoint: { minLength, requireUppercase, requireNumber, requireSymbol } 

export async function getPasswordPolicy() {
    const response = await apiClient("/settings/password-policy", {
        auth: false,
        skipAuthRedirect: true,
    });
    return response?.data ?? null;
}

// GET /api/settings?format=grouped -> { general: { "general.company_name": ... } } 
export async function getGroupedSettings() {
    return unwrap(await apiClient("/settings?format=grouped"));
}

//  GET /api/settings -> full setting rows (includes `type` and `group`). 
export async function getSettings() {
    return unwrap(await apiClient("/settings"));
}

// PUT /api/settings -> { settings: { key: value } } 
export async function updateSettings(settings) {
    return unwrap(
        await apiClient("/settings", {
            method: "PUT",
            body: { settings },
        }),
    );
}

//  POST /api/settings -> create a setting that does not exist yet
export async function createSetting(payload) {
    return unwrap(
        await apiClient("/settings", {
            method: "POST",
            body: payload,
        }),
    );
}

//  DELETE /api/settings/:key 
export async function deleteSetting(key) {
    return unwrap(
        await apiClient(`/settings/${encodeURIComponent(key)}`, {
            method: "DELETE",
        }),
    );
}
