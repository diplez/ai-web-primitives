// © 2026 diplez. All rights reserved.
import { defineConfig } from "tsup";

export default defineConfig({
  // Entradas públicas: todo (index) y el adaptador AG-UI por separado (ag-ui).
  entry: ["src/index.ts", "src/ag-ui.ts"],
  format: ["esm"],
  dts: true,
  sourcemap: true,
  clean: true,
  splitting: true,
  target: "es2021",
});
