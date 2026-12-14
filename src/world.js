import {slate} from './roof.js'
const sceneReady=()=>window.dispatchEvent(new Event("materials-loaded"))
import {garden} from './garden.js'
import * as T from 'three'
import {batch,surface,rand,pick,clamp} from './shapes.js'
const {sin,cos,PI}=Math
const loader=new T.TextureLoader()
function material(name,x=1,y=1){
  const m=loader.load('./materials/'+name+'.webp',()=>{sceneReady()})
  m.colorSpace=T.SRGBColorSpace;m.wrapS=m.wrapT=T.RepeatWrapping;m.repeat.set(x,y);m.anisotropy=6
  return m
}
const beach=x=>Math.exp(-(((x+44)/20)**4))
const coast=x=>22.17+sin(x*.26)*.82+sin(x*1.25)*.21+sin(x*.06)*2+beach(x)*1.3
export function ground(x,z){
  const hill=Math.max(-z-25,0)
  return -.025+clamp((-z-1)*.19,0,1.46)+hill*(.062+.032*sin(x*.047)+.023*sin(z*.09))
    +clamp(hill/60,0,1)*(sin(x*.05+z*.08)*3+sin(z*.19+x*.12))
    -Math.max(0,z-coast(x))*(.45-.29*beach(x))
}
export function world(scene){
  scene.fog=new T.FogExp2(0xbfcee0,.0036)
  const env=material('summer')
  env.mapping=T.EquirectangularReflectionMapping
  scene.background=env
  scene.environment=env
  scene.environmentIntensity=.48
  scene.backgroundIntensity=1.38
  scene.backgroundRotation.y=.84
  const sun=new T.DirectionalLight(0xfff4e3,3.03)
  sun.position.set(-13,36,26)
  sun.castShadow=true
  sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{left:-29,right:29,top:25,bottom:-25,near:.1,far:90})
  sun.shadow.normalBias=.021;sun.shadow.bias=-.00015;sun.shadow.radius=2
  scene.add(sun,new T.HemisphereLight(0xe4efff,0xc0ad98,1.44))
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
  terrain(400,216,420,236,-78,ground,material('grass_ground',68,37),0xc8ff8d)
  terrain(680,210,160,50,-189,(x,z)=>ground(x,z)-4+sin(x*.028)*4,material('aerial_grass_rock',16,6),0x92b7ac)
  terrain(720,170,170,50,235,(x,z)=>-2+(z-150)*(.143+.05*sin(.038*x)+.039*cos(x*.021+z*.05)+.009*sin(x*.37+z*.084)+.005*sin(z*.91-x*.56)),material('aerial_grass_rock',29,7),0x688272)
  const {put,finish}=batch(scene)
  const clusters={}
  function plant(name,x,y,z,w,h,shade=1){
    const list=clusters[name]??=[]
    list.push({x,y,z,w,h,shade})
  }
  function tree(x,z,h,pine=true,y=ground(x,z)){
    plant(pine?'fir':'tree_small_02',x,y-.15,z,h*(pine?rand(.48,.74):rand(.64,1.09)),h,rand(1.38,2.32))
  }
  for(let i=0;i<640;i++){
    const x=rand(-180,180),z=pick([rand(-118,-93),rand(-42,-27),rand(-74,-66)])
    if(Math.sin(x*.15+z*.04)>.47&&z>-90||z>-49&&Math.abs(x)<39)continue
    tree(x,z,rand(5,12),rand()<.52)
  }
  for(let i=0;i<210;i++){
    const x=rand(-158,158)
    if(x>-61&&x<25||x>32&&x<66)continue
    tree(x,rand(-11,10),rand(5,13),i%3===0)
  }
  for(let i=0;i<320;i++){
    const x=rand(-165,165),z=rand(160,180)
    tree(x,z,rand(5,12),true,(z-150)*.12)
  }
  tree(-21.7,4.7,9,false);tree(-20.9,1,10);tree(16,-9,10,false)
  tree(-5.3,-9.6,6.6);tree(-5.3,-9.45,6.4);tree(3.2,-9.4,6);tree(-16.8,-10,5.2)
  function shrub(x,y,z,r){
    plant('tree_small_02',x,y-r*.6,z,r*1.98,r*1.95,1.7)
    for(let i=0;i<3;i++)plant('shrub_02',x+rand(-.18,.18),y-.07,z+rand(-.32,.32),r*3.3,r*rand(1.6,2.1),2.6)
  }
  for(let i=0;i<280;i++){
    const x=rand(-45,98),z=rand(-10,14)
    if((x< -65||x>26&&x<34||x>66))shrub(x,ground(x,z),z,rand(.5,1.43))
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
  // The drive and brick path meet the higher, road-facing side of the house.
  paving(-11.56,1.46,-11.45,9.43,4.9,'gravel_road',0xb6b8bf)
  paving(-5.08,1.46,-9.86,3.54,2.25,'gravel_road',0xe8e5de)
  for(let i=0;i<15;i++){
    put('cube',-6.88,1.535,-13.21+i*.316,.15,.166,.305,0xb89c7a)
    if(i<11)put('cube',-6.68+i*.32,1.535,-11.06,.311,.172,.158,0xbda381)
  }
  for(let i=0;i<6;i++)for(let j=0;j<20;j++){
    const x=-3.47+i*.253,z=-11.24+j*.317
    put('cube',x,Math.max(1.452,ground(x,z)+.052),z,.248,.085,.311,(i+j)%3?0xa78a73:0xb4937a)
  }
  for(let i=0;i<13;i++)for(let j=0;j<4;j++){
    put('cube',-6.63+i*.24,1.474,-8.51+j*.31,.237,.061,.302,(i+j)%3?0xa88c76:0xc2a087)
  }
  for(const [x,z,r] of [[-5.22,-9.4,.74],[-4.67,-9.89,.44],[-5.74,-9.88,.41],[-6.15,-7.95,.58],[2.65,-9.91,.73]]){
    plant('tree_small_02',x,ground(x,z)-r*.48,z,r*2.39,r*2.2,1.76)
    plant('shrub_02',x,ground(x,z),z,r*2.54,r*1.7,2.05)
  }
  for(let i=0;i<3;i++)plant('fir',-5.28,1.31,-9.51,1.56+i*.21,6.33-i*.32,1.37)
  put('pole',-4.15,1.831,-11.76,.42,.76,.42,0x443d36)
  plant('shrub_02',-4.12,2.06,-11.78,1.12,.8,2.7)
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
  paving(-44,.008,6,16,8,'gravel_road',0xffe6c6)
  for(const z of [1.65,10.35])put('pole',-44,1.23,z,.065,2.55,.065,0xe3aa38)
  for(let j=0;j<13;j++)put('cube',-44,2.45-j*.074,6,.019,.016,8.7,j?0x43423c:0xffbd3d)
  for(let j=0;j<86;j++)put('cube',-44,2,1.7+j*.1,.01,.9,.011,0x444441)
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
  strip(-62,-25,.2,x=>coast(x)+.08,x=>1.4+1.5*beach(x)+.24*sin(x*2),'gravel_road',0xead8b4)
  strip(-63,-24,.25,x=>12+1.8*cos((x+45)*.21),()=>.56,'gravel_road',0xc9c3aa)
  for(const x of [-56,-48,-36]){
    const z=10.6+1.8*cos((x+45)*.21)
    for(const side of [-.7,.7])put('cube',x+side,.23,z,.13,.5,.5,0x353439)
    put('cube',x,.53,z,1.96,.14,.56,0x967f63)
    put('cube',x,.78,z-.24,1.96,.34,.1,0x82715d)
  }
  for(const [x,z] of [[-61,3],[-59,7],[-52,-3],[-31,7],[-26,10],[-58,12],[-66,13]])tree(x,z,rand(6,10),false)
  for(let i=0;i<140;i++){
    const x=rand(-61,-26),z=coast(x)+rand(-1.6,1.7)
    const s=rand(.05,.21)
    put('stone',x,ground(x,z)+.043,z,s*1.3,s,s*1.1,0x89857e)
  }
  for(let i=0;i<4;i++){
    const z=24+i*2.6
    put('bush',-43,-.37,z,.17,.19,.17,0xd58432)
  }
  for(const x of [-31.75,-28.25]){
    put('cube',x,.26,24,.065,.09,2.4,0x697077)
    for(const z of [22.8,25.2])put('pole',x,.17,z,.05,.38,.05,0x6a6e71)
  }
  put('cube',-30,-.13,24,4,.54,3,0xe4e1d5)
  for(const x of [-32,-28])put('pole',x,.26,24,.055,1.75,.055,0x55585a)
  for(let i=0;i<100;i++)put('stone',rand(-56,-44),-.33,rand(32,33),.74,rand(.3,.74),.7,0x79786e,rand(0,4))
  paving(42,1.46,-11.27,19,4.2,'gravel_road',0xc7c5c6)
  const harbor=new T.Group()
  harbor.position.set(44,0,24);harbor.rotation.y=.48;scene.add(harbor)
  const harborBatch=batch(harbor)
  const dock=harborBatch.put
  for(let i=0;i<175;i++)dock('stone',-16+i*.18,-.16,7+rand(-.65,.65),rand(.55,1.23),rand(.53,.87),rand(.66,1.42),pick([0x838071,0x726d60,0x9a9284]),rand(-1,1))
  for(let i=0;i<128;i++)dock('stone',14+rand(-.9,.9),-.11,7-i*.21,1,.75,.9,pick([0x838071,0x7d786d,0x99978c]))
  dock('cube',-1,.17,6.9,30,.18,1.39,0xb2a58e)
  for(const x of [-12,-3,6]){
    dock('cube',x,-.04,.5,1.15,.59,12,0x988b74)
    for(let j=0;j<4;j++){
      const z=4-j*2.7
      dock('cube',x+3.03,-.05,z,3.77,.66,1.63,pick([0xeaece8,0x39536b,0xf4efe1]))
      dock('bush',x+4.4,.04,z,1.32,.51,.84,0xebebe8)
      dock('cube',x+3.3,.5,z,1.65,.52,1.4,0xdddcd5)
      dock('cube',x+3.76,.66,z,.98,.28,1.42,0x395069)
    }
  }
  harborBatch.finish()
  for(const [x,z] of [[-68,3],[30,2],[32,-42],[-6,-47],[-47,-51],[18,-88],[70,-75],[-76,-34],[-83,0],[103,0]]){
    const country=x===-6
    const y=ground(x,z)+(country?2.22:0)
    put('cube',x,y+(country?-.6:1),z,11,country?8.2:5,7,country?0xd9c589:pick([0xbeb9ac,0xe5ded0,0x7d3527,0x794131]))
    if(country){
      put('cube',x,y+3.46,z,11.4,.31,7.3,0xe8e5da)
      for(const dy of [-1.25,1.85]){
        for(let j=-4;j<=4;j+=2){
          put('cube',x+j,y+dy,z+3.51,1.31,1.9,.13,0xfffcf8)
          put('cube',x+j,y+dy,z+3.52,1,1.6,.16,0x30363c)
          put('cube',x+j,y+dy,z+3.65,.08,1.8,.04,0xfffcf8)
          put('cube',x+j,y+dy+.28,z+3.65,1.27,.065,.09,0xfffcf8)
        }
        for(const zOff of [-2,0,2]){
          put('cube',x+5.52,y+dy,z+zOff,.13,1.9,1.35,0xfffcf8)
          put('cube',x+5.55,y+dy,z+zOff,.15,1.61,1.06,0x494945)
          put('cube',x+5.65,y+dy,z+zOff,.06,1.7,.07,0xfffcf8)
        }
      }
      put('cube',x,y+4.25,z+2,3.8,1.56,2.7,0xddc58f)
      put('cube',x,y+5.07,z+2,4.14,.24,3.15,0x393638)
      put('cube',x,y+.84,z+4,4,.2,1.7,0xfef5df)
      for(let j=-9;j<=9;j++)put('cube',x+j*.21,y+1.33,z+4.8,.094,.92,.091,0xfef5df)
      put('cube',x,y+1.8,z+4.8,3.94,.08,.15,0x494945)
      put('pole',x+1.8,y+3.55,z+6,.058,9.93,.058,0xfef5df)
      put('cube',x,y+4.45,z+3.38,1.7,.74,.1,0x42494e)
      for(const k of [-1,1])put('cube',x+k*3.35,y+4.91,z,.6,1.84,.6,0x864532)

    }
    for(const k of [-1,1])put('cube',x,y+4.22,z+k*1.85,11.8,.33,4.12,0x41444a,0,k*.4)
    if(!country)for(let j=-4;j<=4;j+=2)put('cube',x+j,y+1.85,z+3.52,1,1.6,.16,0x30363c)
  }
  // Lawn, trimmed hedge, stone borders and a detached garden shed.
  for(const [x,z,len] of [[-13.53,7.47,6.6],[-4.6,5.97,4.45],[7.51,6.46,4.86]]){
    put('cube',x,.13,z,len,.31,.7,0x897869)
    for(let i=0;i<Math.floor(len*1.6);i++){
      put('cube',x-len/2+i*.625+.32,.16,z+.4,.612,.33,.13,pick([0xc3b49f,0xae9e88,0xb6ac9c]))
      shrub(x-len/2+i*.625+.33,.26,z,rand(.25,.42))
    }
  }
  for(let j=0;j<20;j++)shrub(-17.75,0,6+j*.44,1)
  tree(-14,9.12,4.75,false)
  const updateLawn=garden(scene)
  for(let i=0;i<7;i++)put('cube',14.52,.047-i*.009,15.86+i*.51,2.1,.1,.47,0xafa99f)
  for(const [x,z] of [[2.73,13.48],[-6.3,-10.7]]){
    const y=ground(x,z)
    put('pole',x,y+1.07,z,.058,2.26,.058,0x35383a)
    for(const j of [-1,0,1]){
      const dy=y+2.35-.19*Math.abs(j)
      put('pole',x+j*.32,dy,z,.105,.28,.105,0xe8e5ce)
      put('cone',x+j*.32,dy+.22,z,.19,.18,.19,0x243034)
      put('cube',x+j*.16,dy-.14,z,.355,.062,.07,0x292c30)
    }
  }
  const shedGroup=new T.Group()
  scene.add(shedGroup)
  shedGroup.position.set(19,0,3.4)
  const shedBatch=batch(shedGroup)
  const plank=(...args)=>shedBatch.put('cube',...args)
  plank(0,1.32,0,5.25,2.7,3.26,0xeaeae6)
  for(let i=0;i<15;i++)plank(0,.12+.181*i,1.65,5.28,.176,.075,0xfaf8ef)
  plank(-1.22,2.22,1.73,1.32,.68,.056,0xfffcf3)
  plank(-1.22,2.22,1.76,1.17,.54,.057,0x373d40)
  plank(-1.22,1.9,1.82,1.4,.046,.16,0x4c4946)
  for(const k of [-1,1]){
    plank(1.05+k*.405,1.15,1.73,.79,2.3,.09,0xe6e5de)
    plank(1.05+k*.099,1.14,1.82,.13,.058,.098,0x373737)
    for(const y of [.39,1.94])plank(1.05+k*.72,y,1.81,.22,.056,.055,0x565352)
  }
  for(const x of [-1.91,-.44]){
    plank(x,.26,2.44,1.38,.55,.72,0x2d2b2a)
    for(let i=0;i<4;i++)plank(x,.08+.14*i,2.82,1.38,.126,.055,0x423e38)
    shrub(19+x,.32,5.8,.33)
  }
  for(let j=0;j<7;j++){
    plank(-2.51+j*.19,1.09,2.36,.026,1.77,.029,0x433f38)
    plank(-1.94,.35+j*.25,2.36,1.19,.028,.028,0x433f38)
  }
  const a=[-2.92,2.75,-1.91],b=[2.92,2.75,-1.91],c=[2.92,2.75,1.91],d=[-2.92,2.75,1.91]
  const l=[-1,3.54,0],r=[1,3.54,0]
  const roofVerts=[...a,...l,...b,...l,...r,...b,...b,...r,...c,...c,...r,...d,...d,...r,...l,...a,...d,...l]
  const roofUV=[]
  for(let i=0;i<roofVerts.length;i+=3)roofUV.push(roofVerts[i]/3.08,(roofVerts[i+1]-2.75)/1.08)
  const shed=surface(shedGroup,roofVerts,slate(),roofUV)
  shed.castShadow=shed.receiveShadow=true
  plank(0,2.67,0,5.84,.16,3.82,0x37383b)
  shedBatch.finish()
  for(let i=0;i<550;i++){
    const x=rand(-65,67),z=coast(x)+rand(-.35,1.38),r=rand(.07,.43)
    if(beach(x)>.55||Math.abs(x-13)<1.17)continue
    put('stone',x,ground(x,z)-.1,z,r*1.5,r*.84,r,pick([0x737973,0x99978c,0xb8ac93]),rand(0,5))
  }
  for(let j=0;j<42;j++)put('cube',14.52,.085,19.18+j*.208,1.86,.13,.197,pick([0x806854,0x8e7158,0x8d7562]))
  for(const x of [13.64,15.4])for(const z of [19,23,27.46]){
    put('pole',x,-.45,z,.089,1.66,.089,0x554535)
    put('pole',x,.39,z,.1,.047,.1,0x92877a)
  }
  for(let i=0;i<36;i++)tree(rand(12,31),rand(-30,-23),rand(4,8),i%4===0)
  for(let i=0;i<26;i++)tree(rand(-36,-20),rand(-14,3),rand(3,8),i%4===0)
  // Shade the ground at the bases of trees and the terrace.
  const grass=grassMesh.geometry.attributes
  for(let i=0;i<grass.position.count;i++){
    const x=grass.position.getX(i),z=grass.position.getZ(i)
    let weight=1
    if(z<12&&Math.abs(x)<17){
      const edge=x<-10?7.4:x<5?5.9:6.4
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
    updateLawn(v.length())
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
        if(h>5.5&&dep>12&&Math.abs(x*cos(a)-z*sin(a))<18&&dep<Math.hypot(v.x,v.z)+1&&Math.hypot(v.x,v.z)<66&&y+h>v.y*dep/Math.hypot(v.x,v.z))w=0
        arr[i*16]=w*cos(a);arr[i*16+2]=-w*sin(a)
        arr[i*16+8]=sin(a);arr[i*16+10]=cos(a)
      })
      mesh.instanceMatrix.needsUpdate=true
    }
  }
}
