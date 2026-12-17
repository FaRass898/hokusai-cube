// Отдельный неподвижный фон, перерисовывается только при смене размера окна.
function ink(){
 const cv=document.getElementById('art'),c=cv.getContext('2d'),w=innerWidth,h=innerHeight,dp=Math.min(1.7,devicePixelRatio||1);
 cv.width=w*dp;cv.height=h*dp;c.scale(dp,dp);
 let seed=164023; const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const tau=Math.PI*2,low=w<h*.92;
 const y0=h*(low?.711:.73), k=Math.min(w*.00107,h*.00156),mount=low?.915*w:w*.881;
 const gradient=(from,to,colors)=>{const g=c.createLinearGradient(0,from,0,to);colors.forEach((a,i)=>g.addColorStop(i/(colors.length-1),a));return g};
 function path(pts,color,thick=0){
  c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));if(thick){c.strokeStyle=color;c.lineWidth=thick;c.stroke()}else{c.fillStyle=color;c.fill()}
 }
 c.fillStyle=gradient(0,h,['#f2f0e7','#faf7ec','#f5f0df','#eeeadf']);c.fillRect(0,0,w,h);
 c.save();c.globalAlpha=low?.56:.85;
 const sunY=h*(low?.25:.327),sunX=w*(low?.85:.827),rad=Math.min(.051*w,.083*h);
 c.fillStyle=gradient(sunY-rad,sunY+rad,['#d25d42','#ed9670']);c.beginPath();c.arc(sunX,sunY,rad,0,tau);c.fill();
 const my=y0-164*k;
 function mist(x,y,span,count,alpha){
   for(let i=0;i<count;i++){
    const t=rnd(),hh=(.5+rnd()*2.2)*k;
    c.fillStyle='rgba(255,252,238,'+alpha*(.48+.5*rnd())+')';
    c.beginPath();c.ellipse(x+(rnd()-.5)*span*.78,y+(t-.5)*19*k,span*(rnd()*.36+.07),hh,0,0,tau);c.fill();
   }
 }
 mist(sunX+56*k,sunY+.6*rad,200*k,11,.7);
 mist(sunX-30*k,sunY+.82*rad,174*k,5,.8);
 mist(w*.15,h*.37,235*k,9,.86);
 c.save();c.translate(mount,my);c.scale(k,k);
 const line=[[-340,168],[-246,133],[-158,104],[-87,70],[-58,52],[-27,22],[-13,3],[-9,5],[-6,1],[1,2],[6,0],[9,2],[15,1],[21,10],[46,32],[68,49],[112,74],[217,116],[340,168]];
 function jagged(points,n){
  const a=[];for(let i=1;i<points.length;i++){
   const [x,y]=points[i-1], [a1,b1]=points[i],m=Math.ceil(Math.hypot(a1-x,b1-y)/n);
   for(let j=0;j<m;j++)a.push([x+(a1-x)*j/m,y+(b1-y)*j/m+(rnd()-.45)*1.6]);
  }return a;
 }
 const edge=jagged(line,2.4);
 path(edge,gradient(0,168,['#839ca5','#acbfc0','#dddcd0']));
 c.save();c.clip();
 for(let i=0;i<280;i++){
  const x=(rnd()-.5)*780;
  const y=rnd()*160;
  path([[x*(.085+y/330),y],[x*.61,182],[x*.61+4*rnd(),182]],rnd()>.3?'#29445913':'#e2ece538');
 }
 let snow=[[-140,-20]];
 for(let j=-10;j<=10;j++){
  let x=j*7.3,y=22+Math.abs(x)*.48;
  snow.push([x,y-15*rnd()],[x+3,y+rnd()*12],[x*1.5,y+6+24*rnd()],[x+6,y-10]);
 }
 path([...snow,[140,-20]],'#f5f1dfed');c.restore();
 path(edge,'#3d607582',1.1);
 mist(-81,93,242,14,.7);
 mist(61,99,198,12,.7);
 c.restore();
 for(let side of [-1,1]){
  c.save();c.translate(side<0?0:w,0);c.scale(-side,1);
  for(let j=0;j<4;j++){
   let pts=[],span=(.46-.044*j)*w;
   for(let i=0;i<=span;i+=2){
    let t=i/span,y=y0-(1-t)*((98-j*16+22*Math.sin(i/(k*33)+j*2.4)+Math.sin(i/(k*9)+j)*6)*k+2*rnd())*(side===1?.66:1);
    pts.push([i,y]);
   }
   path([...pts,[span,y0+2],[0,y0+2]],gradient(y0-100*k,y0,['#49697e55','#6b8c9940','#fff8e710']));
   path(pts,'#3b5c6d22',1);
  }
  c.restore();
 }
 c.fillStyle=gradient(y0,h,['#9cb4b63d','#b3c5c526','#e5e6dd22']);c.fillRect(0,y0,w,h-y0);
 for(let i=0;i<1080;i++){
  const x=rnd()*w,t=rnd()**1.6,y=y0+t*(h-y0),len=(7+90*rnd())*k;
  path([[x,y],[x+len,y+(rnd()-.5)]],rnd()<.4?'#fffff5bb':'#507b8d25',.35+rnd()*.82);
 }
 const boat=(x,y,s)=>{
  c.save();c.translate(x,y);c.scale(s,s);
  path([[-27,0],[22,0],[27,-5],[14,-3],[-24,-4]],'#345468');
  path([[-1,-2],[-1,-45]],'#4e625d',1.3);
  path([[-2,-41],[-15,-13],[-20,-7],[-2,-6]],'#ffffef');
  path([[2,-44],[4,-30],[15,-10],[2,-7]],'#f2f1e4');
  path([[-2,-41],[-15,-13],[-20,-7],[-2,-6],[-2,-41]],'#566b7466',1.2);
  for(let i=0;i<15;i++)path([[-12+rnd()*9,2+i],[rnd()*16,2+i]],'#36536730',.7);
  c.restore();
 };
 boat(w*.785,y0+24*k,k*.59);boat(w*.815,y0+16*k,k*.36);
 c.save();c.translate(0,y0);c.scale(k,k);
 path(jagged([[-4,-49],[23,-40],[59,-33],[75,-19],[106,-15],[137,-4],[169,0],[90,4],[30,11],[0,15]],2),'#52717b');
 function pine(x,y,size,angle){
   c.save();c.translate(x,y);c.scale(size,size);c.rotate(angle);
   let pts=[[3,0],[7,-28],[15,-53],[12,-68],[19,-94],[17,-95],[8,-66],[10,-52],[-3,-29],[-6,0]];
   path(pts,'#263e4c');
   for(let i=0;i<9;i++){
    let t=i/8,b= t*18+4,yy=-39-53*t,sign=i%2?-1:1;
    const x1=b+(33-22*t)*sign;
    path([[b,yy],[x1,yy-8],[x1+sign*4,yy-12]],'#314958',3.4-2*t);
    for(let j=0;j<66;j++){
     let xx=(rnd()-.5)*(52-22*t),dy=-rnd()*13*(1-Math.abs(xx)/40);
     c.fillStyle=rnd()<.45?'#2c4f5bca':'#385865b6';
     c.beginPath();c.ellipse(x1+xx,yy-8+dy,2+rnd()*6,1.8+rnd()*3.6,rnd()*-.35,0,tau);c.fill();
    }
   }c.restore();
 }
 pine(-3,-37,1.47,.28);pine(38,-28,.78,.18);pine(90,-13,.52,-.19);pine(113,-8,.34,.32);
 c.restore();
 for(let i=0;i<6;i++){
   const x=w*.135+i*19*k,y=h*.335+Math.sin(1.32*i)*14*k-i*3*k;
   const r=(3+rnd()*5.5)*k;c.save();c.translate(x,y);c.rotate(rnd()*.5-.2);
   path([[-r,-r*.4],[-.5*r,-r*.36],[0,-.05*r],[r*.45,-r*.47],[r,-r*.63],[r*.56,-r*.36],[.02*r,r*.22],[-.42*r,-r*.19]],'#344e59');
   c.restore();
 }
 c.restore();
 // Лёгкое зерно бумаги и светлый центр под моделью.
 c.save();c.translate(w*.5,h*.55);c.scale(w*.46,h*.66);
 const glow=c.createRadialGradient(0,0,.15,0,0,1);glow.addColorStop(0,'#fbf7eb');glow.addColorStop(.55,'#faf6eae8');glow.addColorStop(.93,'#faf5e607');
 c.fillStyle=glow;c.fillRect(-1,-1,2,2);c.restore();
 const tile=document.createElement('canvas');tile.width=tile.height=256;
 const z=tile.getContext('2d'),im=z.createImageData(256,256);
 for(let i=0;i<im.data.length;i+=4){
  let v=rnd()>.54?255:46;im.data[i]=v;im.data[i+1]=v;im.data[i+2]=Math.floor(.82*v);im.data[i+3]=rnd()*15;
 }
 z.putImageData(im,0,0);c.fillStyle=c.createPattern(tile,'repeat');c.fillRect(0,0,w,h);
}
ink();window.addEventListener('resize',ink);
