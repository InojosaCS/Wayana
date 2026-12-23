function createWorld(){
 const T=THREE,scene=new T.Scene,cam=new T.PerspectiveCamera(61,1,.085,610)
 const renderer=new T.WebGLRenderer({canvas:$('world'),antialias:true,alpha:false,powerPreference:'high-performance'})
 let quality=1,stamp=0
 function resize(){
  cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt(2050000/(innerWidth*innerHeight)))*quality)
  renderer.setSize(innerWidth,innerHeight,false)
 }
 scene.fog=new T.Fog(0xc6e7ed,92,308)
 const hemi=new T.HemisphereLight(0xfffaff,0xb7b8dc,1.95),sun=new T.DirectionalLight(0xffedbf,2.28)
 sun.position.set(-55,92,42);scene.add(hemi,sun)
 const sky=new T.Mesh(new T.SphereGeometry(505,32,16),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,
 vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 v;
 float hash(vec2 p){return fract(sin(dot(p,vec2(42.13,23.7)))*12337.2);}
 float noise(vec2 p){vec2 f=fract(p);p=floor(p);f=f*f*(3.-2.*f);return mix(mix(hash(p),hash(p+vec2(1.,0.)),f.x),mix(hash(p+vec2(0.,1.)),hash(p+vec2(1.,1.)),f.x),f.y);}
 void main(){vec3 d=normalize(v);float h=max(d.y,0.);vec3 c=mix(vec3(.83,.93,.94),vec3(.09,.56,.88),smoothstep(0.,.52,h));vec2 p=d.xz*1.7/(h+.04);float q=noise(p)*.6+noise(p*2.8)*.28+noise(p*6.)*.12;c=mix(c,vec3(1.,.99,.95),.87*smoothstep(.56,.71,q)*smoothstep(.02,.23,h));gl_FragColor=vec4(c,1.);}`}))
 scene.add(sky)
 const materials=new Map,cube=new T.BoxGeometry(1,1,1),ball=new T.IcosahedronGeometry(1,1),cylinder=new T.CylinderGeometry(1,1,1,16)
 function mat(color){if(!materials.has(color))materials.set(color,new T.MeshLambertMaterial({color,flatShading:true}));return materials.get(color)}
 function piece(group,geo,col,x,y,z,w,h,d){
 let m=new T.Mesh(geo,mat(col));m.position.set(x,y,z);m.scale.set(w,h,d);group.add(m);return m
 }
 const box=(par,col,...args)=>piece(par,cube,col,...args)
 function group(par,x=0,y=0,z=0){let a=new T.Group;a.position.set(x,y,z);par.add(a);return a}
 function texture(w,h,fn){
 let c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'))
 let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return t
 }
 function board(parent,label,x,y,z,a,w,h,bg='#086951',fg='#ffffff'){
 let t=texture(512,128,c=>{
 c.fillStyle=bg;c.fillRect(0,0,512,128);c.strokeStyle=fg;c.lineWidth=5;c.strokeRect(7,7,498,114)
 c.fillStyle=fg;c.font='bold 57px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(label,256,66,470)})
 let m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,side:T.DoubleSide}));m.position.set(x,y,z);m.rotation.y=a;parent.add(m);return m
 }
 const shadeMat=new T.MeshBasicMaterial({color:0x192b40,transparent:true,opacity:.39,depthWrite:false})
 function shade(par,w,d){let m=new T.Mesh(new T.CircleGeometry(1,16),shadeMat);m.rotation.x=-Math.PI/2;m.scale.set(w,d,1);m.position.y=.034;par.add(m)}
 function person(color=0x2077ce,skin=0xb76d43,detail=true){
 let rig=group(scene),body=group(rig),limbs=[]
 let dark=0x182d48
 shade(rig,.42,.32)
 box(body,color,0,1.17,0,.49,.62,.29)
 box(body,dark,0,.87,0,.45,.16,.27)
 box(body,skin,0,1.5,0,.21,.16,.2)
 piece(body,ball,skin,0,1.7,-.015,.206,.244,.208)
 piece(body,ball,0x251e22,0,1.81,.018,.224,.178,.228)
 box(body,0x251e22,0,1.716,.122,.33,.167,.12)
 for(let sign of [-1,1]){
 let arm=group(body,sign*.303,1.39),leg=group(body,sign*.122,.855)
 box(arm,color,0,-.095,0,.154,.32,.237)
 box(arm,skin,0,-.41,-.025,.128,.36,.147).rotation.x=.13
 box(leg,dark,0,-.38,0,.193,.745,.23)
 box(leg,0x302932,0,-.78,-.04,.21,.129,.34)
 limbs.push([arm,leg,sign])
 if(detail){
 box(leg,0xece8d8,0,-.831,-.04,.213,.034,.345)
 box(body,0x251d1e,sign*.08,1.72,-.194,.037,.025,.019)
 box(body,skin,sign*.194,1.69,0,.05,.094,.078)
 box(arm,0x184683,0,-.235,0,.157,.05,.239)
 }}
 if(detail){
 box(body,0x164174,0,1.46,0,.435,.095,.329)
 let band=group(body,0,1.19,.156);band.rotation.z=.63
 ;[0xffce22,0x1745aa,0xe13936].forEach((col,j)=>box(band,col,(j-1)*.04,0,0,.042,.644,.02))
 box(body,0x241b21,0,.914,.001,.459,.056,.308)
 }
 rig.animate=(t,amount)=>{body.position.y=.042*amount*Math.abs(sin(t));body.rotation.y=.1*amount*sin(t)
 for(let [arm,leg,sign] of limbs){leg.rotation.x=sign*.61*sin(t)*amount;arm.rotation.x=-leg.rotation.x*.89+.09}}
 return rig
 }
 function vehicle(color,detail=false){
 let root=group(scene),carriage=group(root)
 shade(root,1.32,2.91)
 box(carriage,0x222933,0,.405,0,1.83,.31,4.34)
 box(carriage,color,0,.727,0,1.96,.55,4.53)
 box(carriage,color,0,1.019,-.018,1.87,.125,4.36)
 box(carriage,0x274859,0,1.298,.131,1.75,.57,2.3)
 box(carriage,color,0,1.608,.16,1.79,.105,2.17)
 for(let i of [-1,1]){
 box(carriage,0x203747,0,1.31,.14+i*1.215,1.733,.65,.11).rotation.x=i*-.61
 box(carriage,0xc3cacf,0,.454,i*2.288,1.989,.155,.17)
 box(carriage,0x162532,0,.699,i*2.275,1.871,.321,.064)
 box(carriage,0x101924,i*.98,.624,0,.025,.081,4.366)
 box(carriage,color,i*.89,1.303,.135,.08,.587,.108)
 for(let j of [-1,1]){
 let tire=piece(carriage,cylinder,0x171c29,i*.93,.361,j*1.421,.36,.238,.36);tire.rotation.z=Math.PI/2
 if(detail){
 piece(carriage,cylinder,0xdde0df,i*1.056,.361,j*1.421,.218,.026,.218).rotation.z=Math.PI/2
 piece(carriage,cylinder,0x263343,i*1.073,.361,j*1.421,.111,.03,.111).rotation.z=Math.PI/2
 box(carriage,color,i*.861,1.3,.14+j*1.22,.095,.68,.092).rotation.x=-j*.61
 box(carriage,0xe5e8e0,i*.988,.912,.52+j*.616,.03,.04,.16)
 }}
 box(carriage,0xff3126,i*.617,.753,2.32,.547,.205,.051)
 box(carriage,0xfff1bf,i*.63,.747,-2.32,.503,.212,.052)
 if(detail){
 box(carriage,0xf6981b,i*.81,.747,2.351,.123,.199,.02)
 box(carriage,0x1c3447,i*1.035,1.172,-.94,.215,.163,.162)
 box(carriage,0x425362,i*.247,.357,2.32,.154,.105,.185)
 }}
 if(detail){board(carriage,'PZO  01',0,.707,2.336,0,.529,.168,'#f7f3df','#161f38');box(carriage,0x141f26,0,1.04,1.97,1.724,.081,.28)}
 return root
 }
 const avatar=person(),auto=vehicle(0xffa018,true)
 const facade=texture(128,128,c=>{
 c.fillStyle='#fff';c.fillRect(0,0,128,128)
 c.fillStyle='#b9bbc0';c.fillRect(0,118,128,10)
 c.fillStyle='#536379';c.fillRect(16,24,96,74)
 c.fillStyle='#84aeca';c.fillRect(18,27,92,38)
 c.fillStyle='#d7f1f0';c.fillRect(18,27,92,5)
 c.fillStyle='#2f4b66';c.fillRect(18,65,92,30)
 c.fillStyle='#f0f3f2';c.fillRect(62,24,4,74);c.fillRect(11,97,106,5)
 })
 facade.wrapS=facade.wrapT=T.RepeatWrapping
 const walls=new T.MeshLambertMaterial({map:facade,vertexColors:true,side:T.DoubleSide})
 const solid=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true})
 function batch(par,material){
 let pos=[],colors=[],uv=[],color=new T.Color()
 function tri(a,b,c,col,u=[0,0],v=[0,0],w=[0,0]){
 pos.push(...a,...b,...c);color.set(col)
 for(let i=0;i<3;i++)colors.push(color.r,color.g,color.b)
 uv.push(...u,...v,...w)
 }
 function quad(a,b,c,d,col,w=1,h=1){tri(a,b,c,col,[0,0],[w,0],[w,h]);tri(a,c,d,col,[0,0],[w,h],[0,h])}
 function pole(x,y,z,r,h,col){
 for(let i=0;i<5;i++){
 let a=TAU*i/5,b=TAU*(i+1)/5,u=x+cos(a)*r,v=z+sin(a)*r,j=x+cos(b)*r,k=z+sin(b)*r
 quad([u,y,v],[j,y,k],[j,y+h,k],[u,y+h,v],col)
 }}
 function finish(){
 if(!pos.length)return
 let geo=new T.BufferGeometry()
 for(let [k,v,l] of [['position',pos,3],['color',colors,3],['uv',uv,2]])geo.setAttribute(k,new T.Float32BufferAttribute(v,l))
 geo.computeVertexNormals();par.add(new T.Mesh(geo,material))
 }
 return {tri,quad,pole,finish}
 }

 function makeTile(i,j){
 let x0=i*tile,z0=j*tile,root=group(scene,x0,0,z0)
 let data=grid.get(i*10000+j)||[[],[],[],[]],w=batch(root,walls),d=batch(root,solid)
 let seed=(100000+i*2001+j)*2+1
 function rand(){seed=Math.imul(1664525,seed)+1013904223|0;return (seed>>>0)/4294967296}
 
 function palm(x,z,h){
 d.pole(x,0,z,.21,h,0x775039)
 for(let n=0;n<12;n++){
 let a=n*2.4,b=2.6+rand()*1.3,dx=cos(a),dz=sin(a),f=.43+rand()*.23,r=rand()*1.8
 let a0=[x,h,z],end=[x+dx*b,h-1.95+r,z+dz*b],l=[x+dx*b*.52-dz*f,h+.36+r*.5,z+dz*b*.52+dx*f],m=[x+dx*b*.52,h+.83+r*.5,z+dz*b*.52],right=[l[0]+dz*f*2,l[1],l[2]-dx*f*2]
 let col=[0x328445,0x569c35,0x7db337,0x246b41][n%4]
 d.tri(a0,l,m,col);d.tri(a0,m,right,col);d.tri(l,end,m,col);d.tri(right,m,end,col)
 }}
 function tree(x,z){
 let h=2.9+rand()*2
 d.pole(x,0,z,.28,h,0x714a34)
 for(let t=0;t<3;t++){
 let r=2.4+rand()*1.3,cx=x+cos(t*2.1)*1.35,cz=z+sin(t*2.1)*1.35,cy=h+rand()*2
 for(let n=0;n<7;n++){
 let a=n*TAU/7,b=(n+1)*TAU/7,l=[cx+cos(a)*r,cy,cz+sin(a)*r],q=[cx+cos(b)*r,cy,cz+sin(b)*r]
 d.tri(l,q,[cx,cy+r*.79,cz],[0x43883e,0x68a03f,0x89ac34][t]);d.tri(q,l,[cx,cy-r*.69,cz],0x2b6636)
 }}}
 let tx=texture(768,768,c=>{
 let s=768/tile;c.fillStyle='#a8b76e';c.fillRect(0,0,768,768)
 c.scale(s,s);c.translate(-x0,-z0)
 paint(c,data,s,true)
 c.fillStyle='#25325538';c.beginPath()
 for(let [h,kind,p] of data[1]){
 let u=p[0]-x0,v=p[1]-z0
 c.moveTo(p[0]+h*.54,p[1]-h*.41)
 for(let b=2;b<p.length;b+=2)c.lineTo(p[b]+h*.54,p[b+1]-h*.41)
 if(u<0||v<0||u>=tile||v>=tile)continue
 let col=[0xffdfac,0xf2f4eb,0xe7b79c,0xffefd1,0xe1daca,0xf3d79b,0xb0d5da][Math.floor(rand()*7)]
 if(h>=22&&rand()>.56)col=0x86c4d3
 let roof=kind||h>7?0xc2bdb1:0xbd6746
 for(let a=2;a<p.length;a+=2){
 let x=p[a-2]-x0,z=p[a-1]-z0,y=p[a]-x0,t=p[a+1]-z0,L=hyp(x-y,z-t)
 if(L<.15)continue
 let arrays=[[x,0,z],[y,0,t],[y,h,t],[x,h,z]]
 if(kind&&L>16)d.quad(...arrays,col)
 else w.quad(...arrays,col,Math.max(1,Math.round(L/3.65)),Math.max(1,Math.round(h/3.25)))
 if(L>5&&h>=3){
 let dx=(y-x)/L,dz=(t-z)/L,face=(dist,height)=>[x+dist*dx-dz*.055,height,z+dist*dz+dx*.055]
 if(inside(x+x0+dx*L/2-dz*.3,z+z0+dz*L/2+dx*.3,p))face=(dist,height)=>[x+dist*dx+dz*.055,height,z+dist*dz-dx*.055]
 let mid=L*.5
 d.quad(face(mid-.93,0),face(mid+.93,0),face(mid+.93,2.45),face(mid-.93,2.45),0x294257)
 d.quad(face(mid-.06,0),face(mid+.06,0),face(mid+.06,2.45),face(mid-.06,2.45),0xe7ecdf)
 let u1=face(mid-2,2.91),u2=face(mid+2,2.91),front=q=>[q[0]+(q[0]-x-dx*((q[0]-x)*dx+(q[2]-z)*dz))*17,2.54,q[2]+(q[2]-z-dz*((q[0]-x)*dx+(q[2]-z)*dz))*17]
 d.quad(u1,u2,front(u2),front(u1),kind?0xe05b36:0x248586)
 }
 d.tri([u,h,v],[x,h,z],[y,h,t],roof)
 d.quad([x,h-.34,z],[y,h-.34,t],[y,h+.08,t],[x,h+.08,z],roof)
 }}
 c.fill()
 for(let k=0;k<110;k++){
 let x=x0+rand()*tile,z=z0+rand()*tile,rd=roadAt(x,z,data[0])
 if(rd.d<rd.w/2+1.7||blocked(x,z,.5))continue
 if(data[2].some(([k,p])=>k===3&&inside(x,z,p)))continue
 let close=rd.d<rd.w/2+7
 if(!close&&rand()<.56)continue
 let tall=close&&rand()>.25
 if(tall)palm(x-x0,z-z0,6+rand()*5)
 else tree(x-x0,z-z0)
 c.fillStyle='#26394c40';c.beginPath();c.ellipse(x+2,z-1.5,tall?2.9:4,2.6,-.6,0,TAU);c.fill()
 }
 for(let [name,width,bridge,p] of data[0]){
 if(width<7)continue
 for(let a=2;a<p.length;a+=2){
 let dx=p[a]-p[a-2],dz=p[a+1]-p[a-1],length=hyp(dx,dz)
 if(length<12)continue
 dx/=length;dz/=length
 for(let m=10;m<length;m+=41){
 let x=p[a-2]+dx*m-dz*(width*.5+.76),z=p[a-1]+dz*m+dx*(width*.5+.76)
 if(x<x0||x>=x0+tile||z<z0||z>=z0+tile||roadAt(x,z,data[0]).d<width*.49)continue
 d.pole(x-x0,0,z-z0,.085,6.25,0x475763)
 let a1=x-x0,b1=z-z0
 if(!bridge&&width>=8){
 let px=x-dz*2,pz=z+dx*2
 if(roadAt(px,pz,data[0]).d>width/2+1&&!blocked(px,pz))palm(px-x0,pz-z0,8.1)
 }
 d.quad([a1,6.25,b1],[a1+dz*1.6,6.25,b1-dx*1.6],[a1+dz*1.6,6.1,b1-dx*1.6],[a1,6.1,b1],0x455266)
 }
 }}
 })
 let ground=new T.Mesh(new T.PlaneGeometry(tile+.018,tile+.018),new T.MeshBasicMaterial({map:tx}))
 ground.rotation.x=-Math.PI/2;ground.position.set(tile/2,0,tile/2);root.add(ground)
 d.finish();w.finish()
 return {root,dispose(){scene.remove(root);tx.dispose();ground.material.dispose();root.children.forEach(m=>m.geometry.dispose())}}
 }
 const cache=new Map()
 function stream(p){
 let ix=Math.floor(p.x/tile),iz=Math.floor(p.z/tile),queue=[]
 for(let i=ix-2;i<=ix+2;i++)for(let j=iz-2;j<=iz+2;j++){
 let k=i*10000+j,dist=hyp((i+.5)*tile-p.x,(j+.5)*tile-p.z)
 if(dist<396&&!cache.has(k))queue.push([dist,k,i,j])
 }
 queue.sort((a,b)=>a[0]-b[0]);let count=0
 for(let [d,k,i,j] of queue){if(count++&&d>125)break;cache.set(k,makeTile(i,j))}
 for(let [k,v] of cache){let t=v.root.position;if(hyp(t.x+80-p.x,t.z+80-p.z)>490){v.dispose();cache.delete(k)}}
 }
 const base=new T.Mesh(new T.PlaneGeometry(1400,1400),new T.MeshBasicMaterial({color:0x94a268}));base.rotation.x=-Math.PI/2;scene.add(base)
 function streetSign(x,z,a,n){
 let post=group(scene,x,0,z)
 box(post,0x3d5357,0,1.85,0,.1,3.7,.1)
 board(post,n,0,3.24,0,a,3.8,.875)
 }
 streetSign(-50,-27,-1.20,'PLAZA DEL HIERRO')
 streetSign(-9,-43,-1.20,'LA LLOVIZNA')
 streetSign(-4,-58,.35,'CALLE CUCHIVERO')
 // Plaza gardens and the silver stars over the fountain.
 let plaza=group(scene,-52,0,53)
 piece(plaza,cylinder,0xb09274,0,.23,0,9,.48,9)
 piece(plaza,cylinder,0x3bc5d7,0,.49,0,8.5,.08,8.5)
 for(let i=0;i<7;i++){
 let a=TAU*i/7,x=cos(a)*4,z=sin(a)*4,y=3+i%3
 box(plaza,0xbac6c5,x,y/2,z,.1,y,.1)
 let sh=new T.Shape
 for(let j=0;j<10;j++){let r=j%2?.4:.95;sh.lineTo(sin(j*TAU/10)*r,cos(j*TAU/10)*r)}
 let star=new T.Mesh(new T.ExtrudeGeometry(sh,{depth:.15,bevelEnabled:false}),mat(0xe1e7ea))
 star.position.set(x,y,z);star.rotation.y=a;plaza.add(star)
 }
 // Tri-color flag at the plaza.
 let flag=group(scene,-34,0,-25)
 box(flag,0x465f62,0,5,0,.12,10,.12)
 flag.rotation.y=-1.18
 ;[0xffcb15,0x214cb7,0xea372c].forEach((col,i)=>box(flag,col,1.91,9.45-.78*i,0,3.8,.79,.05))
 for(let i=0;i<8;i++)box(flag,0xffffff,1.18+i*.214,8.58+.24*sin(i*.45),.031,.09,.09,.02)
 let stadium=group(scene,3682,0,-1841)
 for(let i=0;i<40;i++){
 let a=TAU*i/40,x=sin(a)*98,z=cos(a)*76
 box(stadium,0xddc093,x,9,z,16,18,12).rotation.y=a
 box(stadium,0xe7e8ec,x,19,z,17,2,27).rotation.y=a
 box(stadium,0x25607a,x+sin(a)*6,13,z+cos(a)*6,15,4,1).rotation.y=a
 }
 board(stadium,'CTE CACHAMAY',0,14,84,0,47,6,'#126599')
 // Market awnings and hand-painted shop signs.
 const feria=group(scene,-3097,0,2241)
 feria.rotation.y=.19
 for(let i=0;i<6;i++){
 let x=i*5.4
 let col=[0xd6492e,0xeaa534,0x2a9682][i%3]
 for(let side of [-1,1])box(feria,0x453c2f,x+side*2.32,1.42,0,.1,2.84,.1)
 box(feria,col,x,2.94,0,5.2,.26,3.1).rotation.x=.08
 box(feria,0xb08052,x,.49,0,4.64,.98,1.5)
 board(feria,['AREPAS','FRUTAS','EMPANADAS','JUGOS','CAFÉ','VERDURAS'][i],x,2.56,-1.56,Math.PI,4.78,.73,'#13595a')
 }
 streetSign(-3119,2217,.2,'MERCADO DE UNARE')
 board(scene,'ORINOKIA',-1400,15,459,.44,36,8,'#e5642b')

 const traffic=[0xe9ece1,0x195495,0xce4d32,0xfff3d9,0x499486].map(c=>vehicle(c))
 let peds=[0xb4412c,0x25734c,0xffde43,0xffffff,0x2555b5,0xefc3a4].map(c=>person(c,0xa56640,false))
 let march=group(scene,-58,0,-21)
 for(let i=0;i<7;i++){
 let part=person([0xe2654e,0x39949b,0xe4ae37][i%3],0xad6943,false)
 march.add(part);part.position.set(i*1.53,0,i%2*1.4-i*.54);part.rotation.y=1.18
 if(i%3===0){box(part,0x986741,0,1.7,-.25,.044,1.73,.044);board(part,['¡LUZ YA!','¡AGUA!','¡BASTA!'][i/3],0,2.5,-.25,Math.PI,1.55,.59,'#ffefbc','#36261e')}
 }
 function placeActors(p){
 let segments=[]
 for(let [name,w,,path] of near(p.x,p.z,180)[0])if(w>=7)for(let i=2;i<path.length;i+=2){
 let x=path[i-2],z=path[i-1],dx=path[i]-x,dz=path[i+1]-z,l=hyp(dx,dz)
 if(l<34)continue
 let t=clamp(((p.x-x)*dx+(p.z-z)*dz)/(l*l),0,1)
 if(hyp(p.x-x-t*dx,p.z-z-t*dz)<170)segments.push({x,z,w,l,dx:dx/l,dz:dz/l,dist:hyp(p.x-x-t*dx,p.z-z-t*dz)})
 }
 segments.sort((a,b)=>a.dist-b.dist)
 ;[traffic,peds].forEach((arr,k)=>arr.forEach((obj,i)=>{
 obj.seg=segments[i%Math.max(1,Math.min(segments.length,6))]
 obj.visible=!!obj.seg
 if(!obj.seg)return
 let {x,z,dx,dz,l,w}=obj.seg
 obj.t=clamp((p.x-x)*dx+(p.z-z)*dz+((i*29+21)%115-44),0,l)
 obj.side=(i%2?1:-1)*(k?w*.5+.87:w*.235)
 }))
 }
 let origin={x:1e6,z:1e6}
 // Consolidate each car and rigid body section into one vertex-colored mesh.
 function mergeRigid(parent){
 for(let obj of [...parent.children])if(obj.isGroup)mergeRigid(obj)
 let chunks=parent.children.filter(o=>o.isMesh&&o.material.isMeshLambertMaterial)
 if(chunks.length<2)return
 let pos=[],color=[]
 for(let m of chunks){
  m.updateMatrix()
  const attr=m.geometry.attributes.position,idx=m.geometry.index,vec=new T.Vector3()
  for(let i=0;i<(idx?idx.count:attr.count);i++){
   vec.fromBufferAttribute(attr,idx?idx.getX(i):i).applyMatrix4(m.matrix)
   pos.push(vec.x,vec.y,vec.z);color.push(m.material.color.r,m.material.color.g,m.material.color.b)
  }
  parent.remove(m)
 }
 let geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(color,3));geo.computeVertexNormals()
 parent.add(new T.Mesh(geo,solid))
 }
 ;[...traffic,...peds,march,auto,avatar,stadium,plaza,flag,feria].forEach(mergeRigid)
 function citizens(p,dt){
 if(hyp(origin.x-p.x,origin.z-p.z)>98){placeActors(p);origin={...p}}
 ;[traffic,peds].forEach((arr,k)=>arr.forEach((obj,i)=>{
 if(!obj.seg)return
 let {x,z,dx,dz,l}=obj.seg,s=obj.side
 let next=obj.t+Math.sign(s)*dt*(k?1.25:7.6+i),ox=x+dx*next-dz*s,oz=z+dz*next+dx*s
 if(k||hyp(ox-car.x,oz-car.z)>4.6&&(driving||hyp(ox-p.x,oz-p.z)>3.3))obj.t=next
 else obj.t=s>0?-1:l+1
 if(obj.t>l||obj.t<0)obj.t=s>0?0:l
 obj.position.set(x+dx*obj.t-dz*s,0,z+dz*obj.t+dx*s)
 obj.rotation.y=-atan2(dx,-dz)+(s<0?Math.PI:0)
 obj.visible=hyp(obj.position.x-p.x,obj.position.z-p.z)<126
 if(k)obj.animate(elapsed*5+i,.68)
 }))
 march.visible=protest(g)
 if(march.visible){
 let i=tours[g.q],s=sites[i]
 if(!i)march.position.set(-51,0,-22)
 else if(march.userData.stop!==i){
 let r=roadAt(s[1],s[2],near(s[1],s[2],240)[0],5)
 if(isFinite(r.d))march.position.set(r.x+cos(r.a)*(r.w*.5+1),0,r.z+sin(r.a)*(r.w*.5+1))
 }
 march.userData.stop=i
 }
 }
 function draw(dt,ms){
 let p=target(),a=p.a+viewYaw,rad=driving?8.45:4.56
 stream(p);citizens(p,dt)
 avatar.visible=!driving;avatar.position.set(player.x,0,player.z);avatar.rotation.y=-player.a
 avatar.animate(walkTime*2.31,speed?Math.abs(speed)>4?1.28:.81:0)
 auto.position.set(car.x,0,car.z);auto.rotation.y=-car.a
 let sx=sin(a),sz=-cos(a)
 for(let t=1;t<rad;t+=.7){let x=p.x-sx*t,z=p.z-sz*t;if(cell(x,z)[1].some(b=>touches(x,z,b.b)&&inside(x,z,b[2]))){rad=Math.max(t-.48,1.25);break}}
 cam.position.set(p.x-sx*rad,driving?3.48:2.18,p.z-sz*rad)
 cam.lookAt(p.x+sx*3.5,driving?.89:1.15,p.z+sz*3.5)
 sky.position.copy(cam.position);base.position.set(p.x,-.18,p.z)
 if(ms>stamp+4000){
 stamp=ms;let before=quality
 if(fps<36)quality=Math.max(.62,quality-.12)
 else if(fps>56)quality=Math.min(1,quality+.06)
 if(before!==quality)resize()
 }
 renderer.render(scene,cam)
 }
 return {draw,resize}
}
