import * as T from 'three'
import {clamp} from './combat.js'
const V=a=>new T.Vector3(...a),Y=V([0,1,0]),Z=V([0,0,1]),one=V([1,1,1])
const {sin,cos,PI,exp,abs}=Math
function bell(x,c,w){return exp(-(((x-c)/w)**2))}
function curve(p,t){
 let i=1
 while(i<p.length-1&&p[i][0]<t)i++
 let a=p[i-1],b=p[i],x=clamp((t-a[0])/(b[0]-a[0]))
 return a[1]+(b[1]-a[1])*x
}
// Shared packed occlusion / roughness and separate albedo and tangent-space normals.
export function finish(size,gear){
 let n=size*size,albedo=new Uint8Array(n*4),normal=new Uint8Array(n*4),orm=new Uint8Array(n*4)
 let seed=341,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let i=0;i<n;i++){
 let j=i*4,u=i%size,v=i/size|0,grain=rand()-.5,thread=gear?((u+v)%5===0?1:0):0
 let wet=!gear&&rand()<.031,dye=gear?239+grain*21-thread*16:243+grain*16
 albedo[j]=dye+4;albedo[j+1]=dye;albedo[j+2]=dye-2;albedo[j+3]=255
 normal[j]=128+grain*(gear?45:24);normal[j+1]=128+(rand()-.5)*(gear?43:24);normal[j+2]=254;normal[j+3]=255
 orm[j]=246+grain*14-thread*19;orm[j+1]=wet?52:216+grain*48;orm[j+2]=0;orm[j+3]=255
 }
 function texture(bytes,srgb){
 let t=new T.DataTexture(bytes,size,size)
 if(srgb)t.colorSpace=T.SRGBColorSpace
 t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true
 return t
 }
 const packed=texture(orm)
 return {map:texture(albedo,true),normalMap:texture(normal),roughnessMap:packed,aoMap:packed}
}
// Bone rest coordinates are in vertical strips. Each strip has a continuous
// surface across its bend and a helper at the bend to preserve joint volume.
function surface(stocky,lod){
 let pos=[],uv=[],indices=[],weights=[],ids=[],colors=[],edges=[]
 function strip(segments,rows,sample){
 let start=pos.length/3,cols=segments/lod
 for(let j=0;j<=rows/lod;j++)for(let i=0;i<=cols;i++){
 let t=j*lod/rows,a=2*PI*i/cols,[x,y,z,b0,b1,w,shade=1]=sample(t,a)
 pos.push(x,y,z);uv.push(i/cols,t);ids.push(b0,b1,0,0);weights.push(1-w,w,0,0);colors.push(shade,shade,shade)
 let k=start+j*(cols+1)+i
 if(i===0)edges.push([k,k+cols])
 if(i<cols&&j<rows/lod)indices.push(k,k+cols+1,k+1,k+1,k+cols+1,k+cols+2)
 }}
 // Pelvis, external obliques, rib cage, pectorals, traps and neck.
 strip(80,76,(t,a)=>{
 let y=t*144-9,u=cos(a),v=sin(a),h=abs(v)
 let width=curve([[0,27],[.18,29],[.29,25],[.5,30],[.68,37],[.79,39],[.84,33],[.91,15],[1,12]],t)
 let depth=curve([[0,22],[.17,20],[.34,18],[.6,22],[.76,23],[.87,18],[.92,13],[1,12]],t)
 let chest=bell(y,89,14)*bell(h,.45,.39),absMuscle=0
 for(let r=0;r<4;r++)absMuscle+=bell(y,33+12*r,6.8)*bell(h,.32,.28)
 let oblique=bell(h,.78,.21)*bell(y,54,23),groove=bell(v,0,.065)*bell(y,68,39)
 let back=bell(h,.58,.35)*bell(y,87,23)+.53*bell(h,.37,.22)*bell(y,61,24)
 depth+=u>0?6.7*chest+3.1*absMuscle+4.4*oblique-1.9*groove:4.6*back-2.8*groove
 width*=stocky?1.055:.966
 let k=clamp(y/52.5,0,2.99),i=Math.floor(k)
 return [u*depth*(stocky?1.06:1),y,v*width,i,i+1,k-i,1-.13*groove-.15*bell(y,75,3)*Math.max(0,u)]
 })
 // Facial planes, temples, ear line, chin, brow ridge, sockets and nose bridge.
 strip(64,52,(t,a)=>{
 let y=t*46-23,u=cos(a),v=sin(a),h=abs(v)
 let r=curve([[0,0],[.035,.38],[.13,.69],[.32,.89],[.49,.98],[.69,1],[.82,.92],[.94,.61],[.99,.28],[1,0]],t)
 let z=15.8*v*r,x=u*r*(u>0?17.6:20)+6*bell(t,.09,.18)
 let socket=bell(y,1,3)*bell(h,.42,.24)*Math.max(u,0)
 if(u>0)x+=5.8*bell(y,-4,6)*bell(v,0,.16)+1.4*bell(y,5,2)+1.6*bell(y,-5,4)*bell(h,.56,.27)-2.5*socket
 return [x,y,z,4,4,0,1-.4*socket-.2*bell(y,-8,2)*bell(v,0,.25)]
 })
 for(let limb=0;limb<4;limb++){
 let arm=limb<2,l=arm?55:82,base=5+limb*4
 strip(40,56,(t,a)=>{
 let u=cos(a),v=sin(a)
 let width=arm?curve([[0,0],[.038,10],[.102,15.8],[.18,15],[.29,12.7],[.39,13.2],[.52,10],[.56,9.3],[.65,11.9],[.75,10.6],[.93,7.3],[1,6.8]],t):
 curve([[0,13],[.12,19],[.24,18],[.37,14],[.46,11],[.5,11.7],[.55,10],[.67,12.4],[.73,11.5],[.9,7],[1,6.8]],t)
 let y=t*(2*l+(arm?15:0))-(arm?15:0)
 let contour=arm?2.1*bell(t,.36,.115)*u*u+1.5*bell(t,.14,.08):2.7*bell(t,.24,.14)*Math.max(u,0)+3.4*bell(t,.67,.1)*Math.max(-u,0)
 if(!arm&&t<.265){width*=.69+.31*clamp((t-.203)/.062);contour*=clamp((t-.22)/.06)}
 let r=(width+contour)*(stocky?1.05:.98)
 let k=clamp((y-l)/13+1,0,2),i=Math.min(1,Math.floor(k)),w=k-i
 return [r*u,y,width*v*(stocky?1.05:.98),base+i,base+i+1,w*w*(3-2*w),1-.1*bell(t,.53,.04)]
 })
 }
 let mesh=new T.BufferGeometry()
 for(let [key,data,size] of [['position',pos,3],['uv',uv,2],['color',colors,3],['skinWeight',weights,4]])mesh.setAttribute(key,new T.Float32BufferAttribute(data,size))
 mesh.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));mesh.setIndex(indices);mesh.computeVertexNormals()
 const normal=mesh.attributes.normal
 for(let [a,b] of edges){let n=new T.Vector3().fromBufferAttribute(normal,a).add(new T.Vector3().fromBufferAttribute(normal,b)).normalize();normal.setXYZ(a,n.x,n.y,n.z);normal.setXYZ(b,n.x,n.y,n.z)}
 return mesh
}
export function physique(scene,stocky,maps,ao){
 const vest={value:0}
 let material=new T.MeshStandardMaterial({...maps,vertexColors:true,roughness:.51,side:T.DoubleSide})
 material.onBeforeCompile=shader=>{
 ao(shader)
 // The singlet follows the same deformation as the underlying torso.
 shader.uniforms.vest=vest
 shader.vertexShader='uniform float vest; varying vec3 tailoring;\\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 tailoring=skinIndex.x<3.5?position:vec3(0.,-80.,0.);
 if(vest>.5 && skinIndex.x<3.5 && position.y>12. && position.y<105.){
 float fold=.48*cos(position.z*.58+position.y*.13)+.29*sin(position.y*.7+position.z*.24);
 transformed.xz*=1.+(.05+.026*fold)*(1.-smoothstep(68.,105.,position.y));
 }`)
 shader.fragmentShader='uniform float vest; varying vec3 tailoring;\\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 vec3 v=tailoring;
 float hem=mix(112.,92.,exp(-v.z*v.z/165.)*smoothstep(-2.,12.,v.x));
 float edge=min(hem-v.y,46.-abs(v.z)-19.*smoothstep(64.,100.,v.y));
 float jersey=vest*smoothstep(-.35,.35,edge)*smoothstep(10.,11.,v.y);
 float stitch=1.-smoothstep(.85,1.35,abs(edge-1.6));
 float knit=.92+.05*sin(3.2*v.y)+.025*cos(4.5*v.z);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.214,.007,.012)*knit*(1.-stitch*.55),jersey);
 roughnessFactor=mix(roughnessFactor,.84,jersey);`)
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
 float edgeLight=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
 outgoingLight+=diffuseColor.rgb*vec3(.35,.115,.065)*edgeLight;
 #include <opaque_fragment>`)
 }
 let lod=[surface(stocky,1),surface(stocky,2)]
 const skin=new T.SkinnedMesh(lod[0],material),bones=[],parents=[],world=[]
 function bone(name,parent){
 let b=new T.Bone();b.name=name;b.matrixAutoUpdate=false
 ;(bones[parent]||skin).add(b);bones.push(b);parents.push(parent);world.push(new T.Matrix4())
 }
 bone('Pelvis',-1);bone('Spine',0);bone('Thorax',1);bone('Neck',2);bone('Head',3)
 for(let i=0;i<4;i++){
 let arm=i<2,b=5+4*i
 ;(arm?['UpperArm','Elbow','Forearm','Wrist']:['Thigh','Knee','Shin','Foot']).forEach((name,j)=>bone(name+(i%2?'R':'L'),j?b+j-1:arm?2:0))
 }
 skin.bind(new T.Skeleton(bones));skin.frustumCulled=false;skin.castShadow=skin.receiveShadow=true;scene.add(skin)
 function frame(i,p,q,scale=1,y=0){
 let m=world[i].compose(p,q,new T.Vector3(1,scale,1))
 if(y)m.multiply(new T.Matrix4().makeTranslation(0,-y,0))
 const local=bones[i].matrix
 if(i)local.copy(world[parents[i]]).invert().multiply(m);else local.copy(m)
 bones[i].matrixWorldNeedsUpdate=true
 }
 return function update(a,P,Q,col,far,training){
 vest.value=training?1:0
 skin.geometry=lod[Number(far)];material.color.set(col)
 let pelvis=V(P(a.hip)),top=V(P(a.chest)),head=V(P(a.head)),axis=top.clone().sub(pelvis)
 let up=axis.clone().normalize(),torso=new T.Quaternion().setFromUnitVectors(Y.clone().applyQuaternion(Q()),up)
 for(let i=0;i<3;i++)frame(i,pelvis,torso.clone().multiply(Q(a.angle+(a.shoulderAngle-a.angle)*i/2)),axis.length()/105)
 let neck=head.clone().sub(top)
 frame(3,top,new T.Quaternion().setFromUnitVectors(Y,neck.clone().normalize()).multiply(new T.Quaternion().setFromAxisAngle(Y,Math.atan2(-a.axis[2],a.axis[0]))),neck.length()/45,105)
 frame(4,head,Q())
 for(let j=0;j<4;j++){
 let l=a.limbs[j%2],arm=j<2,b=5+4*j,n=arm?55:82
 let [p,c,e]=(arm?[l.shoulder,l.elbow,l.hand]:[l.thigh,l.knee,l.ankle]).map(v=>V(P(v)))
 let u=c.clone().sub(p),v=e.clone().sub(c),side=Z.clone().applyQuaternion(Q())
 function align(d){
 let y=d.clone().normalize(),x=y.clone().cross(side)
 if(x.lengthSq()<.001)x.set(1,0,0)
 x.normalize();return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,x.clone().cross(y)))
 }
 let q=align(u),r=align(v)
 frame(b,p,q,u.length()/n);frame(b+1,c,q.clone().slerp(r,.5),1,n);frame(b+2,c,r,v.length()/n,n);frame(b+3,e,arm?r:Q())
 }
 }
}
