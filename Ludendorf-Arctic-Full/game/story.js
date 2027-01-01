// A private playback stage. It never starts a round or touches the live camera.
const Story=(()=>{
 const film=$('storyFilm'),track=$('storyTrack'),mount=$('storyStage')
 const cues=[
  [0,'أنا مريم. كنت شغّالة في المعمل اللي تحت التلج.'],
  [3.6,'لحدّ ما شفت اسمي على كبسولة.'],
  [6,'الدكتور لودندورف كان بيجرّب علينا.'],
  [9.22,'والنهارده، الدّور عليك.'],
  [12,'الساعة اتناشر إلّا ربع.'],
  [14.07,'قدّامك ١٥ دقيقة قبل ما التجربة تبدأ.'],
  [18,'شغّل المولّد. خلّص المهام،'],
  [20.87,'واجمع الكارتين عشان تفتح المصعد.'],
  [24,'لو الحارس مسك صاحبك، هيرجّعه للكبسولة.'],
  [27.64,'ارجع فكّها قبل ما تسيبه.'],
  [30,'بس خد بالك. تجربة واحدة نجحت.'],
  [33.54,'وممكن تكون خارجة معاكم.'],
  [36,'']
 ]
 const reels=['CRYO  /  017','SUBJECT  /  '+person.num,'PROTOCOL  /  00:00','LIFT  /  02','SECURITY  /  L07','SUBJECT  /  000']
 let stage,raf,began,callback,fallback,elapsed,last,paused=false
 function play(after){
  if(started||film.open)return
  unlockAudio()
  callback=after;paused=false;fallback=false;elapsed=0;last=began=performance.now()
  reels[1]='SUBJECT  /  '+person.num
  film.showModal();$('storySkip').focus()
  level(track,volume);level($('theme'),0)
  track.currentTime=0
  const playing=track.play()
  if(playing)playing.catch(()=>{if(film.open&&track.paused&&!paused)fallback=true})
  try{stage=stageSet()}catch(err){console.warn('Story subtitles only',err)}
  tick()
 }
 function finish(){
  if(!film.open)return
  cancelAnimationFrame(raf);track.pause();film.close()
  stage?.dispose();stage=null;mount.replaceChildren()
  remember('ldStory',{seen:true});Foyer.mix()
  const fn=callback;callback=null
  if(fn)fn()
 }
 function pause(){
  if(!film.open)return
  const hold=document.hidden||turnPhone.open
  if(paused===hold)return
  began=performance.now()
  paused=hold;last=performance.now()
  if(hold)track.pause()
  else if(!fallback)track.play().catch(()=>{fallback=true})
 }
 function tick(){
  if(!film.open)return
  const now=performance.now()
  pause()
  if(!paused){
   if(!elapsed&&now-began>4500&&track.currentTime===0){fallback=true;track.pause()}
   if(fallback)elapsed+=(now-last)/1000
   else elapsed=track.currentTime
   if(elapsed>=37||track.ended){finish();return}
   const n=Math.min(5,Math.floor(elapsed/6)),local=elapsed-n*6
   const line=cues.findLast(c=>c[0]<=elapsed)[1]
   if($('captionLD').textContent!==line)$('captionLD').textContent=line
   $('fileLD').textContent='REC   /   0'+(n+1)+'     '+reels[n]
   $('timeLD').style.transform='scaleX('+elapsed/37+')'
   mount.style.opacity=Math.min(1,local*4,((n===5?7:6)-local)*5)
   stage?.frame(n,local)
  }
  last=now;raf=requestAnimationFrame(tick)
 }
 track.onended=finish
 track.onerror=()=>{fallback=true}
 film.oncancel=e=>{e.preventDefault();finish()}
 $('storySkip').onclick=finish
 document.addEventListener('visibilitychange',pause)
 function stageSet(){
  const r=new T.WebGLRenderer({antialias:!mobile,alpha:false,powerPreference:'high-performance'})
  r.setPixelRatio(Math.min(devicePixelRatio,mobile?1.15:1.6))
  mount.append(r.domElement)
  const s=new T.Scene(),c=new T.PerspectiveCamera(43,1,.025,48)
  s.background=new T.Color(0x03070b);s.fog=new T.FogExp2(0x10202c,.094)
  const V=(...a)=>new T.Vector3(...a)
  const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,44)
  const steel=metalTexture(),halo=haloTexture(),mats=new Map()
  function material(color){
   if(typeof color==='object')return color
   if(!mats.has(color))mats.set(color,typeof color==='string'?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,map:steel,roughness:.47,metalness:.38,bumpMap:steel,bumpScale:.015}))
   return mats.get(color)
  }
  function group(parent,x=0,y=0,z=0){
   const o=new T.Group();parent.add(o);o.position.set(x,y,z);return o
  }
  function shape(p,x,y,z,w,h,d,col,geo=cube){
   const m=new T.Mesh(geo,material(col));m.position.set(x,y,z);m.scale.set(w,h,d);p.add(m);return m
  }
  function light(p,x,y,z,col,strength,range){
   const m=new T.PointLight(col,strength,range);p.add(m);m.position.set(x,y,z);return m
  }
  function glow(p,x,y,z,w,h,color,opacity=.55){
   const m=new T.Sprite(new T.SpriteMaterial({map:halo,color,opacity,depthWrite:false,blending:T.AdditiveBlending}))
   m.position.set(x,y,z);m.scale.set(w,h,1);p.add(m);return m
  }
  function label(p,x,y,z,width,height,word,col='#a5fcff',size=89){
   const cv=document.createElement('canvas');cv.width=768;cv.height=180
   const ctx=cv.getContext('2d');ctx.fillStyle='#041018';ctx.fillRect(0,0,768,180)
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+size+'px monospace';ctx.fillStyle=col;ctx.fillText(word,384,93,720)
   for(let i=0;i<180;i+=5){ctx.fillStyle='#02081338';ctx.fillRect(0,i,768,2)}
   const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace
   return shape(p,x,y,z,width,height,1,new T.MeshBasicMaterial({map:tex}),new T.PlaneGeometry())
  }
  const cool='#a6f3ff',hot='#ff2837',jet=0x17232c,iron=0x536371
  const bank=group(s),control=group(s),corridor=group(s),secret=group(s)
  const groups=[bank,control,corridor,secret]
  s.add(new T.HemisphereLight(0xa1e3ff,0x573544,1.1))
  const key=light(s,-1.1,3.1,1.4,0x88deff,7,8),rim=light(s,1,1.95,-.85,0xff1826,15,6)
  const ice=new T.MeshPhongMaterial({color:0x76dffa,opacity:.145,transparent:true,depthWrite:false,specular:0xc0f8ff,shininess:80,bumpMap:steel,bumpScale:.008})
  function chamber(parent,x,name,red=false){
   const base=group(parent,x,0,0),color=red?hot:cool
   for(const sign of [-1,1]){
    shape(base,sign*.72,1.6,-.12,.14,3.28,.23,jet)
    shape(base,sign*.665,1.6,.052,.026,2.48,.041,color)
    shape(base,sign*.78,1.6,-.39,.054,3.4,.054,iron,round)
   }
   for(const [y,height,radius,col] of [[.12,.23,.84,iron],[.29,.17,.77,jet],[.4,.045,.748,color],[2.81,.058,.734,color],[2.96,.22,.8,iron],[3.13,.14,.84,jet],[3.22,.03,.8,color]]){
    shape(base,0,y,0,radius,height,radius,col,round)
   }
   for(let j=0;j<12;j++){
    const a=j*Math.PI/6
    shape(base,.745*Math.sin(a),2.97,.745*Math.cos(a),.115,.23,.15,jet).rotation.y=a
   }
   shape(base,0,1.595,0,.654,2.41,.654,ice,round)
   glow(base,0,2.8,.56,2.7,.87,color,.82)
   glow(base,0,.46,.48,2.8,.98,color,.7)
   glow(base,0,1.54,-.44,2.24,4,color,.6)
   label(base,0,.74,.695,1.06,.25,name,color,85)
   return base
  }
  function room(stage){
   shape(stage,0,-.08,0,26,.16,26,iron)
   for(let x=-9;x<=9;x+=1.5){
    shape(stage,x,1.97,-1.46,1.47,4,.24,jet)
    shape(stage,x,3.64,.28,1.4,.22,3.78,iron)
    shape(stage,x,.008,2,.026,.015,9,jet)
    shape(stage,x,1.84,-1.29,.05,3.45,.07,iron)
   }
   for(let j=0;j<6;j++)shape(stage,0,3.36,-1+j*.23,.064,16,.074,iron,round).rotation.z=Math.PI/2
  }
  room(bank);room(secret)
  for(const i of [-2,-1,0,1,2])chamber(bank,i*2.3,i===0?person.name+'  /  '+person.num:i===-1?'MARIAM  /  017':'CRYO  /  0'+(21+i),i!==0)
  const captive=subject(person)
  captive.position.set(0,.53,.03);bank.add(captive)
  chamber(secret,0,'LD  /  000',true)
  const double=subject(person)
  const black=new T.MeshBasicMaterial({color:0x030507})
  double.traverse(m=>{if(m.isMesh){m.material.map?.dispose();m.material.dispose();m.material=black}})
  secret.add(double);double.position.y=.53
  for(const d of [-1,1]){
   shape(double.head,.048*d,.002,.129,.018,.012,.015,'#ffedc7',round).rotation.x=Math.PI/2
   glow(double.head,.048*d,0,.15,.23,.19,hot,.94)
  }
  room(control)
  shape(control,0,1.65,-.45,5.4,3.35,.6,jet)
  for(let i=-6;i<=6;i++){
   shape(control,i*.405,1.5,-.08,.37,2.81,.14,iron)
   for(const y of [.29,2.69])shape(control,i*.405,y,.012,.17,.024,.053,'#54727a')
  }
  shape(control,0,2.08,.09,3.2,1.24,.22,jet)
  label(control,0,2.19,.211,2.84,.72,'23:45:00','#ff3e44',153)
  label(control,0,1.69,.22,2.5,.18,'MIDNIGHT   /   EXPERIMENT    000','#ff8682',47)
  glow(control,0,2.2,.25,4.4,1.9,hot,.29)
  const breakers=[]
  for(let j=-2;j<=2;j++){
   const x=j*.51
   shape(control,x,1,.1,.45,.83,.28,jet)
   shape(control,x,1.02,.25,.16,.54,.056,iron)
   const bar=group(control,x,1.01,.26);breakers.push(bar)
   shape(bar,0,0,.16,.065,.055,.36,iron)
   shape(bar,0,0,.34,.28,.1,.096,hot)
  }
  for(let j=0;j<2;j++){
   const card=group(control,1.76,1.28-.49*j,.2)
   shape(card,0,0,0,.66,.406,.04,0xf0e1cb)
   shape(card,0,.089,.028,.64,.057,.01,jet)
   label(card,0,-.045,.029,.558,.13,j?'DR / 008':'ID / 007',j?'#ffbc61':cool)
  }
  shape(corridor,0,-.052,0,5,.1,32,iron)
  for(let j=-6;j<5;j++){
   const z=j*2
   shape(corridor,0,3.33,z,5,.21,2,jet)
   shape(corridor,0,3.18,z,2,.04,.11,j%2?hot:cool)
   glow(corridor,0,3.11,z,3,1,j%2?hot:cool)
   for(const d of [-1,1]){
    shape(corridor,d*2.32,1.6,z,.3,3.2,1.98,iron)
    shape(corridor,d*2.14,1.56,z,.22,3.2,.16,jet)
    shape(corridor,d*2.025,1.61,z,.04,2.3,.052,j%2?hot:cool)
    shape(corridor,d*1.25,.007,z,.044,.012,2,jet)
   }
  }
  const guard=subject({},true,false,steel);corridor.add(guard)
  const dustGeo=new T.BufferGeometry()
  dustGeo.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:3000},(_,j)=>Math.random()*[12,5,8][j%3]-[6,.7,3][j%3]),3))
  const particles=new T.Points(dustGeo,new T.PointsMaterial({size:.012,color:0xb7e7ff,transparent:true,opacity:.48,depthWrite:false}))
  s.add(particles)
  let width,height
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  function frame(n,t){
   if(width!==innerWidth||height!==innerHeight){
    width=innerWidth;height=innerHeight;r.setSize(width,height);c.aspect=width/height;c.updateProjectionMatrix()
   }
   const group=[bank,bank,control,control,corridor,secret][n]
   groups.forEach(o=>o.visible=o===group)
   const u=reduced ? .55 : Math.min(1,t/6)
   particles.position.y=.22*Math.sin(t*.7);particles.position.x=u*.32
   const look=(x,y,z,a,b,d)=>{c.position.set(x,y,z);c.lookAt(a,b,d);c.rotateZ(reduced?0:.018*Math.sin(t*.6+n))}
   key.intensity=7;rim.intensity=14
   if(n===0){
    const q=u*u*(3-2*u)
    look(-5.4+3.13*q,1.94-.97*q,4.85-2.94*q,-2.3,1.54-.77*q,.49)
   }else if(n===1){
    captive.head.rotation.x=.42-.34*u;captive.head.rotation.y=-.12+.22*u
    captive.position.y=.53+.022*Math.sin(2*t)
    look(.74-u*.85,1.6+u*.65,2.96-u*1.76,0,1.76+u*.42,.06)
   }else if(n===2){
    key.intensity=2;rim.intensity=3
    look(-1.26+u,2.55-.39*u,3.48-.97*u,0,2.03,.07)
   }else if(n===3){
    breakers.forEach((bar,i)=>bar.rotation.x=.67-1.38*Math.min(1,Math.max(0,(t-.3-i*.45)*6)))
    const q=u*u*(3-2*u)
    look(-1.13+3*q,1.32,2.16-.6*q,-.23+1.92*q,1.05,.25)
   }else if(n===4){
    const stride=t*5
    guard.position.set(.03*Math.sin(stride),.024*Math.abs(Math.sin(stride)),-4.6+u*6.44)
    guard.limbs.forEach((arm,j)=>arm.rotation.x=Math.cos(stride)*[.44,-.29,-.44,.29][j])
    guard.head.rotation.y=.26*Math.sin(stride*.4)
    rim.intensity=26+9*Math.cos(stride)
    look(-.65+.71*u,.61+u*.93,3.29,0,1.27+u*.34,guard.position.z)
   }else{
    key.intensity=.48;rim.intensity=22
    const j=(reduced||!scares)?0:Math.min(1,Math.max(0,(t-4.9)*4))
    double.head.rotation.z=.54-.54*j;double.head.rotation.x=.22-.22*j
    look(-.36+.36*u,1.94+.27*u,3.15-1.43*u-.91*j,0,1.82+.405*u,.08)
   }
   r.render(s,c)
  }
  function dispose(){
   s.traverse(o=>{if(!o.geometry?.userData.sharedKit&&!o.isSprite)o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()})
   steel.dispose();halo.dispose();r.dispose();r.forceContextLoss()
  }
  return {frame,dispose}
 }
 return {play}
})()
