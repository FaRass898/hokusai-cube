const $=id=>document.getElementById(id),canvas=$("surface");
const axes=[new THREE.Vector3(1,0,0),new THREE.Vector3(0,1,0),new THREE.Vector3(0,0,1)];
const faceIds=[2,1,4,0,5,3];
const rot=(a,t)=>new THREE.Quaternion().setFromAxisAngle(axes[a],t);
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const src=@TEXTURES@;
const info=$("rules"),artDialog=$("prints");
let messageHandle;
function notify(text){
 clearTimeout(messageHandle);$('toast').textContent=text;$('toast').classList.add('show');
 messageHandle=setTimeout(()=>$('toast').classList.remove('show'),2400);
}
for(const button of document.querySelectorAll('button[title]'))button.setAttribute('aria-label',button.title);
for(const el of document.querySelectorAll('.close'))el.onclick=()=>el.closest('dialog').close();
for(const el of [info,artDialog])el.addEventListener('click',e=>{
 if(e.target!==el)return;
 const b=el.getBoundingClientRect();
 if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)el.close();
});
$('gallery').onclick=()=>artDialog.showModal();
$('help').onclick=()=>info.showModal();
if(!document.fullscreenEnabled)$('full').style.display='none';
$('full').onclick=async()=>{
 try{ if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen(); }
 catch{notify('Полноэкранный режим недоступен')}
};
document.addEventListener('fullscreenchange',()=>{
 const full=!!document.fullscreenElement;
 $('screenPath').setAttribute('d',full?'M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4':'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5');
 $('full').title=full?'Выйти из полноэкранного режима':'На весь экран';$('full').setAttribute('aria-label',$('full').title);
});
let ac,sounding=false;
function knock(freq=340,strength=.12){
 if(!ac||!sounding)return;
 const start=ac.currentTime;
 const osc=ac.createOscillator(),gain=ac.createGain();
 osc.type='triangle';osc.frequency.setValueAtTime(freq,start);
 osc.frequency.exponentialRampToValueAtTime(freq*.5,start+.055);
 gain.gain.setValueAtTime(strength,start);gain.gain.exponentialRampToValueAtTime(.0001,start+.085);
 osc.connect(gain);gain.connect(ac.destination);osc.start(start);osc.stop(start+.095);
}
$('sound').onclick=async()=>{
 try{
  if(!ac)ac=new (window.AudioContext||window.webkitAudioContext)();
  if(ac.state!=='running')await ac.resume();sounding=!sounding;
  $('soundPath').setAttribute('d',sounding?'M15.8 8.5a5.3 5.3 0 0 1 0 7M19 5.5a9 9 0 0 1 0 13':'m16 10 5 5m0-5-5 5');
  $('sound').title=sounding?'Выключить звук':'Включить звук';$('sound').setAttribute('aria-label',$('sound').title);
  knock(640);
 }catch{notify('Звук недоступен')}
};
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});}
catch(e){$('fallback').hidden=false;$('loading').hidden=true;throw e}
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(12,1,.1,120);
const root=new THREE.Group();scene.add(root);root.quaternion.copy(homeQ);
const light=(pos,color,power)=>{const l=new THREE.DirectionalLight(color,power);l.position.set(...pos);scene.add(l);return l};
const key=light([3.7,8,4.9],0xfff6e9,2.65);
light([-5,2,4],0xe0efff,.57);
light([-3,5,-4],0xffefd9,.98);
scene.add(new THREE.HemisphereLight(0xfffefa,0xdadfe8,1.23));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFShadowMap;
key.castShadow=true;
key.shadow.mapSize.set(1024,1024);
Object.assign(key.shadow.camera,{top:4,bottom:-4,left:-4,right:4,near:1,far:19});
key.shadow.camera.updateProjectionMatrix();
key.shadow.normalBias=.012;key.shadow.bias=-.0003;key.shadow.radius=3;
const ground=new THREE.Mesh(new THREE.PlaneGeometry(25,25),new THREE.ShadowMaterial({opacity:.21,color:0x292022,depthWrite:false}));
const up=new THREE.Vector3(0,1,0).applyQuaternion(homeQ);
ground.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),up);
ground.material.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec2 floorXY;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n floorXY=position.xy;');
 shader.fragmentShader='varying vec2 floorXY;\n'+shader.fragmentShader
  .replace('#include <shadowmask_pars_fragment>',THREE.ShaderChunk.shadowmask_pars_fragment.replace('directionalLightShadow.shadowRadius','mix(4.0, 24.0, smoothstep(1.6,3.1,length(floorXY)))'))
  .replace('#include <tonemapping_fragment>', 'gl_FragColor.a *= 1.0 - 0.94*smoothstep(1.55,3.7,length(floorXY));\n#include <tonemapping_fragment>');
};
ground.receiveShadow=true;scene.add(ground);
const maps=await Promise.all(prints.map(async ({id})=>{
 const tex=await new THREE.TextureLoader().loadAsync(src[id]);
 tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8);
 return tex;
}));
const mats=maps.map((map,i)=>new THREE.MeshStandardMaterial({map,vertexColors:true,roughness:.36,metalness:0}));
mats.push(new THREE.MeshStandardMaterial({color:0x675449,roughness:.72,vertexColors:true}));
const pieces=[];
blocks((geo,xyz)=>{
 const mesh=new THREE.Mesh(geo,mats);mesh.position.copy(xyz);mesh.userData.home=xyz.clone();
 mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);pieces.push(mesh);
});
const halo=document.createElement('div');
halo.style.cssText='position:absolute;z-index:-1;pointer-events:none;transform:translate(-50%,-50%);left:50%;background:radial-gradient(ellipse closest-side,rgba(56,48,35,.29),rgba(79,62,43,.135) 50%,rgba(91,72,60,0) 100%);';
document.body.append(halo);
let unit=1,mid=0;
const downLocal=new THREE.Vector3(),normalLocal=new THREE.Vector3(),inv=new THREE.Quaternion();
function render(){
 downLocal.copy(up).negate().applyQuaternion(inv.copy(root.quaternion).invert());
 let depth=0;
 for(const p of pieces){
  const v=normalLocal.copy(downLocal).applyQuaternion(inv.copy(p.quaternion).invert());
  depth=Math.max(depth,p.position.dot(downLocal)+.43*(Math.abs(v.x)+Math.abs(v.y)+Math.abs(v.z))+.062);
 }
 ground.position.copy(up).multiplyScalar(-depth-.012);
 halo.style.opacity=Math.max(.25,1-(depth-1.5)*.8);
 ground.material.opacity=.255*Number(halo.style.opacity);
 renderer.render(scene,camera)
}
function resize(){
 const w=innerWidth,h=innerHeight,top=document.querySelector('header').getBoundingClientRect().bottom,
 bot=Math.min(...['.hint','footer'].map(s=>document.querySelector(s).getBoundingClientRect().top||h));
 const available=Math.max(95,($("guide").hidden?bot:$("guide").getBoundingClientRect().top)-top);
 const diameter=Math.min(w*(w<620?.872:.81),available*.845,880);
 unit=diameter/4.67;
 mid=top+available/2-diameter*.062;
 camera.position.z=9.32;
 camera.fov=2*Math.atan(h/(2*unit*camera.position.z))*180/Math.PI;camera.aspect=w/h;
 camera.setViewOffset(w,h,0,h*.5-mid,w,h);camera.updateProjectionMatrix();
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,2.2));renderer.setSize(w,h,false);
 halo.style.width=diameter*.96+'px';halo.style.height=diameter*.23+'px';halo.style.top=(mid+diameter*.46)+'px';
 render();
}
resize();window.addEventListener('resize',resize);document.fonts.ready.then(resize);
$('loading').hidden=true;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ease=t=>t*t*(3-2*t);
function animate(ms,update){
 if(reduced||ms<1){update(1);return Promise.resolve()}
 return new Promise(resolve=>{
  let start;
  function step(t){
    if(start===undefined)start=t;
    const a=Math.min(1,(t-start)/ms);update(ease(a));
    if(a>=1)resolve();else requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
 });
}
let busy=false,drag=null,history=[],back=[],again=[],startTime=0,solved=false,viewToken=0;
let paused=0;
function updateTime(){
 if(!startTime||solved)return;
 const t=Math.floor((performance.now()-startTime)/1000);
 $('time').textContent=[Math.floor(t/60),t%60].map(n=>String(n).padStart(2,'0')).join(':');
}
setInterval(updateTime,250);
function begin(){
 if(!startTime)startTime=performance.now();
 if(solved){startTime+=performance.now()-paused;solved=false}
}
function sync(){ $("scan").disabled=busy;
 $('undo').disabled=busy||back.length===0;$('redo').disabled=busy||again.length===0;
 $('solve').disabled=busy;$('shuffle').disabled=busy;$('gallery').disabled=busy;
 const n=back.length;
 const word=n%10===1&&n%100!==11?'ход':n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?'хода':'ходов';
 $('moves').textContent=n+' '+word;
}
function testWin(){
 const q=pieces[0].quaternion;
 if(!pieces.every(p=>Math.abs(p.quaternion.dot(q))>.999999))return;
 updateTime();solved=true;paused=performance.now();
 notify('Собрано!  ·  '+$('moves').textContent+'  ·  '+$('time').textContent);
 [522,659,784].forEach((f,i)=>setTimeout(()=>knock(f,.14),i*103));
}
function resetState(){
 startTime=0;solved=false;history=[];back=[];again=[];$('time').textContent='00:00';
 for(const p of pieces){p.position.copy(p.userData.home);p.quaternion.identity()}
 sync();
}
// Опорная поза фиксируется при начале поворота. Угол отсчитывается от неё.
function capture(axis,layer){
 return pieces.filter(p=>Math.round(p.position.getComponent(axis))===layer)
  .map(p=>({p,v:p.position.clone(),q:p.quaternion.clone()}));
}
function pose(items,axis,angle,finish=false){
 const r=rot(axis,angle);
 for(const {p,v,q} of items){
   p.position.copy(v).applyQuaternion(r);p.quaternion.copy(r).multiply(q).normalize();
   if(finish)p.position.round();
 }
 render();
}
const inverse=m=>({...m,dir:-m.dir});
function record(m){
 const last=history[history.length-1];
 if(last&&last.axis===m.axis&&last.layer===m.layer&&last.dir===-m.dir)history.pop();else history.push(m);
}
async function turn(m,duration=158,items=capture(m.axis,m.layer),from=0){
 const goal=m.dir*Math.PI*.5;
 await animate(duration,t=>pose(items,m.axis,from+(goal-from)*t,t===1));
 if(m.dir){record(m);knock(298+43*m.axis,duration<100?.055:.13)}
}
async function locked(action){
 if(busy||drag)return;
 busy=true;sync();
 try{await action()}finally{busy=false;sync()}
}
function move(m){
 return locked(async()=>{begin();await turn(m);back.push(m);again=[];sync();testWin()});
}
$('undo').onclick=()=>locked(async()=>{
 if(!back.length)return;begin();const m=back.pop();await turn(inverse(m));again.push(m);sync();testWin()
});
$('redo').onclick=()=>locked(async()=>{
 if(!again.length)return;begin();const m=again.pop();await turn(m);back.push(m);sync();testWin()
});
function aim(q,ms=400){
 const token=++viewToken,src=root.quaternion.clone();
 return animate(ms,f=>{if(token===viewToken){root.quaternion.copy(src).slerp(q,f);render()}});
}
$('shuffle').onclick=()=>locked(async()=>{
 $('shuffle').querySelector('span').textContent='Перемешиваю…';
 resetState();render();
 let prev=-1;
 for(let i=0;i<21;i++){
  let axis=Math.floor(Math.random()*3);if(axis===prev)axis=(axis+1+Math.floor(Math.random()*2))%3;prev=axis;
  await turn({axis,layer:Math.random()<.5?1:-1,dir:Math.random()<.5?1:-1},62);
 }
 $('shuffle').querySelector('span').textContent='Перемешать';
});
$('solve').onclick=()=>locked(async()=>{
 startTime=0;
 const path=history.slice().reverse();
 if(path.length<=44)for(const m of path)await turn(inverse(m),clamp(1430/path.length,40,165));
 resetState();render();await aim(homeQ,285);
});
for(const index of faceIds){
 const item=prints[index],button=document.createElement('button'),img=document.createElement('img');
 img.src=src[item.id];img.alt='';button.append(img,document.createTextNode(item.name));
 button.onclick=()=>{
  artDialog.close();
  const [n,h,v]=basis[index];
  const p=pieces.find(p=>p.userData.home.equals(n));
  const q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(h,v,n));
  aim(p.quaternion.clone().multiply(q).invert(),540);
 };
 $('works').append(button);
}
const ray=new THREE.Raycaster(),v2=(x,y)=>new THREE.Vector2(x,y);
function proj(p){
 p=p.clone().applyQuaternion(root.quaternion).project(camera);
 return v2((p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2);
}
function locate(x,y){
 ray.setFromCamera(v2(x/innerWidth*2-1,1-y/innerHeight*2),camera);
 const hit=ray.intersectObjects(pieces,false)[0];
 if(!hit||hit.face.materialIndex===6)return null;
 const n=basis[hit.face.materialIndex][0].clone().applyQuaternion(hit.object.quaternion).round();
 const p=root.worldToLocal(hit.point.clone()),o=proj(p),dirs=[];
 for(const t of axes)if(!t.dot(n)){
  const a=n.clone().cross(t),axis=a.x?0:a.y?1:2;
  dirs.push({basis:proj(p.clone().add(t)).sub(o).normalize(),axis,sign:a.getComponent(axis),layer:hit.object.position.getComponent(axis)});
 }
 return {dirs};
}
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{
 if(drag||busy||e.button===1)return;
 e.preventDefault();++viewToken;
 const {clientX:x,clientY:y}=e;
 canvas.setPointerCapture(e.pointerId);
 const hit=!$("guide").hidden||e.button===2||e.shiftKey?null:locate(x,y);
 drag={id:e.pointerId,x,y,hit,angle:0,mode:hit?'choose':'orbit',q:root.quaternion.clone()};
});
canvas.addEventListener('pointermove',e=>{
 if(!drag||e.pointerId!==drag.id)return;
 const d=drag,delta=v2(e.clientX-d.x,e.clientY-d.y);
 if(d.mode==='orbit'){
  const speed=1/(unit*1.77);
  root.quaternion.copy(rot(0,delta.y*speed)).multiply(rot(1,delta.x*speed)).multiply(d.q).normalize();
  render();return;
 }
 if(d.mode==='choose'){
   if(delta.length()<6)return;
   d.choice=d.hit.dirs.slice().sort((a,b)=>Math.abs(b.basis.dot(delta))-Math.abs(a.basis.dot(delta)))[0];
   d.items=capture(d.choice.axis,d.choice.layer);d.mode='turn';
 }
 d.angle=clamp(delta.dot(d.choice.basis)*d.choice.sign/(unit*1.31),-Math.PI/2,Math.PI/2);
 pose(d.items,d.choice.axis,d.angle);
});
function finish(e){
 if(!drag||drag.id!==e.pointerId)return;
 const d=drag;drag=null;
 if(d.mode!=='turn')return;
 const dir=e.type==='pointerup'&&Math.abs(d.angle)>.24?Math.sign(d.angle):0;
 const m={axis:d.choice.axis,layer:d.choice.layer,dir};
 locked(async()=>{
  if(dir)begin();
  await turn(m,dir?140:106,d.items,d.angle);
  if(dir){back.push(m);again=[];sync();testWin()}
 });
}
for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,finish);
canvas.addEventListener('dblclick',e=>{if(!busy&&!drag&&!locate(e.clientX,e.clientY))aim(homeQ)});
document.addEventListener('keydown',e=>{
 if(!$('guide').hidden||$('photo').open||busy||drag||e.altKey||artDialog.open||info.open)return;
 if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'){e.preventDefault();$(e.shiftKey?'redo':'undo').click();return}
 if(e.ctrlKey||e.metaKey)return;
 const m={KeyR:[0,1],KeyL:[0,-1],KeyU:[1,1],KeyD:[1,-1],KeyF:[2,1],KeyB:[2,-1]}[e.code];
 if(m){e.preventDefault();move({axis:m[0],layer:m[1],dir:m[1]*(e.shiftKey?1:-1)})}
 const a={ArrowRight:[1,1],ArrowLeft:[1,-1],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.code];
 if(a){e.preventDefault();aim(rot(a[0],a[1]*Math.PI/8).multiply(root.quaternion),133)}
});
sync();

if(!reduced){
 root.quaternion.setFromEuler(new THREE.Euler(.34,1.19,0,'XYZ'));
 render();
 aim(homeQ,1100);
}

{
