// Vite build configuration for the LearnChinese PWA.
import { defineConfig } from "vitest/config";
import vue from "@vitejs/plugin-vue";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  base: "./",
  publicDir: "Public",
  plugins: [
    vue(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["Icon.svg"],
      manifest: {
        name: "LearnChinese",
        short_name: "LearnChinese",
        description: "Sound-first Mandarin trainer for Japanese speakers",
        theme_color: "#b3261e",
        background_color: "#fffbfe",
        display: "standalone",
        start_url: ".",
        icons: [
          { src: "Icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
          { src: "Icon192.png", sizes: "192x192", type: "image/png" },
          { src: "Icon512.png", sizes: "512x512", type: "image/png" },
        ],
      },
    }),
  ],
  test: {
    environment: "node",
    include: ["Tests/**/*.test.ts"],
  },
});
