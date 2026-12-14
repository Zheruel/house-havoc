const sceneReady=()=>window.dispatchEvent(new Event("materials-loaded"))
import * as T from 'three'
import {V,batch,texture,rand,pick,clamp} from './shapes.js'
const {sin,cos,PI}=Math
const loader=new T.TextureLoader()
function material(name,x=1,y=1){
  const m=loader.load('./materials/'+name+'.webp',()=>{sceneReady()})
  m.colorSpace=T.SRGBColorSpace;m.wrapS=m.wrapT=T.RepeatWrapping;m.repeat.set(x,y);m.anisotropy=6
  return m
}
const beach=x=>Math.exp(-(((x-36)/14)**4))
const coast=x=>14.7+sin(x*.26)*.82+sin(x*1.25)*.21+sin(x*.06)*2+beach(x)*5
export function ground(x,z){
  const hill=Math.max(-z-25,0)
  return -.025+clamp((-z-1)*.19,0,1.46)+hill*(.14+.047*sin(x*.047)+.023*sin(z*.09))
    +clamp(hill/60,0,1)*(sin(x*.05+z*.08)*3+sin(z*.19+x*.12))
    -Math.max(0,z-coast(x))*(.45-.29*beach(x))
}
export function world(scene){
  scene.fog=new T.FogExp2(0xb9c2c8,.0047)
  const env=material('kloofendal_overcast_puresky')
  env.mapping=T.EquirectangularReflectionMapping
  scene.background=env
  scene.environment=env
  scene.environmentIntensity=.38
  scene.backgroundIntensity=1.16
  const sun=new T.DirectionalLight(0xffeed9,1.63)
  sun.position.set(-25,30,17)
  sun.castShadow=true
  sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{left:-29,right:29,top:25,bottom:-25,near:.1,far:90})
  sun.shadow.normalBias=.021;sun.shadow.bias=-.00015;sun.shadow.radius=3
  scene.add(sun,new T.HemisphereLight(0xe4eeff,0xd1c4b8,1.37))
  const water=new T.Mesh(new T.PlaneGeometry(1100,1100),new T.ShaderMaterial({
    uniforms:{time:{value:0},cloud:{value:env}},
    vertexShader:`varying vec3 p; void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec3 p; uniform float time;uniform sampler2D cloud;
    float hash(vec2 p){return fract(sin(dot(mod(p,1000.),vec2(12.99,76.21)))*43758.54);}
    float noise(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),u.x),u.y);}
    void main(){
      vec2 uv=p.xz*vec2(2.,16.);
      float d=distance(cameraPosition,p);
      float a=noise(uv+time*.64)+noise(uv*.74-time*.75)-1.;
      float b=noise(p.xz*vec2(.65,4.)+time*.4);
      vec3 r=reflect(normalize(p-cameraPosition),normalize(vec3(a*.09,1.,a*.18+b*.06)));
      vec3 sky=texture2D(cloud,vec2(atan(r.z,r.x)*.159+.5,asin(r.y)*.318+.5)).rgb;
      vec3 col=mix(vec3(.016,.052,.065),sky,.24+.26*pow(1.-abs(r.y),3.))*(.91+a*.58+b*.14);
      col=mix(col,vec3(.39,.46,.54),smoothstep(70.,310.,d));
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`
  }))
  water.rotation.x=-PI/2;water.position.y=-.44;scene.add(water)
  let grassMesh
  function terrain(w,h,n,m,z0,fn,tex,tint){
    const g=new T.PlaneGeometry(w,h,n,m).rotateX(-PI/2).translate(0,0,z0)
    const v=g.attributes.position
    const colors=[]
    for(let i=0;i<v.count;i++){
      const x=v.getX(i),z=v.getZ(i)
      v.setY(i,fn(x,z))
      const c=new T.Color(tint).multiplyScalar(.92+.09*sin(.36*x+.43*z)+.045*sin(z*1.3-x))
      colors.push(...c.toArray())
    }
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
    const o=new T.Mesh(g,new T.MeshStandardMaterial({map:tex,vertexColors:true,roughness:1}))
    o.receiveShadow=true;scene.add(o);if(!grassMesh)grassMesh=o
  }
  terrain(400,216,420,236,-78,ground,material('grass_ground',68,37),0xe0ffbb)
  terrain(680,210,160,50,-189,(x,z)=>ground(x,z)-4+sin(x*.028)*4,material('aerial_grass_rock',16,6),0x92b7ac)
  terrain(720,170,170,50,235,(x,z)=>-2+(z-150)*(.19+.067*sin(.038*x)+.06*cos(x*.021+z*.05)),material('aerial_grass_rock',29,7),0x688272)
  const {put,finish}=batch(scene)
  const clusters={}
  function plant(name,x,y,z,w,h,shade=1){
    const list=clusters[name]??=[]
    list.push({x,y,z,w,h,shade})
  }
  function tree(x,z,h,pine=true,y=ground(x,z)){
    plant(pine?'fir':'tree_small_02',x,y-.15,z,h*(pine?rand(.48,.74):rand(.64,1.09)),h,rand(.85,1.6))
  }
  for(let i=0;i<640;i++){
    const x=rand(-180,180),z=pick([rand(-118,-93),rand(-42,-27),rand(-74,-66)])
    if(Math.sin(x*.15+z*.04)>.47&&z>-90||z>-49&&Math.abs(x)<20)continue
    tree(x,z,rand(6,16),rand()<.52)
  }
  for(let i=0;i<210;i++){
    const x=rand(-158,158)
    if(x>-18&&x<17||x>24&&x<50||x>60&&x<84)continue
    tree(x,rand(-11,10),rand(5,13),i%3===0)
  }
  for(let i=0;i<320;i++){
    const x=rand(-165,165),z=rand(160,180)
    tree(x,z,rand(5,12),true,(z-150)*.12)
  }
  tree(-17.7,4.7,9,false);tree(-18.9,1,11);tree(18,-4,9,false)
  tree(-5.3,-9.6,6.6);tree(-5.3,-9.45,6.4);tree(3.2,-9.4,6);tree(-16.8,-10,5.2)
  function shrub(x,y,z,r){
    plant('tree_small_02',x,y-r*.6,z,r*1.98,r*1.95,1.7)
    for(let i=0;i<3;i++)plant('shrub_02',x+rand(-.18,.18),y-.07,z+rand(-.32,.32),r*3.3,r*rand(1.6,2.1),2.6)
  }
  for(let i=0;i<280;i++){
    const x=rand(-45,98),z=rand(-10,14)
    if(Math.abs(x)>17&&(x<23||x>49))shrub(x,ground(x,z),z,rand(.5,1.43))
  }
  for(let i=0;i<310;i++){
    const x=rand(-114,114),z=rand(-25,-22)
    shrub(x,ground(x,z),z,rand(.7,1.85))
  }
  for(let i=0;i<48;i++){
    const x=rand(-15,16),z=rand(9.9,14)
    plant('shrub_02',x,0,z,rand(.3,.7),.13,1.7)
  }
  function paving(x,y,z,w,d,name='gravel_road',color=0xc4b49e){
    const m=material(name,w/4,d/4)
    if(name==='gravel_road')m.colorSpace=T.NoColorSpace
    const p=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshStandardMaterial({map:m,color}))
    p.position.set(x,y,z);p.rotation.x=-PI/2;p.receiveShadow=true;scene.add(p)
  }
  paving(-11,1.46,-11.45,9,4.9,'gravel_road',0xc3c5ce)
  paving(0,1.49,-15.6,358,4,'asphalt_02',0xd1d2d3)
  paving(0,1.47,-20,358,4,'gravel_road',0x938e8e)
  for(const z of [-19.32,-20.68])put('cube',0,1.66,z,358,.14,.08,0x645b51)
  for(let i=-197;i<197;i++)put('cube',i*.78,1.53,-20,.28,.14,2.7,0x493f3b)
  for(let i=-7;i<=7;i++){
    put('cube',i*24+5,4.87,-21.65,.13,7,.13,0x5e645e)
    put('cube',i*24+5,7.87,-20.73,.08,.08,2.35,0x585956)
  }
  const cable=put('cube',0,7.73,-20,355,.027,.027,0x343b3c)
  for(let i=0;i<40;i++)for(const y of [1.73,2.03])put('cube',-4+i*.52,y,-11.4,.52,.24,.13,0x786c5d)
  for(let i=0;i<16;i++)put('pole',-4+i*1.35,1.78,-11.4,.08,.82,.08,0x584337)
  for(let i=0;i<14;i++)shrub(rand(4,16),1.4,rand(-10.8,-9.7),rand(.35,.8))
  // Beach court, bathing pontoon, short stone breakwater and boat basin.
  paving(35,.008,6,16,8,'gravel_road',0xffe6c6)
  for(const z of [1.65,10.35])put('pole',35,1.23,z,.065,2.55,.065,0xe3aa38)
  for(let j=0;j<13;j++)put('cube',35,2.45-j*.074,6,.019,.016,8.7,j?0x43423c:0xffbd3d)
  for(let j=0;j<86;j++)put('cube',35,2,1.7+j*.1,.01,.9,.011,0x444441)
  // Follow the bank with a continuous strip of shingle and an inland footpath.
  function strip(a,b,step,position,width,materialName,tint){
    const xyz=[],uv=[],indices=[]
    const rows=25
    for(let i=0;i<=Math.round((b-a)/step);i++){
      const x=a+i*step
      for(let t=0;t<rows;t++){
        const sign=t*2/(rows-1)-1
        const z=position(x)+sign*width(x)
        xyz.push(x,ground(x,z)+.081,z);uv.push(x/4,sign*.55)
        const j=rows*i+t
        if(i&&t)indices.push(j-rows-1,j-rows,j-1,j-1,j-rows,j)
      }
    }
    const geo=new T.BufferGeometry()
    geo.setIndex(indices);geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.computeVertexNormals()
    const map=material(materialName);map.colorSpace=T.NoColorSpace
    const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({map,color:tint,side:T.DoubleSide}))
    mesh.receiveShadow=true;scene.add(mesh)
  }
  strip(21,51,.2,x=>coast(x)+.08,x=>1.4+1.5*beach(x)+.24*sin(x*2),'gravel_road',0xead8b4)
  strip(22,52,.25,x=>12+1.8*cos((x-34)*.21),()=>.56,'gravel_road',0xc9c3aa)
  for(const x of [25.8,31,42.5]){
    const z=10.6+1.8*cos((x-34)*.21)
    for(const side of [-.7,.7])put('cube',x+side,.23,z,.13,.5,.5,0x353439)
    put('cube',x,.53,z,1.96,.14,.56,0x967f63)
    put('cube',x,.78,z-.24,1.96,.34,.1,0x82715d)
  }
  for(const [x,z] of [[24,1],[23,7],[44,-1],[49,8],[53,12],[26,12],[60,13]])tree(x,z,rand(6,10),false)
  for(let i=0;i<140;i++){
    const x=rand(20,50),z=coast(x)+rand(-1.6,1.7)
    const s=rand(.05,.21)
    put('stone',x,ground(x,z)+.043,z,s*1.3,s,s*1.1,0x89857e)
  }
  for(let i=0;i<4;i++){
    const z=24+i*2.6
    put('bush',36,-.37,z,.17,.19,.17,0xd58432)
  }
  for(const x of [42.25,45.75]){
    put('cube',x,.26,24,.065,.09,2.4,0x697077)
    for(const z of [22.8,25.2])put('pole',x,.17,z,.05,.38,.05,0x6a6e71)
  }
  put('cube',44,-.13,24,4,.54,3,0xe4e1d5)
  for(const x of [42,46])put('pole',x,.26,24,.055,1.75,.055,0x55585a)
  for(let i=0;i<100;i++)put('stone',rand(24,36),-.33,rand(29,30),.74,rand(.3,.74),.7,0x79786e,rand(0,4))
  for(let i=0;i<112;i++)put('stone',62+i*.213,-.16,26+rand(-.6,.6),rand(.55,1.23),rand(.53,.87),rand(.66,1.42),pick([0x838071,0x726d60,0x9a9284]),rand(-1,1))
  for(const x of [64,73,82]){
    put('cube',x,-.21,17,1.55,.58,14,0x897566)
    for(let j=0;j<3;j++){
      const z=15+j*3
      put('cube',x+3.6,-.05,z,4.3,.8,1.8,pick([0xeaece8,0x39536b,0xf4efe1]))
      put('bush',x+4.8,.05,z,1.54,.56,.89,0xe4e4dc)
      put('cube',x+3.6,.64,z,1.6,.74,1.51,0xe9e9df)
      put('cube',x+4.32,.73,z,.26,.45,1.55,0x2d4556)
    }
  }
  for(const [x,z] of [[-43,-3],[55,3],[32,-42],[-14,-58],[-47,-51],[18,-88],[70,-75],[-76,-34],[-83,0],[103,0]]){
    const y=ground(x,z)
    put('cube',x,y+1,z,11,5,7,pick([0xbeb9ac,0xe5ded0,0x7d3527,0x794131]))
    for(const k of [-1,1])put('cube',x,y+4.22,z+k*1.85,11.8,.33,4.12,0x41444a,0,k*.4)
    for(let j=-4;j<=4;j+=2)put('cube',x+j,y+1.85,z+3.52,1,1.6,.16,0x30363c)
  }
  function planter(x,z,u,v,h){
    const len=Math.hypot(u-x,v-z),yaw=Math.atan2(z-v,u-x),n=Math.ceil(len/.87)
    for(let j=0;j<n;j++){
      const t=(j+.5)/n,X=x+(u-x)*t,Z=z+(v-z)*t
      put('cube',X,h/2,Z,len/n-.01,h,.36,pick([0xd4c4a9,0xd2c6af,0xe3d5bf]),yaw)
      put('cube',X,h,Z,len/n,.06,.42,0xf0dec8,yaw)
      put('cube',X-sin(yaw)*.59,(h-.08)/2,Z-cos(yaw)*.59,len/n,h-.08,.85,0x739637,yaw)
      if(rand()<.24)shrub(X-sin(yaw)*.58,h-.05,Z-cos(yaw)*.58,rand(.28,.65))
    }
  }
  for(let j=0;j<2;j++){
    const h=.73-j*.37
    planter(-16.7,8+j,-6+j,8+j,h);planter(-6+j,8+j,-6+j,6+j,h)
    planter(-6+j,6+j,-3+j,4+j,h);planter(-3+j,4+j,4.91,4+j,h)
    planter(7.13,2+j,16.3,2+j,h)
  }
  for(let i=0;i<550;i++){
    const x=rand(-65,67),z=coast(x)+rand(-.35,1.38),r=rand(.07,.43)
    if(beach(x)>.55)continue
    put('stone',x,ground(x,z)-.1,z,r*1.5,r*.84,r,pick([0x737973,0x99978c,0xb8ac93]),rand(0,5))
  }
  for(let j=0;j<42;j++)put('cube',-6,.085,12+j*.208,1.86,.13,.197,pick([0x806854,0x8e7158,0x8d7562]))
  for(const x of [-6.88,-5.12])for(const z of [12,16,20.45]){
    put('pole',x,-.45,z,.089,1.66,.089,0x554535)
    put('pole',x,.39,z,.1,.047,.1,0x92877a)
  }
  // Shade the ground at the bases of trees and the terrace.
  const grass=grassMesh.geometry.attributes
  for(let i=0;i<grass.position.count;i++){
    const x=grass.position.getX(i),z=grass.position.getZ(i)
    let weight=1
    if(z<12&&Math.abs(x)<17){
      const edge=x<-6?9:x<5?5:x<7?4.7:3
      if(z>0&&z<edge+1)weight=.61+.34*clamp(z-edge,0,1)
    }
    if(z<15&&z>-11&&Math.abs(x)>16&&Math.abs(x)<23)weight*=.69
    if(z<-26)weight*=.97+.16*sin(.26*z)+.045*sin(.32*x+.14*z)
    grass.color.setXYZ(i,grass.color.getX(i)*weight,grass.color.getY(i)*weight,grass.color.getZ(i)*weight)
  }
  finish()
  const groups=[]
  for(const [name,list] of Object.entries(clusters)){
    const map=material(name)
    map.wrapS=map.wrapT=T.ClampToEdgeWrapping
    const geo=new T.PlaneGeometry().translate(0,.5,0)
    const mat=new T.MeshBasicMaterial({map,alphaTest:.33,side:T.DoubleSide,alphaToCoverage:true})
    const mesh=new T.InstancedMesh(geo,mat,list.length)
    mesh.castShadow=true;mesh.frustumCulled=false
    const dummy=new T.Object3D()
    list.forEach(({x,y,z,w,h,shade},i)=>{
      dummy.position.set(x,y,z);dummy.scale.set(w,h,1);dummy.updateMatrix()
      mesh.setMatrixAt(i,dummy.matrix)
      mesh.setColorAt(i,new T.Color(shade,shade,shade))
    })
    groups.push({mesh,list})
    scene.add(mesh)
  }
  let prev=10,lastDist=0
  return time=>{
    water.material.uniforms.time.value=time
    const v=scene.userData.camera.position
    const alpha=v.z<-18&&v.length()<64
    if(alpha!==cable.hidden){
      cable.hidden=alpha
      cable.mesh.setMatrixAt(cable.index,alpha?new T.Matrix4().makeScale(0,0,0):cable.matrix)
      cable.mesh.instanceMatrix.needsUpdate=true
    }
    const a=Math.atan2(v.x,v.z)
    if(Math.abs(a-prev)<.003&&Math.abs(v.length()-lastDist)<.25)return
    lastDist=v.length()
    prev=a
    for(const {mesh,list} of groups){
      const arr=mesh.instanceMatrix.array
      list.forEach(({x,y,z,w,h},i)=>{
        const dep=x*sin(a)+z*cos(a)
        if(dep>12&&Math.abs(x*cos(a)-z*sin(a))<18&&dep<Math.hypot(v.x,v.z)+1&&Math.hypot(v.x,v.z)<66&&y+h>v.y*dep/Math.hypot(v.x,v.z))w=0
        arr[i*16]=w*cos(a);arr[i*16+2]=-w*sin(a)
        arr[i*16+8]=sin(a);arr[i*16+10]=cos(a)
      })
      mesh.instanceMatrix.needsUpdate=true
    }
  }
}
