import type { NextConfig } from 'next'

const backend = process.env.API_UPSTREAM || 'http://localhost:3002'

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: '/uploads/:path*',
        destination: `${backend}/uploads/:path*`,
      },
      {
        source: '/health',
        destination: `${backend}/health`,
      },
    ]
  },
}

export default nextConfig
