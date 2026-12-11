import { defineConfig } from "tsdown";

export default defineConfig({
  clean: true,
  deps: {
    alwaysBundle: [/@freenary\/.*/u],
  },
  dts: false,
  entry: {
    "codemode-sandbox": "../../packages/api/src/assistant/codemode-sandbox.ts",
    index: "./src/index.ts",
  },
  format: "esm",
  outDir: "./dist",
  report: false,
});
