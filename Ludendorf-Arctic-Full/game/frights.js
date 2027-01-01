// Hallucinations live in camera space. Geometry is shared between instances.
const Frights=(()=>{
 const V=(...a)=>new T.Vector3(...a),cache=new Map(),parts={}
 function group(parent,x=0,y=0,z=0){
  const node=new T.Group();node.position.set(x,y,z);parent.add(node);return node
 }
 function mesh(parent,geo,x,y,z){
  const m=new T.Mesh(geo,paint);m.position.set(x,y,z);parent.add(m);return m
 }
 let paint
 // Bake cold overhead light and a blood-red rim into the skin, independent of the flashlight.
 function tint(geo,color){
  const base=new T.Color(color),{normal:n}=geo.attributes,arr=[]
  for(let j=0;j<n.count;j++){
   const x=n.getX(j),y=n.getY(j),z=n.getZ(j)
   const rim=Math.max(0,1-Math.abs(z))**3
   const light=(.11+.89*Math.max(0,.25*x+.68*y+.56*z))*(.52+Math.random()*.63)
   const shine=Math.max(0,x*.33+y*.49+z*.806)**40
   arr.push(base.r*light+.55*rim*(1-x)+shine*.26,base.g*light+rim*.08+shine*.36,base.b*light+rim*.12+shine*.41)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(arr,3));return geo
 }
 function ball(parent,c,x,y,z,w,h=w,d=w){
  const k='b'+c
  if(!cache.has(k))cache.set(k,tint(new T.SphereGeometry(1,26,18),c))
  const b=mesh(parent,cache.get(k),x,y,z);b.scale.set(w,h,d);return b
 }
 function bone(parent,c,a,b,width,end){
  const k=c+':'+end/width
  if(!cache.has(k))cache.set(k,tint(new T.CylinderGeometry(end/width,1,1,10),c))
  const v=V(...b).sub(V(...a)),mid=V(...a).addScaledVector(v,.5)
  const m=mesh(parent,cache.get(k),mid.x,mid.y,mid.z)
  m.scale.set(width,v.length(),width);m.quaternion.setFromUnitVectors(V(0,1,0),v.normalize())
 }
 function arc(parent,c,points,radius){
  const path=new T.CatmullRomCurve3(points.map(a=>V(...a)))
  mesh(parent,tint(new T.TubeGeometry(path,24,radius,5,false),c),0,0,0)
 }
 const boneWhite=0xfbe5ba,shell=0x272536,sinew=0x9c3542
 function spider(root){
  const legs=[]
  ball(root,shell,0,.18,-.15,.188,.24,.16)
  ball(root,0x271322,0,0,0,.164,.13,.114)
  for(const s of [-1,1]){
   for(let i=0;i<4;i++){
    const leg=group(root,s*.11,.095-.05*i,-.04)
    legs.push({leg,s,i})
    const a=[s*.19,.31-i*.162,.015],b=[s*(.45+.055*Math.sin(i)),.4-i*.285,.075]
    bone(leg,shell,[0,0,0],a,.033,.022);ball(leg,shell,...a,.028)
    bone(leg,shell,a,b,.025,.014)
    bone(leg,0x501a2c,b,[b[0]*.85,b[1]-.26,.19],.018,0)
    for(let j=1;j<5;j++){
     const h=a.map((v,n)=>v+(b[n]-v)*j/5)
     bone(leg,shell,h,[h[0]+s*.04,h[1]+.047,h[2]],.004,0)
    }
   }
   for(let i=0;i<4;i++){
    const x=s*[.036,.096,.065,.124][i],y=[.005,.024,.073,.065][i],r=[.034,.022,.017,.012][i],z=.11-.27*Math.abs(x)
    ball(root,0xff1426,x,y,z,r);ball(root,0xffecbd,x+.004,y+.007,z+r*.92,r*.32)
   }
   const fang=group(root,s*.06,-.077,.071)
   ball(fang,0x512331,0,0,0,.04,.059,.04)
   bone(fang,boneWhite,[0,-.025,.01],[-s*.035,-.134,.106],.023,.001)
  }
  return (a,l,r,s)=>{
   root.position.set(.021*Math.sin(31*a),.88*(1-l)-.84*r,-.52-.34*(1-l))
   root.rotation.z=s*(.16+.047*Math.sin(37*a))
   for(const {leg,s,i} of legs)leg.rotation.z=s*.22*Math.sin(21*a+i*2)
  }
 }
 function eye(root){
  const globe=group(root)
  ball(globe,0xdbc7a9,0,0,0,.254)
  const iris=group(globe,0,0,.223)
  ball(iris,0x3f1d12,0,0,0,.123,.123,.04)
  ball(iris,0xff8c21,0,0,.012,.113,.113,.04)
  ball(iris,0x040106,0,0,.041,.042,.096,.025)
  ball(iris,0xffffff,.036,.046,.064,.015)
  for(let i=0;i<45;i++){
   const h=group(iris);h.rotation.z=i*2.4
   bone(h,i%3?0x73200e:boneWhite,[0,.064+Math.random()*.026,.042],[.004,.113,.018],.003,0)
  }
  const veins=[]
  for(let i=0;i<23;i++){
   const n=group(globe);n.rotation.z=i*2.4
   arc(n,0x9e2d23,[[0,.116,.225],[.024,.145,.209],[-.009,.176,.184],[.029,.211,.14],[.04,.237,.081]],.001+Math.random()*.003)
   const v=group(root);v.rotation.z=i*2.4;veins.push(v)
   arc(v,i%2?sinew:0x681727,[[0,.2,0],[.08,.29,-.05],[-.045,.42,0],[.051,.53,.11],[.26,1.38,-.06]],.007+Math.random()*.019)
  }
  return (a,l,r,s)=>{
   root.position.set(s*.63*(1-l),r*.65,-.65-.48*(1-l)-r)
   globe.rotation.set(.12*Math.sin(a*25),.34*Math.sin(a*14),.18)
   veins.forEach((v,i)=>v.rotation.z=i*2.4+.18*Math.cos(i+13*a))
  }
 }
 function claws(root){
  const palms=[]
  for(const s of [-1,1]){
   const palm=group(root);palms.push({s,palm});palm.scale.x=s
   ball(palm,0x897668,0,0,0,.13,.152,.057)
   bone(palm,0x58414a,[.04,-.08,0],[.46,-1.21,-.07],.083,.13)
   for(let j=0;j<3;j++)arc(palm,0x400e17,[[.022*j,-.09,.045],[.022*j+.057,-.24,.071],[.093+.022*j,-.32,.075],[.14+.022*j,-.47,.064]],.003)
   for(let j=0;j<5;j++){
    const finger=group(palm,-.103+j*.051,.071-.018*Math.abs(2-j),.006)
    finger.rotation.z=.19*(2-j)+(j===0?.86:0)
    finger.scale.y=[.7,1,1.13,1,.81][j]
    const a=[0,.127,.009],b=[-.012,.208,.049]
    bone(finger,0x968274,[0,0,0],a,.027,.019)
    ball(finger,sinew,...a,.022)
    bone(finger,0x845d51,a,b,.02,.015)
    bone(finger,0x320d1b,b,[-.029,.237,.127],.018,.008)
    bone(finger,boneWhite,[-.029,.237,.127],[-.032,.177,.167],.008,0)
   }
   for(let j=0;j<4;j++)arc(palm,0x591d2a,[[0,-.12,.04],[.009*j,-.06,.055],[.028*j-.045,.03,.056],[j*.052-.075,.101,.024]],.003)
  }
  return (a,l,r)=>{
   root.position.z=-.51
   for(const {s,palm} of palms){
    const u=Math.max(0,l-(s<0?.045:0))
    palm.position.set(s*(.91-.679*u+.78*r),-.096+.054*Math.sin(a*16+s),-.04+.035*Math.cos(a*19))
    palm.rotation.set(.12,s*.24,s*(.23+.22*l+.16*Math.sin(12*a)))
   }
  }
 }
 function swarm(root){
  const flock=[]
  const wing=new T.Shape()
  wing.moveTo(0,.04);wing.quadraticCurveTo(.14,.29,.39,.18)
  wing.quadraticCurveTo(.28,.124,.274,-.045);wing.quadraticCurveTo(.18,.03,.159,-.102)
  wing.quadraticCurveTo(.083,-.045,0,-.14);wing.lineTo(0,.04)
  const membrane=tint(new T.ShapeGeometry(wing),0x451020)
  for(let i=0;i<13;i++){
   const bat=group(root),wings=[]
   flock.push({bat,wings,i})
   ball(bat,shell,0,0,0,.049,.088,.047)
   ball(bat,0x392435,0,.049,.01,.066,.057,.047)
   ball(bat,0x08030a,0,.022,.055,.025,.027,.012)
   for(const s of [-1,1]){
    const w=group(bat);w.scale.x=s;wings.push(w)
    mesh(w,membrane,0,0,0)
    for(const [x,y] of [[.38,.18],[.274,-.045],[.159,-.102]])bone(w,0x260e18,[.133,.151,0],[x,y,0],.008,.002)
    bone(bat,shell,[s*.021,.054,0],[s*.05,.145,0],.023,.001)
    ball(bat,0xff2606,s*.025,.057,.057,.012)
    bone(bat,boneWhite,[s*.016,.033,.066],[s*.013,.002,.071],.006,0)
   }
  }
  return (a,l,r,s)=>{
   for(const {bat,wings,i} of flock){
    const u=a-.43-i*.021
    const angle=i*2.4,dist=i===0?0:.19+(i%4)*.118
    bat.visible=u>0&&u<.48
    bat.position.set(Math.cos(angle)*dist+s*(u-.28)*.61,Math.sin(angle)*dist+u*u*.74,-1.32+u*2.89)
    bat.rotation.z=.4*Math.sin(angle+u*10)
    wings.forEach(w=>w.rotation.y=w.scale.x*Math.sin(39*u+i)*.98)
   }
  }
 }
 // Three camera-space specimens. They have no physics or network state.
 function maw(root){
  const jaws=[]
  ball(root,0x090107,0,0,-.175,.36,.4,.105)
  for(let row=0;row<2;row++){
   const ring=group(root,0,0,.06-row*.07);jaws.push(ring)
   const r=.264-.087*row
   const gums=tint(new T.TorusGeometry(r,.046,10,54),0x84182c)
   mesh(ring,gums,0,0,0)
   for(let i=0;i<31;i++){
    const tooth=group(ring);tooth.rotation.z=i*6.283/31
    bone(tooth,i%4?0xe2d5b6:0x986852,[0,r,.02],[(i%3-1)*.021,r-.062-Math.random()*.059,.077],.019,.001)
    if(!row)ball(tooth,0x4c1425,.015,r+.051,-.03,.038,.082,.044)
   }
  }
  return (a,l,r,s)=>{
   root.position.set(s*(1-l)*.18,0,-.49-(1-l)*.46-r)
   root.rotation.z=s*a*1.6
   jaws.forEach((j,i)=>{j.rotation.z=(i?-1:1)*a*2;j.scale.y=1+.11*Math.cos(a*21+i)})
  }
 }
 function veil(root){
  const face=group(root)
  ball(face,0xabb5ad,0,0,0,.156,.218,.118)
  ball(face,0x16050c,0,-.104,.098,.054,.073,.023)
  for(const s of [-1,1]){
   ball(face,0x030406,s*.065,.033,.101,.05,.037,.021)
   ball(face,0xffefd1,s*.065,.033,.123,.009)
   for(let j=0;j<4;j++)arc(face,0x420619,[[s*(.04+j*.013),.023,.117],[s*(.043+j*.013),-.02,.112],[s*(.052+j*.012),-.081,.095]],.003)
  }
  ball(face,0x11131c,0,.16,-.029,.18,.128,.141)
  const locks=[]
  for(let i=0;i<35;i++){
   const s=i%2?1:-1,x=s*(.103+Math.random()*.094)
   const lock=group(face,x,.194,0);locks.push(lock)
   arc(lock,i%3?0x080a10:0x28212b,[[-x*.65,.032,.052],[0,-.113,.097],[s*.022,-.29,.067],[0,-.52,.119],[-s*.067,-.77,.034]],.008+Math.random()*.012)
  }
  return (a,l,r,s)=>{
   root.position.set(s*.11*(1-l),.55*(1-l)+r,-.428-.36*(1-l))
   root.rotation.z=Math.PI+s*(.24+Math.cos(18*a)*.052)
   face.rotation.y=.24*s*Math.sin(a*14)
   locks.forEach((h,i)=>h.rotation.z=.115*Math.sin(a*13+i*.4))
  }
 }
 function warden(root){
  const figure=subject({},true)
  figure.traverse(o=>{
   if(!o.isMesh||!o.material.isMeshStandardMaterial)return
   o.material.emissive.copy(o.material.color).multiplyScalar(.18)
  })
  figure.position.y=-1.88;root.add(figure)
  return (a,l,r,s)=>{
   root.position.set(s*(1-l)*.52,-r,-.55-.7*(1-l)-.6*r)
   figure.head.rotation.z=s*(.52-.48*l+.07*Math.sin(a*31))
   figure.limbs[1].rotation.x=-1.24*l
   figure.limbs[3].rotation.x=-1.48*l
  }
 }

 function init(){
  paint=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false})
  for(const [kind,create] of Object.entries({spider,eye,claws,swarm,maw,veil,warden})){
   const root=group(cam);root.visible=false
   parts[kind]={root,move:create(root)}
  }
 }
 function show(kind,visible,...args){
  const part=parts[kind]
  part.root.visible=visible
  if(visible)part.move(...args)
 }
 function hide(){for(const part of Object.values(parts))part.root.visible=false}
 return {init,show,hide}
})()
