import path from 'path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  outputFileTracingRoot: path.join(__dirname, '../../'),
  transpilePackages: ['@ekhamari/shared'],
  devIndicators: false,
  poweredByHeader: false,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
