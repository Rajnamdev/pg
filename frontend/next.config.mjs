import { fileURLToPath } from 'url'
import path from 'path'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {
    root: path.resolve(__dirname, '../'),
  },

  // Never expose source maps in production builds (security: prevents code reading)
  productionBrowserSourceMaps: false,

  // Proxy /api/* → backend at localhost:5000/api/*
  // This means localhost:3000/api/pgs works the same as localhost:5000/api/pgs
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'}/:path*`,
      },
      {
        source: '/health',
        destination: 'http://localhost:5000/health',
      },
    ]
  },
}

export default nextConfig
