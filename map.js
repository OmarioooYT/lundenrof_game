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
function choose(i){if(Lab.active(g,i)){pin=i;toggleMap()}}
paper.onclick=e=>{let r=paper.getBoundingClientRect(),x=((e.clientX-r.left)/r.width*980-10)/5,z=((e.clientY-r.top)/r.height*740-10)/5;let s=Lab.choices(g).find(s=>Lab.dist(s,{x,z})<7);if(s)choose(s.i)}
function drawMap(){
if(chart.hidden)return
let c=pen,p=g.players[id],goal=Lab.target(g,p,pin)
if(list.dataset.key!==g.finished.join()+':'+goal.i){
list.dataset.key=g.finished.join()+':'+goal.i;list.innerHTML='<header>MEDICAL COMPLEX</header><h3>اختار وجهتك</h3>'
for(let s of Lab.choices(g)){let btn=document.createElement('button');btn.textContent=(s.i===10?'E':s.i+1)+' · '+s.title;btn.onclick=()=>choose(s.i);if(goal===s)btn.className='active';list.append(btn)}
list.insertAdjacentHTML('beforeend','<small>H غرفة الاحتجاز · E المصعد<br>الوقت مستمر والحراس بيتحرّكوا</small>')}
c.fillStyle='#071014';c.fillRect(0,0,980,740)
c.fillStyle='#36494e'
Lab.map.forEach((row,z)=>[...row].forEach((v,x)=>{if(v==='.')c.fillRect(x*20,z*20,20,20)}))
c.font='bold 22px monospace';c.textAlign='center';c.textBaseline='middle'
for(let s of Lab.sites){
let x=s.x*5+10,y=s.z*5+10
c.fillStyle=s===goal?'#bd2738':s.i===11?'#ad7536':g.finished.includes(s.i)?'#18615a':Lab.active(g,s.i)?'#38739d':'#152326'
c.beginPath();c.arc(x,y,19,0,Math.PI*2);c.fill()
c.fillStyle='#fff';c.fillText(s.i===11?'H':s.i===10?'E':g.finished.includes(s.i)?'✓':s.i+1,x,y)}
for(let p of Object.values(g.players)){
if(p.connected===false||p.state==='out'||p.state==='left')continue
c.save();c.translate(10+p.x*5,10+p.z*5);c.rotate(-(p.id===id?yaw:p.yaw));c.fillStyle=p.id===id?'#68ffee':'#fff';c.beginPath();c.moveTo(0,-15);c.lineTo(9,10);c.lineTo(0,6);c.lineTo(-9,10);c.closePath();c.fill();c.restore()}
}
addEventListener('keydown',e=>{if((e.code==='KeyM'||e.code==='Escape'&&!chart.hidden)&&!e.repeat)toggleMap()})
