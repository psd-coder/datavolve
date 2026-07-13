import { defineConfig } from "tsdown";

export default defineConfig({
  root: "src",
  entry: {
    index: "src/index.ts",
  },
  format: "esm",
  dts: true,
});
