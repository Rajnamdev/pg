/**
 * Hardcoded lat/lng coordinates for major Bhopal colleges.
 * Used by the distance calculator on PG cards and detail pages.
 * Source: approximate coordinates verified against Google Maps.
 */
export const BHOPAL_COLLEGES = [
  { name: 'MANIT',     fullName: 'Maulana Azad NIT',          lat: 23.2132, lng: 77.4316 },
  { name: 'LNCT',      fullName: 'LNCT Bhopal',               lat: 23.2618, lng: 77.4956 },
  { name: 'RGPV',      fullName: 'Rajiv Gandhi Proudyogiki',   lat: 23.2175, lng: 77.3972 },
  { name: 'SIRT',      fullName: 'Sagar Institute of Research',lat: 23.3027, lng: 77.4690 },
  { name: 'BU',        fullName: 'Barkatullah University',     lat: 23.2197, lng: 77.4135 },
  { name: 'SAGE',      fullName: 'SAGE University',            lat: 23.2789, lng: 77.4831 },
  { name: 'IIT Bhopal',fullName: 'IIT Bhopal',                lat: 23.1142, lng: 77.3026 },
  { name: 'AIIMS',     fullName: 'AIIMS Bhopal',               lat: 23.1991, lng: 77.3448 },
  { name: 'LNME',      fullName: 'LNME Bhopal',                lat: 23.2478, lng: 77.4532 },
  { name: 'IIST',      fullName: 'Indian Institute of Science Technology', lat: 23.2145, lng: 77.3959 },
]

/**
 * Lookup a college by name (case-insensitive, partial match).
 * @param {string} name
 * @returns {{ name, fullName, lat, lng } | null}
 */
export function findCollege(name) {
  if (!name) return null
  const upper = name.toUpperCase().trim()
  return BHOPAL_COLLEGES.find(c =>
    c.name.toUpperCase() === upper ||
    c.fullName.toUpperCase().includes(upper) ||
    upper.includes(c.name.toUpperCase())
  ) ?? null
}
