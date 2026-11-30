import { copyFileSync, mkdirSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const root = dirname(fileURLToPath(import.meta.url));
mkdirSync(join(root, "public/vendor"), { recursive: true });
copyFileSync(join(root, "node_modules/phaser/dist/phaser.min.js"), join(root, "public/vendor/phaser.min.js"));

/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [{ source: "/register", destination: "/signup", permanent: true }];
  },
  webpack: (config, { isServer }) => {
    if (!isServer) {
      const current = config.externals;
      const list = Array.isArray(current) ? current : current ? [current] : [];
      list.push(({ request }, callback) => {
        if (request === "phaser") return callback(null, "window Phaser");
        callback();
      });
      config.externals = list;
    }
    return config;
  },
};

export default nextConfig;
