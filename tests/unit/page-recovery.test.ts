import {describe,expect,it} from "vitest";
import {pageRecovery,safeRecoveryPath} from "../../app/domain/page-recovery";
describe("ordinary page recovery",()=>{
 it("respects private route boundaries and never displays internal error text",()=>{
  for(const status of [403,404])expect(pageRecovery(status,"private row identity","/app").title).toBe("This page isn’t available");
  expect(JSON.stringify(pageRecovery(500,"private row identity","/app"))).not.toContain("private row identity");
 });
 it("offers a fresh native sign-in instead of retrying OAuth callback credentials",()=>{
  expect(pageRecovery(500,"provider response","/auth/callback").href).toBe("/login");
  expect(safeRecoveryPath("/auth/callback","?code=private")).toBe("/login");
  expect(pageRecovery(401,"","/app").href).toBe("/login");
 });
 it("provides explicit recovery for stale loaded chunks without automatic resubmission",()=>{
  const result=pageRecovery(null,"Failed to fetch dynamically imported module: /assets/private.js","/app/events");
  expect(result.title).toBe("Hyfe has been updated");expect(result.description).toContain("Unsaved changes");expect(result.retry).toBe(true);expect(result.href).toBeNull();
  expect(safeRecoveryPath("/app/events","?workspace=participant")).toBe("/app/events?workspace=participant");
  expect(safeRecoveryPath("//outside.test","?x=1")).toBe("/login");
 });
 it("tells users to wait when requests are limited",()=>{expect(pageRecovery(429,"","/app").description).toContain("Wait a moment")});
});
