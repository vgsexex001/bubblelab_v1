/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [{ source: "/register", destination: "/signup", permanent: true }];
  },
};

export default nextConfig;
