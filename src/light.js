import * as T from 'three'

// Screen-space contact shading. Work in camera coordinates so depth falloff
// stays in scene units when orbiting or zooming.
export function lighting(renderer,camera){
  const scene=new T.Scene()
  const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const target=new T.WebGLRenderTarget(1,1,{
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),
    samples:Math.min(4,renderer.capabilities.maxSamples),
    colorSpace:T.SRGBColorSpace
  })
  const uniforms={
    albedo:{value:target.texture},depth:{value:target.depthTexture},
    inverseProjection:{value:camera.projectionMatrixInverse},size:{value:new T.Vector2()},
    focal:{value:1}
  }
  const mat=new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 coord;
    void main(){coord=uv; gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 coord;
    uniform sampler2D albedo,depth;
    uniform vec2 size;
    uniform mat4 inverseProjection;
    uniform float focal;
    vec3 xyz(vec2 uv){
      vec4 p=inverseProjection*vec4(uv*2.-1.,texture2D(depth,uv).r*2.-1.,1.);
      return p.xyz/p.w;
    }
    void main(){
      vec3 base=texture2D(albedo,coord).rgb;
      vec3 p=xyz(coord);
      vec3 n=normalize(cross(dFdx(p),dFdy(p))+vec3(0.,0.,1e-8));
      float ao=0.;
      float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      if(-p.z<84.){
        float angle=6.28318*noise;
        vec2 dir=vec2(cos(angle),sin(angle));
        float nearRadius=clamp(focal/max(1.,-p.z)*.95,6.,54.);
        for(int i=0;i<16;++i){
          float r=(float(i)+.5)/16.;
          float px=1.6+nearRadius*r*r;
          vec3 delta=xyz(coord+dir*px/size)-p;
          float d=length(delta);
          ao+=max(0.,dot(n,delta)-.014-.04*d)*max(0.,1.-d*.63)/(d+.007);
          dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
        }
      }
      vec3 c=base*max(.48,1.-ao*.122);
      c=(c-.17)*1.055+.17;
      c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.065);
      gl_FragColor=vec4(max(c,vec3(.002)),1.);
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(noise-.5)/250.;
    }`
  })
  scene.add(new T.Mesh(new T.PlaneGeometry(2,2),mat))
  const size=uniforms.size.value
  return (world,flat)=>{
    renderer.getDrawingBufferSize(size)
    if(flat){
      renderer.render(world,camera)
      return
    }
    if(size.x!==target.width||size.y!==target.height)target.setSize(size.x,size.y)
    uniforms.focal.value=size.y*.5*camera.projectionMatrix.elements[5]
    renderer.setRenderTarget(target)
    renderer.render(world,camera)
    renderer.setRenderTarget(null)
    renderer.render(scene,ortho)
  }
}
