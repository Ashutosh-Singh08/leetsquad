import type { NextConfig } from "next";

// Set when this deployment only serves pages and another one runs the API (see "Deploying" in the README).
const backendUrl = process.env.BACKEND_URL?.replace(/\/$/, "");

const nextConfig: NextConfig = {
  // The MCP client spawns the LeetCode server from node_modules, so neither can be bundled.
  serverExternalPackages: ["@modelcontextprotocol/sdk", "@jinzcdev/leetcode-mcp-server"],
  async rewrites() {
    // Proxying instead of calling the backend directly keeps the session cookie on this domain.
    // beforeFiles, because this app has the same API routes itself.
    const beforeFiles = backendUrl ? [{ source: "/api/:path*", destination: `${backendUrl}/api/:path*` }] : [];
    return { beforeFiles, afterFiles: [], fallback: [] };
  },
  turbopack: {
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
