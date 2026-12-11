import { apiClient } from './client'

export function getMaintenance() {
    return apiClient('/maintenance')
}