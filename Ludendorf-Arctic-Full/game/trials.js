let rescueLock=null
const trialTitles=['ذاكرة الإشارات','توصيل الأسلاك','قفل دوّار','فصل العدوى','بصمة العيّنات','ضغط الخزان','فك التشويش','توازن الطاقة','ممر الليزر','تسلسل الجينات']
function use(){
if(!started||panel.open||!near||g.t<Lab.OPEN||g.players[id].state!=='free')return
if(near.kind)return Experiment.open(near)
if(near.i===Lab.EXIT&&Experiment.agent)return
let i=near.i
const capsule=i===Lab.JAIL?near:null
if(capsule&&!Lab.inReach(g.players[id],capsule))return
rescueLock=capsule
if(i!==Lab.JAIL&&Lab.needsPartner(g,id))return
if(i===Lab.EXIT){send({type:'use',i});return}
send({type:"move",x:g.players[id].x,z:g.players[id].z,yaw,running:false});quiz=i
let mode=i===Lab.JAIL?2:g.order[i],ended=false
modal(capsule?'فك قفل الكبسولة · '+capsule.num:near.title+' · '+trialTitles[mode],'<small id="warning"></small><p id="hint"></p><div id="board"></div><small id="result"></small><button onclick="closeUI()">انسحب</button>','trial')
const b=$('board'),hint=$('hint'),result=$('result'),live=()=>panel.open&&b.isConnected&&!ended&&quiz===i
const later=(ms,fn)=>setTimeout(()=>{if(live())fn()},ms)
function loop(fn){function step(now){if(live()){fn(now);requestAnimationFrame(step)}}requestAnimationFrame(step)}
function pass(){if(!live())return;ended=true;send({type:'use',i,solved:mode,who:capsule?.who,lock:capsule?.lock});fx(970,.35,.18);closeUI()}
function fault(){if(!live())return;fx(135,.46,.25);result.textContent='إنذار! خسرت ٦ ثواني والحراس سمعوك';send({type:'fault'});later(2700,()=>result.textContent='')}
function btn(txt,fn){let el=document.createElement('button');el.textContent=txt;el.onclick=()=>{if(live()){fx(520,.09,.085);fn(el)}};b.append(el);return el}
let rand=n=>Math.floor(Math.random()*n),shuffle=a=>{for(let k=a.length-1;k;k--){let j=rand(k+1);[a[j],a[k]]=[a[k],a[j]]}return a},range=n=>Array.from({length:n},(_,k)=>k)
function grid(n){b.style.gridTemplateColumns='repeat('+n+',1fr)'}
if(mode===0){
grid(3);let seq=[],pos=0,busy=true,round=0,els=range(9).map(k=>btn('◈',el=>{
if(busy)return
if(k!==seq[pos++]){fault();play();return}
flash(k);if(pos===seq.length){if(++round===3)pass();else play()}}))
function flash(k){els[k].classList.add('lit');fx(380+k*63,.19,.11);later(295,()=>els[k].classList.remove('lit'))}
function play(){busy=true;pos=0;seq=range(4+round).map(()=>rand(9));hint.textContent='احفظ ترتيب الأضواء · '+(round+1)+' / 3';seq.forEach((k,j)=>later(700+540*j,()=>flash(k)));later(700+540*seq.length,()=>{busy=false;hint.textContent='كرّر التسلسل بنفس الترتيب'})}play()
}else if(mode===1){
hint.textContent='وصّل كل طرف بنظيره من العمود المقابل قبل ما ينتهي الشحن'
grid(2);let symbols=['✚','▲','◈','●','≋','⊕'],list=shuffle([...symbols]),chosen,count=0,deadline=performance.now()+15000
symbols.forEach((s,k)=>[s,list[k]].forEach((v,j)=>{let el=btn(v,e=>{
if(!chosen||chosen.side===j){chosen?.classList.remove('lit');chosen=e;e.classList.add('lit');return}
chosen.classList.remove('lit')
if(chosen.textContent===v){chosen.disabled=e.disabled=true;if(++count===6)pass()}else fault()
chosen=null});el.side=j}))
loop(t=>{if(t>deadline){fault();deadline=t+15000;count=0;for(let e of b.children)e.disabled=false}hint.textContent='وصّل الرموز المتطابقة بين العمودين · '+Math.ceil((deadline-t)/1000)+' ث'})
}else if(mode===2){
// The visible zone and the hit test use the same bounds.
const radius=capsule?13:11,goal=capsule?2:3
let hits=0,target=25+rand(11),pos=2,misses=0
b.classList.add('dial')
b.innerHTML='<div class="track"><i></i><span></span></div>'
const zone=b.querySelector('i'),needle=b.querySelector('span')
const inside=()=>Math.abs(pos-target)<=radius
function draw(){
 zone.style.width=radius*2+'%';zone.style.left=target-radius+'%'
 hint.textContent=(capsule?'ثبّت مرتين في الأخضر لتحرير زميلك':'اضغط تثبيت لما المؤشر يدخل الأخضر')+' · '+hits+' من '+goal
}
const lock=btn('تثبيت',()=>{
 if(!inside()){
  if(++misses===2){misses=0;fault()}
  else result.textContent='خلي بالك، غلطة كمان تشغّل الإنذار'
  return
 }
 if(++hits===goal)return pass()
 misses=0
 lock.classList.remove('lit')
 target=target<50?65+rand(11):25+rand(11)
 draw()
 result.textContent=goal-hits===1?'تمام، باقي مرة واحدة':'تمام، باقي مرتين'
})
const start=performance.now()
draw()
loop(t=>{
 pos=50-48*Math.cos((t-start)*(capsule ? .00185 : .00214))
 needle.style.left=pos+'%'
 lock.classList.toggle('lit',inside())
})
}else if(mode===3){
grid(4);let state=range(16).map(()=>false),els=state.map((_,k)=>btn('○',()=>{flip(k);paint();if(state.every(v=>!v))pass()}))
function flip(k){for(let j of [k,k+4,k-4,...(k%4?[k-1]:[]),...(k%4!==3?[k+1]:[])])if(j>=0&&j<16)state[j]=!state[j]}
let moves=shuffle(range(16)).slice(0,5)
function paint(){els.forEach((e,j)=>{e.textContent=state[j]?'✹':'○';e.classList.toggle('active',state[j])})}
moves.forEach(flip);paint();hint.textContent='أطفئ العدوى كلها. كل ضغطة تعكس الخانة وجيرانها الأربعة.'
let help=btn('تلميح',()=>{fault();state.fill(false);moves.forEach(flip);paint();moves.forEach(j=>els[j].classList.add('lit'));later(1500,()=>els.forEach(e=>e.classList.remove('lit')))})
help.style.gridColumn='1 / -1'
}else if(mode===4){
const icons=['▲','●','✚','★','◆','☾'],colors=['#ff956f','#72dbff','#75efb4','#ffdc68','#de9dff','#ff8fa8']
grid(4);b.classList.add('pairs')
let prev=null,busy=true,count=0,misses=0
function reveal(el,k){
 el.textContent=icons[k];el.style.setProperty('--ink',colors[k]);el.classList.add('shown')
}
function hide(el){el.textContent='؟';el.classList.remove('shown')}
function progress(){hint.textContent='اختار كل رمزين زي بعض · '+count+' من '+icons.length}
const cards=shuffle([...range(icons.length),...range(icons.length)]).map(k=>{
 const card=btn('',el=>{
  if(busy||prev===el||el.disabled)return
  reveal(el,k)
  if(!prev){prev=el;return}
  const first=prev;prev=null
  if(first.textContent===el.textContent){
   first.disabled=el.disabled=true
   if(++count===icons.length)return pass()
   progress()
  }else{
   busy=true
   if(++misses===3){misses=0;fault()}
   else result.textContent='محاولات غلط قبل الإنذار · '+(3-misses)
   later(700,()=>{hide(first);hide(el);busy=false})
  }
 })
 reveal(card,k)
 return card
})
function preview(n){
 if(!n){cards.forEach(hide);busy=false;progress();return}
 hint.textContent='احفظ أماكن الرموز · '+n+' ث'
 later(1000,()=>preview(n-1))
}
preview(2)
}else if(mode===5){
hint.textContent='اضغط باستمرار لزيادة الضغط وسيب لخفضه. اجمع ٧ ثواني داخل النطاق.'
b.innerHTML='<div class="track"><i style="left:38%;width:24%"></i><span></span></div><progress max="7" value="0"></progress>'
let el=btn('اضغط لضخ الهواء',()=>{}),down=false,v=23,time=0,last=performance.now()
el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);down=true};el.onlostpointercapture=()=>down=false
loop(t=>{let dt=Math.min(.1,(t-last)/1000);last=t;v=Math.max(0,v+dt*((down?49:-33)+Math.sin(t*.003)*12));if(v>=100){v=20;fault()}if(v>=38&&v<=62)time+=dt;b.querySelector('span').style.left=v+'%';b.querySelector('progress').value=time;if(time>=7)pass()})
}else if(mode===6){
hint.textContent='اضبط الموجات الثلاثة حتى تتطابق مع الإشارة المرجعية'
let rows=range(3).map(()=>{let target=15+rand(70),r=document.createElement('input');r.type='range';r.value=0;b.append(r);let meter=document.createElement('progress');meter.max=100;b.append(meter);return {r,meter,target}})
loop(()=>{for(let {r,meter,target} of rows)meter.value=Math.max(0,100-Math.abs(+r.value-target)*2);if(rows.every(x=>x.meter.value>=96))pass()})
}else if(mode===7){

grid(3);let masks=[10,10,12,6,10,9,3,10,10],icons={3:'└',6:'┌',12:'┐',9:'┘',5:'│',10:'─',2:'╶',1:'╵',4:'╷',8:'╴'}
function rotate(k){masks[k]=((masks[k]<<1)&15)|(masks[k]>>3)}

let goal=masks.slice();b.classList.add('pipes');function pipe(el,k){el.dataset.mask=masks[k];el.style.background=[1,2,4,8].map((m,j)=>masks[k]&m?'linear-gradient(#75d6ce,#75d6ce) '+['center top / 7px 54%','right center / 53% 7px','center bottom / 7px 54%','left center / 53% 7px'][j]+' no-repeat':'').filter(Boolean).join(',')+',#17282e'}
range(9).forEach(k=>{for(let i=rand(4);i;i--)rotate(k);let part=btn(icons[masks[k]],e=>{rotate(k);e.textContent=icons[masks[k]];pipe(e,k);if(masks.every((m,j)=>m===goal[j]))pass()});pipe(part,k)})
hint.textContent='دوّر الكابلات. ابدأ من يسار أول صف واخرج من يمين آخر صف. استخدم كل القطع.'
}else if(mode===8){
grid(5);hint.textContent='حرّك النقطة من أعلى اليسار للهدف بالضغط على خانة مجاورة وتجنّب الليزر الأحمر'
let at=0,beam=1,els=range(25).map(k=>btn('',()=>{if(Math.abs(k%5-at%5)+Math.abs(Math.floor(k/5)-Math.floor(at/5))!==1)return;at=k;if(k===24)pass()}))
loop(t=>{beam=1+Math.floor(t/840)%3;if(at%5===beam){at=0;fault()}els.forEach((el,j)=>{el.textContent=j===at?'●':j===24?'◎':j%5===beam?'╳':'·';el.classList.toggle('active',j%5===beam)})})
}else{
grid(4);let count=0,seq=range(20).map(()=>rand(4)),symbols=['▲','◉','◇','✚'],timer=performance.now()
function show(){hint.textContent='اختار أول رمز من الشمال بسرعة · '+count+' / 20';result.style.direction='ltr';result.textContent=seq.slice(count,count+5).map(n=>symbols[n]).join('  ')}
symbols.forEach((v,k)=>btn(v,()=>{if(seq[count]!==k){fault();count=Math.max(0,count-2)}else count++;timer=performance.now();if(count===20)pass();else show()}));show()
loop(t=>{if(t-timer>2400){fault();count=Math.max(0,count-2);timer=t;show()}})
}
}

