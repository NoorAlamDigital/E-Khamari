import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  transpilePackages: ['@ekhamari/shared'],
  devIndicators: false,
};

export default nextConfig;
