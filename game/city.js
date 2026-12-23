function createWorld(){
 const T=THREE,scene=new T.Scene,cam=new T.PerspectiveCamera(61,1,.085,610)
 const renderer=new T.WebGLRenderer({canvas:$('world'),antialias:true,alpha:false,powerPreference:'high-performance'})
 let quality=1,stamp=0
 function resize(){
  cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt(2050000/(innerWidth*innerHeight)))*(full&&inFlight()?1:quality))
  renderer.setSize(innerWidth,innerHeight,false)
 }
 scene.fog=new T.Fog(0xd1dfdc,122,322)
 const hemi=new T.HemisphereLight(0xfffaff,0xb9bec6,1.81),sun=new T.DirectionalLight(0xffedbf,2.28)
 sun.position.set(-55,92,42);scene.add(hemi,sun,sun.target)
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap
 sun.castShadow=true
 sun.shadow.mapSize.set(1024,1024)
 Object.assign(sun.shadow.camera,{left:-33,right:33,top:33,bottom:-33,near:12,far:146})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.bias=-.00035;sun.shadow.normalBias=.048
 const shadowPlane=new T.Mesh(new T.PlaneGeometry(54,54),new T.ShadowMaterial({opacity:.28,color:0x172f43}))
 shadowPlane.rotation.x=-Math.PI/2;shadowPlane.receiveShadow=true;scene.add(shadowPlane)
 const sky=new T.Mesh(new T.SphereGeometry(505,32,16),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,
 vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 v;
 float hash(vec2 p){return fract(sin(dot(p,vec2(42.13,23.7)))*12337.2);}
 float noise(vec2 p){vec2 f=fract(p);p=floor(p);f=f*f*(3.-2.*f);return mix(mix(hash(p),hash(p+vec2(1.,0.)),f.x),mix(hash(p+vec2(0.,1.)),hash(p+vec2(1.,1.)),f.x),f.y);}
 void main(){vec3 d=normalize(v);float h=max(d.y,0.);vec3 c=mix(vec3(.83,.93,.94),vec3(.09,.56,.88),smoothstep(0.,.52,h));vec2 p=d.xz*1.58/(h+.038);
 float q=noise(p)*.54+noise(p*2.2)*.245+noise(p*5.)*.14+noise(p*11.)*.075;
 float cloud=smoothstep(.49,.73,q)*smoothstep(.018,.19,h);
 vec3 light=mix(vec3(.75,.82,.88),vec3(1.,.987,.946),smoothstep(.46,.74,q));
 c=mix(c,light,cloud);gl_FragColor=vec4(c,1.);}`}))
 scene.add(sky)
 const materials=new Map,cube=new T.BoxGeometry(1,1,1),ball=new T.IcosahedronGeometry(1,1),cylinder=new T.CylinderGeometry(1,1,1,16)
 function mat(color){if(!materials.has(color))materials.set(color,new T.MeshLambertMaterial({color,flatShading:false}));return materials.get(color)}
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
 // Fitted cross sections give clothing, limbs and car panels curved silhouettes.
 function profile(par,col,rows,sides=14,exponent=1){
 const pos=[],idx=[]
 for(let j=0;j<rows.length;j++){
 let [y,w,d,z=0]=rows[j]
 for(let k=0;k<sides;k++){
 let a=TAU*k/sides,sh=v=>Math.sign(v)*Math.pow(Math.abs(v),exponent)
 pos.push(w*sh(sin(a)),y,z+d*sh(cos(a)))
 if(j){let l=(j-1)*sides+k,r=(j-1)*sides+(k+1)%sides;idx.push(l,r,l+sides,l+sides,r,r+sides)}
 }}
 for(let k=1;k<sides-1;k++){let e=(rows.length-1)*sides;idx.push(0,k+1,k,e,e+k,e+k+1)}
 let geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals()
 let m=new T.Mesh(geo,mat(col));par.add(m);return m
 }
 const oval=new T.SphereGeometry(1,14,10),smallOval=new T.SphereGeometry(1,8,6)
 function person(color=0x1976bc,skin=0xb6734c,detail=true){
 let rig=group(scene),body=group(rig),limbs=[],sides=detail?18:9,dark=0x22314b
 const fit=(p,c,r)=>profile(p,c,r,sides)
 const soft=(p,c,...a)=>piece(p,detail?oval:smallOval,c,...a)
 shade(rig,.36,.28)
 fit(body,dark,[[.765,.159,.107],[.814,.192,.143],[.96,.181,.123]])
 fit(body,color,[[.922,.189,.144],[.97,.19,.144],[1.02,.18,.133],[1.19,.207,.143],[1.328,.23,.151],[1.39,.242,.126],[1.462,.109,.104]])
 fit(body,0x392626,[[.904,.195,.145],[.95,.198,.148]])
 fit(body,skin,[[1.40,.094,.086],[1.586,.083,.086,-.02]])
 fit(body,skin,[[1.506,.063,.084,-.065],[1.545,.112,.123,-.04],[1.65,.142,.155,-.021],[1.739,.143,.151,-.017],[1.79,.103,.132]])
 soft(body,0x231c20,0,1.742,.005,.159,.153,.178)
 soft(body,0x312126,-.019,1.83,-.054,.147,.089,.144).rotation.z=.18
 if(detail){
 fit(body,0x164876,[[1.422,.135,.117],[1.49,.117,.113]])
 soft(body,0x221921,.104,1.827,.017,.072,.061,.137)
 soft(body,skin,0,1.637,-.164,.029,.036,.033)
 soft(body,0x60332c,0,1.584,-.161,.041,.009,.01)
 // The sash follows the shirt instead of floating in front of the torso.
 for(let f of [1,-1])for(let j=0;j<3;j++){
 let q=[]
 for(let n=0;n<12;n++){
 let t=n/11,y=.955+.465*t
 for(let k of [0,1]){
 let x=(.148-.316*t+(j+k-1.5)*.035)*f
 let z=f*(.012+(.147-.013*Math.sin(t*5.9))*Math.sqrt(Math.max(.05,1-(x/(.195+.045*t))**2)))
 q.push(x,y,z)
 }}
 let mesh=new T.BufferGeometry(),tri=[]
 for(let n=0;n<22;n+=2)tri.push(n,n+1,n+2,n+2,n+1,n+3)
 mesh.setAttribute('position',new T.Float32BufferAttribute(q,3));mesh.setIndex(tri);mesh.computeVertexNormals()
 body.add(new T.Mesh(mesh,mat([0xffcc24,0x124b9b,0xe73537][j])))
 }
 }
 for(let s of [-1,1]){
 let arm=group(body,s*.223,1.362),leg=group(body,s*.098,.841),calf=group(leg,0,-.379,0),elbow=group(arm,0,-.275,0)
 arm.rotation.z=s*.108
 fit(arm,color,[[-.212,.081,.087],[-.077,.087,.097],[.011,.079,.099],[.043,.062,.068],[.06,.025,.042]])
 fit(arm,skin,[[-.287,.059,.064],[-.20,.065,.071]])
 fit(elbow,skin,[[-.274,.038,.039],[-.123,.056,.069],[-.054,.061,.071],[.027,.057,.058]])
 soft(elbow,skin,0,-.306,-.008,.045,.09,.06)
 fit(leg,dark,[[-.41,.075,.079],[-.19,.089,.107],[0,.102,.126]])
 fit(calf,dark,[[-.392,.072,.079],[-.31,.066,.079],[-.113,.08,.094,.014],[.015,.079,.081]])
 soft(calf,0x302c32,0,-.387,-.056,.081,.069,.148)
 soft(calf,0xe9e4d3,0,-.433,-.056,.084,.025,.15)
 limbs.push([arm,elbow,leg,calf,s])
 soft(body,skin,s*.138,1.649,.004,.031,.051,.027)
 if(detail){
 soft(body,0x221e24,s*.061,1.668,-.162,.016,.012,.012)
 soft(body,0x322226,s*.066,1.693,-.158,.037,.009,.012)
 fit(arm,0x193d71,[[-.222,.082,.09],[-.196,.083,.089]])
 if(s<0)fit(elbow,0x192233,[[-.266,.048,.049],[-.225,.048,.054]])
 }}
 rig.animate=(t,amount)=>{
 let stride=amount*.59
 body.position.y=.012+.034*amount*Math.abs(sin(t))-.018*amount
 body.rotation.y=.115*amount*sin(t)
 body.rotation.x=-.05*amount
 for(let [arm,elbow,leg,calf,sign] of limbs){
 leg.rotation.x=sign*stride*sin(t)+.06*amount
 calf.rotation.x=-amount*(.06+.74*Math.max(0,sign*cos(t)))
 arm.rotation.x=-leg.rotation.x*.88
 elbow.rotation.x=.14+amount*.41
 }}
 return rig
 }
 function vehicle(color,detail=false){
 let root=group(scene),carriage=group(root),pan=(c,r)=>profile(carriage,c,r,detail?40:20,.32)
 shade(root,1.24,2.73)
 pan(0x21242b,[[.25,.83,2.04],[.36,.94,2.18],[.48,.955,2.23]])
 pan(color,[[.349,.929,2.177],[.488,.994,2.293],[.76,1.011,2.25],[.91,.984,2.229],[1.003,.938,2.091],[1.041,.86,1.851]])
 pan(0x183649,[[.998,.924,1.57,.074],[1.108,.916,1.47,.087],[1.48,.764,1.002,.167],[1.535,.731,.931,.168]])
 pan(color,[[1.473,.778,1.037,.15],[1.543,.754,.985,.15],[1.603,.67,.845,.17],[1.618,.49,.659,.17]])
 pan(0xd4e1df,[[1.035,.93,1.566,.074],[1.067,.924,1.534,.079]])
 pan(0x1c2831,[[.41,.989,2.31],[.47,1.01,2.329],[.495,1.008,2.315]])
 for(let i of [-1,1]){
 let side=box(carriage,0x1a2e37,i*.851,1.285,.06,.052,.48,.073);side.rotation.z=i*.37
 for(let j of [-1,1]){
 let tire=piece(carriage,cylinder,0x191f24,i*.936,.361,j*1.424,.362,.226,.362);tire.rotation.z=Math.PI/2
 piece(carriage,cylinder,0xc3ced6,i*1.056,.361,j*1.424,.223,.026,.223).rotation.z=Math.PI/2
 let post=box(carriage,color,i*.769,1.284,.125+j*1.155,.10,.691,.115);post.rotation.x=-j*.755;post.rotation.z=i*.31
 if(detail){
 piece(carriage,cylinder,0x263343,i*1.073,.361,j*1.424,.184,.03,.184).rotation.z=Math.PI/2
 for(let k=0;k<5;k++)box(carriage,0xa9b5bf,i*1.09,.361,j*1.424,.016,.032,.373).rotation.x=k*TAU/5
 box(carriage,0xf2ebdc,i*1.0,.913,.47+j*.608,.024,.039,.157)
 }}
 piece(carriage,oval,0xec3521,i*.612,.787,2.235,.283,.119,.062)
 piece(carriage,oval,0xd2eeff,i*.64,.79,-2.24,.273,.112,.066)
 piece(carriage,smallOval,0x132939,i*1.011,1.108,-.92,.144,.078,.09)
 if(detail){
 piece(carriage,smallOval,0xffb348,i*.815,.805,2.217,.09,.066,.056)
 box(carriage,0xdbe5df,i*.622,.755,2.299,.286,.024,.011)
 piece(carriage,cylinder,0x354150,i*.639,.302,2.172,.074,.131,.074).rotation.x=Math.PI/2
 }}
 if(detail){
 board(carriage,'PZO  01',0,.708,2.278,0,.507,.164,'#fff8e1','#152333')
 box(carriage,0x344656,0,.897,2.238,.72,.042,.048)
 box(carriage,0xaa1813,0,1.488,1.215,.39,.038,.04)
 piece(carriage,oval,0x1c2833,0,.631,-2.286,.457,.144,.045)
 }
 return root
 }

 const avatar=person(),auto=vehicle(0xffa018,true)
 const surfaces=streetMaterials(T,texture)
 // One mipmapped sample provides both fine road grain and broad wear patches.
 const grit=texture(512,512,c=>{
  let state=931
  const random=()=>((state=Math.imul(state,1664525)+1013904223|0)>>>0)/4294967296
  for(const [n,alpha] of [[16,1],[64,.44],[512,.64]]){
   const sample=document.createElement('canvas')
   sample.width=sample.height=n
   const g=sample.getContext('2d'),buf=g.createImageData(n,n)
   for(let j=0;j<buf.data.length;j+=4){
    const value=random()*255
    buf.data[j]=buf.data[j+1]=buf.data[j+2]=value;buf.data[j+3]=255
   }
   g.putImageData(buf,0,0);c.globalAlpha=alpha;c.drawImage(sample,0,0,512,512)
  }
 })
 grit.colorSpace=T.NoColorSpace;grit.wrapS=grit.wrapT=T.RepeatWrapping

 const paintMat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 const walls=surfaces.wall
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
 geo.computeVertexNormals();let mesh=new T.Mesh(geo,material);mesh.castShadow=material!==paintMat&&material!==surfaces.foliage;par.add(mesh)
 }
 return {tri,quad,pole,finish}
 }

 // One shared car mesh, one instanced draw per occupied tile. Keep the shadow
 // in the ground texture to avoid a separate alpha pass per vehicle.
 const parkedModel=new T.Group()
 profile(parkedModel,0xffffff,[[.26,.86,2.06],[.46,.97,2.23],[.83,.96,2.2],[1,.9,1.91]],12,.32)
 profile(parkedModel,0x354858,[[.97,.91,1.57],[1.48,.74,1,.15]],12,.33)
 profile(parkedModel,0xffffff,[[1.45,.76,1.03,.15],[1.56,.65,.89,.16]],12,.35)
 const tires=new T.CylinderGeometry(1,1,1,8)
 for(const side of [-1,1]){
  for(const end of [-1,1]){
   piece(parkedModel,tires,0x252729,side*.9,.34,end*1.38,.34,.22,.34).rotation.z=Math.PI/2
   piece(parkedModel,tires,0xbcc2bf,side*1.02,.34,end*1.38,.19,.022,.19).rotation.z=Math.PI/2
  }
  box(parkedModel,0xf03d29,side*.57,.72,2.17,.48,.16,.095)
  box(parkedModel,0xf4f5fb,side*.57,.72,-2.17,.48,.16,.095)
 }
 function addParkedCars(root,c,bays,x0,z0){
  if(!bays.length)return
  const cars=new T.InstancedMesh(parkedModel.children[0].geometry,smooth,bays.length)
  const matrix=new T.Matrix4(),color=new T.Color()
  c.fillStyle='#101a29aa'
  bays.forEach(({x,z,angle,color:paint},i)=>{
   matrix.makeRotationY(-angle).setPosition(x-x0,0,z-z0)
   cars.setMatrixAt(i,matrix)
   cars.setColorAt(i,color.set(paint))
   c.beginPath();c.ellipse(x+.23,z-.19,1.38,2.6,angle,0,TAU);c.fill()
  })
  root.add(cars)
 }
 function makeTile(i,j){
 let x0=i*tile,z0=j*tile,root=group(scene,x0,0,z0)
 let data=grid.get(i*10000+j)||[[],[],[],[]],w=batch(root,walls),d=batch(root,solid),lanes=batch(root,paintMat)
 let leaves=batch(root,surfaces.foliage),shops=batch(root,surfaces.shops),signs=batch(root,surfaces.letters)
 let seed=(100000+i*2001+j)*2+1
 function rand(){seed=Math.imul(1664525,seed)+1013904223|0;return (seed>>>0)/4294967296}

 function palm(x,z,h){plant(leaves,x,z,h,true,rand()*3)}
 function tree(x,z){plant(leaves,x,z,7.5+rand()*5,false,rand()*3)}
 let tx=texture(768,768,c=>{
 let s=768/tile;c.fillStyle='#879653';c.fillRect(0,0,768,768)
 c.scale(s,s);c.translate(-x0,-z0)
 paint(c,data,s,true)
 addParkedCars(root,c,parkedCars(data[2],x0,z0,tile),x0,z0)
 c.fillStyle='#ffffff13'
 for(let k=1;k<2600;k++)c.fillRect(x0+(k*3.38)%160,z0+(k*k*1.91)%160,.28,.21)
 c.fillStyle='#16253659';c.beginPath()
 for(let block of data[1]){
 const [h,,p]=block
 c.moveTo(p[0]+h*.54,p[1]-h*.41)
 for(let b=2;b<p.length;b+=2)c.lineTo(p[b]+h*.54,p[b+1]-h*.41)
 if(!ownsBlock(block,x0,z0,tile))continue
 buildBlock(block,x0,z0,{walls:w,solid:d,shops,signs},true)
 }
 c.fill()
 for(let k=0;k<146;k++){
 let x=x0+rand()*tile,z=z0+rand()*tile,rd=roadAt(x,z,data[0])
 if(outdoorField(x,z)||rd.d<rd.w/2+1.7||blocked(x,z,.5))continue
 if(data[2].some(([k,p])=>k===3&&inside(x,z,p)))continue
 let close=rd.d<rd.w/2+7
 if(!close&&rand()<.61)continue
 if(Object.values(approaches).some(([u,v])=>hyp(x-u,z-v)<11))continue
 if(x>3505&&x<3616&&Math.abs(z+1841)<22||x>1890&&x<1952&&Math.abs(z+448)<10||Math.abs(x+799)<13&&z<307&&z>122)continue
 let tall=close&&rand()>.25
 if(tall)palm(x-x0,z-z0,6+rand()*5)
 else tree(x-x0,z-z0)
 c.fillStyle='#26394c2b';c.beginPath();c.ellipse(x+2,z-1.5,tall?2.9:4,2.6,-.6,0,TAU);c.fill()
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
 if(roadAt(px,pz,data[0]).d>width/2+1&&!blocked(px,pz)&&!outdoorField(px,pz))palm(px-x0,pz-z0,8.1)
 }
 d.quad([a1,6.25,b1],[a1+dz*1.6,6.25,b1-dx*1.6],[a1+dz*1.6,6.1,b1-dx*1.6],[a1,6.1,b1],0x455266)
 }
 }}
 })
 let ground=new T.Mesh(new T.PlaneGeometry(tile+.018,tile+.018),new T.MeshBasicMaterial({map:tx}))
 ground.material.onBeforeCompile=shader=>{
  shader.uniforms.grit={value:grit}
  shader.fragmentShader='uniform sampler2D grit;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    float rough=texture2D(grit,vMapUv*18.).r-.5;
    float mottling=texture2D(grit,vMapUv*3.).r-.5;
    diffuseColor.rgb*=1.+rough*.69+mottling*.35;
  `)
 }
 ground.rotation.x=-Math.PI/2;ground.position.set(tile/2,0,tile/2);root.add(ground)
 // Lane stripes are geometry, so they stay sharp up close without larger ground textures.
 for(let [,width,,p] of data[0]){
 if(width<7)continue
 let offset=0
 for(let a=2;a<p.length;a+=2){
 const x=p[a-2]-x0,z=p[a-1]-z0,L=hyp(p[a]-p[a-2],p[a+1]-p[a-1])
 if(L<.01)continue
 const dx=(p[a]-p[a-2])/L,dz=(p[a+1]-p[a-1])/L
 const vertex=(t,edge)=>[x+dx*t-dz*edge,.011,z+dz*t+dx*edge]
 if(L>16&&width<18){
  let [px,,pz]=vertex(L/2,0)
  if(px>=0&&px<tile&&pz>=0&&pz<tile){
   for(let edge of [-width/2+.34,width/2-.45]){
    lanes.quad(vertex(.1,edge),vertex(.1,edge+.1),vertex(L-.1,edge+.1),vertex(L-.1,edge),0xd2c7a4)
   }
   if(a===2&&L>25&&width>=8){
    for(let edge=-width/2+.65;edge<width/2-.68;edge+=.94)
     lanes.quad(vertex(5.4,edge),vertex(5.4,edge+.43),vertex(8.1,edge+.43),vertex(8.1,edge),0xece6d9)
   }
  }
 }
 for(let start=-offset;start<L;start+=7){
 let l=Math.max(0,start),h=Math.min(L,start+3.27)
 if(l>=h)continue
 let [u,,v]=vertex((l+h)*.5,0)
 if(u<0||v<0||u>=tile||v>=tile)continue
 lanes.quad(vertex(l,-.084),vertex(h,-.084),vertex(h,.084),vertex(l,.084),width>=9?0xe8dfcc:0xcfc9b7)
 }
 offset=(offset+L)%7
 }}
 d.finish();w.finish();lanes.finish();shops.finish();signs.finish();leaves.finish()
 return {root,dispose(){scene.remove(root);tx.dispose();ground.material.dispose();root.children.forEach(m=>m.isInstancedMesh?m.dispose():m.geometry.dispose())}}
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
 // Planters, benches and paths at the edge of Plaza del Hierro.
 const gardens=group(scene,-42,0,-29);gardens.rotation.y=.345
 for(let i=0;i<6;i++){
 const x=i*5.2
 box(gardens,0xe8d7ba,x,.22,1,4.96,.46,1.27)
 piece(gardens,oval,0x3c8a40,x,.62,1,2.42,.47,.65)
 for(let f=0;f<9;f++)piece(gardens,smallOval,[0xf87164,0xffbf43,0xec4273][f%3],x-1.9+f*.48,.89+.1*sin(f*3),.61+.06*cos(f),.19,.155,.162)
 let bench=group(gardens,x,0,3.35)
 for(let j=0;j<3;j++){
 box(bench,0xb66931,0,.48,j*.16,2.3,.08,.147)
 box(bench,0xbe783c,0,.63+j*.15,.42,2.3,.13,.055)
 }
 for(let s of [-1,1])box(bench,0x243e46,.85*s,.263,.16,.105,.516,.412)
 }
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
 const models=createLandmarkModels(T,scene,batch,solid,texture,board)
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
 const smooth=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 function mergeRigid(parent){
 for(let obj of [...parent.children])if(obj.isGroup)mergeRigid(obj)
 let chunks=parent.children.filter(o=>o.isMesh&&o.material.isMeshLambertMaterial)
 if(chunks.length<2)return
 let pos=[],color=[],normals=[]
 for(let m of chunks){
  m.updateMatrix()
  let nm=new T.Matrix3().getNormalMatrix(m.matrix)
  const attr=m.geometry.attributes.position,idx=m.geometry.index,vec=new T.Vector3()
  for(let i=0;i<(idx?idx.count:attr.count);i++){
   vec.fromBufferAttribute(attr,idx?idx.getX(i):i).applyMatrix4(m.matrix)
   pos.push(vec.x,vec.y,vec.z)
   vec.fromBufferAttribute(m.geometry.attributes.normal,idx?idx.getX(i):i).applyNormalMatrix(nm);normals.push(vec.x,vec.y,vec.z)
   color.push(m.material.color.r,m.material.color.g,m.material.color.b)
  }
  parent.remove(m)
 }
 let geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(color,3));geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 const merged=new T.Mesh(geo,smooth)
 merged.castShadow=true
 parent.add(merged)
 }
 ;[parkedModel,...traffic,...peds,march,auto,avatar,plaza,flag,feria,gardens].forEach(mergeRigid)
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
 let p=target(),a=p.a+viewYaw,rad=driving?8.45:5.12
 stream(p);citizens(p,dt)
 let cx=Math.round(p.x),cz=Math.round(p.z)
 sun.target.position.set(cx,0,cz);sun.position.set(cx-37,67,cz+31)
 shadowPlane.position.set(cx,.017,cz)
 if(fps<33&&sun.castShadow&&ms>4000){sun.castShadow=false;shadowPlane.visible=false}
 avatar.visible=!driving;avatar.position.set(player.x,0,player.z);avatar.rotation.y=-player.a
 avatar.animate(walkTime*2.31,speed?Math.abs(speed)>4?1.28:.81:0)
 auto.position.set(car.x,0,car.z);auto.rotation.y=-car.a
 let sx=sin(a),sz=-cos(a)
 for(let t=1;t<rad;t+=.7){let x=p.x-sx*t,z=p.z-sz*t;if(cell(x,z)[1].some(b=>touches(x,z,b.b)&&inside(x,z,b[2]))){rad=Math.max(t-.48,1.25);break}}
 cam.position.set(p.x-sx*rad,driving?3.48:2.14,p.z-sz*rad)
 cam.lookAt(p.x+sx*3.5,driving?.98:1.73,p.z+sz*3.5)
 sky.position.copy(cam.position);base.position.set(p.x,-.18,p.z)
 if(ms>stamp+4000){
 stamp=ms;let before=quality
 if(fps<36)quality=Math.max(.62,quality-.12)
 else if(fps>56)quality=Math.min(1,quality+.06)
 if(before!==quality)resize()
 }
 renderer.render(scene,cam)
 }
 const aerial=createAerial({T,renderer,batch,solid,surfaces,texture,models})
 function capture(){
  if(full&&inFlight())aerial.render()
  else renderer.render(scene,cam)
  return renderer.domElement
 }
 return {draw,resize,aerial,capture,metrics:()=>({tiles:cache.size,draws:renderer.info.render.calls,triangles:renderer.info.render.triangles})}
}
