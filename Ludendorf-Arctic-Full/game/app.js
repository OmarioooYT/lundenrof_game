const $=id=>document.getElementById(id),panel=$('panel'),pa=$('pa'),score=$('score'),mobile=matchMedia('(pointer:coarse)').matches || (navigator.maxTouchPoints>0 && matchMedia('(any-pointer:coarse)').matches)
function cleanName(value){
 const n=String(value??'').replace(/[\x00-\x1f\x7f<>\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g,'').trim().slice(0,12)
 return /[\p{L}\p{N}]/u.test(n)?n:''
}
// Read legacy profiles as well as the standalone character saved by the menu.
function readLocal(key){
 for(const store of ['localStorage','sessionStorage']){
  try{const data=JSON.parse(window[store].getItem(key));if(data&&typeof data==='object')return data}catch{}
 }
}
function remember(key,value){
 const data=JSON.stringify(value)
 try{localStorage.setItem(key,data);return}catch{}
 try{sessionStorage.setItem(key,data)}catch{}
}
function validCharacter(p){
 return p&&typeof p.name==='string'&&!!cleanName(p.name)&&['face','hair','color'].every((k,i)=>Number.isInteger(p[k])&&p[k]>=0&&p[k]<(i===2?5:4))
}
const conf=readLocal('ldSettings')||{},savedPerson=readLocal('ldCharacter')
const initial={name:'SKR_99',num:'099',face:1,hair:1,color:4}
const legacy=conf.profileReady===true||conf.profileReady==null&&Object.keys(initial).some(k=>conf.person?.[k]!==initial[k])
const restored=validCharacter(savedPerson)?savedPerson:legacy&&validCharacter(conf.person)?conf.person:null
let quality=conf.quality??!mobile,volume=conf.volume??.8,sens=conf.sens??1,person=restored?{...restored,name:cleanName(restored.name),num:String(restored.num??'').replace(/\D/g,'').slice(0,3).padStart(3,'0')}:initial
let profileReady=!!restored,menuMusic=conf.menuMusic!==false
if(profileReady&&!validCharacter(savedPerson))remember('ldCharacter',person)
let cinematic=conf.cinematic??(!mobile&&!matchMedia('(prefers-reduced-motion: reduce)').matches),showFPS=conf.showFPS??false
let id='solo',g,ws,code,started=false,keys={},yaw=0,pitch=0,joy=[0,0],audioCtx,near,local,quiz=-1,prev=0
let scares=conf.scares??!matchMedia('(prefers-reduced-motion: reduce)').matches
function save(){remember('ldSettings',{person,profileReady,volume,quality,sens,cinematic,showFPS,scares,menuMusic})}
function modal(title,html,cls=''){
 document.exitPointerLock?.();resetControls();panel.scrollTop=0;panel.className=cls
 panel.innerHTML='<header>L U D E N D O R F</header><h2>'+title+'</h2>'+html
 if(!panel.open){
  panel.showModal()
  // Invitations and reconnection dialogs can arrive while the phone is upright.
  if(turnPhone.open){turnPhone.close();turnPhone.showModal()}
 }
}
const back='<button onclick="closeUI()">رجوع</button>',leave='<button onclick="home()">القائمة الرئيسية</button>'
function closeUI(){if(!profileReady)return;quiz=-1;rescueLock=null;Experiment.cancel();panel.close();if(started)lock()}
panel.oncancel=e=>{e.preventDefault();if(!ws&&!started&&!g?.end&&g?.players[id]?.state!=='out'||started&&!g.end&&g.players[id].state!=='out')closeUI()}
function settings(){
modal('الإعدادات',`<label>الصوت<input type="range" min="0" max="1" step=".05" value="${volume}" oninput="volume=+this.value;level(pa,volume);Foyer.mix();save()"></label>
<label>حساسية النظر<input type="range" min=".3" max="3" step=".1" value="${sens}" oninput="sens=+this.value;save()"></label>
<button onclick="quality=!quality;resize();save();settings()">الرسوم · ${quality?'عالية · انعكاسات وظلال':'اقتصادية'}</button>
<button onclick="cinematic=!cinematic;save();settings()">حركة سينمائية · ${cinematic?'مفعّلة':'متوقفة'}</button>
<button id="scareSetting" onclick="scares=!scares;save();settings()">مفاجآت الرعب · ${scares?'مفعّلة':'مخفّفة'}</button>
<button onclick="showFPS=!showFPS;$('meter').hidden=!showFPS;save();settings()">عداد الأداء · ${showFPS?'ظاهر':'مخفي'}</button>
<p>${mobile?'حرّك العصا بإبهامك الشمال واسحب باليمين للنظر. اضغط ركض مرة، ولما تسيب العصا هترجع للمشي.':'R لنداء الفريق · Shift + R للتحذير · F لالتقاط ورمي الأغراض · WASD للحركة · الماوس للنظر · Shift للجري · E للتفاعل · M للخريطة'}<br>${started?'الوقت مستمر أثناء الإعدادات':''}</p>`+back+(started?leave:''))}
// Some phone browsers keep media element volume fixed. Mix both tracks in Web Audio.
const phoneMix=new Map()
function level(track,value){
 const node=phoneMix.get(track)
 if(node)node.gain.value=value
 else track.volume=value
}
function unlockAudio(){
 if(!audioCtx){
  audioCtx=new (window.AudioContext||window.webkitAudioContext)()
  if(audioCtx.createMediaElementSource){
   for(const a of (mobile?[pa,score,$('theme'),$('storyTrack')]:[$('theme'),$('storyTrack')])){
    const gain=audioCtx.createGain()
    gain.gain.value=0
    a.volume=1
    audioCtx.createMediaElementSource(a).connect(gain).connect(audioCtx.destination)
    phoneMix.set(a,gain)
   }
  }
 }
 audioCtx.resume()
}
function prime(){
 unlockAudio()
 Nightmare.loadAudio()
 for(const a of [pa,score]){
  level(a,0)
  a.play().then(()=>{if(!started){a.pause();a.currentTime=0}}).catch(()=>{})
 }
}
function solo(){if(!profileReady)return profile(true);prime()
 const rating=readLocal('ldSoloBalance')?.pressure
 g=Lab.soloGame(Number.isFinite(rating)?Math.max(-1,Math.min(1,rating)):0)
 Lab.join(g,id,person);send({type:'start'});begin()}
function lock(){if(!mobile&&renderer&&!document.pointerLockElement)renderer.domElement.requestPointerLock?.()?.catch(()=>{})}
function begin(){
Foyer.end()
$('meter').hidden=!showFPS;prev=performance.now();started=true;panel.close();$('home').hidden=true;$('hud').hidden=false;$('number').textContent=g.players[id].num
level(pa,volume);pa.currentTime=0;pa.play().catch(()=>{$('prompt').textContent='اضغط لتشغيل الصوت'});level(score,.035*volume);score.play().catch(()=>{})
try{build();Nightmare.init();syncOrientation()}catch(e){console.error(e);modal('تعذّر تشغيل WebGL','<p>فعّل تسريع الرسوم في المتصفح.</p>'+leave);return}
renderer.domElement.onclick=()=>{lock();audioCtx.resume();if(pa.paused&&g.t<9)pa.play();if(score.paused)score.play()}
lock();requestAnimationFrame(frame)}
function fx(freq,dur,level,pan=0){
let a=audioCtx,o=a.createOscillator(),gain=a.createGain(),p=a.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,pan));o.type='triangle';o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(freq*.38,a.currentTime+dur);gain.gain.value=level*volume;gain.gain.exponentialRampToValueAtTime(.0001,a.currentTime+dur);o.connect(gain).connect(p).connect(a.destination);o.start();o.stop(a.currentTime+dur)}
let energy=100,spent=false
onkeydown=e=>{if(panel.open||!started||!chart.hidden)return;keys[e.code]=true;if(e.code==='KeyF'&&!e.repeat)grab();if(e.code==='KeyE')use();if(e.code==='Escape')settings()}
onkeyup=e=>keys[e.code]=false
addEventListener('blur',resetControls)
function look(x,y){yaw-=x*.0026*sens;pitch=Math.max(-1.32,Math.min(1.32,pitch-y*.0026*sens))}
document.addEventListener('mousemove',e=>{if(document.pointerLockElement)look(e.movementX,e.movementY)})
const stick=$('stick'),runButton=$('run')
let aimPointer=null,movePointer=null,tx=0,ty=0
function resetControls(){
 keys={};joy=[0,0];aimPointer=movePointer=null
 stick.firstChild.style.transform=''
 runButton.setAttribute('aria-pressed','false')
}
const turnPhone=$('turnPhone'),portrait=matchMedia('(orientation: portrait)')
function syncOrientation(){
 if(!mobile)return
 resetControls()
 if(portrait.matches){
  if(!turnPhone.open){
   document.activeElement?.blur()
   turnPhone.showModal()
  }
  $('turnMatch').hidden=!(started&&ws&&!g.end)
  if(started&&!g.end){
   const p=g.players[id]
   if(p?.state==='free'&&p.running){
    p.running=false
    if(ws)send({type:'move',x:p.x,z:p.z,yaw,pitch,running:false})
   }
   Nightmare.stop()
   if(!ws){pa.pause();score.pause()}
  }
 }else if(turnPhone.open){
  turnPhone.close()
  prev=performance.now()
  if(started&&!ws&&!g.end){
   if(g.t<9)pa.play().catch(()=>{})
   score.play().catch(()=>{})
  }
 }
}
if(mobile){
 document.documentElement.classList.add('phone')
 turnPhone.oncancel=e=>e.preventDefault()
 addEventListener('keydown',e=>{
  if(turnPhone.open){e.preventDefault();e.stopImmediatePropagation()}
 },true)
 portrait.addEventListener?.('change',syncOrientation)
 addEventListener('resize',syncOrientation)
 addEventListener('pageshow',syncOrientation)
 syncOrientation()
 $('radio').querySelector('button').textContent='نداء'
 const active=()=>started&&!turnPhone.open&&!panel.open&&chart.hidden&&!g.end
 // Track the two fingers separately so switching targets never rotates the view.
 document.addEventListener('pointerdown',e=>{
  if(!active()||aimPointer!==null||e.target!==renderer?.domElement)return
  aimPointer=e.pointerId;tx=e.clientX;ty=e.clientY
  e.target.setPointerCapture(e.pointerId)
 })
 document.addEventListener('pointermove',e=>{
  if(e.pointerId!==aimPointer||!active())return
  const speed=Math.min(3,Math.max(1.65,960/Math.min(innerWidth,innerHeight)))
  look((e.clientX-tx)*speed,(e.clientY-ty)*speed)
  tx=e.clientX;ty=e.clientY
 })
 function steer(e){
  if(e.pointerId!==movePointer)return
  const r=stick.getBoundingClientRect(),radius=r.width*.34
  const x=(e.clientX-r.left-r.width/2)/radius,y=(e.clientY-r.top-r.height/2)/radius
  const dist=Math.hypot(x,y),mag=Math.min(1,Math.max(0,(dist-.14)/.86))
  joy=[x,y].map(n=>n*mag/(dist||1))
  stick.firstChild.style.transform='translate('+joy[0]*85+'%,'+joy[1]*85+'%)'
 }
 stick.onpointerdown=e=>{
  if(!active()||movePointer!==null)return
  movePointer=e.pointerId;stick.setPointerCapture(e.pointerId);steer(e)
 }
 stick.onpointermove=steer
 function release(e){
  if(e.pointerId===aimPointer)aimPointer=null
  if(e.pointerId===movePointer){
   movePointer=null;joy=[0,0];stick.firstChild.style.transform=''
   runButton.setAttribute('aria-pressed','false')
  }
 }
 for(const name of ['pointercancel','pointerup','lostpointercapture'])document.addEventListener(name,release,true)
 runButton.onclick=()=>{if(active())runButton.setAttribute('aria-pressed',String(runButton.getAttribute('aria-pressed')!=='true'))}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)resetControls()})
 document.addEventListener('contextmenu',e=>{if(!e.target.closest('input'))e.preventDefault()})
 document.addEventListener('pointerdown',()=>{
  if(started&&!turnPhone.open&&!g.end&&audioCtx){
   if(audioCtx.state!=='running')audioCtx.resume().catch(()=>{})
   if(score.paused)score.play().catch(()=>{})
   if(pa.paused&&g.t<9)pa.play().catch(()=>{})
  }
 },true)
}


let lastHits=0,lastState='free',foot=0,lastSent=0,step=0,beat=0,hall=0,opened=false
let stride=0,bobLevel=0
function frame(now){
let dt=(now-prev)/1000;prev=now
if(turnPhone.open){requestAnimationFrame(frame);return}
if(!ws)Lab.tick(g,dt);if(panel.open||!chart.hidden){g.players[id].running=false;energy=Math.min(100,energy+dt*7)}
dt=Math.min(.08,dt)
let p=g.players[id],t=g.t,ps=Object.values(g.players),held=ps.filter(q=>q.state==='held'),out=ps.filter(q=>q.state==='out')
if(g.end||p.state==='out'||p.frozen){
 Nightmare.stop()
 sessionStorage.removeItem('ldSession');chart.hidden=true;score.pause();pa.pause()
 let escaped=p.state==='out'
 if(!ws&&g.route&&!g.rated){
  g.rated=true
  remember('ldSoloBalance',{pressure:Lab.nextPressure(g.pressure,escaped)})
 }
 if(p.frozen||Experiment.agent&&g.end){
  started=false;closing=true;resetControls();$('hud').hidden=true
  const title=p.frozen?'تم تجميدك نهائيًا':g.strain.agentWon?'نجحت تجربة لودندورف':'هرب أحد الناجين'
  modal(title,p.frozen?'<p>الفريق صوّت على تجميدك. كبسولتك اتقفلت لباقي الجولة.</p>'+leave:'<p>'+(g.strain.agentWon?'محدش قدر يهرب من المختبر.':'فشلت مهمتك في منع الهروب.')+'</p><strong>'+g.strain.attacks+'</strong><p>عمليات تخريب ناجحة</p>'+leave)
  return
 }
 const results=()=>{
  const players=Object.values(g.players),survivors=players.filter(q=>q.state==='out')
  modal(escaped?'نجحت في الهروب':t>=900?'منتصف الليل · بدأت التجارب':'تم احتجاز الفريق','<p>الناجون حتى الآن · '+survivors.length+' / '+players.length+'</p>'+(ws?'<p>مهامك · '+p.tasks+' | إنقاذ · '+p.rescues+'</p>':'')+leave)
  if(g.strain?.exposed){let note=document.createElement('p'),q=g.players[g.strain.exposed];note.textContent='الخاين · '+q.name+' #'+q.num;panel.insertBefore(note,panel.lastChild)}
 }
 if(!escaped){fx(69,1.7,.35);results();return}
 closing=true;started=false;quiz=-1;resetControls()
 panel.close();document.exitPointerLock?.();$('hud').hidden=true;$('network').hidden=true
 renderer.domElement.onclick=null
 try{rescueSequence(p,results)}catch(err){console.error(err);$('rescue')?.remove();results()}
 return
}
Experiment.update(p)
const cells=Lab.prisoners(g),trapped=p.state==='held'
if(quiz>=0){
 const valid=quiz===Lab.JAIL
  ?cells.some(c=>c.who===rescueLock?.who&&c.lock===rescueLock.lock&&Lab.inReach(p,c))
  :Lab.dist(p,Lab.sites[quiz])<=3.65&&p.state==='free'&&Lab.active(g,quiz)
 if(!valid||t>=900)closeUI()
}
if(g.finished.includes(pin)||pin>=Lab.JAIL&&pin<Experiment.base&&!cells.some(c=>c.pin===pin))pin=-1
if(trapped&&lastState!=='held'){
 resetControls();yaw=0;pitch=0
 if(!chart.hidden)toggleMap()
 $('pod').classList.remove('open');$('pod').classList.add('locked')
 $('radio').querySelector('button').textContent=mobile?'إنقاذ':'أنقذوني · R'
}
if(!trapped&&lastState==='held'){
 resetControls();energy=100;spent=false
 $('pod').classList.remove('locked');$('pod').classList.add('open')
 $('radio').querySelector('button').textContent=mobile?'نداء':'نداء · R'
 vent();fx(710,.35,.19)
}
if(p.hits>lastHits||trapped&&lastState!=='held'){lastHits=p.hits;fx(82,1.3,.48);$('hud').animate([{background:'#d20000cc'},{background:'transparent'}],1000)}
lastState=p.state
let closed=t<Lab.OPEN,walk=0,run=!spent&&(keys.ShiftLeft||keys.ShiftRight||(mobile&&runButton.getAttribute('aria-pressed')==='true'))
if(!closed&&!trapped&&!opened){opened=true;$('pod').classList.add('open');vent();fx(240,1.4,.32)}
if(!closed&&(!ws||ws.readyState===1)&&p.state==='free'&&!panel.open&&chart.hidden){
let u=(keys.KeyD?1:0)-(keys.KeyA?1:0)+joy[0],v=(keys.KeyS?1:0)-(keys.KeyW?1:0)+joy[1]
walk=Math.min(1,Math.hypot(u,v));energy=Math.max(0,Math.min(100,energy+dt*(run&&walk?-17:7)));if(energy<=0)spent=true;if(energy>=35)spent=false;let l=dt*(run?Lab.SPRINT:Lab.WALK)/Math.max(1,Math.hypot(u,v))
const dx=(Math.cos(yaw)*u+Math.sin(yaw)*v)*l,dz=(Math.cos(yaw)*v-Math.sin(yaw)*u)*l
const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.2)),beforeX=p.x,beforeZ=p.z
for(let j=0;j<steps;j++){
 if(Lab.canWalk(g,p,p.x+dx/steps,p.z))p.x+=dx/steps
 if(Lab.canWalk(g,p,p.x,p.z+dz/steps))p.z+=dz/steps
}
if(p.x===beforeX&&p.z===beforeZ)walk=0
p.running=!!run&&walk>.1
if(now-lastSent>45){send({type:'move',x:p.x,z:p.z,yaw,pitch,running:p.running});lastSent=now}
if(walk&&now>step){step=now+(run?192:270);fx(112,.15,.1)}}
stride+=dt*(run?19:13)*walk
bobLevel=T.MathUtils.damp(bobLevel,walk,14,dt)
$('energy').value=energy;let target=Experiment.goal(p),d=Lab.dist(p,target)
const byRange=cells.sort((a,b)=>Lab.dist(a,p)-Lab.dist(b,p))
const selected=cells.find(c=>c.pin===pin)
const rescue=selected||byRange[0]
near=trapped?null:Lab.inReach(p,selected)?selected:byRange.find(c=>Lab.inReach(p,c))||Experiment.targets().concat(Lab.choices(g)).find(s=>Lab.dist(p,s)<3.6&&Lab.sight(p,s))||null
let waypoint=Lab.next(p,target),angle=Math.atan2(waypoint.x-p.x,p.z-waypoint.z)+yaw,arrow='↑↗→↘↓↙←↖'[(Math.round(angle*4/Math.PI)%8+8)%8]
document.getElementById('clock').textContent='23:'+Math.min(59,45+Math.floor(t/60))+'  •  '+p.num;let sec=Math.max(0,Math.ceil(900-t))
$('time').textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0')
$('task').textContent=closed?'فتح الكبسولة خلال '+Math.ceil(Lab.OPEN-t)+' ث':trapped?'الكبسولة '+p.num+' · مقفولة':target.title+' · '+Math.max(Math.ceil(d),Lab.flow(target)[Lab.key(p)]*4)+' م '+arrow
let rescueLine=''
if(trapped)rescueLine='استنى زميلك يفك القفل'
else if(rescue){
 const hop=Lab.next(p,rescue)
 const pointer='↑↗→↘↓↙←↖'[(Math.round((Math.atan2(hop.x-p.x,p.z-hop.z)+yaw)*4/Math.PI)%8+8)%8]
 rescueLine='كبسولة '+rescue.num+' · '+Math.ceil(Lab.dist(p,rescue))+' م '+pointer+' · '+held.length+' محتجز'
}
$('team').textContent=rescueLine||((g.noise>0&&g.noise>t-5?'إنذار!  • ':Lab.emergency(g)?'طوارئ • ':g.guards.length?'دورية نشطة • ':'')+'مهام '+g.done+' / '+(g.route?.length??10)+' · بطاقات '+g.finished.filter(i=>i===7||i===8).length+' / 2')
$('prompt').textContent=closed?(t<10?'نداء إلى كل اللي شغالين في المختبر…\nربع ساعة بس وهنبدأ التجارب على الدفعة الجديدة.':mobile?'اسحب للنظر · العصا للحركة':'WASD للحركة · Shift للركض · E للتفاعل'):trapped?(mobile?'اضغط إنقاذ عشان تنادي فريقك':'اضغط R عشان تنادي فريقك'):near?(near.i!==Lab.JAIL&&Lab.needsPartner(g,id)?'خلي زميلك يبدأ أول مهمة بعد المولّد':(mobile?'تفاعل':'[ E ]')+'  '+(near.i===Lab.JAIL?near.title:near.i===Lab.EXIT?'اهرب الآن':near.title)):t<17?(mobile?'حرّك العصا للمشي · اسحب الشاشة للنظر':'اتبع السهم للمولّد · M للخريطة'):g.done===1&&pin<0?(mobile?'اختار مهمة من الخريطة':'اختار مهمة من الخريطة · M'):''
if(!trapped&&!near&&rescue&&pin<0&&!(p.safe>t))$('prompt').textContent='حدّد كبسولة صاحبك على الخريطة'
if(mobile){
 $('touch').hidden=closed||p.state!=='free'||!chart.hidden
 $('use').disabled=!near
 runButton.disabled=spent
 if(spent)runButton.setAttribute('aria-pressed','false')
}
let guard=g.guards.filter(h=>h.recoverUntil<=t).sort((a,b)=>Lab.dist(a,p)-Lab.dist(b,p))[0],proximity=guard?Math.max(0,1-Lab.dist(guard,p)/14):0,risk=Experiment.agent?0:proximity
if($('warning')){$('warning').textContent=(risk>.2?'⚠ حارس قريب! ':'الوقت مستمر · ')+$('time').textContent;}if(risk>.22&&!near&&p.state==='free')$('prompt').textContent=guard.chase?'اهرب! لفّ عند أقرب زاوية عشان الحارس يفقدك':'خطوات قريبة…';if(p.releasedAt!=null&&t<p.safe&&!near&&!trapped)$('prompt').textContent='تم تحريرك · حماية '+Math.ceil(p.safe-t)+' ث';if(p.safe>t&&p.hits)$('prompt').textContent='خسرت ٢٥ ثانية · محاولات متبقية '+(3-p.hits)+'';level(score,volume*(t<10?.035:.19+t/4500+risk*.52))
if(proximity&&now>foot){foot=now+(guard.chase?310:535);let pan=Math.sin(Math.atan2(guard.x-p.x,p.z-guard.z)+yaw);fx(155,.16,proximity*.37,pan);fx(66,.33,proximity*.3,pan)}
if(risk&&now>beat){beat=now+820-risk*510;fx(94,.28,risk*.34,Math.sin(Math.atan2(guard.x-p.x,p.z-guard.z)+yaw))}
Nightmare.update(t,p,yaw,dt,risk)
let mir=scares&&Nightmare.kind==='watch'&&t>95
if(mir&&now>hall){hall=now+3000;fx(1430,1.8,.08,Math.sin(t));fx(79,1.3,.28,-.7)}
$('mirage').style.background='radial-gradient(ellipse,transparent 25%,rgba('+Math.round(160*risk)+',0,0,'+(.78+.21*Nightmare.darkness)+'))'
renderer.domElement.style.filter=mir?'grayscale(1) contrast(1.42) blur(1.3px)':Nightmare.darkness?'contrast(1.17) saturate(.62)':'none'
Experiment.status();teamInfo(p);if(!chart.hidden&&now-lastMapFrame>90){drawMap();lastMapFrame=now}draw(g,p,yaw+(mir?Math.sin(t*24)*.035:0),pitch+(closed?-.1+.035*Math.sin(t):0),Math.sin(stride)*bobLevel*(cinematic?.019:0),dt)
requestAnimationFrame(frame)}





