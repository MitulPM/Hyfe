import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const vertex=`
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vView;
void main(){
  vUv=uv;
  vec4 viewPosition=modelViewMatrix*vec4(position,1.0);
  vView=-viewPosition.xyz;
  vNormal=normalize(normalMatrix*normal);
  gl_Position=projectionMatrix*viewPosition;
}
`;
const fragment=`
uniform float uTime;
uniform float uPhase;
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vView;
void main(){
  float f=pow(1.0-abs(dot(normalize(vNormal),normalize(vView))),2.0);
  float wave=fract(vUv.x*1.6-uTime*.17+uPhase);
  float pulse=exp(-pow((wave-.5)*9.0,2.0));
  vec3 ink=vec3(.19,.35,.015);
  vec3 acid=vec3(.72,1.,.12);
  vec3 color=mix(ink,acid,clamp(f*.6+pulse*.9,.0,1.0));
  gl_FragColor=vec4(color*.66,.45+f*.25+pulse*.12);
}
`;

function roundedOutline(width:number,height:number,radius:number,y:number){
 const w=width/2,h=height/2,r=radius,pts:THREE.Vector3[]=[];
 for(let c=0;c<4;c++){
  const a=c*Math.PI/2;
  const cx=(c===0||c===3?w-r:-w+r),cz=(c<2?h-r:-h+r);
  for(let j=0;j<=8;j++){
   const t=a+j/8*Math.PI/2;
   pts.push(new THREE.Vector3(cx+Math.cos(t)*r,y,cz+Math.sin(t)*r));
  }
 }
 return new THREE.CatmullRomCurve3(pts,true,"centripetal",.2);
}

function ribbonGeometry(curve:THREE.CatmullRomCurve3,width:number){
 const positions:number[]=[],uv:number[]=[],indices:number[]=[];
 const count=72;
 for(let i=0;i<=count;i++){
  const t=i/count,p=curve.getPoint(t),tangent=curve.getTangent(t);
  const right=new THREE.Vector3(-tangent.z,0,tangent.x).normalize();
  const w=width*(1-.22*t);
  for(const sign of [-1,1]){
   const q=p.clone().addScaledVector(right,sign*w/2);
   positions.push(q.x,q.y,q.z);uv.push(t,sign===-1?0:1);
  }
  if(i<count){const k=i*2;indices.push(k,k+1,k+2,k+1,k+3,k+2);}
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
 geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}

export function mountCircuit(host:HTMLDivElement,onReady:()=>void,onFallback:()=>void,reduced:boolean,canvas:HTMLCanvasElement,context:WebGL2RenderingContext) {
 const renderer=new THREE.WebGLRenderer({canvas,context,alpha:true,antialias:true,powerPreference:"low-power"});
 renderer.setClearColor(0x000000,0);
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.35));
 renderer.transmissionResolutionScale=.65;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;
 renderer.toneMappingExposure=.77;
 const scene=new THREE.Scene();
 const camera=new THREE.PerspectiveCamera(36,1,.1,90);
 camera.position.set(5.9,4.3,6.5);camera.lookAt(0,.1,0);
 const pmrem=new THREE.PMREMGenerator(renderer);
 const environmentRoom=new RoomEnvironment();
 const env=pmrem.fromScene(environmentRoom,.05);
 scene.environment=env.texture;scene.environmentIntensity=.50;
 environmentRoom.dispose();pmrem.dispose();
 scene.add(new THREE.AmbientLight(0x8cae54,.54));
 const main=new THREE.DirectionalLight(0xc3f67d,1.35);main.position.set(2,7,5);scene.add(main);
 const rim=new THREE.DirectionalLight(0x9eff00,1.85);rim.position.set(-4,2.5,-4);scene.add(rim);
 const fill=new THREE.DirectionalLight(0xb9d68d,.55);fill.position.set(5,1,-2);scene.add(fill);
 const coreLight=new THREE.PointLight(0xa7ff08,3.6,6,1.8);coreLight.position.set(0,.4,0);scene.add(coreLight);
 const group=new THREE.Group();group.rotation.y=-.12;scene.add(group);
 const glass=new THREE.MeshPhysicalMaterial({color:0x3b590b,metalness:.04,roughness:.155,transmission:.71,thickness:.33,ior:1.46,specularColor:0xb1dc69,specularIntensity:.47,clearcoat:.4,clearcoatRoughness:.09,attenuationColor:0x8cff17,attenuationDistance:1.45,envMapIntensity:.63,transparent:false});
 const lowerGlass=new THREE.MeshPhysicalMaterial({color:0x2b3e0b,metalness:.10,roughness:.15,transmission:.54,thickness:.35,ior:1.48,specularColor:0x89b63e,specularIntensity:.45,clearcoat:.42,attenuationColor:0xa0ff27,attenuationDistance:1.0,envMapIntensity:.64});
 const edgeMaterial=new THREE.MeshBasicMaterial({color:0xb5ff31,toneMapped:true});
 const lineDark=new THREE.MeshBasicMaterial({color:0x4f7810,toneMapped:true});
 const layers:THREE.Group[]=[];
 for(let i=0;i<4;i++){
  const layer=new THREE.Group();layer.position.y=(i-1.5)*.38;
  const width=2.42-((i===3)? .12:0);
  const slab=new THREE.Mesh(new RoundedBoxGeometry(width,.24,2.12,6,.16),i===3?glass:lowerGlass);
  layer.add(slab);
  const outline=new THREE.Mesh(new THREE.TubeGeometry(roundedOutline(width-.11,2.01,.21,.121),64,.012,5,true),i===3?edgeMaterial:lineDark);layer.add(outline);
  const upper=new THREE.Mesh(new THREE.TubeGeometry(roundedOutline(width-.18,1.94,.2,-.115),64,.009,5,true),lineDark);layer.add(upper);
  group.add(layer);layers.push(layer);
 }
 const core=new THREE.Mesh(new RoundedBoxGeometry(1.18,.16,1.04,5,.12),new THREE.MeshStandardMaterial({color:0xb0f91e,emissive:0x72ff00,emissiveIntensity:.72,roughness:.25,metalness:.2}));
 core.position.y=.15;group.add(core);
 const capCore=new THREE.Mesh(new RoundedBoxGeometry(.87,.055,.79,5,.12),new THREE.MeshPhysicalMaterial({color:0x91d51a,metalness:.04,roughness:.16,transmission:.48,thickness:.2,specularColor:0xc4e982,specularIntensity:.4,clearcoat:.35,emissive:0x6fa700,emissiveIntensity:.14}));
 capCore.position.y=.755;group.add(capCore);
 const seams=new THREE.Group();group.add(seams);
 const ribbonGlass=new THREE.MeshPhysicalMaterial({color:0x416c0a,roughness:.18,metalness:.15,clearcoat:.5,clearcoatRoughness:.1,specularColor:0xa3d440,specularIntensity:.55,transmission:.32,thickness:.14,side:THREE.DoubleSide,envMapIntensity:.72});
 const ribbons:THREE.ShaderMaterial[]=[];
 const directions=[new THREE.Vector3(1,0,0),new THREE.Vector3(0,0,1),new THREE.Vector3(-1,0,0),new THREE.Vector3(0,0,-1)];
 directions.forEach((d,i)=>{
  const tangent=new THREE.Vector3(-d.z,0,d.x);
  const curve=new THREE.CatmullRomCurve3([
   d.clone().multiplyScalar(1.07).add(new THREE.Vector3(0,.25,0)),
   d.clone().multiplyScalar(1.6).add(new THREE.Vector3(0,.26,0)),
   d.clone().multiplyScalar(2.18).addScaledVector(tangent,.12).add(new THREE.Vector3(0,.07,0)),
   d.clone().multiplyScalar(2.8).addScaledVector(tangent,.40).add(new THREE.Vector3(0,-.47,0)),
   d.clone().multiplyScalar(4.0).addScaledVector(tangent,.69).add(new THREE.Vector3(0,-.92,0))
  ]);
  const ribbon=new THREE.Mesh(ribbonGeometry(curve,.66),ribbonGlass);seams.add(ribbon);
  const energy=new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms:{uTime:{value:0},uPhase:{value:i*.25}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
  ribbons.push(energy);
  for(const offset of [-.29,.29]){
   const edgePts=Array.from({length:50},(_,j)=>{const t=j/49;const p=curve.getPoint(t);const v=curve.getTangent(t);return p.addScaledVector(new THREE.Vector3(-v.z,0,v.x).normalize(),offset*(1-.22*t)).add(new THREE.Vector3(0,.012,0))});
   seams.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edgePts),64,.013,5),energy));
  }
 });
 renderer.domElement.className="neon-webgl";renderer.domElement.setAttribute("aria-hidden","true");host.appendChild(renderer.domElement);
 let disposed=false,visible=true,frame=0,last=0,elapsed=0,started=false,dirty=true;
 let px=0,py=0,x=0,y=0,scroll=0;
 const mq=window.matchMedia("(prefers-reduced-motion: reduce)");
 let manualPause=false;let staticMode=reduced;
 function resize(){if(disposed)return;const rect=host.getBoundingClientRect();if(!rect.width||!rect.height)return;renderer.setSize(rect.width,rect.height,false);camera.aspect=rect.width/rect.height;camera.zoom=rect.width<620? .92 : 1.06;camera.updateProjectionMatrix();dirty=true;requestDraw();}
 function pointer(e:PointerEvent){const rect=host.getBoundingClientRect();px=Math.max(-1,Math.min(1,(e.clientX-rect.left-rect.width/2)/(rect.width/2)));py=Math.max(-1,Math.min(1,(e.clientY-rect.top-rect.height/2)/(rect.height/2)));dirty=true;}
 function leave(){px=py=0;dirty=true;}
 function onScroll(){const rect=host.getBoundingClientRect();scroll=Math.max(0,Math.min(1,-rect.top/Math.max(1,rect.height)));dirty=true;}
 function draw(now:number){
  frame=0;if(disposed||!visible||document.hidden)return;
  if(!last)last=now;
  const delta=Math.min(.05,(now-last)/1000);last=now;
  if(!staticMode)elapsed+=delta;
  const t=staticMode?1.8:elapsed;
  x+=(px-x)*.075;y+=(py-y)*.075;
  group.rotation.y=-.16+(staticMode?0:x*.14+Math.sin(t*.43)*.075+scroll*.17);
  group.rotation.x=staticMode?0:y*.075;
  group.position.y=staticMode?0:Math.sin(t*.78)*.055+scroll*.16;
  for(let i=0;i<layers.length;i++)layers[i].position.y=(i-1.5)*(.38+(staticMode?0:Math.sin(t*.76)*.018));
  coreLight.intensity=3.6+(staticMode?0:Math.sin(t*1.3)*.35);
  for(const material of ribbons) material.uniforms.uTime.value=t;
  try{renderer.render(scene,camera)}catch{onFallback();return;}
  if(!started){started=true;onReady()}
  dirty=false;
  if(!staticMode)requestDraw();
 }
 function requestDraw(){if(!frame&&!disposed&&visible&&!document.hidden&&(!staticMode||dirty))frame=requestAnimationFrame(draw)}
 function visibility(){if(document.hidden){if(frame)cancelAnimationFrame(frame);frame=0;last=0;}else{dirty=true;requestDraw();}}
 function motionChanged(){staticMode=mq.matches||manualPause;last=0;dirty=true;requestDraw();}
 function contextLost(event:Event){event.preventDefault();onFallback();if(frame)cancelAnimationFrame(frame);frame=0;visible=false;}
 const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;last=0;if(!visible&&frame){cancelAnimationFrame(frame);frame=0;}else{dirty=true;requestDraw();}},{rootMargin:"64px"});
 const resizeObserver=new ResizeObserver(resize);
 observer.observe(host);resizeObserver.observe(host);
 host.addEventListener("pointermove",pointer,{passive:true});host.addEventListener("pointerleave",leave);
 window.addEventListener("scroll",onScroll,{passive:true});document.addEventListener("visibilitychange",visibility);
 mq.addEventListener("change",motionChanged);renderer.domElement.addEventListener("webglcontextlost",contextLost);
 resize();
 return {setPaused(value:boolean){manualPause=value;motionChanged();},dispose(){disposed=true;if(frame)cancelAnimationFrame(frame);observer.disconnect();resizeObserver.disconnect();host.removeEventListener("pointermove",pointer);host.removeEventListener("pointerleave",leave);window.removeEventListener("scroll",onScroll);document.removeEventListener("visibilitychange",visibility);mq.removeEventListener("change",motionChanged);renderer.domElement.removeEventListener("webglcontextlost",contextLost);
  const materials=new Set<THREE.Material>(),geometry=new Set<THREE.BufferGeometry>();
  scene.traverse(obj=>{if(obj instanceof THREE.Mesh){geometry.add(obj.geometry);if(Array.isArray(obj.material))obj.material.forEach(m=>materials.add(m));else materials.add(obj.material);}});
  geometry.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());env.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();
 }};
}
