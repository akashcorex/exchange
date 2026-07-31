/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [
      { source: "/trade/:market", destination: "/", permanent: false },
      { source: "/trade", destination: "/", permanent: false },
      { source: "/markets", destination: "/", permanent: false },
    ];
  },
};

export default nextConfig;
