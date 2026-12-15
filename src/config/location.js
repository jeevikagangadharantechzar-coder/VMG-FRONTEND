//  Photon is Komoot's open-source geocoder built on OpenStreetMap data.
//  The public instance needs no API key, so there is nothing to configure
//  for local development. Point VITE_PHOTON_URL at your own instance later
//  if traffic grows (the public service is fair-use only).

export const PHOTON_URL = (
    import.meta.env.VITE_PHOTON_URL || "https://photon.komoot.io"
).replace(/\/+$/, "");

export const PHOTON_LANG = "en";

//  Photon expects bbox=minLon,minLat,maxLon,maxLat.
//  Set to worldwide coverage (covers Malaysia + India). Adjust if you need
//  to restrict to a smaller region later.
export const PHOTON_BBOX = "70,0,150,15";

export const MAP_TILES_URL =
    import.meta.env.VITE_MAP_TILES_URL ||
    "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

export const MAP_ATTRIBUTION =
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

//  Roughly Kuala Lumpur / Peninsular Malaysia.
export const MAPS_DEFAULT_CENTER = { lat: 4.2105, lng: 101.9758 };
export const MAPS_DEFAULT_ZOOM = 6;
export const PIN_ZOOM = 16;
