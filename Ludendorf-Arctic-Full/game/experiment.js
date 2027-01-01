const Experiment=(()=>{
 let repaired=[],agent=false,cool=0,trial=null,previous='',messageUntil=0
 const card=document.createElement('aside')
 card.id='assignment';card.hidden=true
 $('hud').append(card)
 const voteButton=document.createElement('button')
 voteButton.id='voteToggle';voteButton.hidden=true
 $('radio').append(voteButton)
 voteButton.onclick=showVote
 addEventListener('keydown',e=>{if(e.code==='KeyV'&&!e.repeat)showVote()})
 const voters=()=>Object.values(g.players).filter(q=>q.connected&&(q.state==='free'||q.state==='held'))
 const badge=who=>'#'+g.players[who].num+' · '+g.players[who].name
 function canPropose(){
  const x=g?.strain
  return !!(x?.attacks&&!x.ballot&&g.t>=x.nextVote&&voters().length>=3)
 }
 function showVote(){
  const b=g?.strain?.ballot
  if(!b||!started||panel.open||!chart.hidden||g.end)return
  modal('تصويت التجميد','<small id="proposer"></small><strong id="suspect"></strong><p>التجميد نهائي. اختار على أساس اللي شفته، ممكن يكون بريء.</p><small id="voteTally"></small><div id="voteActions"><button class="red" id="approve">موافق على التجميد</button><button id="reject">رافض</button></div><small id="voteNote"></small><button onclick="closeUI()">رجوع للعب</button>','votePanel')
  $('proposer').textContent='صاحب البلاغ · '+badge(b.by)
  $('suspect').textContent=badge(b.target)
  for(const key of ['approve','reject'])$(key).onclick=()=>{
   send({type:'vote',ballot:b.id,yes:key==='approve'});closeUI()
  }
  updateVote()
 }
 function updateVote(){
  const b=g.strain.ballot
  voteButton.hidden=!b
  if(!b){if(panel.open&&$('voteTally'))closeUI();return}
  const sec=Math.max(0,Math.ceil(b.until-g.t))
  voteButton.textContent=(mobile?'تصويت':'تصويت · V')+' · '+sec+' ث'
  if(!panel.open||!$('voteTally'))return
  $('voteTally').textContent='موافق '+b.yes.length+' من '+b.need+' مطلوبين · رافض '+b.no.length+' · '+sec+' ث'
  const note=id===b.target?'أنت المرشّح للتجميد':!b.ids.includes(id)?'مش ضمن المصوّتين':b.yes.includes(id)?'صوتك مع التجميد':b.no.includes(id)?'صوتك ضد التجميد':''
  $('voteNote').textContent=note
  $('voteActions').hidden=!!note
 }
 function nominate(s){
  modal('مين اللي شاكك فيه؟','<p>اختار لاعب من اللي راقبتهم، وبعدها حلّ لغز الصمامات لبدء التصويت. ترشيحك بيتحسب موافقة.</p><section id="suspects"></section><button onclick="closeUI()">انسحب</button>','votePanel')
  for(const p of voters()){
   if(p.id===id)continue
   const b=document.createElement('button');b.textContent=badge(p.id)
   b.dataset.num=p.num
   b.onclick=()=>open({...s,target:p.id})
   $('suspects').append(b)
  }
 }
 const base=30
 function receive(v){
  if(v.assignment){agent=v.assignment==='agent';cool=v.cool;repaired=v.repaired||[];return}
  const data=v.labReply
  if(!trial||!panel.open||!$('geneBoard'))return
  if(data.success){if(trial.kind!=='freeze')Nightmare.afterTask();fx(870,.45,.18);closeUI();return}
  if(data.message){$('geneHint').textContent=data.message;$('geneBoard').replaceChildren();return}
  if(data.kind===trial.kind&&data.i===trial.i)play(data)
 }
 function targets(){
  const x=g?.strain
  if(!x)return []
  const make=(i,kind,title)=>({...Lab.sites[i],kind,pin:base+i,title})
  const choices=[]
  if(agent&&x.damage==null&&g.t>=cool)for(const i of repaired)if(g.finished.includes(i))choices.push(make(i,'jam','تخريب · '+Lab.sites[i].en))
  if(x.damage!=null)choices.push(make(x.damage,'repair','إصلاح · '+Lab.sites[x.damage].en))
  if(canPropose())choices.push(make(Lab.JAIL,'freeze','طلب تصويت · المراقبة'))
  return choices
 }
 function goal(p){
  if(!g.strain)return Lab.target(g,p,pin)
  const list=targets()
  if(pin>=base){const selected=list.find(s=>s.pin===pin);if(selected)return selected}
  const automatic=list.filter(s=>s.kind!=='freeze')
  if(pin<0&&automatic.length)
   return automatic.sort((a,b)=>Lab.dist(a,p)-Lab.dist(b,p))[0]
  if(!Lab.choices(g).length&&g.strain.damage!=null)return {...Lab.sites[g.strain.damage],title:'العطل مستمر · راقب الفريق'}
  if(agent&&g.done===10)return {...Lab.sites[Lab.EXIT],title:'راقب المصعد'}
  return Lab.target(g,p,pin)
 }
 function summary(){
  const x=g.strain
  if(!x)return ''
  if(x.ballot)return 'تصويت على #'+g.players[x.ballot.target].num+(mobile?' · اضغط تصويت':' · اضغط V')
  if(x.damage!=null)return 'تخريب في '+Lab.sites[x.damage].en+' · المصعد متعطّل'
  if(agent)return 'أنت الخاين · '+(g.t<cool?'تخريب بعد '+Math.ceil(cool-g.t)+' ث':repaired.length?'اختار محطة للتخريب من الخريطة':'استنى الفريق يشغّل محطة')
  if(x.attacks&&g.t<x.nextVote)return 'تصويت جديد بعد '+Math.ceil(x.nextVote-g.t)+' ث'
  if(x.attacks)return canPropose()?'رشّح المشتبه فيه من غرفة المراقبة':'التصويت محتاج ٣ لاعبين'
  return 'راقبوا بعض · العطل بيظهر بعد التخريب بشوية'
 }
 function update(p){
  const x=g.strain
  if(!x)return
  updateVote()
  if(panel.open&&$('suspects')&&(!canPropose()||p.state!=='free'||Lab.dist(p,Lab.sites[Lab.JAIL])>3.65))closeUI()
  if(trial&&(!panel.open||!$('geneBoard')||p.state!=='free'||Lab.dist(p,trial)>3.65||
    !targets().some(s=>s.kind===trial.kind&&s.i===trial.i))){
   if(panel.open&&$('geneBoard'))closeUI()
   trial=null
  }
  if(pin>=base&&!targets().some(s=>s.pin===pin))pin=-1
  if(pin>=0&&pin<Lab.JAIL&&!Lab.active(g,pin))pin=-1
  const state=[x.attacks,x.damage,x.ballot?.id,x.verdict?.id].join('/')
  if(state!==previous){
   const intro=g.t<Lab.OPEN
   let title=agent?'أنت الخاين':'أنت ناجٍ'
   let body=agent?'أنت تجربة لودندورف الناجحة. الحراس هيسيبوك، بس خلّي بالك من عيون الفريق. تقدر تخرّب بس المحطات اللي الفريق شغّلها أو صلّحها.':'فيه خاين بينكم. راقب مين بيروح للمحطات، العطل بيظهر بعد التخريب بشوية. اتفقوا قبل التجميد.'
   if(!intro){
    const verdict=x.verdict
    if(x.ballot){
     title='تصويت على تجميد #'+g.players[x.ballot.target].num
     body=badge(x.ballot.by)+' قدّم بلاغ · '+(mobile?'اضغط تصويت':'اضغط V')
    }else if(verdict&&previous.split('/')[3]!==verdict.id){
     title=verdict.approved?'الفريق وافق على التجميد':'التصويت انتهى من غير تجميد'
     body=badge(verdict.target)+' · '+verdict.yes+' من '+verdict.need+' أصوات مطلوبة'
    }else{
     title=x.damage!=null?'إنذار تخريب':x.attacks?'المحطة رجعت تشتغل':title
     body=x.damage!=null?'العطل في '+Lab.sites[x.damage].en+' · افتكر مين كان هناك من شوية':x.attacks?'لو شاكك في حد، ابدأ تصويت من غرفة المراقبة.':body
    }
    fx(x.ballot?790:137,.65,.22)
   }
   previous=state;messageUntil=intro?Lab.OPEN:g.t+4
   card.className=agent||x.damage!=null?'redAlert':''
   card.innerHTML='<small dir="ltr"></small><b></b><p></p>'
   card.firstChild.textContent=(intro?'CLASSIFIED  /  ':'LUDENDORF  /  ')+p.num
   card.querySelector('b').textContent=title
   card.lastChild.textContent=body
  }
  card.hidden=g.t>=messageUntil||panel.open||!chart.hidden||p.state!=='free'
  if($('geneTime')&&panel.open&&trial)$('geneTime').textContent='الوقت المتبقي · '+Math.max(0,Math.ceil((trial.until-performance.now())/1000))+' ث'
 }
 function status(){
  if(!g.strain||g.t<Lab.OPEN)return
  const x=g.strain
  if(x.ballot||g.players[id].state==='free'&&(agent||x.damage!=null))$('team').textContent=summary()
  if(near?.kind)$('prompt').textContent=(mobile?'تفاعل':'[ E ]')+'  '+near.title
  if(agent&&near?.i===Lab.EXIT)$('prompt').textContent='ممنوع خروج العيّنة · عطّل محطة من الخريطة'
 }
 function open(s){
  if(s.kind==='freeze'&&!s.target)return nominate(s)
  trial={...s,until:performance.now()+45000}
  send({type:'move',x:g.players[id].x,z:g.players[id].z,yaw,running:false})
  modal(s.kind==='jam'?'اعكس نبضات المحطة':s.kind==='repair'?'معايرة المحطة':'تصويت على #'+g.players[s.target].num,
   '<small id="geneTime"></small><p id="geneHint">جارٍ الاتصال بالمحطة…</p><section id="geneBoard" dir="ltr"></section><button onclick="closeUI()">انسحب</button>','genePanel')
  send({type:'labOpen',i:s.i,kind:s.kind,target:s.target})
 }
 function play(task){
  const board=$('geneBoard'),hint=$('geneHint'),seq=task.pattern
  const current=trial
  const live=()=>current===trial&&board.isConnected&&panel.open
  function submit(moves){
   if(!live())return
   board.replaceChildren();hint.textContent='جارٍ فحص الإشارة…'
   send({type:'labSubmit',token:task.token,moves})
  }
  function button(label,action,cls=''){
   const b=document.createElement('button');b.textContent=label;b.className=cls
   b.onclick=()=>{if(live()){fx(390,.07,.09);action()}}
   board.append(b);return b
  }
  board.className=task.kind
  if(task.kind==='jam'){
   const moves=[]
   hint.textContent='احفظ ٦ نبضات وكرّرها بالعكس، من الأخيرة للأولى.'
   const pads=['◆','▲','◉','✚','☰','✕'].map((shape,i)=>{
    const b=button(shape,()=>{
     moves.push(i);hint.textContent='بالعكس · '+moves.length+' / 6'
     if(moves.length===6)submit(moves)
    })
    b.disabled=true;return b
   })
   seq.forEach((n,i)=>setTimeout(()=>{
    if(!live())return
    pads[n].classList.add('lit');fx(280+80*n,.2,.12)
    setTimeout(()=>pads[n].classList.remove('lit'),400)
   },500+i*620))
   setTimeout(()=>{
    if(!live())return
    hint.textContent='دلوقتي اضغط بالعكس · 0 / 6'
    pads.forEach(b=>b.disabled=false)
   },500+seq.length*620)
  }else if(task.kind==='repair'){
   hint.textContent='خلّي كل سهم تحت يشاور عكس السهم اللي فوقه. اضغط لتغيير الاتجاه.'
   const bases='↑↓←→',moves=seq.slice()
   for(const v of seq){const el=document.createElement('b');el.textContent=bases[v];board.append(el)}
   moves.forEach((v,i)=>{
    const b=button(bases[v],()=>{moves[i]=(moves[i]+1)%4;b.textContent=bases[moves[i]]})
   })
   button('إعادة تشغيل المحطة',()=>submit(moves),'confirm')
  }else{
   const moves=[],cells=seq.slice()
   hint.textContent='اطفِ كل اللمبات لبدء التصويت. كل ضغطة بتعكس اللمبة وجيرانها المباشرين.'
   const pads=cells.map((v,i)=>button('',()=>{
    moves.push(i)
    for(let j of [i,i-3,i+3,i%3?i-1:-1,i%3<2?i+1:-1])if(j>=0&&j<9)cells[j]^=1
    paint()
    if(!cells.some(Boolean))submit(moves)
    else if(moves.length>=64){moves.length=0;cells.splice(0,9,...seq);paint()}
   }))
   function paint(){pads.forEach((b,i)=>{b.classList.toggle('lit',!!cells[i]);b.textContent=cells[i]?'●':'○'})}
   paint()
  }
 }
 return {receive,targets,goal,update,status,summary,open,base,canPropose,get agent(){return agent},cancel(){trial=null}}
})()
