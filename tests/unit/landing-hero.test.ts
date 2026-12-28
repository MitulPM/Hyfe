import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect,test } from "vitest";
import { HeroSculpture } from "../../app/components/hero-sculpture";
test("SSR has an actual geometric fallback without static banner assets",()=>{
 const html=renderToStaticMarkup(createElement(HeroSculpture));
 expect(html).toContain('data-renderer="css"');
 expect(html.match(/neon-fallback-layer/g)).toHaveLength(4);
 expect(html).toContain('neon-fallback-core');
 expect(html).not.toMatch(/<img|hyfe-hero\.svg/);
 expect(html).toContain('aria-hidden="true"');
});
