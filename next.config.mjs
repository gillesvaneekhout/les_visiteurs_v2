/** @type {import('next').NextConfig} */
const nextConfig = {
  // Wave 7f: allow user-uploaded avatars served from Supabase Storage.
  // Without this whitelist next/image refuses remote URLs (security —
  // it could otherwise be abused as an open proxy). Hostname pattern
  // matches our project's storage domain only.
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
};

export default nextConfig;
