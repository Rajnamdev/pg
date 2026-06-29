/**
 * Test environment setup
 * Sets the minimum environment variables needed so app.js can boot
 * WITHOUT hitting a real database or crashing on missing secrets.
 */
process.env.JWT_SECRET        = 'test-secret-not-for-production'
process.env.NODE_ENV          = 'test'           // prevents the production fail-fast guard
process.env.DATABASE_URL      = 'postgresql://test:test@localhost/test_never_used'
process.env.CLIENT_URL        = 'http://localhost:3000'
process.env.CLOUDINARY_CLOUD  = 'test'
process.env.CLOUDINARY_KEY    = 'test'
process.env.CLOUDINARY_SECRET = 'test'
