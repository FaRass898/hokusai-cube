// Грани в порядке BoxGeometry: +X, −X, +Y, −Y, +Z, −Z.
// Нормализованные координаты на оригинальных листах Хокусая.
const prints = [
 {id:1,name:"Красная Фудзи",rect:[.28,.015,.994,.99]},
 {id:38,name:"Сакура на горе Готэнъяма",rect:[.238,.102,.865,.972]},
 {id:0,name:"Большая волна в Канагаве",rect:[.218,.018,.88,.965]},
 {id:23,name:"Снежное утро в Коисикаве",rect:[.114,.057,.943,.937]},
 {id:44,name:"Переправа в Каная",rect:[.029,.083,.777,.937]},
 {id:13,name:"Умэдзава в провинции Сагами",rect:[.082,.026,.87,.96]}
];
const basis = [
 [[1,0,0],[0,0,-1],[0,1,0]],[[-1,0,0],[0,0,1],[0,1,0]],
 [[0,1,0],[1,0,0],[0,0,-1]],[[0,-1,0],[1,0,0],[0,0,1]],
 [[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[-1,0,0],[0,1,0]]
].map(row=>row.map(a=>new THREE.Vector3(...a)));
const homeQ=new THREE.Quaternion().setFromEuler(new THREE.Euler(.49,.675,0,'XYZ'));
const blockTemplate=new RoundedBoxGeometry(.984,.984,.984,4,.062);
function blocks(run) {
 for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){
   if(!(x||y||z))continue;
   const xyz=new THREE.Vector3(x,y,z),geo=blockTemplate.clone();
   const {uv,normal}=geo.attributes;
   const colors=[];
   for(let f=0;f<6;f++){
     const [n,h,v]=basis[f];
     const group=geo.groups[f], outside=xyz.dot(n)===1;
     group.materialIndex=outside?f:6;
     const [l,t,r,b]=prints[f].rect;
     for(let i=group.start;i<group.start+group.count;i++){
       const u=(xyz.dot(h)+1+uv.getX(i))/3, w=(xyz.dot(v)+1+uv.getY(i))/3;
       uv.setXY(i,l+u*(r-l),1-b+w*(b-t));
       const m=normal.getX(i)*n.x+normal.getY(i)*n.y+normal.getZ(i)*n.z;
       const shade=1-.47*Math.min(1,(1-m)*3.3);
       colors.push(shade,shade,shade);
     }
   }
   geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
   run(geo,xyz);
 }
}
