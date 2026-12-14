import * as T from 'three'
import {V,batch,texture,pick,rand} from './shapes.js'
import {buildRoof} from './roof.js'

export const outline=[[-16,0],[-6,0],[-6,2],[0,2],[0,.5],[6,.5],[6,1],[16,1],[16,-7],[3,-7],[3,-5],[-7,-5],[-7,-9],[-15,-9],[-15,-5],[-16,-5]]
export const partitions=[[-7,-5,-7,-2],[3,-5,3,-3],[9,-4,9,-1],[9,-5.5,9,-7],[-16,-2,-13,-2],[-11.6,-2,-7,-2],[-1,-5,-1,-3],[9,-4,13,-4],[14.5,-4,16,-4]]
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
  const ivory=0xfffdf5,cream=0xe4e1da,slate=0x383c47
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
        for(let i=0;i<n;i++)rect((i+.5)*w/n-w/2,y,.113,w/n-.014,h,.036,pick([ivory,0xf3f1ea,0xf6f5f0]))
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
      if(window===5||window===2){
        for(let i=1;i<=2;i++)rect(0,low+h*i/3,.155,w,.062,.105,ivory)
        rect(0,y,.15,.057,h,.09,ivory)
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
  const windows=[
    [[.7,3.95,2,5],[5.3,6.5,1,2]],[[.14,1.88,1,5]],
    [[.3,3.6,2,5],[4.3,5.56,1,2]],[[.08,1.39,1,5]],
    [[.22,2.4,1,5],[3.3,4.62,1,2]],[],
    [[.62,5.1,3,5],[6.46,8.05,1,5]],[[4,5.34,1,3]],
    [[3,3.8,1,4],[5,5.8,1,4],[7,7.8,1,4],[11,12.4,1,3]],[],
    [[1,2.4,1,2],[5,6.6,1,3]],[],[],[],[],[[1,2.4,1,3],[3,4.3,1,3]]]
  outline.forEach(([x,z],i)=>i!==12&&wall(x,z,...outline[(i+1)%outline.length],windows[i]))
  wall(12.1,1,12.1,4.96,[])
  wall(12.1,4.96,16,4.96,[[1.54,2.77,1,3]])
  wall(16,4.96,16,1,[[1.55,2.78,1,3]])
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
    for(let i=0;i<l*4;i++)fixed.put('cube',X,1.418,c+.125+i*.25,w,.074,.241,pick([0x966750,0x986952,0x9a7157,0x996c51]))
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
  for(const [x,z] of [[4,-2.7],[10,-1.7]]){
    const stack=part(x,6.6,z,'chimney')
    box(stack,x,6.4,z,.94,2.14,.91,0x535253)
    box(stack,x,7.39,z,1.3,.16,1.27,0x22262b)
    box(stack,x,7.61,z,1.12,.34,1.13,0x454849)
  }
  slab(-16,-7,-5,3);slab(-7,3,-5,3);slab(3,16,-7,3)
  slab(6,16,3,5)
  slab(-16,-9,3,5)
  function skirt(a,b,z,side=false){
    for(let i=0;i<7;i++){
      const c=pick([0xb78855,0xbe925d,0xc79962])
      if(side)fixed.put('cube',a,.135+i*.2,z+b/2,.095,.178,b,c)
      else fixed.put('cube',(a+b)/2,.135+i*.2,z,b-a,.178,.095,c)
    }
  }
  skirt(-16,-9,5);skirt(-6,.5,3);skirt(6,12.12,5)
  skirt(-16,3,2,true);skirt(-9,2,3,true);skirt(6,2,3,true)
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
  rail(-15.88,2.1,-15.88,4.87);rail(-15.88,4.87,-9.12,4.87)
  rail(-5.92,2.88,.5,2.88)
  rail(6.12,4.86,12.1,4.86)
  function stairs(x,z,w,light){
    for(let i=0;i<6;i++){
      const h=1.36-i*.234
      const depth=z+i*.41+.2
      const width=w+i*.16
      fixed.put('cube',x,h/2,depth,width,h,.412,light?0xb38353:0x754533)
      fixed.put('cube',x,h,depth,width+.04,.07,.45,light?0xdfb57b:0x935e42)
    }
  }
  stairs(-7.52,3,2.59,true);stairs(3.2,3,4.77,false)
  for(const [a,b,z] of [[-16,-9,3],[-9,-5,3],[6,12.2,5]]){
    for(let x=a+.5;x<b;x++){
      const p=part(x,4.29,z-.06,'porch')
      box(p,x,4.29,z-.06,1,.28,.22,ivory)
    }
    const n=Math.ceil((b-a)/6.5)
    for(let i=0;i<=n;i++){
      const x=a+.14+(b-a-.28)*i/n
      const p=part(x,2.93,z-.14,'porch')
      box(p,x,2.93,z-.14,.22,3,.22,ivory)
      for(const k of [-1,1])if((i>0&&k<0)||(i<n&&k>0)){
        for(let l=0;l<5;l++)box(p,x+k*(.16+l*.11),3.91+l*.057,z-.14,.114,.63-l*.11,.156,ivory)
      }
    }
  }
  for(const x of [-7.93,-6.84]){
    const p=part(x,2.71,.21,'door')
    box(p,x,2.71,.21,1.07,2.49,.14,0xb5a89a)
    for(let i=-3;i<=3;i++)box(p,x+i*.145,2.71,.294,.136,2.38,.034,0xcac0b4)
    box(p,x,4.01,.22,1.2,.12,.21,ivory)
    box(p,x+(x<-7?.43:-.43),2.52,.343,.056,.21,.062,slate)
  }
  for(const [x,z] of [[-16,3.11],[-9,3.14],[-.15,2.14],[6.02,5.1],[16.18,4.97],[16.12,-6.97],[-7,-9.13],[3,-7.12]]){
    const p=part(x,2.74,z,'trim')
    box(p,x,2.86,z,.055,3.06,.055,0x262a2e,0,0,0,'pole')
  }
  // Timber seating on the sheltered decks.
  for(const [x,z] of [[-12.5,2],[-10.8,2],[9,3.2],[11.3,3.2]]){
    const p=part(x,2.02,z,'seat')
    for(const s of [-1,1]){
      box(p,x+s*.43,1.87,z,.09,.83,.92,0x4a3830)
      box(p,x+s*.43,2.29,z,.11,.08,1.02,0x9a7354)
    }
    box(p,x,1.99,z,.85,.23,.9,0xc6b29a)
    box(p,x,2.31,z-.44,.84,.86,.21,0xd1c2af,0,-.17)
  }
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
  furniture(-10,-1,'sofa'); furniture(-4,-2,'bed');furniture(12,-2,'bed');furniture(6,-4);furniture(-13,-3.6)
  for(const x of [-14.45,-11.35,-8.46,-5.75,-.19,5.92,12.06]){
    const z=x< -9?3.12:x<5?2.16:5.1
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
