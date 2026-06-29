/**
 * Haversine distance between two lat/lng points.
 * Returns distance in kilometres, rounded to 1 decimal.
 */
export function getDistanceKm(lat1, lng1, lat2, lng2) {
  const R = 6371 // Earth radius in km
  const toRad = deg => (deg * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return Math.round(R * c * 10) / 10
}

/**
 * Format a distance value for display.
 * < 1 km → "850 m", ≥ 1 km → "1.2 km"
 */
export function formatDistance(km) {
  if (km < 1) return `${Math.round(km * 1000)} m`
  return `${km} km`
}
