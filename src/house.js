import * as T from 'three'
import {V,batch,pick} from './shapes.js'
import {buildRoof} from './roof.js'

import {boards,glazing} from './finishes.js'
export const outline=[[-17,3],[-10,3],[-10,2.5],[-7,2.5],[-7,4.2],[-3,4.2],[-3,1.95],[5,1.95],[5,0],[10,0],[10,-9],[2,-9],[2,-5],[-8,-5],[-8,-9],[-16,-9],[-16,-5],[-17,-5]]
const partitions=[[-7,-5,-7,-2],[-7,.1,-7,2.5],[3,-5,3,-3],[3,-1,3,1.95],[-17,-2,-13,-2],[-11.6,-2,-7,-2],[-1,-5,-1,-3],[2,-5,5,-5],[6.4,-5,10,-5]]
const floors=[[-16,-8,-9,-5],[-17,-10,-5,3],[-10,2,-5,1.95],[2,5,-9,1.95],[5,10,-9,0],[-17,-10,3,7,true],[-10,-2.17,1.95,5.55,true],[-2.17,0,1.95,4,true],[0,5,1.95,4.82,true],[5,10,0,6,true]]
export const onSlab=({x,z})=>floors.some(([a,b,c,d])=>x>=a&&x<=b&&z>=c&&z<=d)

export function house(parent,reflections){
  const parts=[],base=new T.Group()
  parent.add(base)
  const {put,finish}=batch(base,{glass:glazing(reflections),siding:boards('cladding','0.45,0.34',.018)})
  function part(x,y,z,kind='wall'){
    const p={pos:V(x,y,z),items:[],kind}
    parts.push(p);return p
  }
  function box(p,x,y,z,w,h,d,c,ry=0,rx=0,rz=0,type='cube'){
    const v=put(type,x,y,z,w,h,d,c,ry,rx,rz)
    v.owner=p;p.items.push(v)
  }
  const ivory=0xfffdf5,cream=0xe4e1da,slate=0x383c47
  function wall(x,z,u,v,panes){
    const l=Math.hypot(u-x,v-z),dx=(u-x)/l,dz=(v-z)/l,yaw=-Math.atan2(dz,dx)
    function add(a,b,window=0){
      const w=b-a,t=(a+b)/2,X=x+t*dx,Z=z+t*dz
      const p=part(X,2.88,Z,window?'window':'wall')
      function rect(s,y,out,W,H,D,c,type){
        box(p,X+dx*s-dz*out,y,Z+dz*s+dx*out,W,H,D,c,yaw,0,0,type)
      }
      function siding(y,h){
        rect(0,y,0,w+.006,h,.245,0xfffcf6,'siding')
      }
      if(!window){siding(2.72,3.28);return}
      const low=window===2?1.12:window===3?2.16:window===4?2.68:1.46,high=window===4?3.47:3.72
      const h=high-low,y=(high+low)/2
      siding((4.36+high)/2,4.36-high)
      if(low>1.17)siding((low+1.07)/2,low-1.07)
      rect(0,y,.045,w,h,.115,pick([0xbfb5ac,0xe2d3bb,0xbcb8b5]),'glass')
      for(const s of [-1,1])rect(s*(w/2-.048),y,.135,.097,h+.16,.17,ivory)
      rect(0,high,.16,w+.08,.14,.2,ivory)
      rect(0,high+.11,.18,w+.13,.07,.23,0xfffcf2)
      rect(0,low,.17,w+.04,.14,.21,ivory)
      rect(0,low-.088,.19,w+.09,.046,.26,slate)
      if(window===5||window===2){
        for(let i=1;i<=2;i++)rect(0,low+h*i/3,.155,w,.042,.070,ivory)
        rect(0,y,.15,.043,h,.065,ivory)
        if(window===2)rect(0,low+.24,.148,w,.47,.12,cream)
      }
      if(window===3){
        rect(0,y,.15,.062,h,.08,ivory)
        rect(0,y,.15,w,.065,.09,ivory)
      }
      if(window===2)rect(w*.34,2.52,.23,.055,.34,.08,0xffbb60)
    }
    let prev=0
    function gap(end){
      const n=Math.ceil((end-prev)/1.28)
      for(let i=0;i<n;i++)add(prev+(end-prev)*i/n,prev+(end-prev)*(i+1)/n)
    }
    for(const [a,b,n,k=1] of panes){
      gap(a)
      for(let i=0;i<n;i++)add(a+(b-a)*i/n,a+(b-a)*(i+1)/n,k)
      prev=b
    }
    gap(l)
  }
  // Under the front roof the veranda is open on both sides of the corner.
  // The east wall begins a full bay behind the corner post.
  const windows=[
    [[.52,3.8,2,5],[4.19,5.63,1,2]],[],[],
    [],[[2.05,3.92,1,5]],[[.08,1.94,1,5]],
    [[.88,2.18,1,2],[3.77,7.88,3,5]],[],
    [[.13,1.73,1,5]],[[5.67,7.02,1,3]],
    [[1.75,2.52,1,4],[3.58,4.35,1,4],[5.41,6.18,1,4]],
    [[.44,1.7,1,3]],[[1.46,2.78,1,2],[6.36,7.66,1,3]],[],[],[],[],
    [[1,2.34,1,3],[5.1,7.2,1,3]]
  ]
  outline.forEach(([x,z],i)=>i!==14&&wall(x,z,...outline[(i+1)%outline.length],windows[i]))
  for(const [a,b,c,d] of partitions){
    const n=Math.ceil(Math.hypot(c-a,d-b))
    for(let i=0;i<n;i++){
      const t=(i+.5)/n,X=a+t*(c-a),Z=b+t*(d-b)
      const p=part(X,2.65,Z,'inside')
      box(p,X,2.65,Z,Math.abs(c-a)/n+.12,3.13,Math.abs(d-b)/n+.12,0xe4c498)
    }
  }
  // Oak floors and the raised terrace
  const fixed=batch(parent,{wood:boards('pine','0.37,0.68',.032)})
  const decking=[0xd5a381,0xcfa087,0xc3997e,0xcba080]
  function slab(a,b,c,d,porch=false){
    const X=(a+b)/2,Z=(c+d)/2,w=b-a,l=d-c
    fixed.put('cube',X,.455,Z,w,.98,l,porch?0x43332a:0xb4ada5)
    const n=Math.ceil(l/.155)
    for(let i=0;i<n;i++)fixed.put('wood',X,1.016,c+(i+.5)*l/n,w,.143,l/n-.006,pick(decking))
  }
  for(const [a,b,c,d,wood] of floors)slab(a,b,c,d,wood)
  for(const x of [-14,-10]){
    const p=part(x,2.8,-8.66,'garage')
    for(let i=0;i<8;i++)box(p,x,1.51+i*.37,-8.66,3.87,.36,.15,i===7?cream:0xe9e5d7)
    box(p,x+.91,2.5,-8.77,.09,.19,.09,slate)
  }
  for(const x of [-16,-12,-8]){
    const p=part(x,2.72,-9)
    box(p,x,2.72,-9,.19,3.04,.19,ivory)
    for(const k of [-1,1])box(p,x+.25*k,3.87,-9,.117,.88,.12,ivory,0,0,-k*.84)
  }
  for(const [x,z] of [[.7,-3.15],[6.45,-3.8]]){
    const stack=part(x,6.26,z,'chimney')
    box(stack,x,6.08,z,.84,2.1,.88,0x444345)
    box(stack,x,6.94,z,.94,.17,.98,0x272729)
    box(stack,x,7.13,z,.85,.23,.9,0x19191b)
    for(let i=0;i<6;i++)box(stack,x,7.24+i*.054,z,1.28-i*.07,.062,1.31-i*.07,0x424247)
    box(stack,x,7.57,z,1,.05,1,0x313236)
  }
  function skirt(a,b,z,side=false){
    for(let i=0;i<6;i++){
      const c=pick([0xffce88,0xffcb82,0xffd797])
      if(side)fixed.put('wood',a,.108+i*.171,z+b/2,.095,.152,b,c)
      else fixed.put('wood',(a+b)/2,.108+i*.171,z,b-a,.152,.095,c)
    }
  }
  skirt(-17,-10,7);skirt(-7,-2.18,5.55)
  skirt(5,10,6);skirt(10,6,0,true);skirt(5,2,4,true)
  skirt(-17,4,3,true);skirt(-10,1.45,5.55,true)
  function rail(x,z,u,v){
    const l=Math.hypot(u-x,v-z),yaw=-Math.atan2(v-z,u-x)
    const n=Math.ceil(l/1.76)
    for(let i=0;i<n;i++){
      const t=(i+.5)/n,X=x+(u-x)*t,Z=z+(v-z)*t
      const p=part(X,1.62,Z,'rail')
      for(const y of [2.14,1.18])box(p,X,y,Z,l/n+.01,.095,.142,ivory,yaw)
      box(p,X,2.2,Z,l/n+.01,.033,.174,0x443c35,yaw)
      const m=Math.ceil(l/n/.145)
      for(let j=0;j<m;j++){
        const s=(j/m-.5)/n
        box(p,X+s*(u-x),1.66,Z+s*(v-z),j?.109:.125,.94,.052,ivory,yaw)
      }
    }
    for(const [X,Z] of [[x,z],[u,v]])box(part(X,1.65,Z,'rail'),X,1.65,Z,.15,1.16,.15,ivory)
  }
  rail(-16.9,3.15,-16.9,6.93);rail(-16.9,6.93,-10.07,6.93);rail(-10.07,6.93,-10.07,5.55)
  rail(-6.94,5.49,-2.22,5.49)
  rail(5.1,5.91,9.92,5.91);rail(9.92,5.91,9.92,.1)
  function steps(x,z,w,light,corner){
    const rise=1.086/4,run=.49
    for(let i=0;i<4;i++){
      const h=1.086-i*rise
      const depth=z+run*(i+.5)
      const tread=light?0xf9cf94:0xb87850
      const riser=light?0xc3945e:0x875032
      const W=w+(corner?i*run:0)
      const X=x+(w-W)/2
      fixed.put('wood',X,h/2-.025,depth,W,h-.05,run,riser)
      for(let a=0;a<3;a++)fixed.put('wood',X,h-.027,depth+(a-1)*run/3,W+.022,.054,run/3-.004,tread)
      if(corner){
        const len=z-4+i*run
        const L=x-w/2-run*(i+.5)
        fixed.put('wood',L,h/2-.025,4+len/2,run,h-.05,len,riser)
        fixed.put('wood',L,h-.027,4+len/2,run-.007,.054,len,tread)
      }
    }
  }
  steps(-8.5,5.55,2.94,true,false)
  steps(2.49,4.82,4.96,false,true)
  function veranda(x,z,u,v){
    const yaw=Math.atan2(z-v,u-x),l=Math.hypot(x-u,z-v),n=Math.ceil(l)
    for(let i=0;i<n;i++){
      const t=(i+.5)/n,X=x+(u-x)*t,Z=z+(v-z)*t
      const p=part(X,4.04,Z,'porch')
      box(p,X,4.02,Z,l/n+.01,.38,.21,ivory,yaw)
      box(p,X,3.84,Z,l/n+.01,.077,.24,cream,yaw)
    }
    for(const k of [-1,1]){
      const X=k===1?x:u,Z=k===1?z:v
      const p=part(X,2.6,Z,'porch')
      box(p,X,2.6,Z,.205,3.04,.205,ivory)
      box(p,X,1.17,Z,.24,.14,.24,0x625751)
      // Broad diagonal timber braces on the original corner posts.
      box(p,X+k*.41*Math.cos(yaw),3.58,Z-k*.41*Math.sin(yaw),1.03,.22,.174,ivory,yaw,0,k*.934)
      for(let i=0;i<14;i++){
        const s=.11+i*.045
        box(p,X+k*s*Math.cos(yaw),3.445+s*.67,Z-k*s*Math.sin(yaw),.046,.985-s*1.35,.143,cream,yaw)
      }
    }
  }
  veranda(5.1,5.91,9.92,5.91);veranda(9.92,5.91,9.92,.1)
  veranda(-16.9,5.03,-10.12,5.03)
  for(const x of [-8.89,-7.77]){
    const p=part(x,2.46,2.74,'door')
    box(p,x,2.43,2.74,1.1,2.64,.13,0xa59c88)
    for(let i=-3;i<=3;i++)box(p,x+i*.15,2.43,2.82,.143,2.56,.034,0xc9c0ab)
    box(p,x,3.82,2.77,1.2,.13,.25,ivory)
    box(p,x+(x<-8?.44:-.44),2.42,2.884,.054,.21,.062,slate)
  }
  // White double cupboard, wreath and trim on the sheltered end wall.
  for(const k of [-1,1]){
    const p=part(8.44+k*.4,2.28,.22,'door')
    box(p,p.pos.x,2.28,.22,.79,2.17,.169,cream)
    for(let i=-2;i<=2;i++)box(p,p.pos.x+i*.15,2.28,.316,.146,2.1,.034,ivory)
    box(p,8.44+k*.068,2.17,.39,.043,.19,.042,slate)
    if(k>0)for(let j=0;j<24;j++){
      const a=j*Math.PI/12
      box(p,8.88+.269*Math.sin(a),2.82+.269*Math.cos(a),.38,.078,.099,.063,j%3===0?0x817745:0x485735,a,.2,a)
    }
  }
  for(const [x,z] of [[-17,5.29],[-10,5.25],[-3.14,4.33],[5.02,6.09],[10.13,6],[10.16,-8.96],[-8,-9.12],[2,-9.12]]){
    const p=part(x,2.54,z,'trim')
    box(p,x,2.48,z,.052,3.36,.052,0x252326,0,0,0,'pole')
    box(p,x,4.12,z+.14,.053,.37,.053,0x272528,0,-1.15,0,'pole')
    for(const y of [1.32,3.51])box(p,x,y,z,.073,.043,.073,0x28272a,0,0,0,'pole')
  }
  for(const [x,z] of [[-13.6,4.05],[-11.87,4.05],[6.23,4.37],[7.51,4.37],[8.93,2.15]]){
    const p=part(x,1.78,z,'seat')
    for(const s of [-1,1]){
      for(const dz of [-.34,.34])box(p,x+s*.403,1.48,z+dz,.055,.79,.055,0x332d28)
      box(p,x+s*.403,1.91,z,.084,.085,.93,0x835939)
    }
    box(p,x,1.55,z,.85,.17,.84,0x504438)
    box(p,x,1.7,z,.78,.16,.79,0xcbbbab)
    box(p,x,2.14,z-.35,.79,.96,.19,x<0?0x4a3730:0xe2d6c5,0,-.17)
    for(const k of [-1,1])box(p,x+k*.39,2.15,z-.35,.055,.99,.21,x<0?0x352f26:0xc2b2a1,0,-.17)
    box(p,x+.08,2.27,z-.18,.52,.53,.17,x<0?0x4a403a:0xb19680,.09,-.22,.16)
    if(x>0)for(let j=-2;j<=2;j++)box(p,x+.075+j*.09,2.29+j*.014,z-.09,.019,.517,.01,0xe7dacc,.09,-.22,.16)
  }
  function furniture(x,z,k){
    const p=part(x,1.91,z,'inside')
    function block(a,y,b,w,h,d,c){box(p,x+a,y-.36,z+b,w,h,d,c)}
    if(k==='bed'){
      block(0,1.67,0,2,.4,2.6,0x81573f);block(0,1.99,0,2,.32,2.5,0xeae3d4)
      block(0,2.18,.36,2.03,.22,1.85,0x409eb1)
      for(const d of [-.46,.46])block(d,2.26,-.86,.8,.24,.48,ivory)
    }else if(k==='sofa'){
      block(0,1.75,0,3,.54,1.2,0xbc513f);block(0,2.1,-.54,3,1,.26,0xd36145)
      for(const d of [-1,0,1])block(d,2.1,0,.94,.2,.9,0xf28153)
    }else{
      block(0,2.21,0,2.1,.16,1.3,0x995435)
      for(const d of [-.85,.85])for(const e of [-.5,.5])block(d,1.84,e,.13,.8,.13,0x75452c)
    }
  }
  furniture(-10,-1,'sofa'); furniture(-4,-2,'bed');furniture(7,-2,'bed');furniture(6,-4);furniture(-13,-3.6)
  for(const x of [-14.45,-11.35,-8.46,-5.75,-.19,5.21,9.94]){
    const z=x< -9?3.18:x<-7?2.67:x<-3?4.37:x<5?2.14:6.04
    const light=part(x,3.54,z,'trim')
    box(light,x,3.58,z,.17,.22,.16,0x443c35)
    box(light,x,3.56,z+.11,.12,.15,.13,0xeccd8c)
  }
  const roof=buildRoof(base,parts,box)
  const meshes=finish()
  fixed.finish()
  const gone=new T.Matrix4().makeScale(0,0,0)
  function show(p,on){
    p.dead=!on
    for(const v of p.items){
      v.mesh.setMatrixAt(v.index,on?v.matrix:gone)
      v.mesh.instanceMatrix.needsUpdate=true
    }
    p.setRoof?.(on)
  }
  return {parts,show,targets:[roof,...meshes]}
}
