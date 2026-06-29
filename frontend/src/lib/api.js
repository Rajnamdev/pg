/**
 * Central API client — all calls go to the Express backend
 * Automatically includes cookies (credentials: 'include') for auth
 */

import { API_BASE } from './config.js'

const API_URL = API_BASE

async function request(endpoint, options = {}) {
  const url = `${API_URL}${endpoint}`

  const config = {
    credentials: 'include',                      // Send HttpOnly cookies
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  }

  const res  = await fetch(url, config)
  const data = await res.json()

  if (!res.ok) {
    const error = new Error(data.error || 'Something went wrong.')
    error.status = res.status
    error.data   = data
    throw error
  }

  return data.data
}

// ── Auth ────────────────────────────────────────────────────
export const authApi = {
  register: (body)  => request('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login:    (body)  => request('/auth/login',    { method: 'POST', body: JSON.stringify(body) }),
  logout:   ()      => request('/auth/logout',   { method: 'DELETE' }),
  me:       ()      => request('/auth/me'),
}

// ── PGs (public) ────────────────────────────────────────────
export const pgApi = {
  list:      (params = {}) => request(`/pgs?${new URLSearchParams(params)}`),
  featured:  ()            => request('/pgs/featured'),
  getBySlug: (slug)        => request(`/pgs/${slug}`),
  localities: ()           => request('/pgs/meta/localities'),
  inquiry:   (body)        => request('/pgs/inquiries', { method: 'POST', body: JSON.stringify(body) }),
}

// ── Owner ────────────────────────────────────────────────────
export const ownerApi = {
  // PGs
  myPgs:        ()       => request('/pgs/owner/my-pgs'),
  getPg:        (id)     => request(`/pgs/owner/${id}`),
  createPg:     (body)   => request('/pgs/owner/create',    { method: 'POST',   body: JSON.stringify(body) }),
  updatePg:     (id, b)  => request(`/pgs/owner/${id}`,     { method: 'PUT',    body: JSON.stringify(b) }),
  deletePg:     (id)     => request(`/pgs/owner/${id}`,     { method: 'DELETE' }),

  // Tenants
  tenants:      (pgId)   => request(`/owner/tenants${pgId ? `?pgId=${pgId}` : ''}`),
  addTenant:    (body)   => request('/owner/tenants',        { method: 'POST',   body: JSON.stringify(body) }),
  updateTenant: (id, b)  => request(`/owner/tenants/${id}`, { method: 'PATCH',  body: JSON.stringify(b) }),
  vacate:       (id)     => request(`/owner/tenants/${id}/vacate`, { method: 'PATCH' }),

  // Rent
  rent:         (p = {}) => request(`/owner/rent?${new URLSearchParams(p)}`),
  payRent:      (body)   => request('/owner/rent',           { method: 'POST',   body: JSON.stringify(body) }),
  genRent:      (body)   => request('/owner/rent/generate',  { method: 'POST',   body: JSON.stringify(body) }),

  // Notes
  notes:        ()       => request('/owner/notes'),
  addNote:      (body)   => request('/owner/notes',          { method: 'POST',   body: JSON.stringify(body) }),
  updateNote:   (id, b)  => request(`/owner/notes/${id}`,   { method: 'PUT',    body: JSON.stringify(b) }),
  deleteNote:   (id)     => request(`/owner/notes/${id}`,   { method: 'DELETE' }),
  pinNote:      (id)     => request(`/owner/notes/${id}/pin`,{ method: 'PATCH' }),
}

// ── Admin ────────────────────────────────────────────────────
export const adminApi = {
  dashboard:        ()          => request('/admin/dashboard'),
  allPgs:           (p = {})    => request(`/pgs/admin/all?${new URLSearchParams(p)}`),
  pgAction:         (id, body)  => request(`/pgs/admin/${id}/action`, { method: 'PATCH', body: JSON.stringify(body) }),
  allOwners:        (p = {})    => request(`/admin/owners?${new URLSearchParams(p)}`),
  ownerAction:      (id, body)  => request(`/admin/owners/${id}`,     { method: 'PATCH', body: JSON.stringify(body) }),
  inquiries:        (p = {})    => request(`/admin/inquiries?${new URLSearchParams(p)}`),
  markInquiryRead:  (id)        => request(`/admin/inquiries/${id}/read`, { method: 'PATCH' }),
}
