/**
 * Shared JWT secret configuration.
 *
 * Import `JWT_SECRET_BYTES` from here instead of duplicating the
 * fail-fast guard and TextEncoder call in every file that signs/verifies tokens.
 *
 * Behaviour:
 *  - In production: crashes if JWT_SECRET is missing — avoids running with an
 *    insecure dev key in a live environment.
 *  - In dev/test: falls back to a clearly-named placeholder so local development
 *    works without a .env file.
 */

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  console.error('[FATAL] JWT_SECRET environment variable is not set. Refusing to start in production.')
  process.exit(1)
}

export const JWT_SECRET_BYTES = new TextEncoder().encode(
  process.env.JWT_SECRET || 'bhopalpg-jwt-secret-dev-only-unsafe'
)
