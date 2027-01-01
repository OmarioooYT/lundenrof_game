// Private hallucinations. None of these props take part in physics or replication.
const Nightmare=(()=>{
 let mask,shroud,noise,episode,next,darkness=0,sounds
 const clamp=x=>Math.max(0,Math.min(1,x))
 const smooth=x=>clamp(x)**2*(3-2*clamp(x))
 function skin(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const ctx=canvas.getContext('2d'),im=ctx.createImageData(512,512)
  for(let i=0;i<im.data.length;i+=4){
   const x=i/4%512,y=Math.floor(i/2048)
   const n=191+Math.random()*58+9*Math.sin(x*.23+Math.cos(y*.09))+10*Math.sin(y*.11+x*.048)
   im.data.set([n,n,n,255],i)
  }
  ctx.putImageData(im,0,0)
  function crack(x,y,a,n,w){
   for(let i=0;i<n;i++){
    const angle=a+(Math.random()-.5)*1.65
    const dx=Math.cos(angle)*6,dy=Math.sin(angle)*6
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+=dx,y+=dy)
    ctx.strokeStyle='#1e1112dc';ctx.lineWidth=w*(1-i/n)+.35;ctx.stroke()
    if(n>10&&Math.random()<.14)crack(x,y,a+(Math.random()<.5?-1:1),8,.9)
   }
  }
  for(const s of [-1,1]){
   crack(256+s*119,191,s>0?-.9:-2.25,36,3.3)
   crack(256+s*85,242,1.55-s*.68,32,2.6)
   for(let j=0;j<7;j++)crack(256+s*(60+Math.random()*80),216,1.57-s*.22,8+Math.random()*17,1+Math.random()*5)
  }
  crack(272,4,1.81,40,4)
  ctx.fillStyle='#231918';ctx.font='bold 24px monospace';ctx.fillText('LD–00',216,113)
  for(let i=0;i<72;i+=3)ctx.fillRect(216+i,82,Math.random()*3,9)
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;return tex
 }
 function specimen(){
  // Sculpt the sockets, cheekbones, nasal ridge and throat in local face coordinates.
  const rig=new T.Group(),geo=new T.SphereGeometry(1,164,122)
  const {position:pos,uv}=geo.attributes,colors=[],tones=[]
  for(let i=0;i<pos.count;i++){
   let x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
   x*=1-.34*smooth((-y-.06)/.73)
   const u=Math.abs(x),warp=.009*Math.sin(x*38+y*26)+.005*Math.sin(x*81-y*47)
   const eye=((u-.394)/.29)**2+((y-.19+.14*(u-.4)+warp)/.187)**2
   const mouth=(x/(.32+.08*y))**2+((y+.508+warp)/.354)**2
   const nose=((u-.056)/.04)**2+((y+.078+.39*u)/.064)**2
   const pit=Math.min(eye,mouth,nose),front=smooth(z*4)
   const ridge=Math.exp(-((y-.39+.09*u)**2)/.008-((u-.36)**2)/.11)
   const cheek=Math.exp(-((y+.07)**2)/.019-((u-.54)**2)/.04)
   const bridge=Math.exp(-(x*x/.012+y*y/.082))
   const voids=smooth((1.27-pit)/.72)
   z+=front*(.116*ridge+.127*cheek+.22*bridge-.29*voids-.44*smooth(1-mouth)+warp*.73)
   uv.setXY(i,.5+.5*x,.5+.5*y)
   pos.setXYZ(i,x,y,z)
   tones.push([front,pit,eye,mouth,x,y])
  }
  geo.computeVertexNormals()
  for(let i=0;i<pos.count;i++){
   const [front,pit,eye,mouth,x,y]=tones[i],n=geo.attributes.normal
   const incidence=Math.max(0,n.getZ(i)*.52+n.getY(i)*.7-n.getX(i)*.57)
   const ash=(.04+.78*incidence**1.6)*smooth((pit-.76)/1.18)*(.18+.82*front)
   const rim=Math.max(0,n.getX(i))**4*smooth((pit-.85)/.6)
   const bruise=Math.exp(-Math.abs(mouth-1)*2.8)+.6*Math.exp(-Math.abs(eye-1)*2.4)
   colors.push(.002+ash*.77+rim*.52+bruise*.052,.001+ash*.89+rim*.023,.002+ash*.87+rim*.01)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const skull=new T.Mesh(geo,new T.MeshBasicMaterial({map:skin(),vertexColors:true,fog:false}))
  rig.add(skull)
  const bead=new T.SphereGeometry(1,16,12)
  function eyePart(x,y,z,r,col){
   const o=new T.Mesh(bead,new T.MeshBasicMaterial({color:col,fog:false}))
   o.position.set(x,y,z);o.scale.set(r,r*.68,r*.6);rig.add(o)
  }
  for(const side of [-1,1]){
   eyePart(side*.39,.19,.696,.16,0x090508)
   eyePart(side*.39,.19,.795,.053,0xd61d0a)
   eyePart(side*.39,.19,.825,.029,0xfff2dc)
   eyePart(side*.39-.045,.221,.792,.009,0xbec5cf)
  }
  // A single mesh for the irregular, inward-leaning rows of enamel.
  const xyz=[],rgb=[]
  for(const side of [-1,1])for(let i=-5;i<=5;i++){
   const x=i*.045,y=-.51+side*.337*Math.sqrt(1-(x/.282)**2)
   const z=Math.sqrt(1-y*y-1.3*x*x)-.087
   const length=.068+Math.random()*.049+(Math.abs(i)===4?.05:0)
   for(let j=0;j<8;j++){
    for(const k of [j,j+1,-1]){
     const tip=k===-1,a=k*Math.PI/4
     xyz.push(tip?x*.86:x+.022*Math.cos(a),tip?y-side*length:y+.038*side,tip?z+.025:z+.043*Math.sin(a))
     const shade=tip?.45:.004+.13*Math.max(0,Math.sin(a))
     rgb.push(shade,shade*.79,shade*.54)
    }
   }
  }
  const teeth=new T.BufferGeometry()
  teeth.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  teeth.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  rig.add(new T.Mesh(teeth,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false})))
  // Let the corridor fall into darkness behind the apparition, even under strip lights.
  shroud=new T.Mesh(new T.PlaneGeometry(7,7),new T.MeshBasicMaterial({
   color:0x020307,transparent:true,depthWrite:false,fog:false
  }))
  shroud.position.z=-.79;shroud.visible=false
  rig.scale.set(.175,.25,.155);cam.add(shroud,rig);rig.visible=false
  return rig
 }
 function shadow(){
  const body=subject({face:0,num:'',name:'',hair:2,color:0},false,true)
  const black=new T.MeshBasicMaterial({color:0x030406})
  body.traverse(o=>{if(o.isMesh)o.material=black})
  body.scale.set(.77,1.32,.8);body.head.rotation.z=-.54
  for(const s of [-1,1]){
   const eye=new T.Mesh(new T.SphereGeometry(.013,8,6),new T.MeshBasicMaterial({color:0xffe7d6}))
   eye.position.set(s*.05,.025,.16);body.head.add(eye)
   const arm=body.limbs[s<0?1:3]
   arm.scale.y=1.72;arm.rotation.z=s*.18
  }
  scene.add(body);body.visible=false;return body
 }
 const kinds=['rush','spider','swarm','claws','eye','maw','veil','warden']
 const clips={
  rush:[0,2.69,.73,1],claws:[2.96,2.44,.92,.81],swarm:[5.98,1.06,1.08,.81],
  spider:[7.04,2.42,.85,.83],eye:[11.94,1.89,.83,.92],
  breathing:[14.93,2.82,.53,.93],laugh:[18.08,3.15,.49,.91],
  chain:[3.61,1.58,2.1,.74],growl:[12.37,1.34,.19,.62]
 }
 const echoes={
  rap:[.74,1.99,.66,1],boots:[4.5,2.35,.57,.74],veil:[8.94,3.21,.68,.88],
  scuttle:[14.07,4.99,.54,1],maw:[20.85,4.46,.7,1],warden:[4.52,1.86,.94,.61],
  hear:[26.88,1.77,1.58,.99],behind:[29.81,2.08,1.71,.97],
  beside:[32.62,2.38,1.33,.95],lights:[35.76,1.76,.8,.99],open:[38.44,2.65,.82,.96],
  seen:[42.15,1.81,1.12,.97],steps:[44.86,2.24,.9,.97]
 }
 const whispers=['hear','behind','beside','lights','open','seen','steps']
 const pick=list=>list[Math.floor(Math.random()*list.length)]
 let extra,armed,station,whisperAt,completed,impactAt=-100,trialYaw
 let buffer,loading,nextAmbient,lastClip,previous,deck=[],props=false
 const playing=new Set()
 function loadAudio(){
  if(loading)return
  const get=name=>fetch(name+'.mp3').then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()}).then(data=>audioCtx.decodeAudioData(data))
  loading=Promise.allSettled([get('terror').then(b=>buffer=b),get('echoes').then(b=>extra=b)]).then(()=>{if(!extra||!buffer)loading=null})
 }
 function clip(kind,pan,level=1){
  const a=audioCtx
  const track=echoes[kind]?extra:buffer
  if(!track||!volume||a.state!=='running')return
  const [at,length,strength,pitch]=echoes[kind]||clips[kind],now=a.currentTime
  const src=a.createBufferSource(),gain=a.createGain(),stereo=a.createStereoPanner()
  const rate=pitch*(.95+Math.random()*.1),end=now+length/rate
  src.buffer=track;src.playbackRate.value=rate
  const target=volume*level*strength
  gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(target,now+.012)
  gain.gain.setValueAtTime(target,end-.28);gain.gain.linearRampToValueAtTime(0,end)
  stereo.pan.setValueAtTime(pan,now);stereo.pan.linearRampToValueAtTime(-pan*.5,end)
  src.connect(gain).connect(stereo).connect(a.destination)
  playing.add(src);src.onended=()=>playing.delete(src)
  src.start(now,at,length);src.stop(end)
 }
 function silence(){for(const src of playing)src.stop();playing.clear()}
 function draw(){
  if(!deck.length)deck=kinds.slice()
  const options=deck.filter(v=>v!==previous)
  previous=options[Math.floor(Math.random()*options.length)]
  deck.splice(deck.indexOf(previous),1)
  return previous
 }
 function init(){
  ghost=shadow()
  if(scares){mask=specimen();Frights.init();props=true}
  nextAmbient=Math.max(g.t+3,13)
  completed=progress(g.players[id])
  next=Math.max(g.t+6,16+Math.random()*29)
 }
 // Non-musical effects: filtered air, scraping metal and a low impact.
 function hiss(from,to,duration,pan,amount){
  const a=audioCtx
  if(!volume||a.state!=='running')return
  if(!noise){
   noise=a.createBuffer(1,Math.ceil(a.sampleRate*2),a.sampleRate)
   const wave=noise.getChannelData(0)
   for(let i=0;i<wave.length;i++)wave[i]=2*Math.random()-1
   sounds=a.createGain();sounds.connect(a.destination)
  }
  const source=a.createBufferSource(),filter=a.createBiquadFilter(),gain=a.createGain(),stereo=a.createStereoPanner(),now=a.currentTime
  source.buffer=noise;filter.type='bandpass';filter.Q.value=1.1
  filter.frequency.setValueAtTime(from,now);filter.frequency.exponentialRampToValueAtTime(to,now+duration)
  stereo.pan.value=pan
  gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(amount*volume,now+.024)
  gain.gain.exponentialRampToValueAtTime(.0001,now+duration)
  source.connect(filter).connect(gain).connect(stereo).connect(sounds)
  source.start(now);source.stop(now+duration)
 }
 function stop(interrupt=true){
  if(interrupt){silence();armed=null;station=null}
  if(episode)Frights.hide()
  if(ghost)ghost.visible=false
  if(mask)mask.visible=false
  if(shroud)shroud.visible=false
  if(episode)$('hud').classList.remove('nightmare')
  if(sounds)sounds.gain.value=0
  episode=null;darkness=0
 }
 function start(kind,p,yaw){
  const side=Math.random()<.5?-1:1
  if(kind==='watch'){
   let pos
   for(const d of [9,7,5,3.6]){
    const a=yaw+side*.092
    const q={x:p.x-Math.sin(a)*d,z:p.z-Math.cos(a)*d}
    if(Lab.clear(q.x,q.z,.45)&&Lab.sight(p,q,.28)){pos=q;break}
   }
   if(!pos)kind='knock'
   else{ghost.position.set(pos.x,0,pos.z);ghost.rotation.y=yaw;ghost.visible=true}
  }
  if(kinds.includes(kind)&&!props){mask=specimen();Frights.init();props=true}
  // Vary the first visible frame and sound independently. Some never make a sound.
  const instant=kinds.includes(kind)
  episode={kind,side,age:instant ? .437+Math.random()*.162 : 0,beat:0,
   soundAt:pick([0,0,.09,.19,.29,Infinity]),elapsed:0}
  if(sounds)sounds.gain.value=1
  if(kind==='knock')fx(106,.32,.16,side*.85)
  else if(kind==='watch'&&Math.random()<.35)hiss(620,2450,.88,side*.78,.09)
 }
 function progress(p){return ws?(p.tasks||0)+(p.rescues||0):g.done}
 function ambientSound(pool,level){
  lastClip=pick(pool.filter(k=>k!==lastClip))
  clip(lastClip,Math.random()<.5?-.79:.79,level)
 }
 function afterTask(){
  if(!scares||!started||g.end)return
  const t=g.t
  armed=Math.random()<.76?{yaw:trialYaw??yaw,angle:.51+Math.random()*1.14,until:t+7+Math.random()*8}:null
  next=t+10+Math.random()*26
  nextAmbient=t+5+Math.random()*9
  if(Math.random()<.29)ambientSound(['rap','steps','chain','breathing','beside'],.77)
 }
 function update(t,p,yaw,dt,risk){
  const value=progress(p)
  if(value>completed)afterTask()
  completed=value
  const blocked=p.state!=='free'||p.safe>t||!chart.hidden||document.hidden||g.end||g.strain?.ballot||risk>.74
  const board=panel.open&&($('board')||$('geneBoard'))
  if(!blocked&&board&&scares){
   if(station!==board){
    stop();station=board;trialYaw=yaw
    whisperAt=t+.72+Math.random()*2.4
   }
   if(t>=whisperAt){
    ambientSound(Math.random()<.62?whispers:['boots','scuttle','rap','chain','breathing','laugh'],.82)
    whisperAt=t+5+Math.random()*6
   }
   return
  }
  if(blocked||panel.open){
   stop();trialYaw=null;next=Math.max(next,t+4);nextAmbient=Math.max(nextAmbient,t+2);return
  }
  if(station){station=null;next=Math.max(next,t+5);nextAmbient=Math.max(nextAmbient,t+4)}
  if(!station&&!panel.open&&!armed)trialYaw=null
  if(armed&&(!scares||t>armed.until))armed=null
  const turned=armed&&Math.abs(Math.atan2(Math.sin(yaw-armed.yaw),Math.cos(yaw-armed.yaw)))>=armed.angle
  if(!episode&&(turned||!armed&&t>=next)&&t-impactAt>5){
   if(turned)silence()
   armed=null;impactAt=t
   start(scares?draw():Math.random()<.5?'watch':'knock',p,yaw)
   next=t+16+Math.random()*46
   nextAmbient=t+5+Math.random()*11
  }else if(!episode&&!armed&&t>=nextAmbient){
   const pool=['breathing','chain','laugh','growl','knock','watch','boots','scuttle','rap',...whispers].filter(v=>v!==lastClip)
   lastClip=pick(pool)
   if(clips[lastClip]||echoes[lastClip])clip(lastClip,Math.random()>.5?.84:-.84,scares ? .96 : .45)
   else start(lastClip,p,yaw)
   nextAmbient=t+6+Math.random()*13
  }
  if(!episode)return
  const e=episode,u=e.age+=dt,s=e.side
  if(e.kind==='watch'){
   const pos=ghost.position
   darkness=.21*Math.sin(Math.PI*u/1.5)
   ghost.head.rotation.z=s*(.52-.62*smooth((u-.32)/.22))
   ghost.limbs[1].rotation.x=-.55*smooth(u)
   if(u>1.5||Lab.dist(p,pos)<1.65||!Lab.sight(p,pos,.15))stop()
  }else if(e.kind==='knock'){
   if(u>.34&&!e.beat){fx(88,.33,.15,s*.75);e.beat++}
   if(u>.77&&e.beat===1){hiss(3400,330,.95,-s*.86,.16);e.beat++}
   darkness=.35*Math.sin(Math.PI*u/1.8)
   if(u>1.8)stop()
  }else{
   const lunge=smooth((u-.44)/.19),retreat=smooth((u-.87)/.15)
   darkness=.83*smooth(u/.48)*(1-smooth((u-.96)/.28))
   e.elapsed+=dt
   if(e.elapsed>=e.soundAt&&!e.beat){
    const i=kinds.indexOf(e.kind)
    e.beat++;clip(e.kind,s*.22)
    fx([119,172,84,62,96,76,161,98][i],.53,.24)
    hiss([1600,3900,930,2300,410,610,2850,1250][i],240,.74,s*.14,buffer?.23:.53)
    if(e.kind==='spider')hiss(5700,1700,.48,-s*.3,.28)
   }
   if(e.kind==='swarm'&&e.beat&&u>.45+e.beat*.089&&e.beat<7){
    hiss(1750,210,.21,e.beat%2?.81:-.81,.43);e.beat++
   }
   const visible=u>.43&&u<1.02
   mask.visible=visible&&e.kind==='rush'
   if(e.kind!=='rush')Frights.show(e.kind,visible,u,lunge,retreat,s)
   $('hud').classList.toggle('nightmare',visible)
   shroud.visible=true;shroud.material.opacity=darkness
   const fit=Math.max(.43,.143/(Math.tan(cam.fov*Math.PI/360)*cam.aspect)+.12)
   mask.position.set(s*(.19-.18*lunge),.04-.025*lunge-.18*retreat,-fit-(1-lunge)*.95-.56*retreat)
   mask.rotation.set(-.1+.1*lunge,-s*.15,s*(.55-.36*lunge+.035*Math.sin(u*50)))
   if(u>1.25)stop(false)
  }
 }
 return {init,update,stop,loadAudio,afterTask,get close(){return kinds.includes(episode?.kind)},get darkness(){return darkness},get kind(){return episode?.kind}}
})()
