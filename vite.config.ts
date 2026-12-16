import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { readFileSync } from "fs";

const { version } = JSON.parse(
  readFileSync(path.resolve(__dirname, "package.json"), "utf-8"),
);

export default defineConfig({
  base: "./",
  plugins: [react()],
  define: {
    __APP_VERSION__: JSON.stringify(version),
  },
  build: {
    outDir: "dist/renderer",
    // The bundled icon set (~3 MB, see src/lib/icons) is one big chunk on
    // purpose: it loads from disk, so its size doesn't matter like on the web.
    chunkSizeWarningLimit: 4000,
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, "index.html"),
        controller: path.resolve(__dirname, "controller.html"),
      },
    },
  },
});
