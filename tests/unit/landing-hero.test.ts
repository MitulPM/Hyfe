import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect,test } from "vitest";
import { HeroSculpture,glassLightVariation } from "../../app/components/hero-sculpture";
test("SSR has an actual geometric fallback without static banner assets",()=>{
 const html=renderToStaticMarkup(createElement(HeroSculpture));
 expect(html).toContain('data-renderer="css"');
 expect(html.match(/neon-fallback-layer/g)).toHaveLength(4);
 expect(html).toContain('neon-fallback-core');
 expect(html).not.toMatch(/<img|hyfe-hero\.svg/);
 expect(html).toContain('aria-hidden="true"');
});

test("each lighting pass varies within bounded angles and travel",()=>{
 expect(glassLightVariation(()=>0)).toEqual({"--light-turn-a":"8deg","--light-turn-b":"-23deg","--light-turn-c":"14deg","--light-turn-d":"-18deg","--light-travel-a":"78%","--light-travel-b":"-36%","--light-travel-c":"46%","--light-lift-a":"-9%","--light-lift-b":"-6%","--light-lift-c":"2%"});
 expect(glassLightVariation(()=>1)).toEqual({"--light-turn-a":"19deg","--light-turn-b":"-12deg","--light-turn-c":"26deg","--light-turn-d":"-7deg","--light-travel-a":"96%","--light-travel-b":"-21%","--light-travel-c":"70%","--light-lift-a":"-4%","--light-lift-b":"2%","--light-lift-c":"8%"});
 expect(glassLightVariation(()=>.3)).not.toEqual(glassLightVariation(()=>.7));
});
