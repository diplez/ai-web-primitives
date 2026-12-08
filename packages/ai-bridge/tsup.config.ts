// © 2026 diplez. All rights reserved.
import { defineConfig } from "tsup";

export default defineConfig({
  // Entradas públicas: index y ag-ui (sin dependencias) y a2ui (usa @a2ui/web_core, opcional).
  entry: ["src/index.ts", "src/ag-ui.ts", "src/a2ui.ts"],
  format: ["esm"],
  dts: true,
  sourcemap: true,
  clean: true,
  splitting: true,
  target: "es2021",
  // Dependencias opcionales: las pone la app que usa el catálogo A2UI.
  external: [/^@a2ui\//, "lit", /^lit\//, "zod"],
});
