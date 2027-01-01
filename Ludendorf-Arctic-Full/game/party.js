const endpoint=window.LD_SERVER||'',onServer=!!endpoint
const NetMotion=(()=>{
 const history=[],sent=new Map()
 let sequence=0,anchor,offset,renderAt
 function tag(a){
  a.seq=++sequence
  sent.set(a.seq,{x:a.x,z:a.z})
  if(sent.size>100)sent.delete(sent.keys().next().value)
 }
 function receive(state,old,stamp,now,fresh){
  const me=state.players[id]
  if(fresh||!state.run){
   history.length=0;sent.clear();anchor=null;offset=renderAt=undefined
  }
  if(!state.run||!me)return
  const ack=me.moveSeq||0
  const expected=sent.get(ack)||(anchor?.ack===ack?anchor:null)
  anchor={ack,x:me.x,z:me.z}
  if(old?.state==='free'&&me.state==='free'&&old.lock===me.lock&&expected&&Lab.dist(expected,me)<.001){
   Object.assign(me,{x:old.x,z:old.z,running:old.running})
  }
  for(const key of sent.keys()){if(key>ack)break;sent.delete(key)}
  // A server timestamp is independent of time penalties in the game clock.
  const time=stamp??now
  if(history.length&&time-history.at(-1).time>350){history.length=0;offset=renderAt=undefined}
  const diff=now-time
  offset=offset==null?diff:offset+(diff-offset)*.06
  history.push({time,players:state.players,guards:state.guards})
  if(history.length>10)history.shift()
 }
 function frame(now){
  if(!ws||!history.length)return
  const time=now-offset-95
  renderAt=Math.max(renderAt??time,time)
  while(history.length>2&&history[1].time<=renderAt)history.shift()
 }
 function sample(p,key,guard){
  if(!ws||history.length<2)return p
  const a=history[0],b=history[1]
  const first=guard?a.guards[key]:a.players[key],last=guard?b.guards[key]:b.players[key]
  if(!first||!last||first.state!==p.state||last.state!==p.state||first.lock!==p.lock||
     last.lock!==p.lock||Lab.dist(first,last)>3||Lab.dist(last,p)>5)return p
  const blend=Math.max(0,Math.min(1,(renderAt-a.time)/Math.max(1,b.time-a.time)))
  const heading=first.yaw||0,angle=(last.yaw||0)-heading
  return {...p,x:first.x+(last.x-first.x)*blend,z:first.z+(last.z-first.z)*blend,
   yaw:heading+Math.atan2(Math.sin(angle),Math.cos(angle))*blend}
 }
 return {tag,receive,frame,sample}
})()
let recovery=null,closing=false,retries=0,cloud='pending',friendLink='',lastSignal=0,lastSeen=0
function device(){
 let key=localStorage.ldIdentity
 if(!key){key=[...crypto.getRandomValues(new Uint8Array(32))].map(b=>b.toString(16).padStart(2,'0')).join('');localStorage.ldIdentity=key}
 return key}
function invited(){return new URLSearchParams(location.search).get('room')?.toUpperCase()||''}
function playMenu(){
 if(!profileReady)return profile(true)
 if(!invited()&&!readLocal('ldStory')?.seen)return Story.play(()=>openModes())
 openModes()
}
function openModes(){
 modal('تجربة منتصف الليل',`<p>متوسط · ١٥ دقيقة · الفردي ٥ مهام${onServer?' · الجماعي ١٠ مهام':''}</p>
 ${onServer?'<button id="search" class="red" onclick="connect(false,null,true)">بحث عن لاعبين <span>٢ – ٨</span></button>':''}
 <button class="${onServer?'':'red'}" onclick="solo()">ابدأ تجربة فردية</button>
 ${onServer?`<button onclick="connect()">إنشاء غرفة خاصة</button><div class="joinBox"><input id="room" autocapitalize="characters" autocorrect="off" spellcheck="false" autocomplete="off" placeholder="رمز الغرفة" maxlength="6" dir="ltr"><button id="join" onclick="connect(true)">انضمام</button></div><small>٢ إلى ٨ لاعبين · شارك رابط الغرفة مع أصحابك</small>`:`<small>اللعب الجماعي غير متاح حاليًا. تقدر تبدأ تجربة فردية.</small>`}
 ${onServer?'<small>من ٣ لاعبين فيه خاين سرّي وسط الفريق</small>':''}<small id="error"></small>`+back)
 if($('room')){$('room').value=invited().slice(0,6);$('room').onkeydown=e=>{if(e.key==='Enter')connect(true)}}}
function home(){
 closing=true
 if(ws?.readyState===1)ws.send(JSON.stringify({type:'leave'}))
 sessionStorage.removeItem('ldSession')
 location.replace(location.pathname+'?home='+Date.now())}
const quitParty='<button onclick="home()">القائمة الرئيسية</button>'
function records(){
 modal('سجل جولاتي الجماعية','<small id="history">جارٍ تحميل النتائج…</small>'+back)
 const view=$('history'),socket=new WebSocket(endpoint)
 const timer=setTimeout(()=>{view.textContent='السجل غير متاح حاليًا';socket.close()},15000)
 socket.onopen=()=>socket.send(JSON.stringify({type:'history',device:device()}))
 socket.onmessage=e=>{
 clearTimeout(timer);let {error,history:h}=JSON.parse(e.data)
 if(error){view.textContent=error;return}
 view.textContent=h.stats.played+' جولة · '+h.stats.wins+' هروب · '+h.stats.rescued+' إنقاذ'
 for(let r of h.games){
 let line=document.createElement('p')
 line.textContent=new Date(r.created_at).toLocaleDateString('ar-EG')+' · '+r.team_size+' لاعبين · '+(r.outcome==='out'?'نجوت':r.outcome==='left'?'غادرت':'لم تنجُ')+' · '+r.tasks+' مهام'
 view.append(line)}
 if(!h.games.length)view.textContent='لسه مفيش جولات جماعية مكتملة على المتصفح ده.'}
 socket.onerror=()=>{clearTimeout(timer);view.textContent='تعذّر الوصول للسيرفر'}}
function inviteURL(address){
 let url=new URL(location.href);
 url.search='';url.searchParams.set('room',code);url.hash='';return url.href}
async function copyInvite(){
 let box=$('invite')
 try{await navigator.clipboard.writeText(box.value);$('copy').textContent='تم النسخ ✓'}
 catch{box.select();$('copy').textContent=document.execCommand('copy')?'تم النسخ ✓':'انسخ الرابط المحدد'}}
function lobby(addresses){
 modal('غرفة خاصة',`<div class="partyGrid"><section><div class="ticket"><small>رمز الدخول</small><strong id="roomCode"></strong><small id="sync"></small></div>
 <small>رابط الدعوة</small>
 <div id="networks"></div><input readonly dir="ltr" id="invite" aria-label="رابط الدعوة">
 <button hidden id="share">مشاركة الدعوة</button><button id="copy" onclick="copyInvite()">نسخ رابط الدعوة</button></section>
 <section><p id="count"></p><div id="roster"></div><small id="note"></small>
 <button class="red" id="ready" hidden onclick="send({type:'ready',ready:!g.players[recovery.id].ready})">أنا جاهز</button>
 <button class="red" id="start" onclick="send({type:'start'})" disabled>بدء الجولة</button>
 <button onclick="home()">مغادرة الغرفة</button></section></div>`,'party')
 $('roomCode').textContent=code;$('invite').value=inviteURL(addresses[0])
 if(mobile&&navigator.share){
  $('share').hidden=false
  $('share').onclick=async()=>{try{await navigator.share({title:'LUDENDORF',url:$('invite').value})}catch(e){if(e.name!=='AbortError'&&$('invite'))copyInvite()}}
 }
 if(addresses.length>1){
 let el=document.createElement('select');el.dir='ltr'
 for(let a of addresses)el.add(new Option(a,a))
 el.onchange=()=>{$('invite').value=inviteURL(el.value);$('copy').textContent='نسخ رابط الدعوة'}
 $('networks').append(el)}
}
function updateLobby(){
 if(!$('roster'))return
 let all=Object.values(g.players),leader=id===g.host
 $('count').textContent='فريق الهروب · '+all.length+' / 8'
 $('sync').textContent=cloud==='online'?'● Supabase متصل':cloud==='pending'?'مزامنة معلّقة':'بدون حفظ سحابي'
 $('roster').replaceChildren()
 for(let p of all.sort((a,b)=>a.slot-b.slot)){
 let row=document.createElement('div'),name=document.createElement('span'),status=document.createElement('small')
 name.textContent='#'+p.num+'  '+p.name+(p.id===id?' · أنت':'')
 status.textContent=!p.connected?'إعادة اتصال':p.id===g.host?'المضيف':p.ready?'جاهز':'ينتظر'
 if(p.ready&&p.connected)status.style.color='#88daca'
 row.append(name,status);$('roster').append(row)}
 let ok=all.length>=2&&all.every(p=>p.connected&&p.ready)
 $('ready').hidden=leader;$('start').hidden=!leader;$('start').disabled=!ok
 $('ready').textContent=g.players[id].ready?'إلغاء الجاهزية':'أنا جاهز'
 $('note').textContent=all.length<2?'شارك الرابط مع صديق للبدء':ok?'الفريق جاهز · المضيف يبدأ الجولة':'لازم كل اللاعبين يكونوا جاهزين'}
function cancelSearch(message=''){
 if(started||!$('cancelSearch'))return
 const socket=ws
 ws=null;g=null;id='solo';code='';recovery=null;retries=0
 sessionStorage.removeItem('ldSession')
 if(socket?.readyState===1)socket.send(JSON.stringify({type:'leave'}))
 socket?.close()
 playMenu()
 $('error').textContent=message
}
panel.addEventListener('cancel',()=>{if($('cancelSearch'))cancelSearch()})
function searchPanel(){
 modal('بحث عن لاعبين',`<div class="matchStatus">
 <span id="matchClock" dir="ltr">···</span>
 <div><b id="matchTitle" role="status">جارٍ الاتصال…</b>
 <small id="matchHint">جولة عامة · ٢ إلى ٨ لاعبين</small></div></div>
 <div class="matchHeader">فريق الهروب <b id="matchCount" dir="ltr">– / 8</b></div>
 <div id="matchSlots"></div>
 <button id="cancelSearch" onclick="cancelSearch()">إلغاء البحث</button>`,'matchmaking')
}
function updateSearch(wait){
 const players=Object.values(g.players).sort((a,b)=>a.slot-b.slot)
 const counting=wait!=null
 $('matchClock').textContent=counting?String(wait).padStart(2,'0'):'···'
 const time=wait===1?'ثانية':wait===2?'ثانيتين':wait+' ثواني'
 $('matchTitle').textContent=counting?'الجولة هتبدأ خلال '+time:'في انتظار لاعب تاني…'
 $('matchHint').textContent=counting?'هنبدأ فورًا لو الفريق اكتمل':'العد هيبدأ مع تاني لاعب'
 $('matchCount').textContent=players.length+' / 8'
 const slots=$('matchSlots')
 const key=players.map(p=>p.id).join(',')
 if(slots.dataset.key===key)return
 slots.dataset.key=key;slots.replaceChildren()
 for(let i=0;i<8;i++){
  const p=players[i],row=document.createElement('div')
  if(p){
   const number=document.createElement('b'),name=document.createElement('bdi')
   number.textContent='#'+p.num;name.textContent=p.name
   row.append(number,name)
   if(p.id===id){row.className='self';row.append('أنت')}
  }else{row.className='vacant';row.textContent='—'}
  slots.append(row)
 }
}
function connect(join=false,restore=null,search=false){
 if(!profileReady)return profile(true)
 let c=restore?.code||(join?$('room').value.trim().toUpperCase():'')
 if(join&&!restore&&!/^[A-F0-9]{6}$/.test(c))return $('error').textContent='اكتب رمز الغرفة المكوّن من ٦ خانات'
 if(!restore){prime();if(search)searchPanel();else modal('جارٍ الاتصال…',quitParty)}
 let socket=ws=new WebSocket(endpoint),fresh=true,pending
 socket.onopen=()=>{if(socket===ws)socket.send(JSON.stringify({...person,type:search?'search':'join',code:c,device:device(),resume:restore?.token}))}
 socket.onclose=e=>{
 if(socket!==ws||closing||g?.end)return
 if(search&&!started)return cancelSearch('انقطع الاتصال بالسيرفر. جرّب البحث تاني.')
 if(e.code!==4001&&recovery&&retries<14){
 retries++;$('network').hidden=false
 setTimeout(()=>{if(!closing&&socket===ws)connect(false,recovery)},Math.min(2600,retries*550));return}
 sessionStorage.removeItem('ldSession');modal('انقطع الاتصال',quitParty)}
 socket.onmessage=e=>{
 if(socket!==ws)return
 let v=JSON.parse(e.data)
 if(search&&!started&&v.error)return cancelSearch(v.error)
 if(v.error){closing=true;socket.close();sessionStorage.removeItem('ldSession');modal(v.error,quitParty);return}
 if(v.code){
 id=v.id;code=v.code;pending={id,code,token:v.token}
 if(search)return
 recovery=pending;sessionStorage.ldSession=JSON.stringify(recovery);retries=0
 if(v.publicMatch){$('network').hidden=true;return}
 $('network').hidden=true;if(!started)lobby(v.addresses||[])
 return}
 if(v.assignment||v.labReply){Experiment.receive(v);return}
 if(!v.g)return
 let old=g?.players[id];g=v.g;cloud=v.cloud;lastSeen=performance.now()
 NetMotion.receive(g,old,v.stamp,lastSeen,fresh)
 if(search&&g.run&&pending){recovery=pending;sessionStorage.ldSession=JSON.stringify(recovery);pending=null}
 if(!g.run){if(search)updateSearch(v.wait);else updateLobby()}
 else if(!started&&!closing){begin();if(g.t>10){pa.pause();$('pod').classList.add('open');opened=true}}
 fresh=false}}
function send(a){
 if(!ws)return Lab.act(g,id,a)
 if(ws.readyState!==1)return
 if(a.type==='move')NetMotion.tag(a)
 ws.send(JSON.stringify(a))
}
function callTeam(kind=0){if(ws&&started&&!g.end&&!panel.open)send({type:'ping',kind})}
function teamInfo(p){
 if(!ws)return
 $('radio').hidden=false
 let others=Object.values(g.players).filter(q=>q.id!==p.id)
 $('squad').textContent=others.map(q=>(g.strain?'#'+q.num+' ':'')+q.name+' · '+(q.frozen?'مجمّد':!q.connected?'غير متصل':q.state==='out'?'نجا':q.state==='held'?'كبسولة '+q.num:Math.round(Lab.dist(q,p))+' م')).join('   |   ')
 let c=g.call
 if(c&&c.until>g.t&&g.players[c.who]){
 let angle=Math.atan2(c.x-p.x,p.z-c.z)+yaw
 $('signal').textContent=g.players[c.who].name+' · '+['اتجمعوا هنا','حارس قريب','أنقذوني'][c.kind]+' · '+Math.round(Lab.dist(c,p))+' م '+'↑↗→↘↓↙←↖'[(Math.round(angle*4/Math.PI)%8+8)%8]
 if(c.until!==lastSignal){lastSignal=c.until;fx(690,.21,.11,Math.sin(angle))}}
 else $('signal').textContent=''}
addEventListener('keydown',e=>{if(!e.repeat&&e.code==='KeyR')callTeam(e.shiftKey?1:0)})
function enterSite(){
 if(!profileReady)return profile(true)
 if(onServer){
 let stored;try{stored=JSON.parse(sessionStorage.ldSession||'null')}catch{}
 if(stored&&(!invited()||invited()===stored.code)){
 modal('الرجوع للغرفة','<button id="resume" class="red">إعادة الاتصال</button>'+quitParty)
 $('resume').onclick=()=>{prime();connect(false,stored)}
 }else if(invited())playMenu()
}





}
enterSite()
