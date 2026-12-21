import { apiClient } from './client';

export const maintenanceApi = {
    getMaintenance: () => apiClient('/maintenance'),
};