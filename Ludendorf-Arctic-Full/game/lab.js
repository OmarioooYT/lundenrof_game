let doorParts=[],capsuleDoors=[],pools=[],bulbs=[],mirrorCam,reflector,ground,ghost,environment,glassDoors=[],mist=[],shadows=[]
function vent(){
let a=audioCtx,b=a.createBuffer(1,a.sampleRate*1.6,a.sampleRate),v=b.getChannelData(0)
for(let i=0;i<v.length;i++)v[i]=(Math.random()*2-1)*Math.exp(-i/v.length*4)
let source=a.createBufferSource(),filter=a.createBiquadFilter(),gain=a.createGain()
source.buffer=b;filter.type='bandpass';filter.frequency.value=4600;filter.frequency.exponentialRampToValueAtTime(390,a.currentTime+1.4);gain.gain.value=.55*volume;source.connect(filter).connect(gain).connect(a.destination);source.start()
setTimeout(()=>fx(104,.32,.36),620)}
function texture(n,fn){let c=document.createElement('canvas');c.width=c.height=n;fn(c.getContext('2d'),n);let t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}
function metalTexture(){
return texture(512,(c,n)=>{
c.fillStyle='#b7baba';c.fillRect(0,0,n,n)
for(let k=0;k<1400;k++){
let x=Math.random()*n,y=Math.random()*n,r=2+Math.random()*43
let grad=c.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,Math.random()<.48?'#23140917':'#e5f6ef18');grad.addColorStop(1,'transparent')
c.fillStyle=grad;c.fillRect(x-r,y-r,r*2,r*2)}
for(let i=0;i<3200;i++){c.fillStyle=i%2?'#11151515':'#edfcff18';c.fillRect(Math.random()*n,Math.random()*n,Math.random()*2,Math.random()*30)}
for(let i=0;i<220;i++){c.fillStyle='#2716051b';c.fillRect(Math.random()*n,0,Math.random()*6,Math.random()**4*213)}
let d=c.getImageData(0,0,n,n)
for(let k=0;k<d.data.length;k+=4){let v=(Math.random()-.5)*57;for(let i=0;i<3;i++)d.data[k+i]+=v}c.putImageData(d,0,0)
let edge=c.createLinearGradient(0,0,0,n);for(let [p,t] of [[0,.65],[.13,.03],[.76,0],[.94,.32],[1,.8]])edge.addColorStop(p,'rgba(18,16,11,'+t+')');c.fillStyle=edge;c.fillRect(0,0,n,n)
})}
function haloTexture(){return texture(128,(c,n)=>{let a=c.createRadialGradient(64,64,0,64,64,64);for(let [t,v] of [[0,1],[.11,.61],[.32,.22],[.64,.056],[1,0]])a.addColorStop(t,'rgba(255,255,255,'+v+')');c.fillStyle=a;c.fillRect(0,0,n,n)})}
function glow(x,y,z,color,size,strength=.45,ratio=1){
let s=new T.Sprite(new T.SpriteMaterial({map:environment.halo,transparent:true,color,depthWrite:false,blending:T.AdditiveBlending,opacity:strength,fog:true}))
s.position.set(x,y,z);s.scale.set(size,size*ratio,1);scene.add(s);return s}
function tube(points,r,color){
let path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
let o=new T.Mesh(new T.TubeGeometry(path,20,r,7,false),new T.MeshStandardMaterial({color,roughness:.55,metalness:.36}))
scene.add(o);return o}
function puddle(x,z,w,d,opacity=.75,col=0x000000){
let o=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:environment.halo,color:col,transparent:true,depthWrite:false,opacity}))
o.rotation.x=-Math.PI/2;o.position.set(x,.014,z);scene.add(o);shadows.push(o);return o}
function initLights(){
environment={halo:haloTexture(),grime:metalTexture()}
for(let i=0;i<4;i++){let a=new T.PointLight(0xffffff,0,9,1.65);scene.add(a);pools.push(a)}
mirrorCam=new T.PerspectiveCamera()
reflector=new T.WebGLRenderTarget(640,360,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType})
}
function makeGround(){
let waves=texture(512,(c,n)=>{
c.fillStyle='#777';c.fillRect(0,0,n,n)
for(let i=0;i<13000;i++){c.fillStyle=i%2?'#ffffff22':'#00000018';c.beginPath();c.ellipse(Math.random()*n,Math.random()*n,Math.random()*13,.5+Math.random()*2,0,0,6.29);c.fill()}})
floorMat=new T.ShaderMaterial({uniforms:{soil:{value:Visual.maps[0]},heightMap:{value:Visual.maps[3]},detail:{value:Visual.maps[1]},surface:{value:Visual.maps[2]},giGrid:{value:Visual.getGI()},clock:{value:0},reflection:{value:reflector.texture},ripple:{value:waves},dirt:{value:environment.grime},hq:{value:quality},alert:{value:0},lightAt:{value:new T.Vector3()},focus:{value:new T.Vector3()},spots:{value:pools.map(o=>o.position)},tints:{value:pools.map(o=>new T.Color())}},vertexShader:`
varying vec3 world;varying vec4 clip;
uniform sampler2D heightMap;void main(){world=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;world.y+=(texture2D(heightMap,world.xz*.41).r-.56)*.032;clip=projectionMatrix*viewMatrix*vec4(world,1.);gl_Position=clip;}`,fragmentShader:`
uniform sampler2D reflection,ripple,dirt,heightMap,soil,detail,surface,giGrid;uniform float clock;
uniform bool hq;uniform float alert;uniform vec3 lightAt,focus,spots[4],tints[4];
varying vec3 world;varying vec4 clip;
void main(){
vec2 p=world.xz;vec3 ray=world-cameraPosition;float D=length(ray);
vec2 uv=clip.xy/clip.w*vec2(.5,-.5)+.5;
float r=texture2D(ripple,p*.35).r;float a=texture2D(ripple,p*.075).r;float wet=smoothstep(.36,.56,a*.6+r*.4);
float waveTime=fract(clock*.57+a*.13);
float ring=length(fract((p+.43)*.32)-.5);
float rippleWave=sin((ring-.3*waveTime)*155.)*(1.-smoothstep(.01,.06,abs(ring-.3*waveTime)))*(1.-waveTime);
r+=rippleWave*.17*wet;
vec2 relief=texture2D(detail,p*.41).rg-.5;
float gloss=texture2D(surface,p*.41).r;
float erosion=texture2D(heightMap,p*.41).r;
float dustLayer=smoothstep(.35,.64,(1.-a)*.63+erosion*.34+.21*(1.-gloss));
wet=clamp(wet*.85+gloss*.29+.11*sin(clock*.26+p.y),0.,1.);
vec2 tile=abs(fract(p*.8)-.5);float edge=1.-smoothstep(.491,.5,max(tile.x,tile.y));
float dirtVal=texture2D(dirt,p*.4).g;
vec3 c=vec3(.055,.08,.092);
for(int i=0;i<4;i++){float d=length(p-spots[i].xz);c+=tints[i]*.22/(1.+d*d*.18);}
c+=vec3(.14,.012,.006)*alert;
c+=vec3(.19,.23,.24)*smoothstep(.84,.997,dot(normalize(ray),focus))*max(0.,1.-D/12.);
c+=vec3(.02,.13,.12)*max(0.,1.-distance(lightAt.xz,p)*.25);
c*=mix(.45,1.,edge)*(.36+dirtVal*.74+r*.26);
vec4 indirect=texture2D(giGrid,(p+2.)/vec2(196.,148.));
c*=mix(vec3(.74,.84,.91),vec3(.53,.39,.265)*texture2D(soil,p*.41).r*1.55,dustLayer*.8);
c+=indirect.rgb*.079;
c*=.63+.37*indirect.a;
if(hq){
vec2 shift=vec2(r-.47,texture2D(ripple,p.yx*.55).r-.47)*mix(.061,.009,wet);
shift+=relief*.006*(1.2-wet);vec3 s=texture2D(reflection,uv+shift).rgb*.5+texture2D(reflection,uv+shift*.53).rgb*.3+texture2D(reflection,uv+shift*1.3).rgb*.2;
c+=sqrt(max(s,vec3(0.)))*(.13+.49*wet)*edge*min(1.,D*.25);
}
gl_FragColor=vec4(pow(max(vec3(0.),mix(c,vec3(.027,.05,.063),smoothstep(6.,28.,D))),vec3(1.87)),1.);
}`})
let cells=[];Lab.map.forEach((r,j)=>[...r].forEach((k,i)=>{if(k==='.')cells.push([i*4,j*4])}))
let geo=new T.PlaneGeometry(4.008,4.008,12,12);geo.rotateX(-Math.PI/2)
ground=new T.InstancedMesh(geo,floorMat,cells.length)
cells.forEach(([x,z],i)=>ground.setMatrixAt(i,new T.Matrix4().makeTranslation(x,0,z)))
ground.userData.cells=cells;ground.frustumCulled=false;scene.add(ground)
}
function illuminate(me,t,yaw,pitch,bob){
let near=bulbs.filter(s=>Math.abs(s.x-me.x)<16&&Math.abs(s.z-me.z)<16).sort((a,b)=>Lab.dist(a,me)-Lab.dist(b,me))
if(me.x>18&&me.x<46&&me.z>18&&me.z<42){near[2]={x:25,z:25,y:2.4,c:0xff1220,power:24};near[3]={x:39,z:25,y:2.4,c:0xff1220,power:23}}
for(let i=0;i<4;i++){let b=near[i],p=pools[i];p.intensity=0
if(b){p.position.set(b.x,b.y,b.z);p.color.setHex(b.c);p.intensity=b.power*(i===0&&Math.sin(t*2.6)>.972?.27:1)}
floorMat.uniforms.tints.value[i].copy(p.color).multiplyScalar(p.intensity/18)}
floorMat.uniforms.clock.value=t;floorMat.uniforms.lightAt.value.copy(beacon.position);cam.getWorldDirection(floorMat.uniforms.focus.value)
for(const cell of capsuleDoors){
 const occupant=Object.values(g.players).find(q=>q.slot===cell.slot)
 const frozen=!!occupant?.frozen,locked=occupant?.state==='held'||frozen
 const label=locked?((frozen?'ICE  /  ':'SOS  /  ')+occupant.num):''
 if(cell.label!==label){
  cell.label=label
  cell.safetyGlass.color.setHex(frozen?0x76dfff:locked?0xbe1728:0x6797a1)
  cell.safetyGlass.opacity=frozen?.6:locked?.27:.14
  cell.strip.color.setHex(frozen?0x55eeff:locked?0xff2518:0x97e3eb)
  cell.lamp.material.color.setHex(frozen?0x47e6ff:0xff190f)
  if(locked){
   const map=cell.screen.material.map,ctx=map.image.getContext('2d')
   ctx.fillStyle=frozen?'#053549':'#460713';ctx.fillRect(0,0,512,128)
   ctx.fillStyle='#ffdfd2';ctx.fillText(label,256,94,480);map.needsUpdate=true
  }
 }
 const a=locked?0:Math.min(1,Math.max(0,(t-(occupant?.releasedAt??Lab.OPEN))*1.45))
 for(const part of cell.panes){part.position.y=part.userData.height+3.18*(a*a*(3-2*a));part.visible=a<1}
 cell.screen.visible=cell.lamp.visible=locked&&occupant.id!==me.id
 if(cell.screen.visible){
  cell.screen.quaternion.copy(cam.quaternion)
  cell.lamp.material.opacity=.42+.22*Math.sin(t*6)
 }
}
for(let i=0;i<mist.length;i++){let s=mist[i];s.position.x=s.userData.ox+.72*Math.sin(.26*t+i);s.material.opacity=.094+.042*Math.sin(i+t*.65)}
renderer.shadowMap.autoUpdate=true;if(quality&&(Film.scale>.82||Film.frame%2===0)){
mirrorCam.aspect=cam.aspect;mirrorCam.fov=cam.fov;mirrorCam.near=.1;mirrorCam.far=29;mirrorCam.updateProjectionMatrix()
mirrorCam.position.set(me.x,-cam.position.y,me.z);mirrorCam.rotation.set(-pitch,yaw,-bob*.2,'YXZ')
ground.visible=false;hand.visible=false;for(let o of shadows){o.wasVisible=o.visible;o.visible=false}
renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;renderer.setRenderTarget(reflector);renderer.render(scene,mirrorCam);renderer.setRenderTarget(null);renderer.shadowMap.autoUpdate=false
ground.visible=true;hand.visible=t>=Lab.OPEN&&me.state==='free';for(let o of shadows)o.visible=o.wasVisible
}}

function shaft(x,z,c){
let o=new T.Mesh(new T.CylinderGeometry(.42,2.18,3.75,24,1,true),new T.ShaderMaterial({
transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{tint:{value:new T.Color(c)}},
vertexShader:`varying vec3 v,n;varying float h;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;h=uv.y;gl_Position=projectionMatrix*p;}`,
fragmentShader:`varying vec3 v,n;varying float h;uniform vec3 tint;void main(){float f=abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(tint,.095*h*h*f*(1.-smoothstep(6.,23.,length(v))));}`}))
o.position.set(x,1.93,z);scene.add(o)}
let lastHaunt=-1
function haunt(t,p,yaw,active){
let time=(t-18)%53
if(t<18||time>1.4||p.state!=='free'){
if(ghost)ghost.visible=false;return}
if(!ghost){
ghost=subject({face:0,num:'',name:'',hair:2,color:0})
ghost.traverse(o=>{if(o.isMesh)o.material=new T.MeshBasicMaterial({color:0x030405})})
ghost.scale.set(.8,1.22,.8);ghost.head.rotation.z=-.36;scene.add(ghost)}
let event=Math.floor((t-18)/53)
if(lastHaunt!==event){
lastHaunt=event;let point
for(let d of [12,9,7,5,4]){
let b={x:p.x-Math.sin(yaw-.09)*d,z:p.z-Math.cos(yaw-.09)*d}
if(Lab.clear(b.x,b.z)&&Lab.sight(p,b)){point=b;break}}
if(point){ghost.position.set(point.x,0,point.z);ghost.rotation.y=yaw;ghost.visible=true;fx(75,.83,.21,-.32);fx(250,.39,.15,.48)}
else ghost.visible=false}
if(ghost.visible&&time>1.03){ghost.visible=false;fx(128,.36,.11,.87)}

}
