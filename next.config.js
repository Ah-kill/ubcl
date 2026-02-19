/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true
  },
  serverExternalPackages: ['firebase-admin'],
  webpack: (config, { isServer }) => {
    if (isServer) {
      // Ensure ALL firebase-admin sub-paths are treated as external (not bundled).
      // serverExternalPackages only matches exact package names, so firebase-admin/app
      // and firebase-admin/auth would still get bundled into separate module registries,
      // causing "The default Firebase app does not exist" errors.
      const existingExternals = Array.isArray(config.externals)
        ? config.externals
        : config.externals
        ? [config.externals]
        : [];

      config.externals = [
        ...existingExternals,
        ({ request }, callback) => {
          if (request && /^firebase-admin(\/.*)?$/.test(request)) {
            return callback(null, `commonjs ${request}`);
          }
          callback();
        }
      ];
    }
    return config;
  }
};

module.exports = nextConfig;
