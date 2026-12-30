const Rigid=(()=>{
const C=typeof module==='undefined'?CANNON:require('./cannon'),V=C.Vec3
const props=[[31.28,33.8,0],[33.5,29,1],[29,26,2],[31,25,1],[36,24,2],[38,38.6,0],[44,40,1],[60,30,0],[60,32,2],[12,46,2],[44,71,0],[88,68,0],[99,108,2],[128,92,1],[140,48,2],[16,128,0],[158,90,1],[145,16,2],[168,40,0],[100,122,2]]
const sizes=[[.42,.32,.28,2.8],[.23,.46,.23,1.4],[.57,.48,.49,5.1]]
function setup(g,L){
let world=new C.World({gravity:new V(0,-9.81,0),allowSleep:true})
world.broadphase=new C.SAPBroadphase(world);world.solver.iterations=8
world.defaultContactMaterial.friction=.55;world.defaultContactMaterial.restitution=.19
let bodies=[],players={},all={world,bodies,players,L}
Object.defineProperty(g,'rigid',{value:all})
function add(x,y,z,w,h,d,m=0){
let b=new C.Body({mass:m,position:new V(x,y,z),shape:new C.Box(new V(w*.5,h*.5,d*.5)),sleepSpeedLimit:.16,sleepTimeLimit:.65})
world.addBody(b);return b}
add(96,-.2,72,196,.4,148);add(96,4.35,72,196,.5,148)
for(let [j,row] of L.map.entries()){
for(let i=0;i<row.length;){if(row[i]==='.'){i++;continue}let k=i;while(row[k]==='#')k++
add(2*(i+k-1),2,4*j,4*(k-i),4,4);i=k}}
for(let s of L.sites)add(s.x,1.6,s.z,11.8,3.2,1.45)
for(let [x,z] of L.pods)add(x,1.55,z,1.95,3.1,1.95)
g.props=[]
for(let [x,z,type] of props){if(!L.clear(x,z,.31))continue
let [w,h,d,m]=sizes[type],body=add(x,h*.5+.03,z,w,h,d,m)
body.quaternion.setFromEuler(0,Math.sin(x)*1.4,0)
body.addEventListener('collide',e=>{
if(body.held||g.t<10||Math.abs(e.contact.getImpactVelocityAlongNormal())<2.35||body.nextSound>g.t)return
body.nextSound=g.t+.46
let {x,z}=body.position;g.impact={x,z,t:g.t}
for(let a of g.guards)if(!a.chase&&Math.hypot(a.x-x,a.z-z)<24){a.memory={x,z};a.until=g.t+5.5}
})
bodies.push(body);g.props.push([x,h/2,z,0,0,0,1,type,''])}
}
function pick(g,p){
let best=-1,min=2.9
for(let i=0;i<g.props.length;i++){
let [x,y,z,,,,,,owner]=g.props[i];if(owner===p.id)return i
let d=Math.hypot(x-p.x,z-p.z)
if(!owner&&d<min&&(-(x-p.x)*Math.sin(p.yaw)-(z-p.z)*Math.cos(p.yaw))>d*.36&&(typeof module==='undefined'?Lab:g.rigid.L).sight(p,{x,z})){best=i;min=d}}
return best}
function grab(g,p,a){
if(!g.rigid||!Number.isFinite(a.yaw)||!Number.isFinite(a.pitch))return
p.yaw=a.yaw
let i=pick(g,p);if(i<0)return
let b=g.rigid.bodies[i],data=g.props[i]
b.wakeUp()
if(!data[8]){data[8]=p.id;b.held=true;b.angularDamping=.92;return}
data[8]='';b.held=false;b.angularDamping=.08
let speed=10.7/Math.sqrt(b.mass*.42+.5),angle=Math.min(1,Math.max(-1,a.pitch+.22))
b.velocity.set(-Math.sin(p.yaw)*speed*Math.cos(angle),Math.sin(angle)*speed,-Math.cos(p.yaw)*speed*Math.cos(angle))
b.angularVelocity.set(3,-4,2)}
function tick(g,dt){
let {world,bodies,players}=g.rigid
for(let id in players)if(!g.players[id]||g.players[id].state!=='free'){world.removeBody(players[id]);delete players[id]}
for(let p of Object.values(g.players)){
if(p.state!=='free')continue
let b=players[p.id]
if(!b){b=new C.Body({type:C.Body.KINEMATIC,shape:new C.Box(new V(.27,.83,.27))});players[p.id]=b;world.addBody(b)}
b.position.set(p.x,.84,p.z);b.aabbNeedsUpdate=true
for(let prop of bodies)if(prop.sleepState===2&&Math.hypot(prop.position.x-p.x,prop.position.z-p.z)<.83)prop.wakeUp()}
for(let [i,b] of bodies.entries()){
let data=g.props[i],p=g.players[data[8]]
if(!p||p.state!=='free'||Math.hypot(b.position.x-p.x,b.position.z-p.z)>3.5){data[8]='';b.held=false;continue}
let y=p.yaw
let v=new V(p.x-1.12*Math.sin(y)-.32*Math.cos(y),1.18+Math.sin(p.pitch||0)*.63,p.z-1.12*Math.cos(y)+.32*Math.sin(y)).vsub(b.position)
v.scale(Math.min(14,9/Math.max(.01,v.length())),b.velocity);b.wakeUp()}
world.step(1/60,Math.min(.12,dt),8)
for(let [i,b] of bodies.entries()){
let d=g.props[i],q=b.quaternion,v=b.position
let a=[v.x,v.y,v.z,q.x,q.y,q.z,q.w];for(let j=0;j<7;j++)d[j]=Math.round(a[j]*1000)/1000}}
return {setup,pick,tick,grab,sizes}
})()
if(typeof module!=='undefined')module.exports=Rigid

