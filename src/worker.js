let initialized=false;
onmessage=({data})=>{
 try{
  const cube=Cube.fromString(data);
  if(cube.asString()!==data)throw Error('Проверьте расположение деталей');
  if(cube.isSolved())return postMessage([]);
  const brief=simple(cube);if(brief&&cube.clone().move(brief.join(" ")).isSolved())return postMessage(brief);
  if(!initialized){Cube.initSolver();initialized=true}
  const moves=cube.solve().trim();
  if(!cube.move(moves).isSolved())throw Error('Не удалось проверить решение');
  postMessage(moves.split(/ +/));
 }catch(e){postMessage({error:e.message})}
};
function simple(cube){
 let shortest=null;const seen=new Map(),ids='URFDLB';
 function visit(c,seq,last,store){
  const key=c.asString();
  if(store){if(!seen.has(key)||seq.length<seen.get(key).length)seen.set(key,seq)}
  else if(seen.has(key)&&(!shortest||seq.length+seen.get(key).length<shortest.length))shortest=seq.concat(seen.get(key).slice().reverse().map(m=>m.length===1?m+"'":m[1]==='2'?m:m[0]));
  if(seq.length===3)return;
  for(let i=0;i<6;i++)if(i!==last){
   const copy=c.clone();
   for(const t of ['','2',"'"]){
    copy.move(ids[i]);const r=visit(copy,seq.concat(ids[i]+t),i,store);if(r)return r
   }
  }
 }
 visit(new Cube(),[],-1,true);visit(cube,[],-1,false);return shortest
}
