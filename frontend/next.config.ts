import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'lokalkaam-uploads.s3.ap-south-1.amazonaws.com' },
      { protocol: 'https', hostname: 'lh3.googleusercontent.com' },
    ],
  },
  // Allow backend API rewrites in dev (optional — frontend uses NEXT_PUBLIC_API_URL directly)
  async rewrites() {
    return [];
  },
};

export default nextConfig;
