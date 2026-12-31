const T=THREE,colors=[0x191517,0x543729,0xc8a474,0xb4b5b8,0x771629]
let beacon,threatLight,hand,renderer,scene,cam,torch,ambient,floorMat,actors={},door,panels=[],dust
function build(){
renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'})
document.body.prepend(renderer.domElement);renderer.shadowMap.enabled=quality;renderer.shadowMap.type=T.PCFSoftShadowMap
scene=new T.Scene();initLights();environment.vial=new T.MeshPhongMaterial({color:0x6797a1,transparent:true,opacity:.14,depthWrite:false,side:T.DoubleSide});scene.background=new T.Color(0x060e14);scene.fog=new T.FogExp2(0x0a151b,.058)
Visual.init();cam=new T.PerspectiveCamera(73,1,.035,44);scene.add(cam);resize();Film.init()
ambient=new T.HemisphereLight(0xb7daf0,0x516575,1.1);scene.add(ambient)
torch=new T.SpotLight(0xd6f4ff,48,21,.65,.78,1.65);cam.add(torch,torch.target);torch.target.position.z=-1;torch.position.set(.14,-.1,-.49);torch.target.position.set(0,0,-6);torch.castShadow=true;torch.shadow.mapSize.set(1024,1024);torch.shadow.camera.near=.24;torch.shadow.camera.far=22;torch.shadow.bias=-.00035;torch.shadow.normalBias=.025
let red=new T.PointLight(0xff1623,16,7);red.position.set(32,2,21);scene.add(red)
const cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(.5,.5,1,24),ball=new T.SphereGeometry(.5,16,12),mats={},batches=new Map()
function mat(c){if(typeof c==='object')return c;return mats[c]??=typeof c==='string'?new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(2.25)}):Visual.material(c)}
function obj(x,y,z,w,h,d,c,geo=cube,parent=null,angle=0){
let m=mat(c),o=parent?new T.Mesh(geo,m):new T.Object3D()
o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.y=angle
if(parent){if(parent===hand){o.material=m.clone();o.material.roughness=.98;o.material.metalness=.08;o.material.color.multiplyScalar(.54)}parent.add(o)}else{let k=m.uuid+geo.uuid+":"+Math.floor(x/28)+":"+Math.floor(z/28);if(!batches.has(k))batches.set(k,{geo,m,items:[]});batches.get(k).items.push(o)}return o}
function label(str,x,y,z,w,h,color='#cbfaff',parent=scene){
let cv=document.createElement('canvas');cv.width=512;cv.height=128;let ctx=cv.getContext('2d');ctx.fillStyle='#071419';ctx.fillRect(0,0,512,128);ctx.fillStyle=color;ctx.font='bold 80px Arial';ctx.textAlign='center';ctx.fillText(str,256,94,480)
let map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;let o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,side:T.DoubleSide}));o.position.set(x,y,z);parent.add(o);return o}
const steel=0x273640,black=0x10171c,white='#cefbff',scarlet='#ff1725'
beacon=new T.PointLight(0x3cffea,24,7);scene.add(beacon)
threatLight=new T.PointLight(0xff161d,0,6);scene.add(threatLight)
hand=new T.Group();cam.add(hand)
let grip=obj(0,0,0,.075,.25,.075,0x182125,cyl,hand);grip.rotation.x=Math.PI/2
for(let j=0;j<5;j++)obj(0,0,-.12+j*.01,.102,.008,.102,steel,cyl,hand).rotation.x=Math.PI/2
obj(0,.038,-.04,.014,.006,.02,'#4dffc9',cube,hand)
obj(.004,-.032,.045,.118,.116,.145,0x1c2a2e,ball,hand)
for(let j=0;j<4;j++)obj(-.033,-.013,j*.022,.037,.066,.024,0x172528,ball,hand)
obj(.025,-.09,.098,.142,.18,.161,0x0f4249,ball,hand)
obj(.018,-.074,.085,.146,.049,.153,0x182f3d,cyl,hand).rotation.x=-.39
obj(.028,-.107,.107,.146,.013,.156,0xb6d6ca,cyl,hand).rotation.x=-.39
let grid=new Uint8Array(49*37*4)
Lab.map.forEach((row,j)=>[...row].forEach((v,i)=>{
grid[(j*49+i)*4]=v==='#'?255:0
if(v!=='.')return
let x=i*4,z=j*4,variant=(i*53+j*17)%11,room=Lab.sites.find(s=>Math.abs(s.x-x)<6&&Math.abs(s.cz-z)<6)
let opening=Visual.ceiling(i,j);if(opening)Visual.windowAt(x,z,obj,steel,black);else obj(x,4.25,z,4,.22,4,black)
obj(x,4,z-1.96,4,.27,.14,steel)
for(let dx of [-1.6,1.6]){obj(x+dx,3.93,z,.14,4,.14,steel,cyl).rotation.x=Math.PI/2;obj(x+dx,3.93,z+.9,.2,.14,.2,black,cyl).rotation.x=Math.PI/2}
if(!opening&&(variant%3===1||room&&x===room.x&&z===room.cz)){
let emergency=variant===7&&!room
obj(x,4,z,2.65,.2,.66,steel)
for(let t of [-.14,.14])obj(x,3.87,z+t,2.38,.06,.085,emergency?scarlet:white)
let c=emergency?0xff2312:0x9ddfff
bulbs.push({x,z,y:3.51,c,power:emergency?9:15})
glow(x,3.76,z,c,5.2,.31,.49)
if(variant===4){shaft(x,z,c);let m=glow(x,.43,z,0x94bbbf,10,.095,.2);m.userData.ox=x;mist.push(m)}}
if(!opening&&variant===3){tube([[x-1.86,4,z],[x-.6,3.43,z+.12],[x+.44,3.02,z+.35],[x+1.19,3.38,z+.49],[x+1.76,4.14,z]],.038,black)
tube([[x-1.86,4,z],[x-.6,3.57,z+.13],[x+.44,3.19,z+.37],[x+1.19,3.51,z+.5],[x+1.76,4.14,z]],.019,0x6c3d25)}
if(variant===2&&!room){for(let k=0;k<6;k++)puddle(x+Math.sin(k*3.9)*.15,.5+z+k*.24,.46,.83,.76,0x490f08)}
if(variant===8){obj(x,.012,z,3.9,.018,.41,black);for(let j=0;j<24;j++)obj(x-1.88+j*.16,.03,z,.088,.024,.38,steel)}

for(let [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])if(Lab.wall(x+a*4,z+b*4)){
function slab(u,y,r,w,h,d,c){return obj(x+a*(2-r)+u*b,y,z+b*(2-r)-u*a,w,h,d,c,cube,null,Math.atan2(a,b))}
slab(0,2,-.1,4,4.2,.2,steel)
for(let u of [-1.5,-.5,.5,1.5]){
slab(u,1.96,.008,.975,3.54,.035,room?0x828d89:0x697a7d);slab(u,1.1,.036,.975,.32,.024,room?0x652121:0x173438)
slab(u,.28,.055,.97,.22,.05,black)
for(let y of [.51,3.56])slab(u-.39,y,.04,.048,.048,.03,black)}
for(let u of [-1.89,1.89])slab(u,2,.11,.17,4,.23,black)
if(variant===1&&!room){for(let n=0;n<5;n++)slab(-.8+n*.23,1.4+.09*n,.055,.07,.38+.22*(n%3),.035,0x491616)}
if((i+j*5)%11===0){slab(0,1.35,.17,2.42,2.7,.32,black);for(let k of [-.76,0,.76]){slab(k,1.36,.35,.72,2.57,.06,steel);for(let l=0;l<4;l++)slab(k,2.1+l*.09,.39,.4,.04,.02,black);slab(k+.2,1.3,.41,.06,.24,.06,black)}}
slab(0,3.55,.075,3.65,.1,.09,steel)
slab(0,.21,.09,3.6,.034,.04,variant===2?scarlet:steel)
if((i+j)%3===0){slab(0,2.8,.12,.96,.7,.2,black);for(let k=0;k<6;k++)slab(0,2.55+k*.1,.23,.86,.04,.04,steel);slab(1.83,2.55,.26,.055,1.25,.04,scarlet)}
}
}))
shaft(32,26,0x92ceff);makeGround()
function pod(x,z,occupied,index){
let red=occupied?'#ff3925':'#a2edff'
const glass=new T.MeshPhysicalMaterial({color:occupied?0x873133:0x4c9199,roughness:.18,metalness:.17,transparent:true,opacity:occupied?.36:.19,side:T.DoubleSide,depthWrite:false})
for(let [h,r,l,c] of [[.07,2.42,.14,black],[.17,2.26,.1,steel],[.235,2.09,.035,red],[.29,2.02,.065,black],[2.87,2.07,.11,black],[2.95,2.14,.034,red],[3.09,2.32,.24,steel],[3.28,1.97,.16,black],[3.62,1.4,.63,steel]]){
obj(x,h,z,r,l,r,c,cyl)}
for(let sign of [-1,1]){
obj(x+sign*1.04,1.52,z,.17,2.88,.35,steel)
for(let h of [.5,2.59])obj(x+sign*1.06,h,z,.26,.33,.46,black)
for(let u of [-1,1])obj(x+sign*.97,1.56,z+u*.184,.035,1.74,.035,red)
tube([[x+sign*.85,3.15,z],[x+sign*1.42,3.56,z-.18],[x+sign*1.63,4.2,z-.5]],.066,black)}
for(let j=0;j<16;j++){
let a=j*Math.PI/8;obj(x+Math.sin(a)*1.16,3.08,z+Math.cos(a)*1.16,.086,.14,.055,black,cube,null,a)
}
obj(x,1.58,z,1.96,2.59,1.96,glass,cyl)
if(occupied){
let body=subject({name:'LD',num:'0'+index,face:index%4,color:0,hair:2},false,true)
body.position.set(x,.44,z);body.rotation.y=x<32?.3:-.35;body.head.rotation.x=.49;body.scale.setScalar(1.12);scene.add(freezeSubject(body))
glow(x,1.65,z+.52,0xff1616,3.6,.39,1.5)
glow(x,2.91,z+.85,0xff1c0a,3.4,1.15,.38)
glow(x,.26,z+.84,0xff1515,3.1,.88,.38)
label('LD   /   0'+index,x,.55,z+1.02,.76,.2,'#ecb9a6')
bulbs.push({x,z:z+.46,y:2.59,c:0xff2813,power:9})}
puddle(x,z,4.7,4.7)
}
Lab.pods.forEach(([x,z],i)=>pod(x,z,true,i+11))
for(let u of [-1,1]){
let x=32+u*5.6
tube([[x,4.16,26],[x+.025,3.1,25.99],[x+.05,2.64,25.84],[x+.2,2.02,25.86]],.022,black)
for(let j=0;j<3;j++)tube([[x+j*.03,4.12,26.14],[x+u*.26,3.47,26.2],[x+u*.32,2.92,26.02],[x+.02,2.56-j*.32,25.74]],.011,steel)
for(let j=0;j<7;j++){puddle(32+u*(.68+j*.33),31-j*1.3,.79,1.28,.89,0x460708)}
let vapour=glow(32+u*4,.46,24,0xddeeff,15,.15,.11);vapour.userData.ox=vapour.position.x;mist.push(vapour)
}
for(const {slot,x,z} of Lab.capsules){
 const safetyGlass=environment.vial.clone()
 const strip=new T.MeshBasicMaterial({color:0x97e3eb})
 const screen=label(' ',x,2.33,z,1.65,.38,'#ffd9c7')
 const lamp=glow(x,2.09,z,0xff190f,3.2,.45,1.23)
 const cell={slot,x,z,screen,lamp,strip,safetyGlass,panes:[],open:0}
 capsuleDoors.push(cell);doorParts.push(screen,lamp)
 screen.visible=lamp.visible=false
for(let u of [-1,1]){obj(x+u*1.04,1.68,z,.12,3.36,.2,steel);obj(x+u*.975,1.64,z,.023,2.64,.06,'#9cefff')}
for(let y of [3.16,3.41])obj(x,y,z,2.34,.2,2.34,steel,cyl)
obj(x,3.28,z,2.3,.04,2.3,'#75ceef',cyl)
function slide(o){o.userData.height=o.position.y;cell.panes.push(o);doorParts.push(o)}
slide(obj(x,1.61,z,1.91,3.05,1.91,safetyGlass,cyl,scene))
for(let u of [-1,1]){slide(obj(x+.59*u,1.63,z-.74,.072,3.2,.104,black,cube,scene));slide(obj(x+.547*u,1.67,z-.74,.012,2.55,.018,strip,cube,scene))}
}
label('L U D E N D O R F',32,2.94,18.57,5.7,.82,'#b6d2d8')
for(let u of [-1,1]){obj(32+u*1.04,1.24,18.45,2.05,2.5,.25,steel);obj(32+u*2.16,1.33,18.6,.066,2.66,.07,scarlet);for(let j=0;j<7;j++)obj(32+u*1.08,.47+j*.25,18.62,1.85,.04,.05,black)}
label('DO NOT OPEN',32,1.55,18.7,2,.45,'#ff5541')
for(let s of Lab.sites){
let {x,z,i}=s
let cold=[1,2,5,8].includes(i),paint=cold?0x9caba9:0x344451
let box=(u,y,v,w,h,d,c=steel,geo=cube)=>obj(x+u,y,z+v,w,h,d,c,geo)
let sign=(txt,u,y,v,w,h,c='#c5cdbe')=>label(txt,x+u,y,z+v,w,h,c)
let light=cold?0x76ceff:i===11?0xff260e:0xffb166
bulbs.push({x,z:z+1.7,y:3.25,c:light,power:21})
glow(x,3.47,z+.66,light,4,.35,.49)
box(0,3.56,.14,3.63,.13,.54,black);box(0,3.48,.18,3.4,.04,.34,cold?white:'#ffe3c4')
sign(s.en,0,3.04,.16,3.3,.55,cold?'#b2e8ff':'#ffdbb2')
for(let side of [-1,1]){
box(side*3.82,1.51,-.21,3.46,3.05,.93,paint)
for(let k=0;k<4;k++){
let u=side*(2.54+k*.85)
box(u,1.52,.28,.813,2.94,.08,black)
if(cold||i===3){
for(let n=0;n<5;n++){
box(u,.42+n*.54,.47,.8,.49,.39,paint)
box(u,.46+n*.54,.7,.41,.07,.072,black)
box(u,.32+n*.54,.68,.23,.08,.012,0xb6baac)
}
}else{
box(u,1.54,.36,.771,2.88,.12,steel)
for(let h=0;h<7;h++)box(u,2.29+h*.078,.44,.61,.036,.04,black)
box(u+.24,1.39,.46,.061,.38,.11,black)
box(u,2.04,.44,.4,.09,.05,hazard(i,k))
}}
puddle(x+side*3.4,z+.31,6,2.4)}
function hazard(a,b){return (a+b)%3?0x926126:0x7b1c12}
box(0,1.29,-.47,4.2,2.67,.43,black)
if([0,1,4,6].includes(i)){
for(let k=0;k<7;k++){let u=(k-3)*.57
box(u,1.26,-.055,.24,2.62,.24,k%2?steel:0x87533c,cyl)
for(let y of [.33,.41,1.96,2.48])box(u,y,-.055,.31,.063,.31,black,cyl)}
if(i===0){box(0,1.36,.19,2.36,1.69,.47,paint)
for(let k=-2;k<=2;k++){box(k*.41,1.41,.47,.32,1.2,.12,black)
for(let j=0;j<3;j++){box(k*.41,.98+j*.37,.55,.24,.23,.08,steel);box(k*.41,1+j*.37,.63,.16,.066,.15,k===0?scarlet:0x882a1a)}}sign('⚠   480 V',0,2.33,.42,1.56,.26,'#ffb440')}
else for(let u of [-1,0,1]){
let disk=box(u,1.53,.38,.69,.26,.69,steel,cyl);disk.rotation.x=Math.PI/2
let ring=new T.Mesh(new T.TorusGeometry(.362,.044,10,28),mat(0x9b2921));ring.position.set(x+u,1.53,z+.62);scene.add(ring)
for(let j=0;j<3;j++)box(u,1.53,.63,.05,.72,.04,0xa92c1c).rotation.z=Math.PI*j/3
box(u,1.53,.69,.15,.16,.15,black,cyl)
sign(i===1?'LN2':i===4?'O₂':'PSI',u,2.21,.43,.6,.18)}
}else if(i===10||i===11){
for(let u of [-1,1]){box(u*.93,1.4,-.09,1.82,2.8,.34,paint);box(u*1.87,1.4,.13,.06,2.8,.04,i===10?white:scarlet)}
if(i===11)for(let k=-8;k<=8;k++)box(k*.21,1.37,.29,.06,2.75,.065,black,cyl)
box(.14,1.36,.43,.44,.68,.14,black);sign(i===11?'LOCKED':'▲',.14,1.39,.53,.38,.21)
}else{
box(0,.51,.016,4.14,.93,.98,paint);box(0,1.02,.1,4.2,.09,1.18,steel)
for(let k=-2;k<=2;k++){box(k*.8,.52,.52,.76,.84,.065,steel);box(k*.8,.78,.58,.46,.048,.07,black)}
if(i===2||i===5||i===8){
for(let u of [-1.49,1.49])for(let j=-2;j<=2;j++){
let h=.2+((j+3)%3)*.1
box(u+j*.16,1.08+h/2,.23,.124,h,.124,j%2?0x3e6158:0x7e3b25,cyl)
box(u+j*.16,1.09+h,.23,.102,.06,.102,white,cyl)}
box(-.81,1.91,-.06,1.35,1.41,.23,paint);sign(i===5?'A G C T':i===8?'TRAUMA':'RX',-.81,1.92,.093,1.16,.29)
}
let n=i===7||i===9?3:1
for(let k=0;k<n;k++){let u=n===1?.32:(k-1)*1.25
box(u,1.63,.1,1.18,.87,.3,black);box(u,1.64,.26,1.05,.7,.04,0x0b2929)
sign(i===3?'FILE  /  17':i===8||i===7?'ID   ▪   ▪':i===9?'LOCKDOWN':'SCAN',u,1.67,.303,.93,.25,'#75ceae')
for(let j=0;j<3;j++)box(u-.25,1.43-j*.05,.31,.39+j*.05,.011,.02,white)}
box(.1,1.087,.49,.97,.05,.35,black)
for(let k=-5;k<=5;k++)box(.1+k*.076,1.12,.49,.055,.022,.26,steel)
}
panels.push(obj(x,2.72,z+.53,1.2,.038,.07,scarlet,cube,scene))
puddle(x,z+.19,6.8,3.1)
for(let u of [-1,1])tube([[x+u*1.7,3.98,z+.5],[x+u*2,3.16,z+.87],[x+u*1.99,2.64,z+.5],[x+u*1.73,2.42,z-.1]],.053,black)
}

for(let {geo,m,items} of batches.values()){let group=new T.InstancedMesh(geo,m,items.length);items.forEach((o,i)=>{o.updateMatrix();group.setMatrixAt(i,o.matrix)});group.receiveShadow=true;group.castShadow=geo===cube&&m.isMeshStandardMaterial;scene.add(group)}
let points=new T.BufferGeometry();points.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:9000},(_,i)=>Math.random()*[192,4,144][i%3]),3));dust=new T.Points(points,new T.PointsMaterial({size:.024,color:0x9acddd,transparent:true,opacity:.45}));scene.add(dust)
Visual.bake();Visibility.prepare();window.makeActor=(p,guard)=>{let o=subject(p,guard);o.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=true}})
if(!guard&&g.strain)o.badge=label('#'+p.num,0,2.1,0,1.05,.265,'#d1f8f9')
o.shade=puddle(0,0,2.2,1.7);scene.add(o);return o}
}
function resize(){if(!renderer)return;renderer.shadowMap.enabled=quality;renderer.setPixelRatio(Math.min(devicePixelRatio,quality?1.65:1,mobile?Math.sqrt((quality?1200000:480000)/(innerWidth*innerHeight)):Infinity));renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.fov=mobile?Math.min(99,Math.max(73,73/Math.sqrt(cam.aspect))):73;cam.updateProjectionMatrix();Film.resize();if(reflector)reflector.setSize(Math.min(960,Math.ceil(innerWidth*.6)),Math.min(640,Math.ceil(innerHeight*.6)));if(floorMat)floorMat.uniforms.hq.value=quality}
addEventListener('resize',resize)
function draw(g,me,yaw,pitch,bob,dt){
NetMotion.frame(performance.now())
Visibility.update(me);Visual.update(me,g.t);let carrying=Activity.sync(g,me,dt)
let t=g.t,alarm=t>=600||g.done>=8?.5+.5*Math.sin(t*5):0
hand.visible=t>=Lab.OPEN&&me.state==='free';hand.position.set(.229+bob*.32,-.216+bob*.46+Math.sin(t*2)*.003,-.388);hand.rotation.set(.18,-.23,.02)
let aim=Experiment.goal(me);beacon.position.set(aim.x,2.68,aim.z+1.29);beacon.intensity=8+3*Math.sin(t*4)
let hunter=g.guards.filter(a=>a.recoverUntil<t).sort((a,b)=>Lab.dist(a,me)-Lab.dist(b,me))[0]
threatLight.intensity=hunter&&Lab.dist(hunter,me)<16?11:0
if(hunter)threatLight.position.set(hunter.x,2.15,hunter.z)
cam.position.set(me.x,1.61+bob,me.z);cam.rotation.set(pitch,yaw,bob*.2,'YXZ')
ambient.color.setRGB(.45+alarm,.72-alarm*.48,.88-alarm*.6);ambient.intensity=(g.done?.88:.65)*(Math.sin(t*3.7)>.94?.52:1);torch.intensity=t<Lab.OPEN||me.state==='held'?3:ghost?.visible?4:39+2*Math.sin(t*21)
torch.intensity*=1-Nightmare.darkness
ambient.intensity*=1-Nightmare.darkness
if(Nightmare.close)hand.visible=false
floorMat.uniforms.alert.value=alarm;dust.position.y=.26*Math.sin(t)
panels.forEach((o,i)=>{
 if(g.strain?.damage===i){o.material=o.fault??=new T.MeshBasicMaterial();o.material.color.setHex(Math.sin(t*9)>0?0xff2200:0xffb825)}
 else if(Lab.active(g,i)||i===Lab.JAIL&&Experiment.canPropose())o.material=o.on??=new T.MeshBasicMaterial({color:0x47fff2})
 else if(g.finished.includes(i))o.material=o.done??=new T.MeshBasicMaterial({color:0x105049})
 else o.material=o.off??=new T.MeshBasicMaterial({color:g.route&&i!==Lab.EXIT&&!g.route.includes(i)?0x111a1c:0xff1425})
})
for(let o of Object.values(actors)){o.visible=false;o.shade.visible=false;if(o.badge)o.badge.visible=false}
function show(p,k,guard){let o=actors[k]??=makeActor(p,guard);o.visible=Lab.dist(p,me)<36&&(guard||Lab.dist(p,me)>.42)&&Visibility.canSee(p);o.shade.visible=o.visible;o.head.rotation.z=guard?.085*Math.sin(t*2.6):0;o.head.rotation.x=guard?.16+.08*Math.cos(t*4):0;o.position.set(p.x,0,p.z);o.shade.position.set(p.x,.01,p.z);o.rotation.y=guard?p.yaw:p.yaw+Math.PI
if(p.state==='held'||p.frozen){o.head.rotation.x=.38;o.head.rotation.z=-.09}
if(o.badge){
 o.badge.visible=o.visible&&p.state==='free'&&Lab.dist(me,p)<8&&Lab.sight(me,p,.1)
 if(o.badge.visible){o.badge.position.set(p.x,2.1,p.z);o.badge.quaternion.copy(cam.quaternion)}
}
if(guard){
 const moving=o.lastX!=null&&Math.hypot(p.x-o.lastX,p.z-o.lastZ)>.001&&p.recoverUntil<=t
 o.lastX=p.x;o.lastZ=p.z
 o.stride=T.MathUtils.damp(o.stride||0,moving?1:0,12,dt)
 o.stepPhase=(o.stepPhase||0)+dt*(p.chase?10:6.5)*o.stride
 o.limbs.forEach((l,i)=>l.rotation.x=Math.sin(o.stepPhase)*[1,-1,-1,1][i]*.44*o.stride)
 return
}
// Use changes in replicated position rather than playing the walk cycle at rest.
const rig=o.gear
if(rig.x!==undefined&&Math.hypot(p.x-rig.x,p.z-rig.z)>.003)rig.until=t+.145
rig.x=p.x;rig.z=p.z
let moving=p.state==='free'&&t<rig.until
rig.blend=T.MathUtils.damp(rig.blend||0,moving?1:0,16,dt)
rig.phase=(rig.phase||0)+dt*Math.PI*(p.running?5.2:3.7)*rig.blend
let pace=rig.blend*(p.running?1.28:1),swing=Math.sin(rig.phase)*pace
for(let side=0;side<2;side++){
 let dir=side?-1:1,lift=Math.max(0,-dir*Math.cos(rig.phase))*pace
 o.limbs[side*2].rotation.x=.35*dir*swing-.29*lift
 rig.knee[side].rotation.x=.66*lift
 o.limbs[side*2+1].rotation.x=-.33*dir*swing
}
rig.elbow.rotation.x=rig.armBend.rotation.x=-.17-(p.running?.68:.11)*rig.blend
o.position.y=-.034*swing*swing
}
for(let p of Object.values(g.players))if(p.id!==me.id&&(p.frozen||p.connected!==false&&p.state!=='out'&&p.state!=='left'))show(NetMotion.sample(p,p.id,false),p.id,false)
g.guards.forEach((p,i)=>show(NetMotion.sample(p,i,true),'g'+i,true))
Activity.apply(me,dt,t,me.running,bob);illuminate(me,t,yaw,pitch,bob);if(carrying)hand.position.y-=.065;Film.render(t,dt)
}


