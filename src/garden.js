import * as T from 'three'
import {V,batch,texture,surface,rand,pick} from './shapes.js'
import {finishMap} from './finishes.js'
const {sin,cos,PI}=Math

function grassMaterial(){
  const mat=new T.MeshStandardMaterial({roughness:1,color:0x6a8b38,transparent:true,depthWrite:false})
  const detail=finishMap('garden')
  const grass=finishMap('grass_ground')
  mat.onBeforeCompile=shader=>{
    shader.uniforms.leaves={value:detail}
    shader.uniforms.turf={value:grass}
    shader.vertexShader='varying vec3 yard;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      yard=position;
    `)
    shader.fragmentShader='varying vec3 yard;uniform sampler2D leaves;uniform sampler2D turf;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=yard.xz;
      float fine=texture2D(leaves,p*.39).r;
      float patches=texture2D(turf,mat2(.76,.65,-.65,.76)*p*.044).g;
      float blade=texture2D(turf,p*.15).g;
      float bands=sin((p.x+p.y*.23)*2.1)*.056;
      float grain=clamp(.17+fine*1.7+patches*1.73+blade*1.13+bands,.35,1.63);
      diffuseColor.rgb*=grain;
      float edge=min(min(22.7-p.x,18.7+p.x),min(17.92-p.y,p.y+.91));
      diffuseColor.a*=smoothstep(.0,2.2,edge+fine*.29);
    `)
  }
  return mat
}

export function garden(scene){
  // The cut lawn ends at the sloping bank. Fade its boundary into the field.
  const lawn=new T.PlaneGeometry(43,19,80,40).rotateX(-PI/2).translate(1.7,-.018,8.52)
  const turf=new T.Mesh(lawn,grassMaterial())
  turf.renderOrder=-2;turf.receiveShadow=true;scene.add(turf)
  const {put,finish}=batch(scene)
  // Narrow shingle beds against the deck and around the small trees.
  const shingle=finishMap('gravel_road')
  const border=new T.MeshStandardMaterial({map:shingle,color:0xdfcec2})
  for(const [x,z,w,d] of [[10.68,3.55,1.38,6.65],[7.76,6.53,5.04,.97],[-4.67,6.39,4.76,1.57]]){
    const g=new T.PlaneGeometry(w,d)
    const uv=g.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w*.67,uv.getY(i)*d*.67)
    const stone=new T.Mesh(g,border)
    stone.rotation.x=-PI/2;stone.position.set(x,.012,z);stone.receiveShadow=true;scene.add(stone)
    put('cube',x,.04,z+d/2,w,.086,.061,0x908679)
  }
  const leaves=[],colors=[]
  function leaf(x,y,z,az,h,w,l,color){
    const c=new T.Color(color).multiplyScalar(rand(.68,1.36))
    const dx=l*cos(az),dz=l*sin(az),u=w*sin(az),v=-w*cos(az)
    const a=[x,y,z],b=[x+.42*dx-u,y+h*.63,z+.42*dz-v],d=[x+.42*dx+u,y+h*.52,z+.42*dz+v],e=[x+dx,y+h,z+dz]
    for(const p of [a,b,e,e,d,a]){leaves.push(...p);colors.push(c.r,c.g,c.b)}
  }
  // Individually oriented foliage on a clipped, dense evergreen hedge.
  const hedge=finishMap('garden')
  const mat=new T.MeshStandardMaterial({map:hedge,bumpMap:hedge,bumpScale:.035,color:0x829e3c,roughness:.96})
  const hedgeBox=new T.BoxGeometry(28,1.12,1.28,112,5,6)
  const v=hedgeBox.attributes.position,uv=hedgeBox.attributes.uv
  for(let i=0;i<v.count;i++){
    const [x,y,z]=[v.getX(i),v.getY(i),v.getZ(i)]
    const inset=Math.max(0,y-.31)*.39
    v.setXYZ(i,x,y+rand(-.038,.036),z*(1-inset)+rand(-.05,.05))
    uv.setXY(i,uv.getX(i)*12,uv.getY(i)*.78)
  }
  hedgeBox.computeVertexNormals()
  const block=new T.Mesh(hedgeBox,mat)
  block.position.set(-1.6,.54,15.58);block.castShadow=block.receiveShadow=true
  scene.add(block)
  const green=[0x3e601d,0x598225,0x446823,0x54722b,0x6a8b2a,0x82983b]
  for(let j=0;j<17500;j++){
    const x=rand(-15.6,12.4),y=rand(.08,1.13),top=j%3===0
    const z=top?rand(-.6,.6):pick([-.62,.62])+rand(-.045,.045)
    leaf(x,top?1.09:y,z+15.58,rand(0,6.28),rand(-.05,.105),rand(.027,.069),rand(.06,.17),pick(green))
  }
  for(let j=0;j<620;j++){
    leaf(12.38+rand(-.05,.05),rand(.12,1.09),rand(15,16.18),rand(-1.5,1.5),rand(-.085,.105),.047,.118,pick(green))
  }
  function branch(x,y,z,X,Y,Z,r,c){
    const dx=X-x,dy=Y-y,dz=Z-z
    put('pole',(x+X)/2,(y+Y)/2,(z+Z)/2,r,Math.hypot(dx,dy,dz),r,c,Math.atan2(dx,dz),Math.atan2(Math.hypot(dx,dz),dy))
  }
  function crown(x,y,z,r,palette,n){
    for(let i=0;i<n;i++){
      const a=rand(0,PI*2),v=rand(-1,1),t=Math.sqrt(1-v*v)*r*rand(.55,1)
      leaf(x+t*cos(a),y+v*r*.9,z+t*sin(a),a+rand(-1,1),rand(-.088,.139),rand(.024,.061),rand(.055,.185),pick(palette))
    }
  }
  function sapling(x,z,h,red){
    const palette=red?[0x712e24,0x863e2f,0x532633,0x682332]:[0x70882d,0x98a838,0x56722f,0x627333,0x93aa48]
    const wood=0x655240
    branch(x,0,z,x-.05,h*.6,z+.04,.063,wood)
    for(let k=0;k<11;k++){
      const a=k*2.4,r=h*rand(.075,.21)
      const X=x+cos(a)*r,Z=z+sin(a)*r,Y=h*rand(.52,.92)
      branch(x-.025,Y*.55,z,X,Y,Z,.024,wood)
      for(let j=0;j<4;j++){
        const s=a+j*1.8,bx=X+cos(s)*.31,bz=Z+sin(s)*.31
        branch(X,Y,Z,bx,Y+.29,bz,.014,wood)
        crown(bx,Y+.25,bz,rand(.26,.46),palette,125)
      }
    }
  }
  sapling(10.98,1.05,4.73,false)
  sapling(-10.22,8.56,2.77,true)
  sapling(-6.34,10.75,2.55,true)
  // Two potted palms frame the garden steps.
  for(const x of [13.13,15.92]){
    const z=15.04
    put('pole',x,.26,z,.24,.53,.24,0x393435)
    put('pole',x,.52,z,.255,.063,.255,0x51474a)
    put('pole',x,.54,z,.217,.041,.217,0x33231b)
    for(let i=0;i<13;i++){
      const a=i*2.4,s=rand(.46,.93),h=rand(.7,1.4)
      let end=V(x,.53,z)
      for(let j=1;j<=12;j++){
        const t=j/12,p=V(x+cos(a)*s*t*t,.53+h*(1-(1-t)**2)-.21*t**4,z+sin(a)*s*t*t)
        branch(end.x,end.y,end.z,p.x,p.y,p.z,.009,0x62823c)
        if(j>=4)for(const k of [-1,1])leaf(p.x,p.y,p.z,a+k*1.04,.15-.25*t,.023,.24*sin(t*PI),pick([0x38743d,0x46763b,0x547c2c]))
        end=p
      }
    }
    for(let j=0;j<6;j++){
      crown(x,.18,15.88+j*.49,.235,green,61)
      crown(x,.32,15.88+j*.49,.151,[0xeddaea,0xd78de6,0xe472f5],17)
    }
  }
  for(const [x,z,r] of [[10.26,4.78,1.02],[15.51,7.36,.71],[17.31,5.74,.65],[-10.6,7.61,.62]]){
    for(let i=0;i<17;i++){
      const X=x+rand(-r,r),Z=z+rand(-r,r),Y=rand(.38,1.4)*r
      branch(x,0,z,X,Y,Z,.014,0x6c6541)
      crown(X,Y,Z,.33,green,78)
      if(i%4===0)crown(X,Y+.29,Z,.095,[0xffd5ec,0xf08cac],29)
    }
  }
  for(const [x,z,w] of [[-13.53,7.47,6.6],[-4.6,5.97,4.45],[7.51,6.46,4.86]]){
    for(let i=0;i<w*4;i++)crown(x-w*.5+i*.25,.39,z,.235,green,100)
  }
  const foliage=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.92,vertexColors:true,flatShading:true})
  foliage.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight+=vColor.rgb*.32;
      #include <opaque_fragment>
    `)
  }
  for(const [x,z] of [[4.83,5.58],[-7.45,5.15],[8.95,5.52]]){
    put('pole',x,1.306,z,.187,.412,.192,0x48392f)
    put('pole',x,1.5,z,.213,.087,.213,0x695141)
    for(let i=0;i<5;i++)crown(x,1.63+i*.177,z,.263-.022*i,green,112)
  }
  const plants=surface(scene,leaves,foliage,null,colors)
  plants.castShadow=plants.receiveShadow=true
  // Fine, irregular cut grass. A single mesh for the visible front garden.
  const blades=[],tints=[]
  for(let i=0;i<33000;i++){
    const x=rand(-18,20),z=rand(5.8,18.1),w=rand(.006,.019),h=rand(.008,.061)
    if((z<7.2&&x>-7.2&&x<11.4)||(x>13.1&&x<15.9&&z>15.5)||Math.abs(z-15.58)<.65&&x<12.4)continue
    blades.push(x-w,-.013,z,x+w,-.013,z+.012,x+rand(-.03,.04),h,z-.027)
    tints.push(.11,.18,.029,.14,.21,.04,.39,.49,.09)
  }
  const tips=surface(scene,blades,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}),null,tints)
  // Slatted cable spool table and low fire bowl.
  for(let i=0;i<27;i++){
    const a=i*PI*2/27
    put('cube',6.48+cos(a)*.41,.51,10.48+sin(a)*.41,.082,.86,.084,pick([0x9b896d,0xb29b80,0x75624e]),-a)
  }
  for(const y of [.08,.95])put('pole',6.48,y,10.48,.86,.112,.86,0xa6937c)
  put('pole',6.48,1.109,10.48,.388,.212,.388,0x473633)
  put('pole',6.48,1.228,10.48,.344,.024,.344,0x261d1b)
  // Small bench on the strip of gravel under the middle rail.
  for(const x of [-5.59,-4.04]){
    for(const z of [6.46,6.91])put('cube',x,.24,z,.074,.47,.074,0x292620)
    put('cube',x,.69,6.42,.066,.58,.068,0x342e29)
  }
  for(let i=0;i<4;i++)put('cube',-4.81,.49,6.46+i*.126,1.84,.06,.113,0x936b47)
  for(const y of [.72,.88])put('cube',-4.81,y,6.42,1.84,.118,.053,0xac815b)
  finish()
  // Contact shadows at the scale of the garden, in addition to the sun shadow.
  const mask=texture(1024,512,(c,w,h)=>{
    c.clearRect(0,0,w,h)
    c.translate(512,0);c.scale(1024/50,512/25)
    function shade(x,z,rx,rz,a){
      c.save();c.translate(x,z);c.scale(rx,rz)
      const g=c.createRadialGradient(0,0,0,0,0,1)
      g.addColorStop(0,'rgba(24,18,8,'+a+')');g.addColorStop(.52,'rgba(20,25,14,'+a*.48+')');g.addColorStop(1,'rgba(16,24,16,0)')
      c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
    }
    for(let i=-15.6;i<12.4;i+=.46)shade(i,15.61,1.35,1.26,.33)
    for(let i=-17;i<10;i+=.6)shade(i,i<-10?7.4:i<-2?5.89:i<5?6.24:6.48,1.75,1.25,.25)
    for(const [x,z] of [[13.13,15],[15.92,15],[6.48,10.48],[-4.8,6.6],[11,1],[10.5,4.9],[15.51,7.36],[17.31,5.74],[-10.6,7.61]])shade(x,z,1.45,.95,.73)
    for(let z=0;z<6;z++)shade(10,z,.88,1.8,.53)
  })
  const ao=new T.Mesh(new T.PlaneGeometry(50,25),new T.MeshBasicMaterial({map:mask,transparent:true,depthWrite:false}))
  ao.rotation.x=-PI/2;ao.position.set(0,-.007,12.5);scene.add(ao)
  return distance=>{tips.visible=distance<55}
}
