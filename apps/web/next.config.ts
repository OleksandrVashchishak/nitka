import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";
const usePolling =
  process.env.WATCHPACK_POLLING === "true" ||
  process.env.CHOKIDAR_USEPOLLING === "true";

const nextConfig: NextConfig = {
  // Next 16: production build = Turbopack; порожній turbopack глушить конфлікт з optional webpack
  turbopack: {},
  devIndicators: false,
  // Превʼю сайту в мобільній апці: емулятор і телефон у локальній мережі (лише dev)
  allowedDevOrigins: ["10.0.2.2", "192.168.*.*"],
  async redirects() {
    return [
      {
        source: "/moyi-pidryadnyky",
        destination: "/my-vendors",
        permanent: false,
      },
      {
        source: "/moyi-pidryadnyky/:path*",
        destination: "/my-vendors",
        permanent: false,
      },
    ];
  },
  // Локально не тримаємо fetch/data cache між реквестами
  ...(isDev
    ? {
        experimental: {
          staleTimes: {
            dynamic: 0,
            static: 30,
          },
        },
      }
    : {}),
  // Webpack polling лише коли явно увімкнено (WATCHPACK_POLLING / CHOKIDAR_USEPOLLING)
  ...(usePolling
    ? {
        webpack: (config: {
          watchOptions?: Record<string, unknown>;
        }) => {
          config.watchOptions = {
            ...config.watchOptions,
            poll: Number(process.env.WATCHPACK_POLL_INTERVAL || 1000),
            aggregateTimeout: 300,
            ignored: /node_modules/,
          };
          return config;
        },
      }
    : {}),
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "api.fatastudio.com",
        pathname: "/api/uploads/**",
      },
      {
        protocol: "http",
        hostname: "localhost",
        port: "3001",
        pathname: "/api/uploads/**",
      },
      {
        protocol: "http",
        hostname: "api",
        port: "3001",
        pathname: "/api/uploads/**",
      },
    ],
  },
};

export default nextConfig;
