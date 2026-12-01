/** @type {import('next').NextConfig} */
const nextConfig = {
  // The site is content, not an application. A static export means it can be
  // served from a CDN, costs nothing to run, and cannot fall over on a busy
  // Saturday. In-cafe mode is client-side precisely so this stays possible.
  output: 'export',
  images: { unoptimized: true },
  trailingSlash: true,
};

export default nextConfig;
