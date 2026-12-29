import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
        exportSmoke: resolve(__dirname, "export-smoke.html"),
      },
    },
  },
  assetsInclude: ["**/*.wasm"],
  server: {
    proxy: {
      "/bible-com": {
        target: "https://www.bible.com",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/bible-com/, ""),
      },
    },
  },
});
