/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true
  },
  webpack: (config, { isServer }) => {
    if (isServer) {
      // Handle firebase-admin and its dependencies for Cloud Functions
      const existingExternals = Array.isArray(config.externals)
        ? config.externals
        : config.externals
        ? [config.externals]
        : [];

      config.externals = [
        ...existingExternals,
        ({ request }, callback) => {
          // Externalize firebase-admin and all its sub-paths
          if (request && /^firebase-admin(\/.*)?$/.test(request)) {
            return callback(null, `commonjs ${request}`);
          }
          // Let Next.js bundle @opentelemetry/api and other dependencies normally
          callback();
        }
      ];
    }
    return config;
  }
};

module.exports = nextConfig;
