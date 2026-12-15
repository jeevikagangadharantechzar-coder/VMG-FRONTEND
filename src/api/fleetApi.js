import { listDrivers } from './driversApi'
import { listTrucks } from './trucksApi'

// The backend's old "vehicles" module was renamed to "trucks" — there is
// no /vehicles endpoint anymore; trucks live at /trucks (see trucksApi.js).
export function getVehicles(options) {
    return listTrucks(options)
}

export const getTrucks = listTrucks

// There is no /drivers endpoint on the backend — drivers are users with
// the driver role, listed through /users (see driversApi.js).
export function getDrivers(options) {
    return listDrivers(options)
}