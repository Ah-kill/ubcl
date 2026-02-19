/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true
  },
  serverExternalPackages: ['firebase-admin', 'firebase-admin/app', 'firebase-admin/auth']
};

module.exports = nextConfig;
