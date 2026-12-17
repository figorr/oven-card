import resolve from "@rollup/plugin-node-resolve";
import commonjs from "@rollup/plugin-commonjs";
import json from "@rollup/plugin-json";
import terser from "@rollup/plugin-terser";

export default [
  {
    input: "src/oven-card.js",
    output: {
      file: "dist/oven-card.js",
      format: "es",
      sourcemap: false,
    },
    external: [],
    plugins: [resolve({ browser: true }), commonjs(), json(), terser()],
  },
  {
    input: "src/oven-card-editor.js",
    output: {
      file: "dist/oven-card-editor.js",
      format: "es",
      sourcemap: false,
    },
    external: [],
    plugins: [resolve({ browser: true }), commonjs(), json(), terser()],
  },
];
