// © 2026 diplez. All rights reserved.
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// La prueba de integración usa los componentes reales desde su código fuente, así no depende de
// que los otros paquetes estén compilados (en CI los tests corren antes del build).
const source = (name: string) => fileURLToPath(new URL(`../${name}/src/index.ts`, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@diplez/ai-agent-ui": source("ai-agent-ui"),
      "@diplez/ai-web-primitives": source("ai-web-primitives"),
      "@diplez/ai-steer-ui": source("ai-steer-ui"),
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
  },
});
