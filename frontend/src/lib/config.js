/**
 * Central frontend configuration
 * Import API_BASE from here instead of using process.env.NEXT_PUBLIC_API_URL directly.
 * The fallback ensures fetch URLs are never `undefined/...` in any environment.
 */
export const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'
