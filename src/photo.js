const dlg=$('photo'),crop=$('crop'),guide=$('guide'),err=t=>$('error').textContent=t;
const make=(w=120,h=w)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const ctx=c=>c.getContext('2d',{willReadFrequently:true});
const button=(label,fn)=>{let b=document.createElement('button');b.textContent=label;b.onclick=fn;return b};
let colored=false,shots=[],current=2,pending,points,held=-1,solution=[],step=0,selected=-1,locks={},pred=[],angles=[],prices=[],worker,waiting=false;
const standard=['#fffdf4','#b52c22','#19854d','#edd528','#fc7716','#2254b8'];
const colors=()=>standard.map((v,f)=>shots[f]?rgb(mean(shots[f],4)):v);
const rgb=v=>'rgb('+v.map(Math.round).join(',')+')';
function paint(c,j,t=0,palette=null){
 let g=ctx(c),w=c.width,f=face(j),a=j%9;g.save();g.translate(w/2,w/2);g.rotate(t*Math.PI/2);
 if(palette){g.fillStyle=palette[f];g.fillRect(-w/2,-w/2,w,w)}
 else{
 const [l,b,r,d]=prints[idx[f]].rect,img=maps[idx[f]].image,sw=(r-l)*img.width/3,sh=(d-b)*img.height/3;
 g.drawImage(img,l*img.width+sw*(a%3),b*img.height+sh*Math.floor(a/3),sw,sh,-w/2,-w/2,w,w)}
 g.restore();return c
}
function mini(f){return paint(make(80),9*f+4,0,colored?colors():null)}
function tile(c,k,n=64,margin=0){
 let o=make(n),w=c.width/3;ctx(o).drawImage(c,(k%3+margin)*w,(Math.floor(k/3)+margin)*w,w*(1-2*margin),w*(1-2*margin),0,0,n,n);return o
}
function mean(c,k){
 const data=ctx(tile(c,k,12,.23)).getImageData(0,0,12,12).data;
 return [0,1,2].map(a=>Array.from({length:144},(_,i)=>data[4*i+a]).sort((a,b)=>a-b)[72])
}
function tabs(id,fn){
 $(id).replaceChildren(...order.map(f=>{
 const b=button(f===2?'Перед':fnames[f],()=>fn(f));b.classList.toggle('active',f===current);
 if(shots[f]&&id!=='options')b.classList.add('taken');
 b.prepend(mini(f));return b
 }))
}
function select(f){
 current=f;pending=null;err('');held=-1;
 $('shoot').hidden=false;$('review').hidden=true;
 $('printsMode').classList.toggle('active',!colored);$('colorMode').classList.toggle('active',colored);
 tabs('faceTabs',select);
 const n=shots.filter(Boolean).length;
 $('stageHead').textContent=(order.indexOf(f)+1)+' / 6 · '+fnames[f]+(colored?'':' · '+symbols[f]);
 const up=f===0?5:f===3?2:0;
 $('direction').textContent=colored?
 ['Наклоните кубик к себе. Задняя грань должна быть у верхнего края снимка.','Поверните правую грань к себе, сохранив верх.','Выберите переднюю грань и запомните, какой цвет сверху. Цвета на схеме для примера.','Снимите низ. Передняя грань должна быть у верхнего края снимка.','Снимите левую грань, сохранив верх.','Снимите заднюю грань, сохранив верх.'][f]:
 'В центре — «'+symbols[f]+'». За верхним краем — «'+symbols[up]+'». Сверяйтесь с миниатюрами центров. Нужны те же шесть принтов, что на модели.';
 $('keep').hidden=$('spinPhoto').hidden=$('cropHint').hidden=true;
 crop.hidden=!shots[f];if(shots[f])ctx(crop).drawImage(shots[f],0,0,520,520);
 $('reviewBtn').hidden=n!==6;$('erase').hidden=!n;$('demo').hidden=!!n;
}
function clearPhotos(){shots=[];locks={};angles=[];select(2)}
$('erase').onclick=clearPhotos;
for(const [id,flag] of [['printsMode',false],['colorMode',true]])$(id).onclick=()=>{
 if(flag===colored)return;
 if(shots.some(Boolean)&&!confirm('Сменить тип кубика и очистить снимки?'))return;
 colored=flag;clearPhotos()
};
$('scan').onclick=()=>{if(!guide.hidden){leave();return}if(!drag&&!busy){select(current);dlg.showModal();dlg.scrollTop=0}};
function warp(u,v){
 const [a,b,c,d]=points,dx=b.x-c.x,dy=b.y-c.y,ex=d.x-c.x,ey=d.y-c.y,
 rx=a.x-b.x+c.x-d.x,ry=a.y-b.y+c.y-d.y,det=dx*ey-dy*ex,
 g=(rx*ey-ry*ex)/det,h=(dx*ry-dy*rx)/det;
 const at=k=>(a[k]+(b[k]*(1+g)-a[k])*u+(d[k]*(1+h)-a[k])*v)/(1+g*u+h*v);
 return [at('x'),at('y')]
}
function draw(){
 const g=ctx(crop);g.drawImage(pending,0,0);
 for(let i=0;i<=3;i++){
  g.beginPath();g.moveTo(...warp(i/3,0));g.lineTo(...warp(i/3,1));g.moveTo(...warp(0,i/3));g.lineTo(...warp(1,i/3));
  g.strokeStyle='#142e41';g.lineWidth=4;g.stroke();g.strokeStyle='white';g.lineWidth=2;g.stroke()
 }
 for(const p of points){g.fillStyle='#bc4129';g.beginPath();g.arc(p.x,p.y,11,0,7);g.fill();g.stroke()}
}
function position(e){const r=crop.getBoundingClientRect();return [(e.clientX-r.x)*520/r.width,(e.clientY-r.y)*520/r.height]}
crop.onpointerdown=e=>{
 if(!pending)return;const [x,y]=position(e),ds=points.map(p=>Math.hypot(p.x-x,p.y-y));held=ds.indexOf(Math.min(...ds));crop.setPointerCapture(e.pointerId);
};
crop.onpointermove=e=>{
 if(!pending||held<0)return;const [x,y]=position(e);
 points[held]={x:clamp(x,0,519),y:clamp(y,0,519)};draw()
};
crop.onlostpointercapture=crop.onpointerup=()=>held=-1;
function loadImage(img){
 pending=make(520);let g=ctx(pending),w=img.width,h=img.height,s=520/Math.max(w,h);
 g.fillStyle='#20303a';g.fillRect(0,0,520,520);g.drawImage(img,(520-s*w)/2,(520-s*h)/2,s*w,s*h);
 let d=Math.min(w,h)*s*.405;
 points=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>({x:260+x*d,y:260+y*d}));
 crop.hidden=$('spinPhoto').hidden=$('keep').hidden=$('cropHint').hidden=false;$('reviewBtn').hidden=true;draw();err('');requestAnimationFrame(()=>crop.scrollIntoView({block:'center'}))
}
for(const [id,input] of [['capture','cameraInput'],['browse','fileInput']]){
 $(id).onclick=()=>$(input).click();
 $(input).onchange=async e=>{
 const file=e.target.files[0];if(!file)return;e.target.value='';
 const url=URL.createObjectURL(file),img=new Image();img.src=url;
 try{await img.decode();loadImage(img)}catch{err('Не удалось открыть фото. Попробуйте JPEG или PNG.')}finally{URL.revokeObjectURL(url)}
 }
}
$('spinPhoto').onclick=()=>{
 let c=make(520),g=ctx(c);g.translate(520,0);g.rotate(Math.PI/2);g.drawImage(pending,0,0);
 pending=c;points=points.map(p=>({x:520-p.y,y:p.x}));points.unshift(points.pop());draw()
};
$('keep').onclick=()=>{
 for(let i=0;i<4;i++){
 const a=points[i],b=points[(i+1)%4],c=points[(i+2)%4];
 if((b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x)<1800)return err('Раздвиньте точки по четырём углам грани.')
 }
 const c=make(300),g=ctx(c),im=g.createImageData(300,300),data=ctx(pending).getImageData(0,0,520,520).data;
 for(let i=0;i<90000;i++){
 const [x,y]=warp((i%300+.5)/300,(Math.floor(i/300)+.5)/300),j=4*(Math.floor(x)+520*Math.floor(y));
 im.data.set(data.subarray(j,j+4),4*i)
 }
 g.putImageData(im,0,0);shots[current]=c;angles[current]=undefined;locks={};
 const next=order.find(f=>!shots[f]);if(next===undefined){select(current);review()}else select(next)
};
function descriptor(c){
 let o=make(10),g=ctx(o),w=c.width;g.drawImage(c,w*.095,w*.095,w*.81,w*.81,0,0,10,10);
 let d=g.getImageData(0,0,10,10).data,a=[],m=0;
 for(let i=0;i<400;i+=4){for(let j=0;j<3;j++){a.push(d[i+j]);m+=d[i+j]}}
 m/=300;let dev=Math.sqrt(a.reduce((s,x)=>s+(x-m)**2,0)/300+160);
 return [...a.map(x=>(x-m)/dev),...a.map(x=>x/102)]
}
function chroma(a){const m=Math.max(20,...a);return [...a.map(x=>x/m*5),m/115]}
function diff(a,b){let s=0;for(let i=0;i<a.length;i++)s+=(a[i]-b[i])**2;return s/a.length}
let refs;
function measure(){
 if(!colored&&!refs)refs=slots.map(j=>[0,1,2,3].map(t=>descriptor(paint(make(84),j,t))));
 const centers=shots.map(c=>chroma(mean(c,4)));
 prices=slots.map(i=>{
 const c=shots[face(i)],a=colored?chroma(mean(c,i%9)):descriptor(tile(c,i%9,84));
 return slots.map(j=>colored?Array(4).fill(diff(a,centers[face(j)])):refs[j].map(r=>diff(r,a)))
 });
 for(let f=0;f<6;f++){const i=f*9+4,v=prices[i][i];angles[f]??=v.indexOf(Math.min(...v))}
}
function infer(){
 pred=predict(({i,j,t})=>locks[i]!==undefined&&locks[i]!==face(j)?Infinity:prices[i][j][t]);
 for(let f=0;f<6;f++){const i=f*9+4;pred[i]={i,j:i,t:angles[f]}}
}
function review(){
 err('');measure();infer();$('shoot').hidden=true;$('review').hidden=false;showFace(2);dlg.scrollTop=0
}
$('reviewBtn').onclick=review;$('reshoot').onclick=()=>select(current);
function showFace(f,sel=-1){
 current=f;selected=sel;tabs('reviewTabs',t=>showFace(t));
 ctx($('actual')).drawImage(shots[f],0,0);
 const pal=colored?colors():null;
 $('cells').replaceChildren(...pred.slice(f*9,f*9+9).map(({i,j,t})=>{
 const b=button('',()=>showFace(f,i));b.append(paint(make(100),j,t,pal));b.title='Плитка '+(i%9+1)+' · '+fnames[face(j)];
 const price=prices[i][j][t];
 if(locks[i]!==undefined)b.classList.add('locked');
 else if(price>(colored?.22:.41)||price>Math.min(...prices[i].flat())+.09)b.classList.add('warn');
 b.classList.toggle('active',sel===i);return b
 }));
 $('editTile').hidden=sel<0;
 $('tips').textContent=colored?'Ориентируйтесь на цвета центров.':'Проверьте поворот каждого центра. Чтобы его изменить, нажмите на центральную плитку.';
 if(sel<0)return;
 const mid=sel%9===4;
 $('rotateMid').hidden=!mid||colored;$('options').hidden=mid;$('unlock').hidden=locks[sel]===undefined;
 $('editHint').textContent=mid?(colored?'Цвет центра определяется снимком.':'Совместите направление рисунка со снимком.'):'С какой грани этот фрагмент?';
 if(!mid)tabs('options',t=>{
 const old=locks[sel];locks[sel]=t;err('');
 try{infer();showFace(f,sel)}catch(e){locks[sel]=old;err(e.message)}
 })
}
$('rotateMid').onclick=()=>{angles[current]=(angles[current]+1)%4;infer();showFace(current,selected);err('')};
$('unlock').onclick=()=>{delete locks[selected];infer();showFace(current,selected);err('')};
function setCube(moves){
 for(const p of pieces){p.position.copy(p.userData.home);p.quaternion.identity()}
 for(const m of moves){
 const q=rot(m.axis,m.dir*Math.PI/2);
 for(const p of pieces)if(p.position.getComponent(m.axis)===m.layer){
 p.position.applyQuaternion(q).round();p.quaternion.premultiply(q).normalize()
 }
 }
}
function snapshot(){
 return pieces.map(p=>({p,q:p.quaternion.clone(),v:p.position.clone(),mat:p.material}))
}
function restore(list){for(const {p,v,q,mat} of list){p.position.copy(v);p.quaternion.copy(q);p.material=mat}}
function example(alg){
 const saved=snapshot();setCube(alg.split(' ').map(moveInfo));shots=idx.map(()=>make(300));
 for(const p of pieces)for(let j=0;j<6;j++){
 const [n,h,u]=basis[idx[j]];
 if(p.userData.home.dot(n)!==1)continue;
 const tileId=j*9+4+p.userData.home.dot(h)-3*p.userData.home.dot(u);
 const normal=n.clone().applyQuaternion(p.quaternion).round(),f=idx.findIndex(k=>basis[k][0].equals(normal));
 const [,x,y]=basis[idx[f]],up=u.clone().applyQuaternion(p.quaternion);
 const t=(Math.round(Math.atan2(up.dot(x),up.dot(y))*2/Math.PI)+4)%4;
 ctx(shots[f]).drawImage(paint(make(100),tileId,t,colored?standard:null),100*(1+p.position.dot(x)),100*(1-p.position.dot(y)))
 }
 restore(saved);angles=[];locks={};review()
}
$('demo').onclick=()=>example("R U F2 L' D");
let earlier,viewBefore,guideColors,ordinary;
function leave(){
 if(busy||drag)return;
 ++viewToken;guide.hidden=true;document.body.classList.remove('guiding');restore(earlier);
 root.quaternion.copy(viewBefore);if(guideColors)guideColors.slice(0,6).forEach(m=>m.dispose());
 guideColors=null;resize();sync();dlg.showModal()
}
$('leave').onclick=leave;
function updateGuide(){
 const done=step===solution.length,token=solution[step],f=done?0:faces.indexOf(token[0]);
 $('progress').textContent=done?'Кубик собран!':(step+1)+' / '+solution.length+' · '+token+(step>=ordinary?' · Центры':'');
 $('fill').style.width=(100*step/Math.max(1,solution.length))+'%';
 const direction=token?.endsWith('2')?'на 180°':token?.endsWith("'")?'против часовой стрелки':'по часовой стрелке';
 $('instruction').textContent=done?'Сравните свой кубик с моделью.':'Поверните '+sideNames[f]+' грань '+direction+'. Смотрите прямо на неё.';
 $('next').textContent=done?'Готово':'Показать ход';
 $('prev').disabled=step===0;$('againMove').disabled=step===0;
 $('againMove').title='Повторить показ предыдущего хода';
 resize()
}
function startGuide(steps){
 let extra=colored?[]:fixCenters(angles,steps);
 ordinary=steps.length;solution=steps.concat(extra);step=0;
 if(!solution.length)return err('Кубик уже собран. Если это не так, проверьте снимки.');
 earlier=snapshot();viewBefore=root.quaternion.clone();++viewToken;
 setCube(solution.slice().reverse().map(t=>inverse(moveInfo(t))));
 if(colored){
 const pal=colors();guideColors=mats.map((m,i)=>i===6?m:new THREE.MeshStandardMaterial({color:pal[idx.indexOf(i)],vertexColors:true,roughness:.49}));
 pieces.forEach(p=>p.material=guideColors)
 }
 root.quaternion.copy(homeQ);dlg.close();document.body.classList.add('guiding');guide.hidden=false;updateGuide();
 $('instruction').textContent='Держите кубик как на снимке передней грани. Верх оставьте сверху. '+$('instruction').textContent;
 resize()
}
async function play(m){
 const items=capture(m.axis,m.layer);await animate(Math.abs(m.dir)===2?1010:750,t=>pose(items,m.axis,m.dir*Math.PI*.5*t,t===1));knock();
}
function viewMove(m){
 const right=m.axis===0&&m.layer===1,back=m.axis===2&&m.layer===-1;
 return aim(new THREE.Quaternion().setFromEuler(new THREE.Euler(m.axis===1?m.layer*.74:.38,back?2.53:right?-.72:.63,0,'XYZ')),410)
}
$('next').onclick=()=>{
 if(step===solution.length){if(!busy&&!drag){leave();dlg.close()}return}
 locked(async()=>{const m=moveInfo(solution[step]);await viewMove(m);await play(m);step++;await aim(homeQ,320);updateGuide()})
};
$('prev').onclick=()=>locked(async()=>{if(!step)return;const m=moveInfo(solution[--step]);await viewMove(m);await play(inverse(m));await aim(homeQ,320);updateGuide()});
$('againMove').onclick=()=>locked(async()=>{if(!step)return;const m=moveInfo(solution[step-1]);const undo=inverse(m);pose(capture(undo.axis,undo.layer),undo.axis,undo.dir*Math.PI/2,true);await viewMove(m);await play(m);await aim(homeQ,320)});
function compute(){
 if(waiting)return;
 const dubious=pred.filter(({i,j,t})=>locks[i]===undefined&&prices[i][j][t]>(colored?.22:.41)).length;
 if(colored){
 const centers=shots.map(c=>chroma(mean(c,4)));
 if(centers.some((v,i)=>centers.slice(i+1).some(w=>diff(v,w)<.06)))return err('Два центра выглядят одинаково. Проверьте порядок снимков и освещение.');
 }
 if(dubious>8&&!confirm('Много неуверенных совпадений. Решение будет верно только для показанной раскладки. Раскладка совпадает с кубиком?'))return;
 const state=pred.map(x=>faces[face(x.j)]).join('');
 const done=msg=>{waiting=false;$('compute').disabled=false;err(msg)};
 try{
 waiting=true;$('compute').disabled=true;err('Рассчитываю ходы…');
 if(!worker){
 const url=URL.createObjectURL(new Blob([@WORKER@],{type:'text/javascript'}));
 worker=new Worker(url);URL.revokeObjectURL(url)
 }
 worker.onerror=()=>{worker.terminate();worker=null;done('Не удалось запустить расчёт. Откройте файл в современном браузере.')};
 worker.onmessage=({data})=>{
 done('');if(!dlg.open||$('review').hidden||state!==pred.map(x=>faces[face(x.j)]).join(''))return;
 if(data.error)return err(data.error);
 try{startGuide(data)}catch(e){err(e.message)}
 };
 worker.postMessage(state)
 }catch(e){done('Браузер заблокировал запуск расчёта.')}
}
$('compute').onclick=compute;
