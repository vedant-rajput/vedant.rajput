import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

/*
  Preload the two font files the hero paints with (display and body, latin), so
  the name doesn't wait for the stylesheet to be parsed before its font starts
  downloading. The file names are hashed, so they're read from the bundle.
*/
const preloadFonts = (): Plugin => ({
  name: "preload-fonts",
  apply: "build",
  transformIndexHtml(_html, ctx) {
    return Object.keys(ctx.bundle ?? {})
      .filter((f) => /(bricolage-grotesque-latin-standard|geist-latin-wght)-normal-[\w-]+\.woff2$/.test(f))
      .map((f) => ({
        tag: "link",
        attrs: { rel: "preload", href: `/${f}`, as: "font", type: "font/woff2", crossorigin: "" },
        injectTo: "head" as const,
      }));
  },
});

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), preloadFonts()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          gsap: ["gsap"],
        },
      },
    },
  },
});
