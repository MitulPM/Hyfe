import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
 testDir:"./tests/e2e",testMatch:"landing-motion.spec.ts",workers:1,timeout:90000,retries:0,
 reporter:"line",
 use:{...devices["Desktop Chrome"],baseURL:"http://127.0.0.1:5173",screenshot:"only-on-failure",trace:"retain-on-failure",
 launchOptions:{args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]}},
 // Test the production Worker and exact prebuilt assets, not cold Vite HMR.
 webServer:{command:"pnpm exec wrangler dev --config build/server/wrangler.json --local --ip 127.0.0.1 --port 5173",url:"http://127.0.0.1:5173",reuseExistingServer:!process.env.CI,timeout:120000},
});
