import { apiClient } from './client'
import { listDrivers } from './driversApi'

export function getVehicles() {
    return apiClient('/vehicles')
}

// There is no /drivers endpoint on the backend — drivers are users with
// the driver role, listed through /users (see driversApi.js).
export function getDrivers(options) {
    return listDrivers(options)
}