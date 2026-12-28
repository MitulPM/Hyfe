import { defineConfig, devices } from "@playwright/test";
export default defineConfig({testDir:"./tests/e2e",testMatch:"workspace-design.spec.ts",workers:2,timeout:30000,retries:0,reporter:"line",
 projects:[{name:"chromium",use:{...devices["Desktop Chrome"],...(process.env.WORKSPACE_SYSTEM_CHROMIUM?{launchOptions:{executablePath:process.env.WORKSPACE_SYSTEM_CHROMIUM}}:{})}},{name:"firefox",use:{...devices["Desktop Firefox"]}}],
 use:{baseURL:"http://127.0.0.1:5183",screenshot:"only-on-failure",trace:"retain-on-failure"},webServer:{command:"pnpm exec vite --config vite.workspace.config.ts",url:"http://127.0.0.1:5183/tests/fixtures/workspace/",reuseExistingServer:!process.env.CI,timeout:60000}});
