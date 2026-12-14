import * as T from 'three'
import {V,batch,texture,pick,rand} from './shapes.js'
import {buildRoof} from './roof.js'

export const outline=[[-16,7],[-7,7],[-7,1],[3,1],[3,-1],[9,-1],[9,1],[16,1],[16,-7],[3,-7],[3,-5],[-7,-5],[-7,-9],[-15,-9],[-15,-5],[-16,-5]]
export const partitions=[[-7,-5,-7,-2],[-7,-.6,-7,1],[3,-5,3,-3],[9,-4,9,-1],[9,-5.5,9,-7],[-16,0,-13,0],[-11.6,0,-7,0],[-1,-5,-1,-3],[9,-4,13,-4],[14.5,-4,16,-4]]
export function house(parent){
  const parts=[],base=new T.Group()
  parent.add(base)
  const glass=texture(512,256,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h)
    for(const [s,k] of [[0,'#1c344b'],[.23,'#41607e'],[.66,'#7494ac'],[.69,'#506478'],[1,'#243646']])g.addColorStop(s,k)
    c.fillStyle=g;c.fillRect(0,0,w,h)
    c.fillStyle='#192e413b'
    for(let i=0;i<60;i++){
      const x=rand(0,w),y=rand(154,233)
      c.beginPath();c.moveTo(x,y);c.lineTo(x-25,h);c.lineTo(x+25,h);c.fill()
    }
    c.transform(1,0,-.55,1,0,0);c.fillStyle='#e2ffff09'
    for(const [x,s] of [[185,62],[258,15],[480,25]])c.fillRect(x,0,s,h)
  })
  const {put,finish}=batch(base,{glass:new T.MeshStandardMaterial({map:glass,emissiveMap:glass,emissive:0x171b22,roughness:.2,metalness:.48,envMapIntensity:.85})})
  function part(x,y,z,kind='wall'){
    const p={pos:V(x,y,z),items:[],kind}
    parts.push(p);return p
  }
  function box(p,x,y,z,w,h,d,c,ry=0,rx=0,rz=0,type='cube'){
    const v=put(type,x,y,z,w,h,d,c,ry,rx,rz)
    v.owner=p;p.items.push(v)
  }
  const ivory=0xfff6df,cream=0xe3d6c3,slate=0x383c47
  function wall(x,z,u,v,panes){
    const l=Math.hypot(u-x,v-z),dx=(u-x)/l,dz=(v-z)/l,yaw=-Math.atan2(dz,dx)
    function add(a,b,window=0){
      const w=b-a,t=(a+b)/2,X=x+t*dx,Z=z+t*dz
      const p=part(X,2.88,Z,window?'window':'wall')
      function rect(s,y,out,W,H,D,c,type){
        box(p,X+dx*s-dz*out,y,Z+dz*s+dx*out,W,H,D,c,yaw,0,0,type)
      }
      function boards(y,h){
        rect(0,y,0,w+.006,h,.23,cream)
        const n=Math.ceil(w/.175)
        for(let i=0;i<n;i++)rect((i+.5)*w/n-w/2,y,.113,w/n-.014,h,.036,pick([ivory,0xf5ebd7,0xfbf0da]))
      }
      if(!window){boards(2.94,3.05);return}
      const low=window===2?1.52:window===3?2.36:window===4?2.9:1.99,high=window===4?3.7:3.97
      const h=high-low,y=(high+low)/2
      boards((4.48+high)/2,4.48-high)
      if(low>1.55)boards((low+1.42)/2,low-1.42)
      rect(0,y,.045,w,h,.115,pick([0x858381,0x818082,0x797875]),'glass')
      for(const s of [-1,1])rect(s*(w/2-.048),y,.135,.097,h+.16,.17,ivory)
      rect(0,high,.16,w+.08,.14,.2,ivory)
      rect(0,high+.11,.18,w+.13,.07,.23,0xfffcf2)
      rect(0,low,.17,w+.04,.14,.21,ivory)
      rect(0,low-.088,.19,w+.09,.046,.26,slate)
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
  const windows=[[[.52,8.48,2]],[[.62,2.65,1],[3.58,4.76,1,3]],[[.43,9.57,4]],[[.32,1.71,1]],[[.24,5.76,3,2]],[],[[.49,6.51,2]],[[.55,2.88,2],[4.18,5.29,1,3],[6.36,7.44,1,3]],[[3,3.8,1,4],[5,5.8,1,4],[7,7.8,1,4],[11,12.4,1,3]],[],[[1,2.4,1,2],[5,6.6,1,3]],[],[],[],[],[[1,3,1,3],[5,7.8,2],[9,11,1]]]
  outline.forEach(([x,z],i)=>i!==12&&wall(x,z,...outline[(i+1)%outline.length],windows[i]))
  for(const [a,b,c,d] of partitions){
    const n=Math.ceil(Math.hypot(c-a,d-b))
    for(let i=0;i<n;i++){
      const t=(i+.5)/n,X=a+t*(c-a),Z=b+t*(d-b)
      const p=part(X,2.76,Z,'inside')
      box(p,X,2.76,Z,Math.abs(c-a)/n+.12,2.6,Math.abs(d-b)/n+.12,0xe4c498)
    }
  }
  // Oak floors and the raised terrace
  const fixed=batch(parent)
  function slab(a,b,c,d){
    const X=(a+b)/2,Z=(c+d)/2,w=b-a,l=d-c
    fixed.put('cube',X,.68,Z,w,1.43,l,0xc1b6a9)
    fixed.put('cube',X,1.32,Z,w+.06,.12,l+.06,0x645346)
    for(let i=0;i<l*4;i++)fixed.put('cube',X,1.418,c+.125+i*.25,w,.074,.241,pick([0xc59160,0xcd9967,0xc39570,0xd6a16e]))
  }
  slab(-15,-7,-9,-5)
  for(const x of [-13,-9]){
    const p=part(x,2.9,-8.66,'garage')
    for(let i=0;i<8;i++)box(p,x,1.64+i*.37,-8.66,3.87,.35,.15,i===7?cream:0xe9e5d7)
    box(p,x+.91,2.5,-8.77,.09,.19,.09,slate)
  }
  for(const x of [-15,-11,-7]){
    const p=part(x,2.9,-9)
    box(p,x,2.9,-9,.19,3,.19,ivory)
    for(const k of [-1,1])box(p,x+.25*k,4.14,-9,.117,.88,.12,ivory,0,0,-k*.84)
  }
  const chimney=part(10,6.6,-3,'chimney')
  box(chimney,10,6.44,-3,1,2.5,1,0x3e4148)
  box(chimney,10,7.59,-3,1.25,.25,1.25,0x272c32)
  slab(-16,-7,-5,7);slab(-7,3,-5,3);slab(3,9,-7,1);slab(9,16,-7,1)
  slab(-7,-5,3,5)
  function rail(x,z,u,v){
    const l=Math.hypot(u-x,v-z),yaw=-Math.atan2(v-z,u-x)
    const n=Math.ceil(l/1.6)
    for(let i=0;i<n;i++){
      const t=(i+.5)/n,X=x+(u-x)*t,Z=z+(v-z)*t
      const p=part(X,1.94,Z,'rail')
      for(const y of [2.41,1.57])box(p,X,y,Z,l/n+.01,.09,.16,ivory,yaw)
      const m=Math.ceil(l/n/.205)
      for(let j=0;j<m;j++){
        const s=(j/m-.5)/n
        box(p,X+s*(u-x),1.97,Z+s*(v-z),j?.091:.14,.95,.094,ivory,yaw)
      }
    }
    box(part(u,1.95,v,'rail'),u,1.95,v,.15,1,.15,ivory)
  }
  rail(-7,4.96,-5,4.96);rail(-5,5,-5,3);rail(-5,3,3,3);rail(3,3,3,1);rail(3,1,5,1);rail(7,1,9,1)
  for(let i=0;i<8;i++){
    const z=1.23+.46*i,h=1.45-i*.18
    fixed.put('cube',6,h/2,z,2,h,.465,0xb7a998)
    fixed.put('cube',6,h,z,2.06,.062,.46,0xe2d7c6)
  }
  // Covered porch
  for(let i=0;i<6;i++)for(let j=0;j<2;j++){
    const p=part(3.5+i,4.39,j-.13,'porch')
    box(p,p.pos.x,4.39,p.pos.z,1,.19,1.36,0x756960)
    if(j)box(p,p.pos.x,4.28,1.48,1,.24,.14,slate)
  }
  for(const x of [3.36,8.64])box(part(x,2.91,.73),x,2.91,.73,.16,2.95,.16,ivory)
  function furniture(x,z,k){
    const p=part(x,1.91,z,'inside')
    function block(a,y,b,w,h,d,c){box(p,x+a,y,z+b,w,h,d,c)}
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
  furniture(-11,2,'sofa'); furniture(-11,4);furniture(-4,-2,'bed');furniture(12,-2,'bed');furniture(6,-4);furniture(-13,-3)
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
