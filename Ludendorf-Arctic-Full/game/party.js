const endpoint=window.LD_SERVER||'',onServer=!!endpoint
let recovery=null,closing=false,retries=0,cloud='pending',friendLink='',lastSignal=0,lastSeen=0
function device(){
 let key=localStorage.ldIdentity
 if(!key){key=[...crypto.getRandomValues(new Uint8Array(32))].map(b=>b.toString(16).padStart(2,'0')).join('');localStorage.ldIdentity=key}
 return key}
function invited(){return new URLSearchParams(location.search).get('room')?.toUpperCase()||''}
function playMenu(){
 modal('تجربة منتصف الليل',`<p>١٥ دقيقة · ١٠ مهام · مصعد واحد</p><button class="red" onclick="solo()">ابدأ تجربة فردية</button>
 ${onServer?`<button onclick="connect()">إنشاء غرفة خاصة</button><div class="joinBox"><input id="room" autocapitalize="characters" autocorrect="off" spellcheck="false" autocomplete="off" placeholder="رمز الغرفة" maxlength="6" dir="ltr"><button id="join" onclick="connect(true)">انضمام</button></div><small>٢ إلى ٨ لاعبين · شارك رابط الغرفة مع أصحابك</small>`:`<small>اللعب الجماعي غير متاح حاليًا. تقدر تبدأ تجربة فردية.</small>`}
 <small id="error"></small>`+back)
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
function connect(join=false,restore=null){
 let c=restore?.code||(join?$('room').value.trim().toUpperCase():'')
 if(join&&!restore&&!/^[A-F0-9]{6}$/.test(c))return $('error').textContent='اكتب رمز الغرفة المكوّن من ٦ خانات'
 if(!restore){prime();modal('جارٍ الاتصال…',quitParty)}
 let socket=ws=new WebSocket(endpoint),fresh=true
 socket.onopen=()=>socket.send(JSON.stringify({type:'join',code:c,device:device(),resume:restore?.token,...person}))
 socket.onclose=e=>{
 if(socket!==ws||closing||g?.end)return
 if(e.code!==4001&&recovery&&retries<14){
 retries++;$('network').hidden=false
 setTimeout(()=>{if(!closing&&socket===ws)connect(false,recovery)},Math.min(2600,retries*550));return}
 sessionStorage.removeItem('ldSession');modal('انقطع الاتصال',quitParty)}
 socket.onmessage=e=>{
 if(socket!==ws)return
 let v=JSON.parse(e.data)
 if(v.error){closing=true;socket.close();sessionStorage.removeItem('ldSession');modal(v.error,quitParty);return}
 if(v.code){
 id=v.id;code=v.code;recovery={id,code,token:v.token};sessionStorage.ldSession=JSON.stringify(recovery);retries=0
 $('network').hidden=true;if(!started)lobby(v.addresses||[])
 return}
 if(!v.g)return
 let old=g?.players[id];g=v.g;cloud=v.cloud;lastSeen=performance.now()
 if(!g.run)updateLobby()
 else if(!started&&!closing){begin();if(g.t>10){pa.pause();$('pod').classList.add('open');opened=true}}
 else if(!fresh&&old?.state==='free'&&g.players[id].state==='free'&&Lab.dist(old,g.players[id])<1.6)Object.assign(g.players[id],{x:old.x,z:old.z})
 fresh=false}}
function send(a){if(ws){if(ws.readyState===1)ws.send(JSON.stringify(a))}else Lab.act(g,id,a)}
function callTeam(kind=0){if(ws&&started&&!g.end&&!panel.open)send({type:'ping',kind})}
function teamInfo(p){
 if(!ws)return
 $('radio').hidden=false
 let others=Object.values(g.players).filter(q=>q.id!==p.id)
 $('squad').textContent=others.map(q=>q.name+' · '+(!q.connected?'غير متصل':q.state==='out'?'نجا':q.state==='held'?'كبسولة '+q.num:Math.round(Lab.dist(q,p))+' م')).join('   |   ')
 let c=g.call
 if(c&&c.until>g.t&&g.players[c.who]){
 let angle=Math.atan2(c.x-p.x,p.z-c.z)+yaw
 $('signal').textContent=g.players[c.who].name+' · '+['اتجمعوا هنا','حارس قريب','أنقذوني'][c.kind]+' · '+Math.round(Lab.dist(c,p))+' م '+'↑↗→↘↓↙←↖'[(Math.round(angle*4/Math.PI)%8+8)%8]
 if(c.until!==lastSignal){lastSignal=c.until;fx(690,.21,.11,Math.sin(angle))}}
 else $('signal').textContent=''}
addEventListener('keydown',e=>{if(!e.repeat&&e.code==='KeyR')callTeam(e.shiftKey?1:0)})
if(onServer){
 let stored;try{stored=JSON.parse(sessionStorage.ldSession||'null')}catch{}
 if(stored&&(!invited()||invited()===stored.code)){
 modal('الرجوع للغرفة','<button id="resume" class="red">إعادة الاتصال</button>'+quitParty)
 $('resume').onclick=()=>{prime();connect(false,stored)}
 }else if(invited())playMenu()
}




