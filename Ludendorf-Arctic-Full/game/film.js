// Fullscreen passes operate in linear light. Tone mapping is applied once, on final output.
const Film=(()=>{
let main,extract,bloom,aux,blur,shade,composite,quad,prev=new T.Matrix4(),valid=false,scale=1,frames=0,start=0,avg=0,adaptAt=0,fps=0,full=false,precision,frame=0
const view=new T.OrthographicCamera(-1,1,1,-1,0,1),pass=new T.Scene(),u={}
function shader(source){return new T.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`
varying vec2 v;
uniform sampler2D frameTex,depthTex,lightTex,effects;
uniform vec2 px,axis;
uniform mat4 projection,invProj,history;
uniform float high,cinema,blurTime,fogDensity,focusRange;
float distanceZ(vec2 uv){float d=texture2D(depthTex,uv).x;return projection[3][2]/(d*2.-1.+projection[2][2]);}
vec3 positionAt(vec2 uv){float z=distanceZ(uv);return vec3((uv*2.-1.)*z/vec2(projection[0][0],projection[1][1]),-z);}
vec2 projectPoint(vec3 p){vec4 q=projection*vec4(p,1.);return q.xy/q.w*.5+.5;}
vec3 sampleScene(vec2 uv){return texture2D(frameTex,uv).rgb;}
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
`+source})}
function init(){
full=renderer.capabilities.isWebGL2;precision=full&&renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType
if(!full)return
let target=(depth=false)=>new T.WebGLRenderTarget(1,1,{type:precision,depthBuffer:depth,stencilBuffer:false})
main=target(true);main.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType)
extract=target();bloom=target();aux=target()
for(let [k,value] of Object.entries({frameTex:main.texture,depthTex:main.depthTexture,lightTex:extract.texture,effects:aux.texture,axis:new T.Vector2(),px:new T.Vector2(),projection:cam.projectionMatrix,invProj:cam.projectionMatrixInverse,history:new T.Matrix4(),high:1,cinema:1,blurTime:0,fogDensity:.012,focusRange:8}))u[k]={value}
quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false;pass.add(quad)
blur=shader(`void main(){
vec3 c=vec3(0.);
for(int i=-4;i<=4;i++){
float x=float(i);vec3 s=texture2D(lightTex,v+x*axis).rgb;
if(axis.x>0.)s*=smoothstep(.28,.99,max(s.r,max(s.g,s.b)));
c+=min(s,vec3(5.))*exp(-x*x*.12);}
gl_FragColor=vec4(c*.208,1.);}`)
shade=shader(`
void main(){
vec3 p=positionAt(v);float z=-p.z;
vec3 dx=dFdx(p),dy=dFdy(p);vec3 n=normalize(cross(dx,dy));
float ao=0.;vec3 spec=vec3(0.);
if(high>.5&&z<23.&&z>.45){
vec2 dir=vec2(.872,.49);
for(int j=0;j<10;j++){
dir=mat2(-.737,.676,-.676,-.737)*dir;
vec2 offset=dir*vec2(projection[0][0],projection[1][1])*(.044+float(j)*.021)/max(.8,z);
vec3 d=positionAt(v+offset)-p;float l=length(d);
ao+=max(0.,dot(n,d)/(l+.0001)-.10)*(1.-smoothstep(.08,.83,l));}
vec3 r=reflect(normalize(p),n);
float facing=1.-max(0.,dot(-normalize(p),n));
if(facing>.18&&z<14.&&r.z<.52){
vec3 q=p+n*.045;float stride=.104;
for(int i=0;i<15;i++){
q+=r*stride;stride*=1.16;
vec2 s=projectPoint(q);
if(q.z>-.2||max(abs(s.x-.5),abs(s.y-.5))>.494)break;
float behind=-q.z-distanceZ(s);
if(behind>0.&&behind<stride*1.38){
float fade=smoothstep(0.,.1,min(min(s.x,1.-s.x),min(s.y,1.-s.y)));
spec=sampleScene(s)*facing*facing*fade*(1.-float(i)/15.)*.31;break;}
}}}
gl_FragColor=vec4(spec,clamp(1.-ao*.175,.48,1.));}`)
composite=shader(`
vec3 aa(vec2 uv){
vec3 c=sampleScene(uv),n=sampleScene(uv+vec2(0.,px.y)),s=sampleScene(uv-vec2(0.,px.y)),w=sampleScene(uv-vec2(px.x,0.)),e=sampleScene(uv+vec2(px.x,0.));
vec2 grad=vec2(lum(e-w),lum(n-s));
float contrast=length(grad);
if(contrast<.035)return c;
vec2 tangent=vec2(-grad.y,grad.x)/contrast*px;
vec3 along=(sampleScene(uv+tangent*.64)+sampleScene(uv-tangent*.64))*.5;
return mix(c,mix(along,(n+s+w+e)*.25,.21),smoothstep(.035,.24,contrast)*.72);}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
vec3 c=aa(v);float z=distanceZ(v);vec4 extra=texture2D(effects,v);
if(cinema>.5){
vec4 old=history*vec4(v*2.-1.,texture2D(depthTex,v).r*2.-1.,1.);
vec2 speed=(v-old.xy/old.w*.5-.5)*blurTime;
float amount=min(.009,length(speed));
if(amount>.00065&&z>.61){vec2 delta=normalize(speed)*amount;c=(c*2.+sampleScene(v+delta*.5)+sampleScene(v-delta*.5)+sampleScene(v+delta)+sampleScene(v-delta))/6.;}
float focus=clamp(distanceZ(vec2(.5)),1.5,focusRange);
float coc=min(2.25,abs(1./max(z,.18)-1./focus)*4.5)*smoothstep(.15,.48,length(v-.5));
if(coc>.32){vec2 d=px*coc;c=mix(c,(sampleScene(v+d)+sampleScene(v-d)+sampleScene(v+vec2(d.x,-d.y))+sampleScene(v+vec2(-d.x,d.y)))*.25,min(.64,coc*.32));}}
c=c*extra.a+extra.rgb;
vec3 glow=texture2D(lightTex,v).rgb;
float fog=1.-exp(-fogDensity*min(z,25.));
c+=glow*(.26+fog*.67)+vec3(.009,.021,.029)*fog;
c*=vec3(1.03,1.015,.99);c=mix(vec3(lum(c)),c,1.075);
c*=1.-.32*dot(v-.5,v-.5);
vec3 mapped=aces(max(vec3(0.),c*1.06));
gl_FragColor=vec4(pow(mapped,vec3(.454545)),1.);
}`)
resize()}
function resize(){
if(!full||!main)return
let w=Math.round(renderer.domElement.width*scale),h=Math.round(renderer.domElement.height*scale)
main.setSize(w,h);aux.setSize(Math.ceil(w*.5),Math.ceil(h*.5));extract.setSize(Math.ceil(w*.25),Math.ceil(h*.25));bloom.setSize(extract.width,extract.height);u.px.value.set(1/w,1/h)
valid=false}
function drawPass(m,target){quad.material=m;renderer.setRenderTarget(target);renderer.render(pass,view)}
function render(t,dt){
if(!full){renderer.render(scene,cam);return}
u.high.value=quality?1:0;u.cinema.value=cinematic?1:0;u.fogDensity.value=.015+.006*Math.sin(t*.39)
renderer.setRenderTarget(main);renderer.render(scene,cam)
let {calls,triangles}=renderer.info.render
u.history.value.copy(prev).multiply(cam.matrixWorld).multiply(cam.projectionMatrixInverse)
prev.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
u.blurTime.value=valid?Math.min(.46,.006/Math.max(.005,dt)):0;valid=true
drawPass(shade,aux)
u.lightTex.value=main.texture;u.axis.value.set(1.25/extract.width,0);drawPass(blur,extract)
u.lightTex.value=extract.texture;u.axis.value.set(0,1.25/extract.height);drawPass(blur,bloom)
u.lightTex.value=bloom.texture;drawPass(composite,null)
let now=performance.now();if(!start)start=now;frames++;frame++
if(now-start>=1250){
fps=Math.round(1000*frames/(now-start));frames=0;start=now
if(!document.hidden&&now>adaptAt&&frame>60){
let next=Math.min(1,Math.max(quality?.7:.61,scale+(fps<45?-.1:fps>=56?.05:0)))
if(next!==scale){scale=next;adaptAt=now+2600;resize()}}
window.renderStats={fps,scale:scale.toFixed(2),resolution:main.width+'×'+main.height,hdr:precision===T.HalfFloatType,calls,triangles,culled:Visibility.hidden}
if($('meter'))$('meter').textContent=fps+' FPS   '+main.width+' × '+main.height
}}
return {init,resize,render,get scale(){return scale},get frame(){return frame}}
})()
