// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

export default defineConfig({
  nitro: { preset: "vercel" },
  vite: {
    plugins: [
      {
        name: "remove-missing-react-router-sourcemap-references",
        enforce: "pre",
        apply: "serve",
        load(id) {
          if (
            !/[/\\]node_modules[/\\]@tanstack[/\\]react-router[/\\]dist[/\\]esm[/\\].+\.js(?:\?.*)?$/.test(
              id,
            )
          ) {
            return null;
          }

          return {
            code: readFileSync(id.replace(/\?.*$/, ""), "utf8").replace(
              /^\s*\/\/# sourceMappingURL=.*$/gm,
              "",
            ),
            map: null,
          };
        },
      },
    ],
    resolve: {
      alias: [
        {
          find: /^@tanstack\/react-router$/,
          replacement: resolve("node_modules/@tanstack/react-router/dist/esm/index.js"),
        },
      ],
    },
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
