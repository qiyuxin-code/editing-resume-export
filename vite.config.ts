import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    allowedHosts: [".ngrok-free.dev", ".ngrok.io", ".ngrok.app"],
    proxy: {
      "/api/resume/import": {
        target: "http://127.0.0.1:3081",
        changeOrigin: true,
      },
      // AI 后端:转发到本地 DSH 运行时(127.0.0.1:3080)
      "/api": {
        target: "http://127.0.0.1:3080",
        changeOrigin: true,
      },
    },
  },
});
