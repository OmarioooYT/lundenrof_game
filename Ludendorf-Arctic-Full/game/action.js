const Visibility=(()=>{
let regions=[],prev='',hidden=0,wide=new T.CylinderGeometry(.5,.5,1,8),visible=new Set()
function prepare(){
scene.updateMatrixWorld(true)
for(let o of scene.children){
if(o===ground||o.isCamera||o.isLight||o.isPoints||shadows.includes(o)||doorParts.includes(o))continue
if(o.isInstancedMesh){o.computeBoundingBox();o.computeBoundingSphere()}
let b=new T.Box3().setFromObject(o)
if(b.isEmpty())continue
let x=(b.min.x+b.max.x)*.5,z=(b.min.z+b.max.z)*.5,cells=[]
for(let j=Math.round((b.min.z-.6)/4);j<=Math.round((b.max.z+.6)/4);j++)
for(let i=Math.round((b.min.x-.6)/4);i<=Math.round((b.max.x+.6)/4);i++)cells.push(i+j*Lab.W)
let cylinder=o.isInstancedMesh&&o.geometry.type==='CylinderGeometry'
regions.push({o,cells,x,z,geo:cylinder?o.geometry:null})
}}
function update(p){
let key=Math.floor(p.x*2)+','+Math.floor(p.z*2)
if(key===prev)return;prev=key;hidden=0
visible.clear()
for(let i=0;i<240;i++){
let x=p.x,z=p.z,dx=Math.cos(i*Math.PI/120)*.89,dz=Math.sin(i*Math.PI/120)*.89
for(let k=0;k<47;k++){
let n=Math.round(x/4)+Math.round(z/4)*Lab.W;visible.add(n)
if(Lab.wall(x,z))break
visible.add(n+1);visible.add(n-1);visible.add(n+Lab.W);visible.add(n-Lab.W)
x+=dx;z+=dz}}
let count=0,transform=new T.Matrix4()
for(let [x,z] of ground.userData.cells)if(visible.has(Lab.key({x,z})))ground.setMatrixAt(count++,transform.makeTranslation(x,0,z))
ground.count=count;ground.instanceMatrix.needsUpdate=true
for(let {o,cells,x,z,geo} of regions){
let d=(p.x-x)**2+(p.z-z)**2
o.visible=d<100||cells.some(n=>visible.has(n))
if(!o.visible){hidden++;continue}
if(geo)o.geometry=d>320?wide:geo
}}
return {prepare,update,get hidden(){return hidden},canSee:p=>visible.has(Lab.key(p))}
})()
const Activity=(()=>{
let props=[],lastHit=-1,shake=0,velocity=0,zoom=73,lastY=0,sway=0
function make(entry){
let [w,h,d]=Rigid.sizes[entry[7]],can=entry[7]===1,group=new T.Group()
function add(geo,c,x,y,z){
let o=new T.Mesh(geo,Visual.material(c));o.castShadow=o.receiveShadow=true;o.position.set(x,y,z);group.add(o)}
if(can){
add(new T.CylinderGeometry(.105,.109,h*.88,18),0x823226,0,0,0)
for(let a of [-1,1])add(new T.CylinderGeometry(.113,.113,.038,16),0x273640,0,a*(h/2-.02),0)
add(new T.CylinderGeometry(.111,.111,.068,18),0xe7d4a2,0,.061,0)
}else{
add(new T.BoxGeometry(w,h,d),entry[7]===2?0x4b5b51:0x966339,0,0,0)
for(let s of [-1,1]){
add(new T.BoxGeometry(w+.012,.043,d+.013),0x263038,0,s*(h*.5-.04),0)
add(new T.BoxGeometry(.035,h+.012,d+.009),0x17222b,s*w*.325,0,0)}
add(new T.BoxGeometry(w*.4,h*.27,d+.016),0xcdc6ac,0,0,0)}
scene.add(group)
return {group,shadow:puddle(entry[0],entry[2],1.7,1.45),pos:new T.Vector3(),rot:new T.Quaternion()}}
function sync(g,p,dt){
for(let [i,data] of g.props.entries()){
let [x,y,z,a,b,c,w,type,owner]=data,o=props[i]??=make(data)
let visible=Math.hypot(p.x-x,p.z-z)<26&&Visibility.canSee({x,z})
o.shadow.visible=visible;o.group.visible=visible
let rate=ws&&o.group.position.y?1-Math.exp(-dt*27):1
o.group.position.lerp(o.pos.set(x,y,z),rate);o.group.quaternion.slerp(o.rot.set(a,b,c,w).normalize(),rate)
o.shadow.position.set(x,.02,z);o.shadow.material.opacity=Math.max(.02,.95-y*.78)
}
let i=Rigid.pick(g,p),held=i>=0&&g.props[i][8]===p.id
$('grab').hidden=g.t<10||i<0||p.state!=='free'||!chart.hidden
$('grab').textContent=(mobile?'':'F  ·  ')+(held?'ارمِ لتشتيت الحراس':'التقط الغرض')
if(g.impact&&lastHit!==g.impact.t){
lastHit=g.impact.t;let d=Lab.dist(p,g.impact)
if(d<19){fx(217,.23,.38/(1+d*.24),Math.sin(Math.atan2(g.impact.x-p.x,p.z-g.impact.z)+yaw));shake=Math.max(0,.009-d*.0009)}}
if(p.hits!==lastY){lastY=p.hits;shake=.047}
if(g.t>10&&g.t<10.15)shake=.012
shake*=Math.exp(-dt*6)
return held}
function apply(p,dt,t,run,bob){
let speed=cinematic?1:0
let fov=73+speed*(run?4.1:0)
zoom+=(fov-zoom)*(1-Math.exp(-7*dt))
if(Math.abs(zoom-cam.fov)>.015){cam.fov=zoom;cam.updateProjectionMatrix()}
let release=Math.max(0,1-Math.abs(t-10.5)/.68);cam.rotation.x+=speed*.09*release*release*(3-2*release);let impulse=(shake+Math.abs(bob)*.055)*speed
cam.rotation.x+=impulse*Math.sin(t*41);cam.rotation.z+=impulse*Math.sin(t*33)
sway+=(T.MathUtils.clamp((yaw-velocity)*1.9,-.14,.14)-sway)*(1-Math.exp(-12*dt))
hand.rotation.y+=sway*speed;velocity=yaw
// Follow the viewed object with the flashlight, with a small amount of inertia.
let target=near&&cinematic?near:null
let local=target?cam.worldToLocal(new T.Vector3(target.x,1.52,target.z)):null
let strength=local&&local.z<-.8&&Math.abs(local.x)<1.25?.38:0
torch.target.position.lerp(new T.Vector3(strength*(local?.x||0),strength*(local?.y||0),-5),1-Math.exp(-8*dt))
}
return {sync,apply}
})()
function grab(){
if(!started||panel.open||!chart.hidden||g.t<10)return
send({type:'grab',yaw,pitch})}


// Bake only the motionless capsule occupants. Preserve the name patches and vertex normals.
function freezeSubject(body){
body.updateMatrixWorld(true)
let pos=[],norm=[],color=[],indices=[],patches=[],v=new T.Vector3()
body.traverse(o=>{
if(!o.isMesh)return
if(!o.material.isMeshStandardMaterial){patches.push(o);return}
let g=o.geometry,m=o.matrixWorld,normal=new T.Matrix3().getNormalMatrix(m),base=pos.length/3,col=o.material.color
for(let j=0;j<g.attributes.position.count;j++){
v.fromBufferAttribute(g.attributes.position,j).applyMatrix4(m);pos.push(v.x,v.y,v.z)
v.fromBufferAttribute(g.attributes.normal,j).applyNormalMatrix(normal);norm.push(v.x,v.y,v.z);color.push(col.r,col.g,col.b)}
if(g.index)for(let i of g.index.array)indices.push(base+i)
else for(let i=0;i<g.attributes.position.count;i++)indices.push(base+i)
})
let shape=new T.BufferGeometry()
for(let [name,arr] of Object.entries({position:pos,normal:norm,color}))shape.setAttribute(name,new T.Float32BufferAttribute(arr,3))
shape.setIndex(indices)
let model=new T.Mesh(shape,new T.MeshStandardMaterial({roughness:.73,emissive:0x280604,vertexColors:true}))
for(let n of patches)model.attach(n)
return model}
