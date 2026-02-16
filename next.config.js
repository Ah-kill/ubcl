/** @type {import('next').NextConfig} */
const nextConfig = {
  // output: 'export' only for production builds (Firebase Hosting static export)
  // In dev mode, API routes need to work without generateStaticParams()
  ...(process.env.NODE_ENV === 'production' ? { output: 'export' } : {}),
  trailingSlash: true,
  images: {
    unoptimized: true
  }
};

module.exports = nextConfig;
