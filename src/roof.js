import * as T from 'three'
import {V,texture,surface,rand} from './shapes.js'

// Each roof cell owns its pitched faces, fascia, gutter and ridge caps.
const rim=[[-17.5,5.5],[-9.5,5.5],[-9.5,4.5],[4.5,4.5],[4.5,6.5],[10.5,6.5],[10.5,-9.5],[1.5,-9.5],[1.5,-5.5],[-7.5,-5.5],[-7.5,-9.5],[-16.5,-9.5],[-16.5,-5.5],[-17.5,-5.5]]
const edges=rim.map(([x,z],i)=>{
  const [u,v]=rim[(i+1)%rim.length]
  return [Math.min(x,u),Math.max(x,u),Math.min(z,v),Math.max(z,v)]
})
function height(x,z){
  let r=6
  for(const [a,b,c,d] of edges)r=Math.min(r,Math.max(a-x,x-b,c-z,z-d))
  return 4.46+.382*r
}
export function slate(){
  const map=texture(768,768,c=>{
    for(let i=0;i<12;i++)for(let j=0;j<8;j++){
      const x=64*i,y=96*j
      const g=c.createLinearGradient(x,0,x+64,0)
      for(const [s,k] of [[0,'#383634'],[.11,'#484646'],[.27,'#605e5c'],[.43,'#5d5958'],[.63,'#514f4d'],[.82,'#494744'],[1,'#383636']])g.addColorStop(s,k)
      c.fillStyle=g;c.fillRect(x,y,64,96)
      c.fillStyle='rgba(180,172,166,'+rand(0,.14)+')';c.fillRect(x,y,64,96)
      const lip=c.createLinearGradient(0,y,0,y+96)
      lip.addColorStop(0,'#080606ed');lip.addColorStop(.17,'#100d0b41')
      lip.addColorStop(.38,'#08060600');lip.addColorStop(.93,'#e1d8ce19')
      lip.addColorStop(1,'#fff6eb57')
      c.fillStyle=lip;c.fillRect(x,y,64,96)
      c.lineWidth=7;c.strokeStyle='#16141ac7'
      c.beginPath();c.moveTo(x,y+3);c.quadraticCurveTo(x+31,y+23,x+64,y+3);c.stroke()
      c.lineWidth=2;c.strokeStyle='#eee3ce98'
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+31,y+15,x+64,y);c.stroke()
    }
  })
  return new T.MeshStandardMaterial({map,color:0xdfdedd,bumpMap:map,bumpScale:.062,side:T.DoubleSide,roughness:.72})
}
export function buildRoof(group,parts,box){
  const xyz=[],uv=[],owners=[]
  const mat=slate()
  function tri(p,a,b,c){
    const alongX=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))>
                 Math.abs((b[2]-a[2])*(c[1]-a[1])-(b[1]-a[1])*(c[2]-a[2]))
    for(const v of [a,b,c]){
      xyz.push(...v)
      uv.push((alongX?v[0]:v[2])/3.08,(v[1]-4.46)/1.08)
    }
    owners.push(p)
  }
  const pt=(x,z)=>[x,height(x,z),z]
  for(let i=-17;i<=10;i++)for(let j=-9;j<=6;j++){
    if(j>(i< -9?5:i<5?4:6)||j<(i>=-16&&i<=-8||i>=2?-9:-5))continue
    const p={pos:V(i,height(i,j)-.08,j),kind:'roof',items:[],start:xyz.length}
    parts.push(p)
    for(let x=i-.5;x<i+.5;x+=.5)for(let z=j-.5;z<j+.5;z+=.5){
      const a=pt(x,z),b=pt(x+.5,z),c=pt(x+.5,z+.5),d=pt(x,z+.5),m=pt(x+.25,z+.25)
      tri(p,b,a,m);tri(p,d,c,m);tri(p,m,c,b);tri(p,m,a,d)
    }
    p.end=xyz.length
    box(p,i,4.27,j,1,.118,1,0xccc6b6)
  }
  const mesh=surface(group,xyz,mat,uv)
  mesh.castShadow=mesh.receiveShadow=true
  const attr=mesh.geometry.attributes.position
  mesh.userData.owners=owners
  for(const p of parts.filter(p=>p.kind==='roof')){
    p.setRoof=visible=>{
      if(visible)attr.array.set(xyz.slice(p.start,p.end),p.start)
      else attr.array.fill(0,p.start,p.end)
      attr.needsUpdate=true
    }
  }
  // Trim travels with the tiles at the eaves.
  const chunks=parts.filter(p=>p.kind==='roof')
  function beam(x,z,u,v,width,h,color,offset){
    const l=Math.hypot(u-x,v-z), n=Math.ceil(l/(offset>0?.39:1))
    for(let k=0;k<n;k++){
      const t=(k+.5)/n, X=x+(u-x)*t,Z=z+(v-z)*t
      const p=chunks.reduce((a,b)=>Math.hypot(X-a.pos.x,Z-a.pos.z)<Math.hypot(X-b.pos.x,Z-b.pos.z)?a:b)
      const dy=height(X+(u-x)/n/2,Z+(v-z)/n/2)-height(X-(u-x)/n/2,Z-(v-z)/n/2)
      box(p,X,height(X,Z)+offset,Z,Math.hypot(l/n,dy)+(offset>0?-.008:.038),h,width,color,Math.atan2(z-v,u-x),0,Math.atan2(dy,l/n))
    }
  }
  rim.forEach(([x,z],i)=>{
    const [u,v]=rim[(i+1)%rim.length]
    beam(x,z,u,v,.13,.21,0x282521,-.126)
    beam(x,z,u,v,.225,.07,0x252327,-.035)
  })
  const hips=[[-17.5,5.5,-12,0],[-9.5,5.5,-13.5,1.5],[-16.5,-9.5,-12,-5],[-7.5,-9.5,-12,-5],[-12,-5,-12,0],[-9.5,4.5,-4.5,-.5],[-4.5,-.5,-.5,-.5],[4.5,4.5,-.5,-.5],[4.5,6.5,7.5,3.5],[10.5,6.5,7.5,3.5],[7.5,3.5,6,2],[6,2,6,-5],[1.5,-9.5,6,-5],[10.5,-9.5,6,-5]]
  for(const a of hips)beam(...a,.185,.126,0x484441,.038)
  return mesh
}
