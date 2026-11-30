export const MEXICO_STATE_COORDS: Record<string, { lat: number; lng: number }> = {
  Aguascalientes: { lat: 21.8853, lng: -102.2916 },
  "Baja California": { lat: 32.6245, lng: -115.4523 },
  "Baja California Sur": { lat: 24.1426, lng: -110.3128 },
  Campeche: { lat: 19.8301, lng: -90.5349 },
  Chiapas: { lat: 16.7569, lng: -93.1292 },
  Chihuahua: { lat: 28.6353, lng: -106.0889 },
  "Ciudad de Mexico": { lat: 19.4326, lng: -99.1332 },
  Coahuila: { lat: 25.4267, lng: -100.9954 },
  Colima: { lat: 19.2452, lng: -103.7241 },
  Durango: { lat: 24.0277, lng: -104.6532 },
  "Estado de Mexico": { lat: 19.2826, lng: -99.6557 },
  Guanajuato: { lat: 21.019, lng: -101.2574 },
  Guerrero: { lat: 17.5506, lng: -99.5006 },
  Hidalgo: { lat: 20.1011, lng: -98.7591 },
  Jalisco: { lat: 20.6597, lng: -103.3496 },
  Michoacan: { lat: 19.706, lng: -101.195 },
  Morelos: { lat: 18.9242, lng: -99.2216 },
  Nayarit: { lat: 21.5042, lng: -104.8944 },
  "Nuevo Leon": { lat: 25.6866, lng: -100.3161 },
  Oaxaca: { lat: 17.0732, lng: -96.7266 },
  Puebla: { lat: 19.0414, lng: -98.2063 },
  Queretaro: { lat: 20.5888, lng: -100.3899 },
  "Quintana Roo": { lat: 18.5001, lng: -88.2961 },
  "San Luis Potosi": { lat: 22.1565, lng: -100.9855 },
  Sinaloa: { lat: 24.8091, lng: -107.394 },
  Sonora: { lat: 29.0729, lng: -110.9559 },
  Tabasco: { lat: 17.9892, lng: -92.9475 },
  Tamaulipas: { lat: 23.7369, lng: -99.1411 },
  Tlaxcala: { lat: 19.3182, lng: -98.2375 },
  Veracruz: { lat: 19.5438, lng: -96.9102 },
  Yucatan: { lat: 20.9674, lng: -89.5926 },
  Zacatecas: { lat: 22.7709, lng: -102.5832 },
};

export const MEXICO_STATES = Object.keys(MEXICO_STATE_COORDS);

// Backward-compatible aliases while callers migrate from CDMX-only naming
export const CDMX_BOROUGH_COORDS = MEXICO_STATE_COORDS;
export const CDMX_BOROUGHS = MEXICO_STATES;

export const CATALOG_CATEGORIES = [
  "Naturaleza",
  "Gastronomia",
  "Cultura",
  "Viajes Tranquilos",
] as const;
