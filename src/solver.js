// URFDLB, номера плиток слева направо, сверху вниз.
const faces='URFDLB', idx=[2,0,4,3,1,5], order=[2,1,5,4,0,3];
const fnames=['Верх','Правая','Передняя','Низ','Левая','Задняя'];
const sideNames=['верхнюю','правую','переднюю','нижнюю','левую','заднюю'];
const symbols=['Волна','Красная Фудзи','Переправа','Снег','Сакура','Журавли'];
const groups=[
[[8,9,20],[6,18,38],[0,36,47],[2,45,11],[29,26,15],[27,44,24],[33,53,42],[35,17,51]],
[[5,10],[7,19],[3,37],[1,46],[32,16],[28,25],[30,43],[34,52],[23,12],[21,41],[50,39],[48,14]]];
const face=i=>Math.floor(i/9),slots=Array.from({length:54},(_,i)=>i);
const frame=(a,b)=>new THREE.Matrix4().makeBasis(a,b,a.clone().cross(b));
const axesOf=i=>basis[idx[face(i)]];
function orientation(src,dst,s){
 const n=i=>axesOf(i)[0],a=frame(n(src[0]),n(src[1])),b=frame(n(dst[s]),n(dst[(s+1)%dst.length]));
 const r=b.multiply(a.transpose());
 return src.map((j,k)=>{
  const i=dst[(k+s)%dst.length],v=axesOf(j)[2].clone().transformDirection(r),[,h,u]=axesOf(i);
  return {i,j,t:(Math.round(Math.atan2(v.dot(h),v.dot(u))*2/Math.PI)+4)%4};
 });
}
const choices=groups.map(group=>group.map(dst=>group.map(src=>dst.map((_,s)=>orientation(src,dst,s)))));
function count(n){let c=0;while(n){n&=n-1;c++}return c}
// Один экземпляр каждой детали. Чётность перестановок и суммарные повороты.
function assign(group,cost){
 const N=group.length,d=group[0][0].length,M=2*d,total=(1<<N)*M;
 const best=new Float64Array(total).fill(Infinity),prev=new Int32Array(total),pick=new Int16Array(total);
 best[0]=0;
 const scores=group.map(arr=>arr.map(opts=>opts.map(opt=>opt.reduce((a,x)=>a+cost(x),0))));
 for(let mask=0;mask<(1<<N)-1;mask++){
  const row=count(mask);
  for(let z=0;z<M;z++){
   const old=mask*M+z;if(!Number.isFinite(best[old]))continue;
   for(let j=0;j<N;j++)if(!(mask>>j&1)){
    const start=(mask|1<<j)*M+((z%2)^(count(mask>>(j+1))%2));
    for(let s=0;s<d;s++){
     const next=start+2*((Math.floor(z/2)+s)%d),price=best[old]+scores[row][j][s];
     if(price<best[next]){best[next]=price;prev[next]=old;pick[next]=j*d+s}
    }
   }
  }
 }
 return [0,1].map(parity=>{
  let at=total-M+parity;const price=best[at],tiles=[];
  if(isFinite(price))for(let k=N-1;k>=0;k--){let p=pick[at];tiles.push(...group[k][Math.floor(p/d)][p%d]);at=prev[at]}
  return {price,tiles}
 });
}
function predict(cost){
 const [a,b]=choices.map(g=>assign(g,cost));
 const v=[0,1].map(p=>a[p].price+b[p].price),p=v[0]<=v[1]?0:1;
 if(!isFinite(v[p]))throw Error('Эти отметки несовместимы. Проверьте исправленные плитки или снимите фиксацию.');
 const out=[];
 for(const x of a[p].tiles.concat(b[p].tiles))out[x.i]=x;
 return out;
}
function moveInfo(token){
 const f=faces.indexOf(token[0]),layer=f<3?1:-1;
 return {axis:[1,0,2][f%3],layer,dir:layer*(token.endsWith("'")?1:token.endsWith('2')?-2:-1)};
}
function fixCenters(angles,steps){
 const a=angles.slice();
 for(const m of steps){const k=faces.indexOf(m[0]);a[k]=(a[k]+(m[1]==='2'?2:m[1]?3:1))%4}
 if(a.reduce((x,y)=>x+y,0)%2)throw Error('Проверьте повороты центров. С такой ориентацией всех шести центров собрать рисунки невозможно.');
 const extra=[];
 // Генераторы, оставляющие рёбра и углы на месте.
 function pair(i,j){
  if(i%3===j%3){const k=(i+1)%3;pair(i,k);pair(k,j);return}
  const n=idx.map(x=>basis[x][0]),k=n.findIndex(v=>v.equals(n[i].clone().cross(n[j]).negate()));
  const [x,y,z]=[i,j,k].map(t=>faces[t]);
  for(let r=0;r<7;r++)extra.push(x,z+"'",y,z,x+'2');
  a[i]=(a[i]+1)%4;a[j]=(a[j]+3)%4;
 }
 while(a.some(x=>x%2)){
  let i=a.indexOf(3);if(i<0)i=a.indexOf(1);
  let j=a.findIndex((x,y)=>y!==i&&x===1);
  if(j<0)j=a.findIndex((x,y)=>y!==i&&x%2);
  pair(i,j);
 }
 a.forEach((v,i)=>{if(v===2){const x=faces[i],y=faces[(i+1)%3];for(let r=0;r<5;r++)extra.push(y,x,y+"'",x)}});
 const result=[];
 for(const m of extra){
  const last=result.at(-1);
  if(last?.[0]===m[0]){
   result.pop();const num=q=>q[1]==='2'?2:q[1]?3:1,amount=(num(last)+num(m))%4;
   if(amount)result.push(m[0]+['','','2',"'"][amount]);
  }else result.push(m)
 }
 return result;
}
