import * as T from 'three'
// Single composite pass. Depth separates the audience from the ring.
export function pipeline(renderer){
 const rt=new T.WebGLRenderTarget(1,1,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType})
 rt.depthTexture=new T.DepthTexture(1,1)
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const uniforms={frame:{value:rt.texture},depth:{value:rt.depthTexture},texel:{value:new T.Vector2()},focus:{value:800},grade:{value:true},bloom:{value:true},dof:{value:false}}
 const mat=new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,
 vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`
 uniform sampler2D frame,depth;
 uniform vec2 texel;
 uniform float focus;
 uniform bool grade,bloom,dof;
 varying vec2 coord;
 void main(){
 vec3 c=texture2D(frame,coord).rgb;
 float d=texture2D(depth,coord).r;
 float z=38400./(4800.-d*4792.);
 float blur=dof?smoothstep(220.,800.,z-focus):0.;
 vec3 halo=vec3(0.),avg=vec3(0.);
 if(bloom||blur>.0){
 for(int i=0;i<12;i++){
 float a=float(i)*2.399963;
 vec2 v=vec2(cos(a),sin(a))*texel*sqrt(float(i)+1.);
 vec3 sampleColor=texture2D(frame,coord+v*2.).rgb;
 avg+=sampleColor;halo+=max(vec3(0.),sampleColor-1.1);
 }
 c=mix(c,avg/12.,blur*.85);
 if(bloom)c+=halo*.014;
 }
 if(grade){
 c=c*vec3(1.05,1.,.958)+vec3(.001,.003,.008);
 c*=1.-.25*dot(coord-.5,coord-.5);
 }
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`})
 scene.add(new T.Mesh(new T.PlaneGeometry(2,2),mat))
 const size=new T.Vector2()
 return (world,view,radius,settings)=>{
 if(!settings.grade&&!settings.dof&&!settings.bloom){renderer.render(world,view);return}
 renderer.getDrawingBufferSize(size);rt.setSize(size.x,size.y)
 uniforms.texel.value.set(1/size.x,1/size.y);uniforms.focus.value=radius
 for(let k of ['grade','bloom','dof'])uniforms[k].value=settings[k]
 renderer.setRenderTarget(rt);renderer.render(world,view);renderer.setRenderTarget(null);renderer.render(scene,camera)
 }
}
