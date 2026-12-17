// Orthographic renderer. Ellipsoid intersections give per-pixel depth and normals.
function portrait(n,W,pixels){
 const H=W*1.25, S=W/200, depth=new Float32Array(W*H)
 const {sin,cos,sqrt,max,min,pow,PI}=Math
 const neon=[0xb8f45c,0xd9a0ff,0xffb86b,0x58d6ff][n]
 const hair=[0x416499,0xb18ae0,0xd7722a,0x307581][n]
 const shade=[0x203454,0x77519f,0x914018,0x19434c][n]
 const iris=[0x56c15b,0xe89a2f,0xe0742a,0x4db6d8][n]
 const skin=0xffddc6,black=0x171322,steel=0x263345
 let yaw,pitch,bob
 function ball(x,y,z,a,b,c,color,angle=0,shine=.1,glow=0){
  const u=cos(yaw),v=sin(yaw),k=cos(pitch),l=sin(pitch),r=cos(angle),s=sin(angle)
  let Z=z*u-x*v,X=(100+x*u+z*v)*S,Y=(110+bob+y*k-Z*l)*S
  Z=y*l+Z*k
  // Local basis in camera coordinates.
  const A=u*r,B=k*s+l*v*r,C=l*s-k*v*r,D=-u*s,E=k*r-l*v*s,F=l*r+k*v*s,G=v,I=-l*u,J=k*u
  a*=a;b*=b;c*=c
  const dx=S*sqrt(A*A*a+D*D*b+G*G*c),dy=S*sqrt(B*B*a+E*E*b+I*I*c)
  const xx=A*A/a+D*D/b+G*G/c,yy=B*B/a+E*E/b+I*I/c,zz=C*C/a+F*F/b+J*J/c,
   xy=A*B/a+D*E/b+G*I/c,xz=A*C/a+D*F/b+G*J/c,yz=B*C/a+E*F/b+I*J/c
  const R=color>>16,T=color>>8&255,U=color&255
  const x0=max(0,Math.floor(X-dx)),x1=min(W,X+dx)
  for(let j=max(0,Math.floor(Y-dy));j<min(H,Y+dy);j++){
   const q=(j-Y)/S
   for(let i=x0;i<x1;i++){
    const p=(i-X)/S,m=p*xz+q*yz,h=m*m-zz*(xx*p*p+2*xy*p*q+yy*q*q-1)
    if(h<0)continue
    const t=(sqrt(h)-m)/zz,id=j*W+i
    if(t+Z<=depth[id])continue
    depth[id]=t+Z
    let nx=p*xx+q*xy+t*xz,ny=q*yy+p*xy+t*yz,nz=sqrt(h)
    const inv=1/sqrt(nx*nx+ny*ny+nz*nz)
    nx*=inv;ny*=inv;nz*=inv
    const diffuse=.66+.38*max(-.45,-.44*nx-.62*ny+.65*nz)+glow
    const spec=255*shine*pow(max(0,-.25*nx-.36*ny+.898*nz),22)
    const rim=max(0,.77-nz)*max(0,nx-.45*ny)*200
    const o=id*4
    pixels[o]=R*diffuse+spec+rim*.38
    pixels[o+1]=T*diffuse+spec+rim*.81
    pixels[o+2]=U*diffuse+spec+rim+6
    pixels[o+3]=255
   }
  }
 }
 function arc(count,fn){for(let i=0;i<=count;i++){let [x,y,z,r,col,gl]=fn(i/count);ball(x,y,z,r,r,r,col,0,0,gl)}}
 return function frame(time,turn=0){
  depth.fill(-999);pixels.fill(0)
  yaw=0;pitch=0;bob=1.4*sin(time*2)
  ball(0,145,-4,94,59,42,0x192535)
  for(const d of [-1,1]){
   ball(d*66,137,0,30,47,33,steel,d*.55)
   ball(d*47,124,31,3,18,3,neon,d*.42,0,.38)
   ball(d*21,100,25,23,34,15,0x101522,d*.61)
   ball(d*15,111,40,2.6,24,3,neon,d*.69,0,.4)
  }
  ball(0,74,9,22,41,21,0xc58a71)
  yaw=.19*sin(time*.97)+turn;pitch=.047*sin(time*1.43)+.012
  const long=n===1||n===3
  ball(0,long?-8:-11,-18,66,long?80:69,55,shade)
  for(const d of [-1,1]){
   ball(d*52,14,3,10,16,9,skin)
   ball(d*56,19,8,8,13,8,steel)
   ball(d*57,20,14,5,8,4,neon,0,.45,.22)
  }
  ball(0,3,3,53,64,50,skin,0,.035)
  ball(0,31,48,3.5,3,3.6,0xf2b799,0,.05)
  let blink=n===1?0:min(1,Math.abs((time+1)%4.3-2.1)*9)
  for(const d of [-1,1]){
   let x=d*21,y=13
   ball(d*30,31,38,8,3,4,0xffa79e,0,0)
   ball(x,-3,49,13,2.2,2,shade,-d*(n===2?.29:.13),0)
   if(blink>.16){
    const h=(n===3?13:n===2?8.7:11)*blink
    ball(x,y-1,47,13.6,h+1,5,black)
    ball(x,y+1,48,13,h,5,0xfffbf4)
    ball(x,y,51,8.6,h,3,black)
    ball(x,y+1,53,7.5,h*.86,2,iris)
    ball(x,y-1,54,4.7,h*.66,2,black)
    ball(x-3,y-h*.42,56,2.5,2.5*blink,1,0xffffff,0,0,.65)
    ball(x+3,y+h*.45,56,1.1,1.1*blink,1,0xffffff,0,0,.5)
   }else arc(23,t=>[x+22*t-11,y-4*sin(t*PI),53,1.75,black])
  }
  arc(25,t=>[18*t-9,43+(n===2?-2:n===1?4:2)*sin(t*PI)-(n===0?2*t:0),42,1.15,0x733938])
  ball(0,-39,-7,66,49,58,hair)
  for(const d of [-1,1]){
   ball(d*53,3,13,13,long?64:39,20,hair,d*.07)
   ball(d*48,-8,28,10,long?52:38,11,hair,d*.11)
  }
  for(let j=-3;j<=3;j++){
   const x=j*15,tilt=n===1?-.14*j:n===2?.18*j+.26:n===3?.65-.1*j:.67-.14*j
   ball(x,-46+Math.abs(j)*4,29,20,36+5*sin(j*2+n),n===2?16:19,hair,tilt,.23)
   ball(x-5,-39+Math.abs(j)*3,42+4*cos(j),15,24+7*cos(j*3+n),10,hair,tilt,.21)
  }
  if(n===0){
   arc(115,t=>[21+17*cos(t*PI*2),13+17*sin(t*PI*2),58,1.6,neon,.35])
   for(let i=0;i<6;i++)ball(36+5*sin(i*.56),24+i*4,48,1,1.5,1,neon,0,0,.4)
  }
  if(n===1)for(const d of [-1,1]){
   arc(30,t=>[d*(16+t*37),-72-24*sin(1.8*t),1,2.25,hair])
   ball(d*53,-95,1,4,4,4,neon,0,.4,.26)
   ball(41,21,44,2.4,2.4,2,0xffce63,0,.1,.3)
  }
  if(n===2){
   ball(0,-43,49,60,8,6,black)
   for(const d of [-1,1]){
    ball(d*21,-44,52,21,17,10,steel)
    ball(d*21,-44,57,18,14,8,neon)
    ball(d*21,-44,61,15,11,7,0x152738,0,.7)
   }
  }
  if(n===3){
   const phase=time*.85
   arc(260,t=>{let a=2*PI*t;return [76*cos(a),-78+14*sin(a)-8*cos(a),62*sin(a),1.9,neon,.6]})
   ball(76*cos(phase),-78+14*sin(phase)-8*cos(phase),62*sin(phase),4,4,4,0xc3ffff,0,.2,.55)
  }
 }
}

function setupCrew(){
 const section=document.querySelector('#crew'),toggle=document.querySelector('#mode'),pause=document.querySelector('#pause')
 let paused=matchMedia('(prefers-reduced-motion: reduce)').matches, visible=false, models=true, clock=0,prev=0,raf=0
 const views=Array.from(section.querySelectorAll('canvas'),(canvas,i)=>{
  const ctx=canvas.getContext('2d'),buffer=ctx.createImageData(canvas.width,canvas.height)
  const paint=portrait(i,canvas.width,buffer.data)
  let target=0,turn=0
  canvas.onpointermove=e=>{if(!paused)target=.55*(e.offsetX/canvas.clientWidth-.5)}
  canvas.onpointerleave=canvas.onpointerup=()=>target=0
  return ()=>{turn+=(target-turn)*.25;paint(clock+i*1.11,turn);ctx.putImageData(buffer,0,0)}
 })
 function loop(now){
  if(now-prev>=66){
   clock+=Math.min(.1,(now-prev)/1000);prev=now;views.forEach(draw=>draw())
  }
  raf=requestAnimationFrame(loop)
 }
 function sync(){
  cancelAnimationFrame(raf)
  section.classList.toggle('classic',!models)
  pause.hidden=!models
  toggle.setAttribute('aria-pressed',String(models))
  pause.setAttribute('aria-pressed',String(paused))
  labels()
  if(visible&&models&&!document.hidden){
   views.forEach(draw=>draw())
   if(!paused)raf=requestAnimationFrame(loop)
  }
 }
 function labels(){
  const english=document.documentElement.lang==='en'
  toggle.textContent=models?(english?'Arena art':'Potret arena'):'3D'
  pause.textContent=paused?(english?'▶ Play':'▶ Putar'):(english?'Ⅱ Pause':'Ⅱ Jeda')
 }
 new MutationObserver(labels).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
 toggle.onclick=()=>{models=!models;sync()}
 pause.onclick=()=>{paused=!paused;sync()}
 document.addEventListener('visibilitychange',sync)
 new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync()},{rootMargin:'100px'}).observe(section)
 sync()
}
if(typeof document!=='undefined')setupCrew()
