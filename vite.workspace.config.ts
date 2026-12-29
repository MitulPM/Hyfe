import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
// Independent rendering harness, not part of the production Worker or route manifest.
export default defineConfig({plugins:[tailwindcss()],esbuild:{jsx:"automatic"},envDir:"tests/fixtures/workspace",server:{host:"127.0.0.1",port:5183,strictPort:true},build:{rollupOptions:{input:["tests/fixtures/workspace/index.html","tests/fixtures/workspace/carbon-catalogue.html"]},outDir:"/tmp/hyfe-workspace-fixture",emptyOutDir:true}});
