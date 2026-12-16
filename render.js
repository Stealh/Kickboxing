import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {pose,side,add,sub,mul,mix,gap,clamp,unit} from './combat.js'
const V=(a)=>new T.Vector3(...a),Y=new T.Vector3(0,1,0),PI=Math.PI
const ink=0x10121d,gold=0xf6c759,white=0xf8f2df
function geometry(data,indices,transform){
 let geo=new T.BufferGeometry(),v=[]
 for(let i=0;i<data.p.length;i+=3)v.push(...transform(...data.p.slice(i,i+3).map(n=>n*.001)))
 geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(indices);geo.computeVertexNormals()
 return geo
}
function matMap(){
 let canvas=document.createElement('canvas');canvas.width=canvas.height=1024
 let c=canvas.getContext('2d')
 c.fillStyle='#748297';c.fillRect(0,0,1024,1024)
 for(let i=0;i<80000;i++){c.fillStyle=i%2?'#ffffff10':'#06132a16';c.fillRect(Math.random()*1024,Math.random()*1024,2,2)}
 c.translate(512,512);c.strokeStyle='#c1cbd2';c.lineWidth=3;c.beginPath();c.arc(0,0,247,0,2*PI);c.stroke()
 c.textAlign='center';c.font='italic 1000 134px Arial';c.fillStyle='#283649';c.fillText('APEX',0,40)
 c.font='900 22px Arial';c.fillText('K I C K B O X I N G',0,85)
 for(let i=0;i<4;i++){c.rotate(PI/2);c.fillText('///   A P E X     •     F I G H T    N I G H T',0,-328)}
 let t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
export async function renderEngine(canvas){
 let renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.09
 renderer.shadowMap.type=T.PCFSoftShadowMap
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,8,4800)
 scene.background=new T.Color(0x080e1b);scene.fog=new T.FogExp2(0x0d1525,.00069)
 const env=new RoomEnvironment(),gen=new T.PMREMGenerator(renderer)
 scene.environment=gen.fromScene(env,.04).texture;scene.environmentIntensity=.38;gen.dispose();env.dispose()
 const key=new T.DirectionalLight(0xffeddb,2.25);key.position.set(380,940,390);key.castShadow=true
 Object.assign(key.shadow.camera,{left:-825,right:825,top:825,bottom:-825,near:10,far:2400})
 key.shadow.normalBias=1.05;key.shadow.bias=-.0002;scene.add(key)
 const rim=new T.DirectionalLight(0xb3d9ff,2.7);rim.position.set(-240,340,-475);scene.add(rim)
 const fill=new T.HemisphereLight(0xd0e7ff,0xa47766,.67);scene.add(fill)
 let quality=1,angle=0
 function resize(){
 let w=canvas.clientWidth,h=canvas.clientHeight
 renderer.setPixelRatio(Math.min(devicePixelRatio,[.78,1.15,1.7][quality],2048/w));renderer.setSize(w,h,false)
 camera.aspect=w/h;camera.updateProjectionMatrix()
 }
 addEventListener('resize',resize)
 const [left,right,ring,low]=await Promise.all(['left','right','ring','ring-low'].map(async name=>{
 let r=await fetch(new URL('./assets/'+name+'.json',import.meta.url));if(!r.ok)throw Error(name+' unavailable');return r.json()
 }))
 const gloves=[left,right].map((d,i)=>geometry(d,d.faces.red,(x,y,z)=>[(x-3.1)*8.55,(y-1.97)*8.55,(z-(i?-.6:5.68))*8.55]))
 const rings=[low,ring].map((d,i)=>{
 let group=new T.Group();scene.add(group)
 for(let [name,index] of Object.entries(d.faces)){
 let geo=geometry(d,index,(x,y,z)=>[(x+1.604)*93,y*61,(z+(i?4.501:-13.776))*93])
 // Fade the near-side ropes and posts so they cannot obscure the fighters.
 let mat=new T.MeshStandardMaterial({color:({White:0xd9dfe9,Red:0xd7162a,Blue:0x1558df})[name],roughness:.48,side:T.DoubleSide})
 mat.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 worldPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nworldPoint=(modelMatrix*vec4(position,1.)).xyz;')
 shader.fragmentShader='varying vec3 worldPoint;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(worldPoint.y>0. && (worldPoint.x*sign(cameraPosition.x)>474. && abs(cameraPosition.x)>510. || worldPoint.z*sign(cameraPosition.z)>474. && abs(cameraPosition.z)>510.)) discard;')
 }
 let mesh=new T.Mesh(geo,mat);mesh.receiveShadow=true;group.add(mesh)
 }
 return group
 })
 const floor=new T.Mesh(new T.PlaneGeometry(1472,1472),new T.MeshStandardMaterial({map:matMap(),roughness:.81}))
 floor.rotation.x=-PI/2;floor.receiveShadow=true;scene.add(floor)
 function qualitySet(n){
 quality=n;rings[0].visible=!n;rings[1].visible=!!n
 renderer.shadowMap.enabled=n>0;key.shadow.mapSize.setScalar(n===2?2048:1024)
 if(key.shadow.map){key.shadow.map.dispose();key.shadow.map=null}
 canvas.style.filter=n?'contrast(1.07) saturate(1.09)':'none';resize()
 }
 qualitySet(1)
 // Instanced audience and overhead light banks.
 let crowd=new T.InstancedMesh(new T.SphereGeometry(1,7,5),new T.MeshStandardMaterial({roughness:1}),2600)
 const temp=new T.Object3D(),color=new T.Color()
 for(let i=0;i<1300;i++){
 let a=i*2.4,r=920+i%10*78,y=16+i%10*31+Math.random()*28
 for(let j=0;j<2;j++){
 temp.position.set(Math.cos(a)*r,y-j*67,Math.sin(a)*r);temp.scale.set(j?42:22,j?58:28,j?35:23)
 temp.updateMatrix();crowd.setMatrixAt(i*2+j,temp.matrix);crowd.setColorAt(i*2+j,color.set(j?[0x101726,0x263045,0x160f1c][i%3]:0x594238))
 }}
 scene.add(crowd)
 const lamps=new T.InstancedMesh(new T.SphereGeometry(1,10,6),new T.MeshBasicMaterial({color:0xe4f6ff,fog:false,toneMapped:false}),96)
 for(let i=0;i<96;i++){
 let a=Math.floor(i/6)*PI/8+i%6*.043
 temp.position.set(Math.cos(a)*1150,544,Math.sin(a)*1150);temp.scale.set(18,9,18);temp.updateMatrix();lamps.setMatrixAt(i,temp.matrix)
 }
 scene.add(lamps)
 const halo=document.createElement('canvas');halo.width=halo.height=128
 let hc=halo.getContext('2d'),hg=hc.createRadialGradient(64,64,0,64,64,64)
 hg.addColorStop(0,'#e1f3ffd9');hg.addColorStop(.21,'#96caff69');hg.addColorStop(1,'#5892ff00')
 hc.fillStyle=hg;hc.fillRect(0,0,128,128)
 let glow=new T.SpriteMaterial({map:new T.CanvasTexture(halo),blending:T.AdditiveBlending,depthWrite:false,transparent:true,fog:false})
 for(let i=0;i<16;i++){
 let a=i*PI/8+.1075,s=new T.Sprite(glow);s.position.set(Math.cos(a)*1140,544,Math.sin(a)*1140);s.scale.set(435,185,1);scene.add(s)
 }
 // Distant audience camera flashes.
 const flash=new T.Points(new T.BufferGeometry().setFromPoints(Array.from({length:500},()=>{
 let a=Math.random()*PI*2,r=1120+Math.random()*490
 return new T.Vector3(Math.cos(a)*r,120+Math.random()*226,Math.sin(a)*r)
 })),new T.PointsMaterial({color:0xc2dcff,size:6,transparent:true,opacity:.76,fog:false}))
 scene.add(flash)
 const lathe=arr=>new T.LatheGeometry(arr.map(([r,y])=>new T.Vector2(r,y)),20)
 const sphere=new T.SphereGeometry(1,18,14),tube=new T.CylinderGeometry(1,1,2,18)
 const muscle=lathe([[0,-1],[.7,-.88],[1,-.53],[.94,0],[.68,.64],[.58,.9],[0,1]])
 const chest=lathe([[0,-1],[.76,-.98],[.7,-.51],[.92,.1],[1,.52],[.88,.75],[.38,1],[0,1]])
 const shorts=lathe([[0,-1],[1,-1],[.88,.37],[.79,1],[0,1]])
 const batches=new Map(),quat=new T.Quaternion()
 // Approximate solid-angle ambient occlusion from head, torso, gloves and thighs.
 const blockers=Array.from({length:12},()=>new T.Vector4())
 function occlusion(shader){
 shader.uniforms.blockers={value:blockers}
 shader.vertexShader='varying float contactAO; uniform vec4 blockers[12];\n'+shader.vertexShader.replace('#include <project_vertex>',`
 #include <project_vertex>
 vec3 faceN=normalize(transformedNormal);
 float occ=0.;
 for(int i=0;i<12;i++){
 vec3 delta=(viewMatrix*vec4(blockers[i].xyz,1.)).xyz-mvPosition.xyz;
 float d2=max(dot(delta,delta),1.);
 float angular=min(1.,blockers[i].w*blockers[i].w/d2);
 occ+=max(0.,dot(faceN,delta)*inversesqrt(d2))*angular;
 }
 contactAO=max(.46,1.-.38*occ);
 `)
 shader.fragmentShader='varying float contactAO;\n'+shader.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight*=contactAO;\n#include <opaque_fragment>')
 }
 function part(geo,p,size,col,q,gloss=.51){
 let id=geo.id+':'+gloss,b=batches.get(id)
 if(!b){
 b=new T.InstancedMesh(geo,new T.MeshStandardMaterial({roughness:gloss,metalness:.015,side:T.DoubleSide}),128)
 b.material.onBeforeCompile=occlusion;b.frustumCulled=false;b.castShadow=true;b.receiveShadow=true;b.count=0;scene.add(b);batches.set(id,b)
 }
 temp.position.fromArray(p);temp.scale.fromArray(size);temp.quaternion.copy(q);temp.updateMatrix()
 b.setMatrixAt(b.count,temp.matrix);b.setColorAt(b.count++,color.set(col))
 }
 // Soft contact occlusion under feet and the bodies, including on Low.
 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128
 let ctx=shadowCanvas.getContext('2d'),gr=ctx.createRadialGradient(64,64,1,64,64,64)
 gr.addColorStop(0,'#000b');gr.addColorStop(.55,'#0004');gr.addColorStop(1,'#0000');ctx.fillStyle=gr;ctx.fillRect(0,0,128,128)
 let sm=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false})
 let shadows=Array.from({length:6},()=>{let m=new T.Mesh(new T.PlaneGeometry(1,1),sm);m.rotation.x=-PI/2;scene.add(m);return m})
 function shadow(n,p,w,h){let m=shadows[n];m.position.set(p[0],.85,p[2]);m.scale.set(w,h,1)}
 function body(f,o,time){
 let a=pose(f,o,time),skin=f.id?0xc27b53:0x824631,kit=f.id?0xca1020:0x124bcb,hair=0x21181a
 let base=new T.Quaternion().setFromAxisAngle(Y,Math.atan2(-a.axis[2],a.axis[0]))
 let bend=f.down?clamp((time-f.floor)*1.48)*clamp(f.down*2):0
 let fall=new T.Quaternion().setFromAxisAngle(V(side(a.axis)),bend*1.55)
 function P(v){return V(sub(v,f.p)).applyQuaternion(fall).add(V(f.p)).addScaledVector(Y,33*bend).toArray()}
 function Q(rotation=0){return fall.clone().multiply(base).multiply(new T.Quaternion().setFromAxisAngle(Y,-rotation))}
 let q=Q(),at=(p,x,y,z)=>V([x,y,z]).applyQuaternion(base).add(V(p)).toArray()
 function ball(p,size,col,rot=q,r=.51){part(sphere,P(p),size,col,rot,r)}
 function rod(v,w,r,col,geo=muscle,e=0,width=r){
 let u=P(v),t=P(w),d=V(sub(t,u))
 part(geo,mix(u,t,.5),[r,d.length()/2+e,width],col,quat.setFromUnitVectors(Y,d.normalize()))
 }
 let {hip,head,chest:top}=a
 ;[head,top,...a.limbs.map(l=>l.hand),...a.limbs.map(l=>mix(l.thigh,l.knee,.4))].forEach((v,j)=>blockers[f.id*6+j].set(...P(v),[24,36,19,19,21,21][j]))
 shadow(f.id*3,f.p,215,146)
 let sag=V(sub(top,hip)).normalize()
 let tq=new T.Quaternion().setFromUnitVectors(Y,sag).multiply(Q(a.shoulderAngle))
 part(chest,P(mix(hip,top,.57)),[30,68,43],skin,tq,.4)
 rod(top,head,17,skin,tube)
 for(let s of [-1,1]){
 let pec=V([17,-11,18*s]).applyQuaternion(tq).add(V(P(top))).toArray()
 part(sphere,pec,[15,17,21],skin,tq,.43)
 for(let j=0;j<3;j++)ball(at(mix(hip,top,.35+j*.13),18+j*1.5,0,s*9),[6,10,10],skin)
 }
 part(shorts,P(hip),[36,24,43],kit,Q(a.angle))
 part(tube,P(at(hip,0,17,0)),[32,10,39],ink,Q(a.angle))
 for(let i of [8,25])part(tube,P(at(hip,0,i,0)),[32.6,1.2,39.6],gold,Q(a.angle))
 let H=(x,y,z)=>at(head,x,y,z)
 ball(head,[23,29,21],skin,q,.38);ball(H(-4,15,0),[25,18,22],hair)
 ball(H(-14,6,0),[14,21,20],hair);ball(H(20,-5,0),[6,8,4],skin)
 ball(H(17,-14,0),[4,1.4,8],0x592e21)
 if(!f.id)ball(H(8,-20,0),[13,10,15],hair)
 for(let s of [-1,1]){
 ball(H(-5,-1,s*20),[5,8,4],skin)
 ball(H(19,1,9*s),[2,1.7,4.2],white);ball(H(20.3,1,8*s),[1.9,1.9,2],hair)
 rod(H(22,4,s*4),H(16,7,s*15),2.3,hair,tube)
 if(f.swelling>.02)ball(H(17,-3,s*12),[4,2+f.swelling*4,5],0x834236)
 if(f.cuts>.06)rod(H(17,7,s*15),H(17,7-f.cuts*11,s*16),1.2,0x801f22,tube)
 }
 for(let {i,thigh,knee,ankle,shoulder,elbow,hand} of a.limbs){
 rod(thigh,knee,22,skin,muscle,13);ball(knee,[14.5,15,14],skin)
 rod(knee,ankle,14.4,skin,muscle,9);rod(mix(knee,ankle,.77),ankle,10,ink,tube,3)
 rod(mix(knee,ankle,.81),mix(knee,ankle,.88),10.5,kit,tube)
 ball(at(ankle,13,-4,0),[25,8,11],skin);ball(ankle,[10,10,10],skin)
 shadow(f.id*3+(i===1?1:2),ankle,ankle[1]<27?79:0,49)
 let hem=mix(thigh,knee,.48)
 rod(hem,at(thigh,0,14,0),28,kit,shorts,0,24)
 rod(hem,mix(hem,thigh,.13),28.3,gold,tube,0,24.5)
 ball(shoulder,[20,20,20],skin,q,.37)
 rod(shoulder,elbow,17,skin,muscle,13);ball(elbow,[12,12,12],skin)
 rod(elbow,mix(elbow,hand,.62),13,skin,muscle,7)
 let dir=V(sub(P(hand),P(elbow))).normalize()
 let gloveQ=new T.Quaternion().setFromUnitVectors(Y,dir).multiply(q)
 part(gloves[i===-1?0:1],V(P(hand)).addScaledVector(dir,5).toArray(),[1,.9,1],kit,gloveQ,.27)
 rod(mix(elbow,hand,.25),mix(elbow,hand,.55),15.6,ink,tube)
 rod(mix(elbow,hand,.34),mix(elbow,hand,.405),15.9,white,tube)
 }
 }
 let spray=[],shake=0
 const drops=new T.InstancedMesh(new T.SphereGeometry(1,5,4),new T.MeshBasicMaterial({color:0xe1f6ff,transparent:true,opacity:.73}),96)
 drops.frustumCulled=false;scene.add(drops)
 function impact(e){
 shake=e.block?.9:3.4
 for(let i=0;i<(e.block?3:16);i++)spray.push({p:V(e.point),v:new T.Vector3(Math.random()-.5,Math.random(),Math.random()-.5).multiplyScalar(216),age:0})
 }
 let radius=925
 function draw(g,dt,menu){
 for(let b of batches.values())b.count=0
 flash.material.opacity=.65+.23*Math.sin(g.time*4);rim.intensity=2.8+.17*Math.sin(g.time*1.5)
 let [a,b]=g.fighters;body(a,b,g.time);body(b,a,g.time)
 for(let b of batches.values()){b.instanceMatrix.needsUpdate=true;b.instanceColor.needsUpdate=true}
 let center=V(mix(a.p,b.p,.5));center.y=menu?165:197
 let axis=unit(sub(b.p,a.p)),theta=menu?.34+.12*Math.sin(g.time*.5):[.18,.74,-.62][angle]
 let dir=add(mul(side(axis),Math.cos(theta)),mul(axis,Math.sin(theta)))
 radius+=(Math.max(menu?925:868,gap(a,b)*1.13+285,1160/camera.aspect)-radius)*clamp(dt*8)
 camera.position.copy(center).addScaledVector(V(dir),radius)
 camera.position.y+=radius*(angle===2&&!menu?.44:.167)+Math.sin(g.time*194)*shake
 camera.lookAt(center);shake*=Math.exp(-dt*20)
 spray=spray.filter(p=>p.age<.33).slice(-96);drops.count=0
 for(let p of spray){p.age+=dt;p.p.addScaledVector(p.v,dt);p.v.y-=560*dt;temp.position.copy(p.p);temp.scale.setScalar(1.35);temp.updateMatrix();drops.setMatrixAt(drops.count++,temp.matrix)}
 drops.instanceMatrix.needsUpdate=true
 renderer.render(scene,camera)
 }
 return {draw,impact,qualitySet,camera:()=>angle=(angle+1)%3}
}
