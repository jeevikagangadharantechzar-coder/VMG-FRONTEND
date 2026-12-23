import { apiClient } from "./client";

const unwrap = (response) => response?.data ?? null;

export const countsApi = {
    getAll: async () => unwrap(await apiClient("/counts")),
};
