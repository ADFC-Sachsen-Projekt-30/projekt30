import { defineConfig } from "vite";
import preact from "@preact/preset-vite";

export default defineConfig({
  base: process.env.VITE_BASE_PATH ?? "/projekt30/",
  plugins: [preact()],
  server: {
    allowedHosts: [".ngrok-free.app"],
  },
});
