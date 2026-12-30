function subject(p,guard=false){
const root=new T.Group(),mats={},sphere=new T.SphereGeometry(1,20,14),box=new T.BoxGeometry(2,2,2)
function material(c){return typeof c==='object'?c:mats[c]??=new T.MeshStandardMaterial({color:c,roughness:.73})}
function put(parent,geometry,x,y,z,a,b,c,col){let o=new T.Mesh(geometry,material(col));o.position.set(x,y,z);o.scale.set(a,b,c);parent.add(o);return o}
function oval(...args){return put(args[0],sphere,...args.slice(1))}
function cub(...args){return put(args[0],box,...args.slice(1))}
function joint(parent,x,y,z){let o=new T.Group();o.position.set(x,y,z);parent.add(o);return o}
function shell(parent,rings,col){
let v=[],idx=[],n=24
rings.forEach(([y,w,d,z=0],i)=>{for(let j=0;j<n;j++){let u=j*Math.PI*2/n,k=i*n+j,l=i*n+(j+1)%n;v.push(w*Math.sin(u),y,z+d*Math.cos(u));if(i)idx.push(k-n,l-n,k,l-n,l,k)}})
let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(idx);geo.computeVertexNormals();return put(parent,geo,0,0,0,1,1,1,col)}
let face=p.face||0,skin=guard?0x141b21:[0xbd8264,0xa86946,0x744331,0xdb9f7c][face],hair=colors[p.color]||colors[0],suit=guard?0xc9d0ce:0x19606a,trim=guard?0x30363b:0x0d3843,black=0x10151b
root.limbs=[]
shell(root,[[.79,.21,.147],[.84,.244,.155],[.93,.217,.143],[1.01,.221,.145],[1.18,.243,.16],[1.31,.276,.182],[1.41,.284,.156],[1.465,.209,.12],[1.51,.094,.088]],suit)
oval(root,0,1.49,0,.091,.144,.084,skin)
oval(root,0,1.47,0,.148,.046,.105,skin);let head=joint(root,0,1.684,0);root.head=head;head.scale.x=[.94,1.01,1.09,.98][face]||1
shell(head,[[-.158,.02,.026,.06],[-.148,.064,.068,.043],[-.107,[.087,.102,.112,.094][face],.102,.014],[-.04,.118,.121,.006],[.031,.121,.127],[.11,.117,.115],[.16,.086,.085],[.182,.005,.005]],skin)
for(let u of [-1,1]){
oval(root,u*.25,1.375,0,.108,.081,.12,suit);let leg=joint(root,u*.116,.86,0),arm=joint(root,u*.288,1.38,0);root.limbs.push(leg,arm)
shell(leg,[[-.785,.072,.076],[-.61,.086,.092],[-.46,.084,.089],[-.4,.097,.099],[-.15,.104,.134],[.02,.111,.13]],suit)
oval(leg,0,-.796,.034,.089,.07,.145,black)
arm.rotation.z=u*.11
oval(arm,0,-.225,0,.068,.257,.07,guard?suit:skin)
oval(arm,0,-.434,.012,.056,.18,.056,guard?suit:skin)
oval(arm,0,-.623,.025,.055,.103,.042,guard?black:skin)
oval(arm,-u*.048,-.608,.045,.021,.054,.023,guard?black:skin)
shell(arm,[[-.245,.091,.103],[-.224,.096,.104],[-.05,.109,.127],[.024,.09,.108],[.06,.018,.034]],suit)
oval(arm,0,-.225,0,.097,.015,.106,trim)
cub(root,u*.05,1.425,.143,.012,.099,.012,trim).rotation.z=-u*.56
}
if(guard){
oval(head,0,.008,-.018,.172,.21,.171,suit)
oval(head,0,.025,.106,.153,.115,.092,black)
let glow=new T.MeshBasicMaterial({color:0xff1b23})
for(let u of [-1,1]){cub(head,u*.061,.036,.193,.044,.009,.009,glow).rotation.z=u*.17;oval(head,u*.084,-.07,.164,.049,.05,.048,0x34393b)}
oval(head,0,-.066,.152,.072,.072,.068,black)
cub(root,0,1.17,.164,.166,.147,.034,trim);cub(root,0,1.22,.2,.099,.012,.008,glow)
cub(root,0,1.22,-.173,.17,.215,.075,black)
for(let u of [-1,1]){
cub(root,u*.145,1.345,.14,.028,.132,.022,trim).rotation.z=u*.21
cub(root,u*.145,1.357,.169,.03,.018,.007,0x9b9288)
oval(head,u*.065,.031,.18,.051,.051,.026,0x131418)
oval(head,u*.065,.033,.205,.017,.019,.008,glow)
for(let k=0;k<4;k++)cub(head,u*.084,-.098+k*.015,.211,.033,.003,.005,black)
let path=new T.CatmullRomCurve3([new T.Vector3(u*.082,1.61,.19),new T.Vector3(u*.169,1.495,.25),new T.Vector3(u*.244,1.43,.095),new T.Vector3(u*.189,1.37,-.17)])
put(root,new T.TubeGeometry(path,18,.017,8,false),0,0,0,1,1,1,black)
let leg=root.limbs[u===-1?0:2],arm=root.limbs[u===-1?1:3]
oval(leg,0,-.42,.072,.087,.093,.048,trim)
oval(arm,0,-.499,0,.063,.096,.066,trim)
cub(arm,0,-.153,.11,.06,.023,.009,0x87251e)
}
cub(root,0,.964,0,.225,.048,.155,black)
for(let k=-2;k<=2;k++)cub(root,k*.082,.986,.155,.032,.061,.023,trim)
root.traverse(n=>{if(n.isMesh&&n.material.isMeshStandardMaterial){n.material.map=environment.grime;n.material.bumpMap=environment.grime;n.material.bumpScale=.009}})
root.scale.setScalar(1.115)
}else{
for(let u of [-1,1]){
oval(head,u*.119,-.016,-.003,.023,.043,.026,skin)
oval(head,u*.05,.001,.115,.028,.011,.008,0xe5d5ba)
oval(head,u*.05,0,.122,.009,.01,.005,0x271a18)
oval(head,u*.05,.001,.127,.004,.005,.002,black)
oval(head,u*.05,.028,.116,.037,.008,.009,hair).rotation.z=u*.13
}
oval(head,0,-.025,.127,.018,.044,.018,skin);oval(head,0,-.051,.135,.024,.014,.019,skin)
oval(head,0,-.094,.118,.034,.004,.004,0x542e29)
if(face===1||face===3)for(let u of [-1,1])oval(head,u*.022,-.077,.123,.028,.009,.008,hair).rotation.z=-u*.23
if(face===3)oval(head,0,-.135,.076,.072,.031,.041,hair)
let h=p.hair||0
oval(head,0,.114,-.013,.132,h===2?.072:.096,.139,hair)
oval(head,0,.039,-.09,.118,.119,.064,hair)
for(let u of [-1,1])oval(head,u*.111,.07,-.019,.021,.082,.081,hair)
if(h!==2)for(let i=0;i<28;i++){
let a=i*2.399,x=Math.cos(a)*.108,z=Math.sin(a)*.105
let lock=oval(head,x,.149+.016*Math.sin(i*9),z,h===1?.036:.045,h===3?.097:.061,h===1?.082:.046,hair)
lock.rotation.x=h===1?-.7:h===3?-.32:0;lock.rotation.z=h===1?-.72:Math.sin(i)*.4
if(h===3&&z<.035)oval(head,x,.033,z-.024,.048,.134,.061,hair)}
function patch(back){
let c=document.createElement('canvas');c.width=512;c.height=256;let ctx=c.getContext('2d');ctx.fillStyle='#10363e';ctx.fillRect(0,0,512,256);ctx.textAlign='center';ctx.fillStyle='#d9d6bd';ctx.font='bold 60px monospace';ctx.fillText(p.name,256,68,464);ctx.font='bold 170px monospace';ctx.fillText(p.num,256,224)
let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;let o=put(root,new T.PlaneGeometry(1,1),back?0:-.118,1.282,back?-.185:.168,back?.36:.158,back?.18:.079,1,new T.MeshBasicMaterial({map:tex}));o.rotation.y=back?Math.PI:-.32}
patch(true);patch(false)
for(let u of [-1,1])cub(root,.122+u*.021,1.29,.164,.004,.047,.004,0xc1c2ab).rotation.z=u*.5
cub(root,.122,1.25,.165,.043,.004,.004,0xc1c2ab)
}
return root}
function disposeBody(body){body.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()})}
function profile(){
let a={...person},rot=-.27,zoom=false,body
modal('','', 'studio')
panel.innerHTML=`<section><header>L U D E N D O R F</header><h2>إنشاء الشخصية</h2><div class="fields"><input id="name" aria-label="الاسم" maxlength="12"><input id="num" aria-label="الرقم" maxlength="3" inputmode="numeric"></div><label>ملامح الوجه</label><div id="face"></div><label>تسريحة الشعر</label><div id="hair"></div><label>لون الشعر</label><div id="color"></div><button class="red" id="save">حفظ الشخصية</button><button onclick="closeUI()">إلغاء</button></section><aside><div id="viewport"></div><div class="rotate"><button id="turn">↻ دوران</button><button id="zoom">تقريب الوجه</button></div><small>اسحب لتدوير الشخصية</small></aside>`
let view=$('viewport'),r=new T.WebGLRenderer({alpha:true,antialias:true}),s=new T.Scene(),c=new T.PerspectiveCamera(31,1,.01,20);view.append(r.domElement);r.setPixelRatio(Math.min(2,devicePixelRatio))
s.add(new T.HemisphereLight(0xddeaff,0x655047,1.1))
for(let [x,y,z,col,power] of [[3,4,3,0xffe1c5,2.4],[-2,2,-2,0xff3034,4],[1,2,-2,0x7adeff,4],[-3,1,2,0x8acbff,.7]]){let light=new T.DirectionalLight(col,power);light.position.set(x,y,z);s.add(light)}
$('name').value=a.name;$('num').value=a.num
function update(){
if(body){s.remove(body);disposeBody(body)}
a.name=$('name').value.trim()||'Subject';a.num=$('num').value.replace(/\D/g,'').padStart(3,'0');body=subject(a);s.add(body)}
$('name').oninput=$('num').oninput=update
for(let [key,names] of Object.entries({face:['نحيف','شارب','عريض','لحية'],hair:['مجعّد','مرفوع','قصير','طويل'],color:['أسود','بني','أشقر','فضي','أحمر']}))names.forEach((name,i)=>{
let b=document.createElement('button');b.ariaLabel=name;$(key).append(b)
if(key==='color')b.style.background='#'+colors[i].toString(16).padStart(6,'0');else b.textContent=name
b.classList.toggle('active',a[key]===i);b.onclick=()=>{a[key]=i;for(let el of $(key).children)el.classList.toggle('active',el===b);update()}})
$('save').onclick=()=>{person=a;save();closeUI()};$('turn').onclick=()=>rot+=Math.PI
$('zoom').onclick=()=>{zoom=!zoom;$('zoom').textContent=zoom?'الجسم بالكامل':'تقريب الوجه'}
view.onpointerdown=e=>{view.setPointerCapture(e.pointerId);view.x=e.clientX}
view.onpointermove=e=>{if(view.hasPointerCapture(e.pointerId)){rot+=(e.clientX-view.x)*.014;view.x=e.clientX}}
update()
function paint(t){if(!panel.open||!view.isConnected){disposeBody(body);r.dispose();r.forceContextLoss();return}
let w=view.clientWidth,h=view.clientHeight
if(c.w!==w||c.h!==h){c.w=w;c.h=h;c.aspect=w/h;c.updateProjectionMatrix();r.setSize(w,h)}
c.position.set(0,zoom?1.63:1.09,(zoom?1.28:3.86)*Math.max(1,.5/c.aspect));c.lookAt(0,zoom?1.61:.96,0)
body.rotation.y=rot;body.head.rotation.y=Math.sin(t*.001)*.065;body.scale.y=1+Math.sin(t*.0027)*.002
r.render(s,c);requestAnimationFrame(paint)}
requestAnimationFrame(paint)}
