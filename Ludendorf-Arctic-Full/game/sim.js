const Dynamics=typeof module==='undefined'?Rigid:require('./physics')
const Lab=(()=>{
const W=49,H=37,EXIT=10,JAIL=11,OPEN=10
const WALK=7,SPRINT=10
const plan=Array.from({length:H},()=>Array(W).fill('#'))
function hall(...points){for(let j=1;j<points.length;j++){let [x,z]=points[j-1],[u,v]=points[j];for(;;){plan[z][x]='.';if(x===u&&z===v)break;if(x!==u)x+=Math.sign(u-x);else z+=Math.sign(v-z)}}}
hall([3,4],[3,10],[15,10],[15,4],[26,4],[26,11],[35,11],[35,4],[45,4],[45,16],[40,16],[40,23],[45,23],[45,33],[32,33],[32,27],[20,27],[20,33],[3,33],[3,23],[11,23],[11,16],[3,16],[3,10])
hall([8,10],[8,14],[15,14],[15,21],[23,21],[23,16],[32,16],[32,22],[40,22])
hall([19,4],[19,9],[23,9],[23,16])
hall([15,10],[19,10],[19,14],[23,14])
hall([29,11],[29,7],[33,7],[33,4],[35,4])
hall([11,16],[15,16]);hall([3,16],[3,23]);hall([35,11],[35,16],[38,16],[38,10],[45,10])
hall([7,23],[7,28],[15,28],[15,21]);hall([11,23],[11,25],[15,25])
hall([11,28],[11,33]);hall([20,27],[20,21]);hall([26,27],[26,33],[20,33])
hall([32,27],[32,22],[27,22],[27,16]);hall([45,28],[39,28],[39,33]);hall([36,22],[36,28],[32,28])
function room(x,z,w=1,h=1){for(let j=z-h;j<=z+h;j++)for(let k=x-w;k<=x+w;k++)plan[j][k]='.'}
room(8,8,3,3);room(16,17);room(28,18);room(12,28);room(39,11);room(19,10)
const sites=[[15,5,'وصّل قواطع المولّد','GENERATOR'],[45,24,'أصلح دورة التبريد','CRYOGENICS'],[4,33,'استخرج المصل','PHARMACY'],[43,4,'افتح أرشيف التجارب','RECORDS'],[3,21,'طهّر حجرة العزل','ISOLATION'],[43,33,'طابق بصمة العيّنة','GENETICS'],[20,5,'اضبط ضغط الخزان','HYDRAULICS'],[45,15,'اسحب تصريح الأمن','SURVEILLANCE'],[8,28,'استردّ بطاقة الطبيب','SURGERY'],[27,33,'افصل نظام الإغلاق','OVERRIDE'],[3,4,'استدعِ مصعد الهروب','LIFT'],[23,17,'غرفة المراقبة','OBSERVATION']].map(([x,z,title,en],i)=>{
room(x,z);return {x:x*4,z:(z-1)*4-1.25,cx:x*4,cz:z*4,title,en,i}})
for(let s of sites){let x=s.cx/4,z=s.cz/4;for(let j=-1;j<=1;j++)plan[z-2][x+j]='#'}
hall([3,6],[3,10]);hall([15,7],[15,10]);hall([20,7],[20,9],[23,9]);hall([35,4],[38,4],[43,4])
hall([45,10],[42,10],[42,15],[45,15]);hall([3,16],[6,16],[6,21],[3,21]);hall([23,14],[21,14],[21,17],[23,17])
hall([40,23],[43,23],[43,24],[45,24]);hall([7,23],[5,23],[5,28],[8,28])
hall([3,29],[6,29],[6,33],[4,33]);hall([26,27],[24,27],[24,33],[27,33]);hall([45,28],[41,28],[41,33],[43,33])
const map=plan.map(row=>row.join(''))
const requires=[[],[0],[0],[0],[0],[2],[1],[3],[4],[5,6,7,8],[9],[]]
// Solo has a generator, one rotating assignment, two keycards and the override.
// Online rooms always use the original ten-station dependency graph.
function soloGame(pressure=0){
 const g=game()
 g.pressure=pressure
 g.route=[0,1+Math.floor(Math.random()*6),7,8,9]
 return g
}
function active(g,i){
 if(g.route){
  if(i===EXIT)return g.route.every(k=>g.finished.includes(k))
  if(!g.route.includes(i)||g.finished.includes(i))return false
  if(i===9)return g.route.every(k=>k===9||g.finished.includes(k))
  return i===0||g.finished.includes(0)
 }
 const broken=g.strain?.damage
 if(broken!=null&&(i===EXIT||requires[i]?.includes(broken)))return false
 return i!==JAIL&&!g.finished.includes(i)&&requires[i].every(n=>g.finished.includes(n))
}
function choices(g){return sites.filter(s=>active(g,s.i))}
// Order is the original spawn order. Slot stays fixed even after host migration.
const capsules=Array.from({length:8},(_,slot)=>({slot,x:[32,28,36,24][slot%4],z:slot<4?36:40}))
function prisoners(g){
 return Object.values(g.players).filter(q=>q.state==='held').map(q=>({
  ...capsules[q.slot],i:JAIL,pin:JAIL+q.slot,who:q.id,lock:q.lock,num:q.num,
  title:'تحرير '+q.name+' · '+q.num
 }))
}
function inReach(p,c){return c&&p.state==='free'&&p.id!==c.who&&dist(p,c)<=2.75&&sight(p,c)}
function canWalk(g,p,x,z){
 if(!clear(x,z))return false
 if(x<22||x>38||z<34||z>42)return true
 // A teammate already inside the radius when a door closes can always move out.
 return !Object.values(g.players).some(q=>(q.state==='held'||q.frozen)&&Math.hypot(x-q.x,z-q.z)<Math.min(1.23,dist(p,q)))
}
function target(g,p,pin){
 if(pin>=JAIL){let pod=prisoners(g).find(c=>c.pin===pin);if(pod)return pod}
 let a=choices(g);return a.find(s=>s.i===pin)||a.sort((s,b)=>flow(s)[key(p)]-flow(b)[key(p)])[0]||sites[EXIT]}

const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),tile=n=>Math.round(n/4),wall=(x,z)=>map[tile(z)]?.[tile(x)]!=='.'
const pods=[[22,21],[26,21],[38,21],[42,21],[24,29],[40,29]];function clear(x,z,r=.33){return !(x>19&&x<45&&z>18&&z<32&&pods.some(([i,j])=>(x-i)**2+(z-j)**2<(1.13+r)**2))&& ![r,-r].some(a=>[r,-r].some(b=>wall(x+a,z+b)))&&!sites.some(s=>Math.abs(x-s.x)<5.78+r&&Math.abs(z-s.z)<.72+r)}
function sight(a,b,r=0){let d=dist(a,b);for(let i=.28;i<d;i+=.45){let x=a.x+(b.x-a.x)*i/d,z=a.z+(b.z-a.z)*i/d;if(r&&x>19&&x<45&&z>18&&z<32&&pods.some(([i,j])=>(x-i)**2+(z-j)**2<2.25))return false;if(r&&sites.some(s=>Math.abs(s.x-x)<6.12&&Math.abs(s.z-z)<1.07))return false;if(wall(x+r,z+r)||wall(x-r,z-r)||wall(x+r,z-r)||wall(x-r,z+r))return false}return true}
const key=p=>tile(p.z)*W+tile(p.x),cell=k=>({x:k%W*4,z:Math.floor(k/W)*4}),dirs=[1,-1,W,-W],cache=new Map()
function flow(p){
let end=key(p);if(cache.has(end))return cache.get(end)
let q=[end],f=new Int16Array(W*H).fill(-1);f[end]=0
for(let k of q)for(let delta of dirs){let n=k+delta;if(f[n]<0&&map[Math.floor(n/W)]?.[n%W]==='.'){q.push(n);f[n]=f[k]+1}}
if(cache.size>80)cache.clear();cache.set(end,f);return f}
function next(a,b){
if(dist(a,b)<18&&sight(a,b,.39))return b
let f=flow(b),k=key(a)
for(let i=0;i<5&&f[k]>0;i++){let n=k+dirs.find(d=>f[k+d]===f[k]-1);if(!sight(a,cell(n),.39))break;k=n}
return f[k]===0?b:cell(k)}
// A survivor escape moves the next round up four steps. Four losses undo that
// change. Pressure stays fixed throughout a round and never decides the outcome.
function nextPressure(value,escaped){
 return Math.max(-1,Math.min(1,Math.round((value+(escaped ? .4 : -.1))*100)/100))
}
function emergency(g){return g.t>=600||g.done>=(g.route?4:8)}
function game(){
let order=[1,7,4,0,3,9,5,8,2,6]
for(let [a,b] of [[0,1],[2,5],[3,7],[4,8]])if(Math.random()<.5)[order[a],order[b]]=[order[b],order[a]]
return {pressure:0,t:0,run:false,players:{},guards:[],finished:[],done:0,order,last:'',host:'',noise:0}}
function join(g,id,a){let slot=0;while(Object.values(g.players).some(p=>p.slot===slot))slot++
g.players[id]={id,...capsules[slot],yaw:0,lock:0,name:String(a.name||'Subject').slice(0,12),num:String(a.num).replace(/\D/g,'').slice(0,3),hair:+a.hair||0,face:+a.face||0,color:+a.color||0,state:'free',safe:0,hits:0};if(!g.host)g.host=id}
function needsPartner(g,id){
 // Never require cooperation from a possible agent when only two players remain free.
 return g.done===1&&g.last===id&&Object.values(g.players).filter(q=>q.connected!==false&&q.state==='free').length>(g.strain?2:1)
}
function act(g,id,a){
let p=g.players[id];if(!p||g.end)return
if(a.type==='start'&&id===g.host&&!g.run){g.run=true;Dynamics.setup(g,Lab);return}
if(!g.run)return
if(g.t>=900||g.t<OPEN||p.state!=='free')return
if(a.type==="grab"){Dynamics.grab(g,p,a);return}
if(a.type==='move'&&[a.x,a.z,a.yaw].every(Number.isFinite)&&dist(p,a)<2.2&&canWalk(g,p,a.x,a.z))Object.assign(p,{x:a.x,z:a.z,yaw:a.yaw,pitch:Number.isFinite(a.pitch)?a.pitch:0,running:!!a.running})
if(a.type==='fault'&&g.noise<g.t){g.noise=g.t+7;g.t+=6;investigate(g,p,56+8*g.pressure,10)}
if(a.type!=='use')return
if(a.i===JAIL){
 const c=prisoners(g).find(q=>q.who===a.who&&q.lock===a.lock)
 if(a.solved!==2||!inReach(p,c))return
 const saved=g.players[c.who]
 Object.assign(saved,{state:'free',safe:g.t+12,releasedAt:g.t,rescuedBy:p.id,running:false})
 if(g.call?.who===saved.id&&g.call.kind===2)delete g.call
 return
}
let s=sites[a.i];if(!s||dist(p,s)>3.6||!sight(p,s))return
if(!active(g,s.i))return
if(s.i===EXIT){p.state='out';return}
if(needsPartner(g,id))return
if(a.solved!==g.order[s.i])return
g.finished.push(s.i);g.done++;g.last=id
}
// Keep pursuit ownership private and stable as guards cross one another's paths.
const pursuits=new WeakMap()
function investigate(g,point,range,duration){
 let closest
 for(const h of g.guards){
  if(h.recoverUntil>g.t)continue
  if(h.until>g.t&&h.memory&&dist(point,h.memory)<6)return
  const d=dist(h,point)
  if(!h.chase&&!pursuits.has(h)&&d<range){closest=h;range=d}
 }
 if(closest){closest.memory={x:point.x,z:point.z};closest.until=g.t+duration}
}
function assignGuards(g,free,danger){
 const targets=new Map(),claimed=new Set(),candidates=[]
 const players=free.filter(p=>p.state==='free'&&p.connected!==false&&p.safe<=g.t)
 for(const a of g.guards){
  a.chase=false
  if(a.recoverUntil>g.t){pursuits.delete(a);continue}
  const last=pursuits.get(a)
  for(const p of players){
   const d=dist(a,p),seen=(d<(danger?24:19)+2*g.pressure&&sight(a,p))||d<(p.running?14:2)
   const current=last===p.id
   if(seen||current&&a.until>g.t)candidates.push({a,p,seen,d,priority:current?0:1})
  }
 }
 candidates.sort((a,b)=>a.priority-b.priority||a.d-b.d)
 for(const {a,p,seen} of candidates){
  if(targets.has(a)||claimed.has(p))continue
  // A tightly grouped team should not draw several running guards into one spot.
  if([...claimed].some(q=>dist(p,q)<4.5))continue
  claimed.add(p);targets.set(a,seen?p:null);pursuits.set(a,p.id)
  if(seen){a.memory={x:p.x,z:p.z};a.until=g.t+(danger?4:3);a.chase=true}
 }
 for(const a of g.guards){
  if(targets.has(a))continue
  if(pursuits.delete(a)||a.memory&&[...claimed].some(p=>dist(a.memory,p)<6))a.until=0
 }
 return targets
}
// The server passes the spy separately so the ID never enters a shared snapshot.
function tick(g,dt,immuneId){
if(!g.run||g.end)return
if(!g.rigid)Dynamics.setup(g,Lab);g.t+=dt;Dynamics.tick(g,dt)
let ps=Object.values(g.players),free=ps.filter(p=>p.state==='free'&&p.id!==immuneId)
if(g.t>=900||!free.length){g.end=true;return}
// Split long frames so guard speed doesn't depend on the device's frame rate.
const steps=Math.max(1,Math.ceil(Math.min(.25,dt)*32))
for(let i=0;i<steps;i++)patrol(g,Math.min(.25,dt)/steps,ps,free)
}
function patrol(g,dt,ps,free){
const danger=emergency(g),level=g.pressure
const reinforced=g.t>=300||g.done>=(g.route?2:4)+(level<=-.45?1:0)
const count=g.t<32-level*6?0:(danger?7:reinforced?5:3)+(ps.length>=5?1:0)+(level<=-.45?-1:level>=.55?1:0)
while(g.guards.length<count){
 const i=g.guards.length
 const s=[0,1,2,4,3,5,7,8,9,10,6].map(j=>sites[j]).find(q=>
  !g.guards.some(a=>a.post===q.i||dist(a,q)<10)&&!ps.some(p=>dist(p,q)<24))
 if(!s)break
 g.guards.push({x:s.cx+3,z:s.cz+3,route:i*3,post:s.i,recoverUntil:0,until:0})
}
const targets=assignGuards(g,free,danger)
for(let a of g.guards){
if(a.recoverUntil>g.t)continue
const p=targets.get(a)
if(p&&dist(a,p)<1.05&&sight(a,p)){
if(ps.length===1&&p.hits<2){p.hits++;g.t+=25;p.safe=g.t+12}
else{
 Object.assign(p,capsules[p.slot],{state:'held',running:false,yaw:0,pitch:0,safe:0,lock:p.lock+1,lockedAt:g.t})
 g.call={who:p.id,kind:2,x:p.x,z:p.z,until:g.t+9}
}
a.until=0;a.chase=false;pursuits.delete(a);a.recoverUntil=g.t+18;continue}
let b=p||(a.until>g.t?a.memory:sites[(a.route*7+1)%11])
if(dist(a,b)<(b.en?2.75:.65)){a.route++;a.until=0;pursuits.delete(a);continue}
let v=next(a,b);a.yaw=Math.atan2(v.x-a.x,v.z-a.z)
const speed=p?(danger?6.4:5.3)+level*1.1:a.until>g.t?4+level*.7:2.45+level*.5
let l=Math.min(.25,dt*speed)
if(!targets.has(a)&&[...targets.values()].some(q=>q&&dist(q,a)<8&&
 (q.x-a.x)*Math.sin(a.yaw)+(q.z-a.z)*Math.cos(a.yaw)>0))continue
a.x+=Math.sin(a.yaw)*l;a.z+=Math.cos(a.yaw)*l
}}
return {WALK,SPRINT,emergency,nextPressure,soloGame,investigate,needsPartner,capsules,prisoners,inReach,canWalk,pods,OPEN,active,choices,target,next,map,sites,dist,wall,clear,sight,game,join,act,tick,flow,key,W,H,EXIT,JAIL}
})();if(typeof module!=='undefined')module.exports=Lab




