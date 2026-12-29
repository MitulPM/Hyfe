import {defineConfig,devices} from "@playwright/test";
if(process.env.VITE_SUPABASE_URL!=="http://127.0.0.1:54321"||!process.env.VITE_SUPABASE_ANON_KEY||!process.env.HYFE_LOCAL_SERVICE_ROLE_KEY)throw new Error("Stage A must use an isolated local Supabase stack and local test credentials.");
export default defineConfig({
 testDir:"./tests/e2e",testMatch:"stage-a-isolated.spec.ts",workers:1,timeout:240000,retries:0,reporter:"line",
 projects:[{name:"chromium",use:{...devices["Desktop Chrome"]}}],
 use:{actionTimeout:10000,navigationTimeout:20000,baseURL:"http://127.0.0.1:5173",screenshot:"off",trace:"off",video:"off"},
 webServer:{command:"pnpm exec wrangler dev --config build/server/wrangler.json --local --ip 127.0.0.1 --port 5173",url:"http://127.0.0.1:5173",reuseExistingServer:false,timeout:120000}
});
