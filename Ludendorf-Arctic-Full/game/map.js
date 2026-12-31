let pin=-1,lastMapFrame=0
const chart=document.createElement('section'),paper=document.createElement('canvas'),pen=paper.getContext('2d'),list=document.createElement('div')
chart.id='blueprint';chart.hidden=true;chart.append(paper,list);$('hud').append(chart)
paper.width=980;paper.height=740
const mapButton=document.createElement('button');mapButton.id='mapButton';mapButton.textContent=mobile?'الخريطة':'الخريطة · M';mapButton.onclick=toggleMap;$('hud').append(mapButton)
function toggleMap(){
if(!started||panel.open||g.end)return
chart.hidden=!chart.hidden;resetControls();$('hud').classList.toggle('mapping',!chart.hidden)
mapButton.textContent=mobile?(chart.hidden?'الخريطة':'إغلاق ✕'):chart.hidden?'الخريطة · M':'إخفاء · M'
if(chart.hidden)lock();else{document.exitPointerLock?.();let p=g.players[id];send({type:'move',x:p.x,z:p.z,yaw,running:false});drawMap()}}
function choose(i){if(i>=Experiment.base?Experiment.targets().some(s=>s.pin===i):i>=Lab.JAIL?Lab.prisoners(g).some(c=>c.pin===i):Lab.active(g,i)){pin=i;toggleMap()}}
paper.onclick=e=>{let r=paper.getBoundingClientRect(),x=((e.clientX-r.left)/r.width*980-10)/5,z=((e.clientY-r.top)/r.height*740-10)/5;let pod=Lab.prisoners(g).sort((a,b)=>Lab.dist(a,{x,z})-Lab.dist(b,{x,z}))[0];if(pod&&Lab.dist(pod,{x,z})<4.1){choose(pod.pin);return}let s=Experiment.targets().concat(Lab.choices(g)).find(s=>Lab.dist(s,{x,z})<7);if(s)choose(s.pin??s.i)}
function mapNumber(i){return i===Lab.EXIT?'E':g.route?g.route.indexOf(i)+1:i+1}
function drawMap(){
if(chart.hidden)return
let c=pen,p=g.players[id],goal=Experiment.goal(p)
const extra=Experiment.targets()
const pods=Lab.prisoners(g),mapKey=[g.finished.join(),pin,goal.i,Experiment.summary(),...extra.map(s=>s.pin),...pods.map(q=>q.who)].join(':')
if(list.dataset.key!==mapKey){
list.dataset.key=mapKey;list.innerHTML='<header>MEDICAL COMPLEX</header><h3>اختار وجهتك</h3>'
if(g.strain){
 const summary=document.createElement('small')
 summary.textContent=Experiment.summary();list.append(summary)
}
for(const s of extra){
 const btn=document.createElement('button');btn.textContent=s.title
 btn.className='special '+s.kind+(s.pin===goal.pin?' active':'')
 btn.onclick=()=>choose(s.pin);list.append(btn)
}
for(const c of pods){
 const btn=document.createElement('button');btn.textContent=c.title
 btn.className=c.pin===pin?'sos active':'sos'
 btn.onclick=()=>choose(c.pin);list.append(btn)
}
for(let s of Lab.choices(g)){if(Experiment.agent&&s.i===Lab.EXIT)continue;let btn=document.createElement('button');btn.textContent=mapNumber(s.i)+' · '+s.title;btn.onclick=()=>choose(s.i);if(goal===s)btn.className='active';list.append(btn)}
list.insertAdjacentHTML('beforeend','<small>الأحمر كبسولة مقفولة · E المصعد<br>الوقت مستمر والحراس بيتحرّكوا</small>')}
c.fillStyle='#071014';c.fillRect(0,0,980,740)
c.fillStyle='#36494e'
Lab.map.forEach((row,z)=>[...row].forEach((v,x)=>{if(v==='.')c.fillRect(x*20,z*20,20,20)}))
c.font='bold 22px monospace';c.textAlign='center';c.textBaseline='middle'
for(let s of Lab.sites){
const special=extra.find(q=>q.i===s.i)
if(s.i===Lab.JAIL&&!special)continue
if(g.route&&s.i!==Lab.EXIT&&!g.route.includes(s.i))continue
let x=s.x*5+10,y=s.z*5+10
if(special||s.i===g.strain?.damage){
 c.fillStyle=special?.kind==='freeze'?'#197c98':'#ab172b'
 c.strokeStyle=goal.i===s.i?'#ffdf76':'#ffe0c8';c.lineWidth=3
 c.beginPath();c.arc(x,y,20,0,Math.PI*2);c.fill();c.stroke()
 c.fillStyle='white';c.fillText(s.i===Lab.JAIL?'❄':s.i===g.strain?.damage?'!':'×',x,y)
 continue
}
c.fillStyle=s===goal?'#bd2738':s.i===11?'#ad7536':g.finished.includes(s.i)?'#18615a':Lab.active(g,s.i)?'#38739d':'#152326'
c.beginPath();c.arc(x,y,19,0,Math.PI*2);c.fill()
c.fillStyle='#fff';c.fillText(g.finished.includes(s.i)?'✓':mapNumber(s.i),x,y)}
for(let p of Object.values(g.players)){
if(p.connected===false||p.state!=='free')continue
c.save();c.translate(10+p.x*5,10+p.z*5);c.rotate(-(p.id===id?yaw:p.yaw));c.fillStyle=p.id===id?'#68ffee':'#fff';c.beginPath();c.moveTo(0,-15);c.lineTo(9,10);c.lineTo(0,6);c.lineTo(-9,10);c.closePath();c.fill();c.restore()}
for(let pod of pods){
 const x=10+pod.x*5,y=10+pod.z*5
 c.fillStyle='#cf2032';c.strokeStyle=pod.pin===pin?'#ffd263':'#ffe5d5';c.lineWidth=2
 c.beginPath();c.arc(x,y,9,0,Math.PI*2);c.fill();c.stroke()
 c.font='bold 14px monospace';c.fillStyle='white';c.fillText('+',x,y)
}
}
addEventListener('keydown',e=>{if((e.code==='KeyM'||e.code==='Escape'&&!chart.hidden)&&!e.repeat)toggleMap()})

