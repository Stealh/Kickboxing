import {physique,finish} from './fighter.js'
import {pipeline} from './post.js'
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
 c.fillStyle='#3d5367';c.fillRect(0,0,1024,1024)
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
 const compose=pipeline(renderer),settings={grade:true,bloom:false,dof:false}
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,8,4800)
 scene.background=new T.Color(0x040913);scene.fog=new T.FogExp2(0x101827,.00056)
 const env=new RoomEnvironment(),gen=new T.PMREMGenerator(renderer)
 scene.environment=gen.fromScene(env,.04).texture;scene.environmentIntensity=.56;gen.dispose();env.dispose()
 const key=new T.DirectionalLight(0xffeddb,2.8);key.position.set(380,940,390);key.castShadow=true
 Object.assign(key.shadow.camera,{left:-825,right:825,top:825,bottom:-825,near:10,far:2400})
 key.shadow.normalBias=1.05;key.shadow.bias=-.0002;scene.add(key)
 const rim=new T.DirectionalLight(0xb3d9ff,2.7);rim.position.set(-240,340,-475);scene.add(rim)
 const fill=new T.HemisphereLight(0xd0e7ff,0xa47766,.67);scene.add(fill)
 const front=new T.DirectionalLight(0xffe6d6,1.4);front.position.set(-390,290,110);scene.add(front)
 let quality=1,angle=0
 function resize(){
 let w=canvas.clientWidth,h=canvas.clientHeight
 renderer.setPixelRatio(Math.min(devicePixelRatio,[.78,1,1.4][quality],2048/w));renderer.setSize(w,h,false)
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
 resize()
 }
 qualitySet(1)
 // Instanced audience and overhead light banks.
 let crowd=new T.InstancedMesh(new T.SphereGeometry(1,7,5),new T.MeshStandardMaterial({roughness:1}),2600)
 const temp=new T.Object3D(),color=new T.Color()
 for(let i=0;i<1300;i++){
 let a=i*2.4,r=920+i%10*78,y=16+i%10*31+Math.random()*28
 for(let j=0;j<2;j++){
 temp.position.set(Math.cos(a)*r,y-j*67,Math.sin(a)*r);temp.scale.set(j?42:22,j?58:28,j?35:23)
 temp.updateMatrix();crowd.setMatrixAt(i*2+j,temp.matrix);crowd.setColorAt(i*2+j,color.set(j?[0x101726,0x263045,0x160f1c][i%3]:0x281e1d))
 }}
 scene.add(crowd)
 const lamps=new T.InstancedMesh(new T.SphereGeometry(1,10,6),new T.MeshBasicMaterial({color:0xe4f6ff,fog:false,toneMapped:false}),96)
 for(let i=0;i<96;i++){
 let a=Math.floor(i/6)*PI/8+i%6*.043
 temp.position.set(Math.cos(a)*1150,472,Math.sin(a)*1150);temp.scale.set(18,9,18);temp.updateMatrix();lamps.setMatrixAt(i,temp.matrix)
 }
 scene.add(lamps)
 const halo=document.createElement('canvas');halo.width=halo.height=128
 let hc=halo.getContext('2d'),hg=hc.createRadialGradient(64,64,0,64,64,64)
 hg.addColorStop(0,'#e1f3ffd9');hg.addColorStop(.21,'#96caff69');hg.addColorStop(1,'#5892ff00')
 hc.fillStyle=hg;hc.fillRect(0,0,128,128)
 let glow=new T.SpriteMaterial({map:new T.CanvasTexture(halo),blending:T.AdditiveBlending,depthWrite:false,transparent:true,fog:false})
 for(let i=0;i<16;i++){
 let a=i*PI/8+.1075,s=new T.Sprite(glow);s.position.set(Math.cos(a)*1140,472,Math.sin(a)*1140);s.scale.set(435,185,1);scene.add(s)
 }
 // Distant audience camera flashes.
 const flash=new T.Points(new T.BufferGeometry().setFromPoints(Array.from({length:500},()=>{
 let a=Math.random()*PI*2,r=1120+Math.random()*490
 return new T.Vector3(Math.cos(a)*r,120+Math.random()*226,Math.sin(a)*r)
 })),new T.PointsMaterial({color:0xc2dcff,size:6,transparent:true,opacity:.76,fog:false}))
 scene.add(flash)
 const lathe=arr=>new T.LatheGeometry(arr.map(([r,y])=>new T.Vector2(r,y)),20)
 const sphere=new T.SphereGeometry(1,14,10),tube=new T.CylinderGeometry(1,1,2,18)
 const muscle=lathe([[0,-1],[.7,-.88],[1,-.53],[.94,0],[.68,.64],[.58,.9],[0,1]])

 const shorts=new T.LatheGeometry(Array.from({length:13},(_,i)=>new T.Vector2(i===0||i===12?0:1-.018*i,Math.max(-1,Math.min(1,(i-6)/5)))),48)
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
 let triangles=0,counts=[]
 function part(geo,p,size,col,q,gloss=.51){
 triangles+=geo.index.count/3
 let id=geo.id+':'+gloss,b=batches.get(id)
 if(!b){
 b=new T.InstancedMesh(geo,new T.MeshStandardMaterial({...(gloss===.72||gloss===.41||gloss===.53?gearMaps:{}),roughness:gloss,metalness:.015,side:T.DoubleSide}),128)
 b.material.onBeforeCompile=shader=>{
 occlusion(shader)
 if(gloss===.53){
 shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 vec2 pos=vec2(min(vMapUv.x,1.-vMapUv.x),vMapUv.y);
 float mark=smoothstep(.02,.027,abs(pos.y-.65));
 float border=1.-smoothstep(.005,.013,abs(pos.x-.222));
 float line=1.-smoothstep(.002,.006,abs(abs(pos.y-.5)-.444));
 float plate=(1.-smoothstep(.057,.063,pos.x))*(1.-smoothstep(.125,.135,abs(pos.y-.65)));
 float bars=step(.49,fract(pos.y*18.-pos.x*2.))*step(.56,pos.y)*step(pos.y,.74);
 diffuseColor.rgb*=1.-.91*max(max(border,line),plate*(1.-bars*.9));
 `)
 }
 if(gloss===.41){
 shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 float seam=abs(vMapUv.y-.27);
 float thread=step(.51,fract(vMapUv.x*61.))*(1.-smoothstep(.004,.012,seam));
 float wear=smoothstep(.62,.85,vMapUv.y)*step(.94,texture2D(map,vMapUv).g);
 vec2 badge=(vMapUv-vec2(.5,.573))*vec2(1.,1.35);
 float insignia=1.-smoothstep(.125,.139,length(badge));
 float slash=step(.44,fract(badge.x*15.-badge.y*5.))*step(abs(badge.y),.064)*step(abs(badge.x),.087);
 diffuseColor.rgb+=vec3(.23)*thread+vec3(.054)*wear+vec3(.78,.69,.52)*insignia*(.045+slash*.84);
 `)
 }
 }
 b.material.customProgramCacheKey=()=>String(gloss);b.frustumCulled=false;b.castShadow=true;b.receiveShadow=true;b.count=0;scene.add(b);batches.set(id,b)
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
 const skinMaps=finish(2048,false),gearMaps=finish(1024,true)
 const athletes=[physique(scene,true,skinMaps,occlusion),physique(scene,false,skinMaps,occlusion)]
 // Give the converted OBJ meshes a consistent leather grain and seam UV axis.
 for(let geo of gloves){
 let p=geo.attributes.position,uv=[]
 for(let i=0;i<p.count;i++)uv.push(.5+p.getZ(i)/52,.5+p.getY(i)/85)
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 }
 // A curved, tapered guard with a rounded crown, inner lining and side piping.
 function makePad(){
 const points=[],tex=[],idx=[],rows=22,cols=36
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
 let h=j/rows,a=2*Math.PI*i/cols
 let r=11.2+4.4*h+1.35*Math.sin(h*Math.PI)
 let bevel=Math.min(1,Math.sqrt(Math.min(h,1-h)*17))
 let x=5+r*(.61*Math.cos(a)+.11*Math.cos(2*a))*bevel
 let z=r*Math.sin(a)*bevel
 let y=2*h-1+.10*Math.cos(a)*h*h
 points.push(x,y,z);tex.push(i/cols,h)
 let k=j*(cols+1)+i
 if(i<cols&&j<rows)idx.push(k,k+cols+1,k+1,k+1,k+cols+1,k+cols+2)
 }
 let geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
 geo.setIndex(idx);geo.computeVertexNormals();return geo
 }
 const padGeo=makePad()
 const band=lathe([[.88,-1],[1,-.94],[1,.94],[.88,1]])
 const crease=shorts.attributes.position
 for(let j=0;j<crease.count;j++){
 let a=Math.atan2(crease.getZ(j),crease.getX(j)),y=crease.getY(j)
 let w=1+.035*sinFold(a,y)+.016*Math.cos(21*a+y)
 crease.setXYZ(j,crease.getX(j)*w,y,crease.getZ(j)*w)
 }
 function sinFold(a,y){return Math.sin(11*a+y*.94)}
 shorts.computeVertexNormals()
 let training=false,spar=false,far=false,gRival=1
 function body(f,o,time){
 let a=pose(f,o,time),skin=f.id?0xc7835b:([0xa46043,0xa46043,0x84472d,0xc4835c,0x75412b,0xb37449,0x78442f,0x875037][gRival]||0xa46043),kit=spar?0x840e1f:f.id?0x10141b:0xae1320,hair=0x21181a
 let base=new T.Quaternion().setFromAxisAngle(Y,Math.atan2(-a.axis[2],a.axis[0]))
 let bend=f.down?clamp((time-f.floor)*1.48)*clamp(f.down*2):0
 let fall=new T.Quaternion().setFromAxisAngle(V(side(a.axis)),bend*1.55)
 function P(v){return V(sub(v,f.p)).applyQuaternion(fall).add(V(f.p)).addScaledVector(Y,33*bend).toArray()}
 function Q(rotation=0){return fall.clone().multiply(base).multiply(new T.Quaternion().setFromAxisAngle(Y,-rotation))}
 let q=Q(),at=(p,x,y,z)=>V([x,y,z]).applyQuaternion(base).add(V(p)).toArray()
 function ball(p,size,col,rot=q,r=.57){part(sphere,P(p),size,col,rot,r)}
 function rod(v,w,r,col,geo=tube,e=0,width=r){
 let u=P(v),t=P(w),d=V(sub(t,u))
 part(geo,mix(u,t,.5),[r,d.length()/2+e,width],col,quat.setFromUnitVectors(Y,d.normalize()),.72)
 }
 let {hip,head,chest:top}=a
 ;[head,top,...a.limbs.map(l=>l.hand),...a.limbs.map(l=>mix(l.thigh,l.knee,.4))].forEach((v,j)=>blockers[f.id*6+j].set(...P(v),[19,30,18,18,16,16][j]))
 shadow(f.id*3,f.p,215,146)
 athletes[f.id](a,P,Q,skin,far,training)
 let stripe=spar?white:f.id?0xe7d9be:ink
 part(shorts,P(at(hip,0,-2,0)),[32,20,43],kit,Q(a.angle),.72)
 part(tube,P(at(hip,0,13,0)),[28,7.8,35],stripe,Q(a.angle),.72)
 for(let j=0;j<6;j++)part(band,P(at(hip,0,7+j*2.45,0)),[29-j*.25,1.6,37-j*.26],stripe,Q(a.angle),.72)
 let H=(x,y,z)=>at(head,x,y,z)
 // Brow, nose, eyelids, lips and ears sit on a contoured head mesh.
 if(f.id||[2,3,6,7].includes(gRival)) {
 ball(H(-3,13,0),[18,12.5,15.9],hair,q,.85)
 ball(H(-11,6,0),[10.5,14,13.7],hair,q,.85)
 }else{
 ball(H(5,-16,0),[13.8,8.4,12.4],hair,q,.85)
 for(let i of [-1,1])rod(H(0,-5,13*i),H(10,-16,9*i),3.7,hair,muscle,2)
 }
 ball(H(19,-5,0),[4,3.8,3.25],skin)
 ball(H(17.2,-11,0),[1.9,1.5,5.9],0x773b32)
 ball(H(17.8,-10.7,0),[1.6,.41,5.7],0x361c19)
 for(let s of [-1,1]){
 ball(H(-4,-1,s*15.3),[3.5,6.1,2.4],skin)
 ball(H(-4,0,s*17.1),[2,3.8,.7],0x8a4837)
 ball(H(14.55,1,s*6.4),[1.8,1.31,3.5],0xb8a696)
 ball(H(16,1,s*5.9),[.9,1.28,1.47],0x251916)
 rod(H(18.9,3.7,s*3),H(13.9,5.5,s*11),1.45,hair,muscle,1)
 if(f.swelling>.02)ball(H(14,-2,s*9),[2.2,1.6+f.swelling*3,4],0x813926)
 if(f.cuts>.06)rod(H(14,6,s*11),H(14,6-f.cuts*10,s*12),.86,0x781716)
 }
 if(spar){
 let pad=f.id&&!training?0x114390:0xf0f0eb
 ball(H(-12,2,0),[13,22,19],pad)
 part(band,P(H(0,12,0)),[23,6,20],pad,q,.42)
 for(let s of [-1,1]){
 ball(H(0,0,s*18),[13,18,5],pad)
 ball(H(3,0,s*22.2),[5.7,7,.98],ink)
 rod(H(8,-7,17*s),H(16,-17,9*s),5.5,pad,muscle,4)
 }
 rod(H(15,-19,-12),H(15,-19,12),5,pad,muscle,4)
 }
 for(let {i,thigh,knee,ankle,shoulder,elbow,hand} of a.limbs){
 let hem=mix(thigh,knee,.49)
 rod(hem,thigh,25.4,kit,shorts,1,24.3)
 ball(at(thigh,0,-3,0),[23,17,21],kit,Q(a.angle),.72)
 rod(mix(hem,thigh,-.035),mix(hem,thigh,.07),26.7,stripe,band,0,25.7)
 let footQ=Q(-i*.18)
 ball(at(ankle,11,-4,0),[21,7.6,9.3],spar?ink:skin,footQ)
 ball(at(ankle,23,-6,0),[11,5.9,10],spar?ink:skin,footQ)
 ball(ankle,[9,10,8.4],ink)
 shadow(f.id*3+(i===1?1:2),ankle,ankle[1]<27?79:0,49)
 rod(mix(knee,ankle,.68),ankle,10,ink)
 for(let j of [.22,.63])rod(mix(knee,ankle,j),mix(knee,ankle,j+.11),j<.5?15.6:13.9,ink)
 let shin=V(sub(P(knee),P(ankle))),length=shin.length(),sy=shin.normalize()
 let sz=V(side(a.axis)).applyQuaternion(fall),sx=sy.clone().cross(sz).normalize()
 if(sx.dot(V(a.axis))<0)sx.negate()
 sz=sx.clone().cross(sy).normalize()
 let shinq=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(sx,sy,sz))
 let mount=V(P(mix(ankle,knee,.49))).addScaledVector(sx,6)
 part(padGeo,mount.toArray(),[1,length*.49,1],white,shinq,.53)
 ball(at(ankle,18,-.4,0),[19,6,9.5],white,footQ)
 let dir=V(sub(P(hand),P(elbow))).normalize()
 let gloveQ=new T.Quaternion().setFromUnitVectors(Y,dir).multiply(q)
 part(gloves[i===-1?0:1],V(P(hand)).addScaledVector(dir,4).toArray(),[.89,.81,.88],training?0x141519:f.id?0x171b22:0x401820,gloveQ,.41)
 for(let j=0;j<4;j++)rod(mix(elbow,hand,.23+j*.055),mix(elbow,hand,.29+j*.055),12.4+j*.22,white,band)
 rod(mix(elbow,hand,.46),mix(elbow,hand,.62),13.8,ink)
 rod(mix(elbow,hand,.49),mix(elbow,hand,.51),14,white)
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
 training=!!g.training;gRival=g.rival||1;spar=g.spar||false;far=quality===0||radius>1210
 for(let b of batches.values())b.count=0
 flash.material.opacity=.65+.23*Math.sin(g.time*4);rim.intensity=2.8+.17*Math.sin(g.time*1.5)
 let [a,b]=g.fighters;triangles=0;body(a,b,g.time);counts[0]=triangles+(far?9184:36736);triangles=0;body(b,a,g.time);counts[1]=triangles+(far?9184:36736)
 for(let b of batches.values()){b.instanceMatrix.needsUpdate=true;b.instanceColor.needsUpdate=true}
 let center=V(mix(a.p,b.p,.5));center.y=menu?158:192
 let axis=unit(sub(b.p,a.p)),theta=menu?-.29+.11*Math.sin(g.time*.5):[.18,.74,-.62][angle]
 let dir=add(mul(side(axis),Math.cos(theta)),mul(axis,Math.sin(theta)))
 radius+=(Math.max(menu?675:840,gap(a,b)*1.13+285,(menu?970:1160)/camera.aspect)-radius)*clamp(dt*8)
 if(menu&&camera.aspect>1.18)center.addScaledVector(V(axis),-radius*camera.aspect*.123)
 camera.position.copy(center).addScaledVector(V(dir),radius)
 camera.position.y+=radius*(angle===2&&!menu?.44:.167)+Math.sin(g.time*194)*shake
 camera.lookAt(center);shake*=Math.exp(-dt*20)
 spray=spray.filter(p=>p.age<.33).slice(-96);drops.count=0
 for(let p of spray){p.age+=dt;p.p.addScaledVector(p.v,dt);p.v.y-=560*dt;temp.position.copy(p.p);temp.scale.setScalar(1.35);temp.updateMatrix();drops.setMatrixAt(drops.count++,temp.matrix)}
 drops.instanceMatrix.needsUpdate=true
 compose(scene,camera,radius,settings)
 }
 return {draw,counts,settings,impact,qualitySet,camera:()=>angle=(angle+1)%3}
}
