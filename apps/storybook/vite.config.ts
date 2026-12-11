import path from "node:path";

import { paraglideVitePlugin } from "@inlang/paraglide-js";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const web = path.resolve(import.meta.dirname, "../web");
const ui = path.resolve(import.meta.dirname, "../../packages/ui/src");

export default defineConfig({
  optimizeDeps: {
    entries: ["src/**/*.stories.tsx", ".storybook/preview.tsx"],
  },
  plugins: [
    paraglideVitePlugin({
      cookieName: "PARAGLIDE_LOCALE",
      emitTsDeclarations: true,
      outdir: path.join(web, "src/paraglide"),
      outputStructure: "message-modules",
      project: path.join(web, "project.inlang"),
      strategy: ["cookie", "preferredLanguage", "baseLocale"],
    }),
    tailwindcss(),
    react(),
  ],
  resolve: {
    alias: [
      { find: "@", replacement: `${web}/src` },
      ...["components", "hooks", "lib"].map((folder) => ({
        find: `@freenary/ui/${folder}`,
        replacement: `${ui}/${folder}`,
      })),
    ],
    dedupe: [
      "react",
      "react-dom",
      "@tanstack/react-router",
      "motion",
      "next-themes",
      "temporal-polyfill",
    ],
  },
  tsconfig: "tsconfig.json",
});
