/**
 * nearby-localities.js
 * Geographic proximity map for Bhopal localities.
 * Used by the search API to suggest PGs from nearby areas
 * when the selected area has no results.
 */

export const NEARBY_MAP = {
  'loc-mp-nagar':        ['loc-habibganj', 'loc-indrapuri', 'loc-chuna-bhatti', 'loc-10-number', 'loc-tulsi-nagar'],
  'loc-habibganj':       ['loc-mp-nagar', 'loc-indrapuri', 'loc-chuna-bhatti', 'loc-katara-hills'],
  'loc-arera-colony':    ['loc-shahpura', 'loc-misrod', 'loc-kolar-road', 'loc-danish-nagar', 'loc-bawadiya-kalan'],
  'loc-kolar-road':      ['loc-arera-colony', 'loc-misrod', 'loc-shahpura', 'loc-trilanga', 'loc-danish-nagar'],
  'loc-bhel':            ['loc-govindpura', 'loc-piplani', 'loc-bairagarh', 'loc-karond'],
  'loc-shah-jahanabad':  ['loc-new-market', 'loc-bhopal-talkies', 'loc-jumerati', 'loc-kamla-park'],
  'loc-indrapuri':       ['loc-mp-nagar', 'loc-habibganj', 'loc-lalghati', 'loc-bag-sewania'],
  'loc-lalghati':        ['loc-indrapuri', 'loc-berasia-road', 'loc-ayodhya-bypass', 'loc-katara-hills'],
  'loc-shahpura':        ['loc-arera-colony', 'loc-kolar-road', 'loc-misrod', 'loc-danish-nagar'],
  'loc-new-market':      ['loc-shah-jahanabad', 'loc-bhopal-talkies', 'loc-shivaji-nagar', 'loc-kamla-park'],
  'loc-10-number':       ['loc-mp-nagar', 'loc-tulsi-nagar', 'loc-chuna-bhatti'],
  'loc-tulsi-nagar':     ['loc-10-number', 'loc-mp-nagar', 'loc-shivaji-nagar'],
  'loc-shivaji-nagar':   ['loc-tulsi-nagar', 'loc-new-market', 'loc-bhopal-talkies'],
  'loc-bhopal-talkies':  ['loc-shah-jahanabad', 'loc-new-market', 'loc-shivaji-nagar', 'loc-jumerati'],
  'loc-piplani':         ['loc-bhel', 'loc-govindpura', 'loc-bairagarh', 'loc-karond'],
  'loc-govindpura':      ['loc-piplani', 'loc-bhel', 'loc-bairagarh'],
  'loc-berasia-road':    ['loc-lalghati', 'loc-ayodhya-bypass', 'loc-karond'],
  'loc-misrod':          ['loc-arera-colony', 'loc-kolar-road', 'loc-shahpura', 'loc-trilanga'],
  'loc-karond':          ['loc-bhel', 'loc-piplani', 'loc-govindpura', 'loc-berasia-road'],
  'loc-bairagarh':       ['loc-bhel', 'loc-govindpura', 'loc-piplani'],
  'loc-danish-nagar':    ['loc-arera-colony', 'loc-shahpura', 'loc-kolar-road', 'loc-bawadiya-kalan'],
  'loc-katara-hills':    ['loc-habibganj', 'loc-lalghati', 'loc-indrapuri', 'loc-bag-sewania'],
  'loc-chuna-bhatti':    ['loc-mp-nagar', 'loc-habibganj', 'loc-10-number', 'loc-bag-sewania'],
  'loc-bag-sewania':     ['loc-indrapuri', 'loc-katara-hills', 'loc-chuna-bhatti', 'loc-lalghati'],
  'loc-airport-road':    ['loc-hoshangabad-rd', 'loc-govindpura', 'loc-piplani'],
  'loc-hoshangabad-rd':  ['loc-airport-road', 'loc-govindpura', 'loc-piplani'],
  'loc-bawadiya-kalan':  ['loc-arera-colony', 'loc-danish-nagar', 'loc-kolar-road'],
  'loc-trilanga':        ['loc-kolar-road', 'loc-misrod', 'loc-arera-colony'],
  'loc-ayodhya-bypass':  ['loc-lalghati', 'loc-berasia-road', 'loc-karond'],
  'loc-mandideep':       ['loc-hoshangabad-rd', 'loc-airport-road'],
  'loc-raisen-road':     ['loc-katara-hills', 'loc-habibganj', 'loc-mp-nagar'],
  'loc-kotra-sultanabad':['loc-shah-jahanabad', 'loc-new-market', 'loc-jumerati'],
  'loc-jumerati':        ['loc-shah-jahanabad', 'loc-bhopal-talkies', 'loc-kotra-sultanabad', 'loc-kamla-park'],
  'loc-kamla-park':      ['loc-shah-jahanabad', 'loc-jumerati', 'loc-new-market'],
  'loc-rohit-nagar':     ['loc-kolar-road', 'loc-arera-colony', 'loc-misrod'],
}

/**
 * Returns nearby locality IDs for a given locality ID.
 * Falls back to empty array if not found.
 */
export function getNearbyIds(localityId) {
  return NEARBY_MAP[localityId] ?? []
}
