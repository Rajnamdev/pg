import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // Use Node test environment (no browser globals)
    environment: 'node',

    // ESM support — project already uses "type": "module"
    globals: true,

    // Don't run real DB — prisma client is mocked per test file
    setupFiles: ['./src/tests/setup.js'],

    // Treat test files in any tests/ subdirectory
    include: ['src/tests/**/*.test.js'],

    // Run tests sequentially to avoid port conflicts with supertest
    // Note: poolOptions was removed in Vitest 4 — these are now top-level options
    pool: 'forks',
    forks: { singleFork: true },
  },
})
