import { apiClient } from './client'

export function getVehicles() {
    return apiClient('/vehicles')
}

export function getDrivers() {
    return apiClient('/drivers')
}