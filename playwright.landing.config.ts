import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
 testDir:"./tests/e2e",testMatch:"landing-motion.spec.ts",workers:1,timeout:90000,retries:0,
 reporter:"line",
 use:{...devices["Desktop Chrome"],baseURL:"http://localhost:5173",screenshot:"only-on-failure",
 launchOptions:{args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]}},
 webServer:{command:"pnpm run dev --host 127.0.0.1",url:"http://localhost:5173",reuseExistingServer:!process.env.CI,timeout:120000},
});
