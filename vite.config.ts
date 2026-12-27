import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { nitro } from "nitro/vite";

export default defineConfig(({ command, isPreview }) => ({
  resolve: { tsconfigPaths: true },
  plugins: [
    tailwindcss(),
    tanstackStart(),
    ...(command === "build" || isPreview ? [
          nitro({
            preset: process.env.NITRO_PRESET || "vercel",
            routeRules: {
              "/**": {
                headers: {
                  "x-content-type-options": "nosniff",
                  "x-frame-options": "DENY",
                  "referrer-policy": "strict-origin-when-cross-origin",
                },
              },
            },
          }),
        ] : []),
    viteReact(),
  ],
}));
