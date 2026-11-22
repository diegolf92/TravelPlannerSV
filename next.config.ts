import { networkInterfaces } from "node:os";
import type { NextConfig } from "next";

/**
 * This PC's own LAN IPv4 addresses (e.g. 192.168.31.56), read when the dev
 * server starts. A phone that opens http://<that address>:3000 sends it as
 * its Origin, and `next dev` rejects dev resources from origins not listed in
 * allowedDevOrigins — including the HMR websocket, without which the client
 * never hydrates (the planner renders but no button works). A hard-coded IP
 * broke as soon as the router assigned the PC a new one.
 */
function lanAddresses(): string[] {
  return Object.values(networkInterfaces())
    .flat()
    .filter((iface) => iface !== undefined && iface.family === "IPv4" && !iface.internal)
    .map((iface) => iface!.address);
}

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  // Dev only (ignored by `next build` / `next start`): lets phones on the
  // local network use the dev server through this PC's LAN address.
  allowedDevOrigins: lanAddresses(),
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
