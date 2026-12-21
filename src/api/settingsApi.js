import { apiClient } from "./client";

const unwrap = (response) => response?.data ?? null;

export const settingsApi = {
    // Public endpoint: { minLength, requireUppercase, requireNumber, requireSymbol }
    getPasswordPolicy: async () => {
        const response = await apiClient("/settings/password-policy", {
            auth: false,
            skipAuthRedirect: true,
        });
        return response?.data ?? null;
    },

    // GET /api/settings?format=grouped -> { general: { "general.company_name": ... } }
    getGroupedSettings: async () =>
        unwrap(await apiClient("/settings?format=grouped")),

    // GET /api/settings -> full setting rows (includes `type` and `group`).
    getSettings: async () => unwrap(await apiClient("/settings")),

    // PUT /api/settings -> { settings: { key: value } }
    updateSettings: async (settings) =>
        unwrap(
            await apiClient("/settings", {
                method: "PUT",
                body: { settings },
            }),
        ),

    // POST /api/settings -> create a setting that does not exist yet
    createSetting: async (payload) =>
        unwrap(
            await apiClient("/settings", {
                method: "POST",
                body: payload,
            }),
        ),

    // DELETE /api/settings/:key
    deleteSetting: async (key) =>
        unwrap(
            await apiClient(`/settings/${encodeURIComponent(key)}`, {
                method: "DELETE",
            }),
        ),
};
