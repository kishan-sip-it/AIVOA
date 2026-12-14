import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Local dev runs on 5199. The deployed API only allows a fixed list of
// origins, so the dev server proxies /api to it. Run with
// VITE_API_BASE_URL=http://localhost:5199 npm run dev
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5199,
    proxy: {
      "/api": { target: "https://aivoa-api.vercel.app", changeOrigin: true },
    },
  },
});
