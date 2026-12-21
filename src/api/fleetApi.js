import { driversApi } from './driversApi';
import { trucksApi } from './trucksApi';

export const fleetApi = {
    getVehicles: (options) => trucksApi.listTrucks(options),
    getTrucks: (options) => trucksApi.listTrucks(options),
    getDrivers: (options) => driversApi.listDrivers(options),
};