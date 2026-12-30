const Visual=(()=>{
const maps=materialPNGs.map(url=>{let m=new T.TextureLoader().load(url);m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=4;return m})
let gi,sky,metal,lightning,moon,slots=[],panes=[],scatter=[],pending=false
const ceiling=(i,j)=>(j===7&&i>=7&&i<=9)||(j===16&&i===16)||(j===28&&i===11)||(j===10&&i===19)||(j===18&&i===28)
function nightSky(){
let data=new Uint16Array(512*256*4),f=T.DataUtils.toHalfFloat
for(let j=0;j<256;j++)for(let i=0;i<512;i++){
let elev=(j/256-.5)*Math.PI,az=2*Math.PI*(i/512-.5)
let x=Math.cos(elev)*Math.cos(az),z=Math.cos(elev)*Math.sin(az),y=Math.sin(elev),d=Math.hypot(x-.055,y-.926,z+.373)
let glow=1.85*Math.exp(-5*d)+(d<.042?25:0),h=Math.max(0,1-Math.abs(y)),cl=.6+.12*Math.sin(8*x+Math.sin(13*z))+.07*Math.cos(22*z+9*x)
let lum=y>0?(.032+.27*h*h*h)*cl+glow:.013
data.set([f(lum*.42),f(lum*.72),f(lum),f(1)],(j*512+i)*4)}
let texture=new T.DataTexture(data,512,256,T.RGBAFormat,T.HalfFloatType)
texture.mapping=T.EquirectangularReflectionMapping;texture.magFilter=texture.minFilter=T.LinearFilter;texture.needsUpdate=true
return texture}
function init(){
sky=nightSky();let pm=new T.PMREMGenerator(renderer)
scene.environment=pm.fromEquirectangular(sky).texture;pm.dispose()
scene.background=sky
let ar=new Uint8Array(Lab.W*Lab.H*4)
gi=new T.DataTexture(ar,Lab.W,Lab.H);gi.magFilter=gi.minFilter=T.LinearFilter;gi.needsUpdate=true
moon=new T.SpotLight(0xa4dafa,220,24,.38,.6,1.7);scene.add(moon,moon.target)
lightning=new T.DirectionalLight(0x9fbdef,0);lightning.position.set(2,8,-3);scene.add(lightning)
}
function windowAt(x,z,obj,steel,black){
slots.push({x,z})
for(let sign of [-1,1]){
obj(x+sign*1.92,4.47,z,.17,1.13,4,steel)
obj(x,4.47,z+sign*1.92,4,1.13,.15,steel)
obj(x+sign*1.88,3.99,z,.23,.18,4,black)
obj(x,3.99,z+sign*1.88,4,.18,.23,black)}
for(let n=-2;n<=2;n++)obj(x+n*.76,4.72,z,.072,.14,4,black)
for(let n=-1;n<=1;n++)obj(x,4.72,z+n*1.1,4,.135,.065,black)
let pane=new T.Mesh(new T.PlaneGeometry(3.72,3.72),new T.MeshPhysicalMaterial({color:0x548196,roughness:.25,metalness:.1,normalMap:maps[1],normalScale:new T.Vector2(.19,.19),opacity:.27,transparent:true,side:T.DoubleSide,depthWrite:false}))
pane.position.set(x,4.79,z);pane.rotation.x=Math.PI/2;scene.add(pane);panes.push(pane)
bulbs.push({x,z,y:3.82,c:0x94ceff,power:22})
}
function bake(){
const W=Lab.W,H=Lab.H,field=new Float32Array(W*H*3)
for(let b of bulbs){
let i=Lab.key(b)*3,c=new T.Color(b.c)
field[i]+=c.r*b.power;field[i+1]+=c.g*b.power;field[i+2]+=c.b*b.power}
let indirect=new Float32Array(field.length),direct=field.slice()
for(let k=0;k<7;k++){
let next=new Float32Array(field.length)
for(let i=0;i<W*H;i++){
if(Lab.map[Math.floor(i/W)][i%W]!=='.')continue
for(let j of [i-1,i+1,i-W,i+W]){
let block=Lab.map[Math.floor(j/W)][j%W]==='#'
for(let c=0;c<3;c++)next[i*3+c]+=direct[(block?i:j)*3+c]*(block?.118:.179)}}
for(let i=0;i<field.length;i++)indirect[i]+=next[i];direct=next}
for(let i=0;i<W*H;i++){
let wall=Lab.map[Math.floor(i/W)][i%W]==='#',b=0
if(!wall)for(let j of [i+W,i-W,i-1,i+1])if(Lab.map[Math.floor(j/W)][j%W]==='#')b++
for(let c=0;c<3;c++)gi.image.data[4*i+c]=Math.min(255,indirect[3*i+c]*9)
gi.image.data[4*i+3]=wall?54:255-b*17}
gi.needsUpdate=true
}
function material(c){
let brushed=[0x273640,0x10171c,0x182125,0x344451,0x87533c].includes(c)
let m=new T.MeshStandardMaterial({color:c,map:maps[0],metalness:1,roughness:1,roughnessMap:maps[2],metalnessMap:maps[2],normalMap:maps[1],normalScale:new T.Vector2(.42,.42),envMapIntensity:.45})
m.userData.steel=brushed
m.onBeforeCompile=s=>{
s.uniforms.bounce={value:gi}
s.uniforms.bare={value:brushed?1:0}
s.vertexShader='varying vec3 surfacePos;\n'+s.vertexShader.replace('#include <project_vertex>',`
vec4 basePosition=vec4(transformed,1.);
#ifdef USE_INSTANCING
basePosition=instanceMatrix*basePosition;
#endif
surfacePos=(modelMatrix*basePosition).xyz;
#include <project_vertex>`)
s.fragmentShader='varying vec3 surfacePos; uniform sampler2D bounce; uniform float bare;\n'+s.fragmentShader.replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
metalnessFactor=mix(metalnessFactor,0.79+0.2*metalnessFactor,bare);
roughnessFactor=clamp(mix(roughnessFactor,1.-texture2D(roughnessMap,vRoughnessMapUv).r,.5)-.18*bare,.16,.94);`)
.replace('#include <opaque_fragment>',`vec4 lightGrid=texture2D(bounce,(surfacePos.xz+2.)/vec2(196.,148.));
outgoingLight+=lightGrid.rgb*diffuseColor.rgb*.42;
outgoingLight*=mix(.56,1.,lightGrid.a);
#include <opaque_fragment>`)}
return m}
function update(me,t){
let nearest=slots.reduce((a,b)=>Lab.dist(a,me)<Lab.dist(b,me)?a:b)
let d=Lab.dist(nearest,me),flash=Math.pow(Math.max(0,Math.sin(t*.217+2.56)),85)*Math.pow(Math.max(0,Math.cos(t*11)),7)
moon.position.set(nearest.x+.4,8.8,nearest.z-2.7);moon.target.position.set(nearest.x-.27,0,nearest.z+1.73)
moon.intensity=d<12?(160+flash*330)*Math.min(1,(12-d)/5):0
lightning.intensity=flash*Math.max(0,1-d/12)*.72
return flash}
function getGI(){return gi}
return {maps,ceiling,init,windowAt,bake,material,update,getGI}
})()
