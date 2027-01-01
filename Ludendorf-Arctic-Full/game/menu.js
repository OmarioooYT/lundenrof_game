const Foyer=(()=>{
 const home=$('home'),theme=$('theme'),sound=$('soundSwitch'),badge=$('badgeHome')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const controller=new AbortController(),signal=controller.signal
 let finished=false,unlocked=false
 function identity(){
  badge.hidden=!profileReady
  badge.querySelector('span').textContent='#'+person.num
  badge.querySelector('bdi').textContent=person.name
 }
 function indicator(){
  sound.setAttribute('aria-pressed',String(menuMusic))
  sound.classList.toggle('playing',!theme.paused&&menuMusic&&volume>0)
  sound.querySelector('span').textContent=menuMusic?(unlocked?'الموسيقى':'تشغيل الموسيقى'):'الموسيقى متوقفة'
 }
 function mix(){
  if(finished)return
  level(theme,$('storyFilm').open?0:.49*volume)
  if(!menuMusic||document.hidden)theme.pause()
  else if(unlocked&&theme.paused)theme.play().catch(()=>{unlocked=false;indicator()})
  indicator()
 }
 function wake(e){
  if(finished||$('storyFilm').open||e.target.closest?.('#soundSwitch')||!menuMusic||unlocked&&!theme.paused)return
  unlockAudio();unlocked=true;mix()
 }
 for(const event of ['pointerdown','keydown','click'])addEventListener(event,wake,{capture:true,signal})
 for(const event of ['playing','pause'])theme.addEventListener(event,indicator,{signal})
 document.addEventListener('visibilitychange',mix,{signal})
 sound.onclick=()=>{
  if(!unlocked||!menuMusic){unlockAudio();unlocked=true;menuMusic=true}
  else menuMusic=false
  mix();save()
 }
 // Keep the snow and parallax independent of the gameplay renderer.
 const art=$('labArt'),snow=$('frost'),ctx=snow.getContext('2d')
 let raf,last=0,dx=0,dy=0,x=0,y=0
 const flakes=Array.from({length:mobile?55:126},()=>({
  x:Math.random(),y:Math.random(),size:.25+Math.random()**3*1.9,phase:Math.random()*6.28
 }))
 function fit(){
  snow.width=innerWidth;snow.height=innerHeight
 }
 function float(t){
  if(finished)return
  raf=requestAnimationFrame(float)
  if(t-last<32||panel.open||turnPhone.open||$('storyFilm').open)return
  const dt=Math.min(.08,(t-last)/1000);last=t
  x+=(dx-x)*.1;y+=(dy-y)*.1
  art.style.transform='translate3d('+x+'px,'+y+'px,0)'
  const w=snow.width,h=snow.height
  ctx.clearRect(0,0,w,h);ctx.fillStyle='#e2f4ff'
  for(const f of flakes){
   f.x=(1+f.x-dt*(.012*f.size+.006*Math.sin(t*.0007+f.phase)))%1
   f.y=(f.y+dt*.045*(f.size+.6))%1
   ctx.globalAlpha=(.27+.12*Math.sin(t*.002+f.phase))*(f.x<.41?.42:1)
   ctx.beginPath();ctx.ellipse(f.x*w,f.y*h,f.size*.63,f.size*1.25,.44,0,Math.PI*2);ctx.fill()
  }
 }
 function motion(){
  cancelAnimationFrame(raf);fit()
  if(!reduced.matches)raf=requestAnimationFrame(float)
  else art.style.transform=''
 }
 addEventListener('resize',fit,{signal})
 addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||panel.open)return
  dx=(.5-e.clientX/innerWidth)*16;dy=(.5-e.clientY/innerHeight)*10
 },{signal})
 reduced.addEventListener('change',motion,{signal})
 function end(){
  finished=true;controller.abort();cancelAnimationFrame(raf)
  const gain=phoneMix.get(theme)?.gain
  if(gain){
   gain.setTargetAtTime(0,audioCtx.currentTime,.042)
   setTimeout(()=>theme.pause(),240)
  }else{theme.pause()}
  snow.width=snow.height=0
 }
 identity();indicator();motion()
 return {end,identity,mix}
})()
