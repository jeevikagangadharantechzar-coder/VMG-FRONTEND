import { apiClient } from "./client";

const unwrap = (response) => response?.data ?? null;

export const settingsApi = {
    getPasswordPolicy: async () => {
        const response = await apiClient("/settings/password-policy", {
            auth: false,
            skipAuthRedirect: true,
        });
        return response?.data ?? null;
    },

    getGroupedSettings: async () =>
        unwrap(await apiClient("/settings?format=grouped")),

    getSettings: async () => unwrap(await apiClient("/settings")),

    updateSettings: async (settings) =>
        unwrap(
            await apiClient("/settings", {
                method: "PUT",
                body: { settings },
            }),
        ),

    createSetting: async (payload) =>
        unwrap(
            await apiClient("/settings", {
                method: "POST",
                body: payload,
            }),
        ),

    deleteSetting: async (key) =>
        unwrap(
            await apiClient(`/settings/${encodeURIComponent(key)}`, {
                method: "DELETE",
            }),
        ),
};