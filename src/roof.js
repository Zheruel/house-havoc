import * as T from 'three'
import {V,texture,surface,rand} from './shapes.js'

// A hip is the inward offset of the entire stepped eave, including its valleys.
const rim=[[-16.5,7.5],[-6.5,7.5],[-6.5,1.5],[3.5,1.5],[3.5,-.5],[8.5,-.5],[8.5,1.5],[16.5,1.5],[16.5,-7.5],[2.5,-7.5],[2.5,-5.5],[-6.5,-5.5],[-6.5,-9.5],[-15.5,-9.5],[-15.5,-5.5],[-16.5,-5.5]]
const edges=rim.map(([x,z],i)=>{
  const [u,v]=rim[(i+1)%rim.length]
  return [Math.min(x,u),Math.max(x,u),Math.min(z,v),Math.max(z,v)]
})
function height(x,z){
  let r=5
  for(const [a,b,c,d] of edges)r=Math.min(r,Math.max(a-x,x-b,c-z,z-d))
  return 4.65+.43*r
}
function tiles(){
  return texture(512,512,c=>{
    c.fillStyle='#414b61'; c.fillRect(0,0,512,512)
    for(let i=0;i<8;i++)for(let j=0;j<6;j++){
      const x=64*i,y=512*j/6
      const g=c.createLinearGradient(x,0,x+64,0)
      for(const [s,k] of [[0,'#1d273b'],[.11,'#3b495e'],[.27,'#66768b'],[.43,'#59657e'],[.63,'#354259'],[.75,'#232e43'],[.9,'#354054'],[1,'#263248']])g.addColorStop(s,k)
      c.fillStyle=g; c.fillRect(x,y,64,86)
      c.fillStyle='rgba(200,218,250,'+rand(0,.1)+')'; c.fillRect(x,y,64,85)
      c.fillStyle='#131b2b99';c.fillRect(x,y,64,5)
      c.fillStyle='#b8c2de55';c.fillRect(x,y+81,64,3)
    }
  })
}
export function buildRoof(group,parts,box){
  const xyz=[],uv=[],owners=[]
  const mat=new T.MeshStandardMaterial({map:tiles(),color:0xbab5af,side:T.DoubleSide,roughness:.8})
  function tri(p,a,b,c){
    const across=Math.abs(a[1]-b[1])<.001
    for(const v of [a,b,c]){
      xyz.push(...v)
      uv.push((across?v[0]:v[2])/2.1,v[1]/.97)
    }
    owners.push(p)
  }
  const pt=(x,z)=>[x,height(x,z),z]
  for(let i=-16;i<=16;i++)for(let j=-9;j<=7;j++){
    if(j>(i<-6?7:i<=3||i>8?1:-1)||j<(i>=-15&&i<=-7?-9:i<3?-5:-7))continue
    const p={pos:V(i,height(i,j)-.08,j),kind:'roof',items:[],start:xyz.length}
    parts.push(p)
    for(let x=i-.5;x<i+.5;x+=.5)for(let z=j-.5;z<j+.5;z+=.5){
      const a=pt(x,z),b=pt(x+.5,z),c=pt(x+.5,z+.5),d=pt(x,z+.5)
      // Split along the local ridge, even at four-way junctions.
      const m=pt(x+.25,z+.25)
      tri(p,b,a,m);tri(p,d,c,m)
      tri(p,m,c,b);tri(p,m,a,d)
      // Side triangles have their transverse edge along Z.
      for(let k=uv.length-12;k<uv.length;k+=6){
        const index=3*k/2
        const alongZ=Math.abs(xyz[index+4]-xyz[index+7])<.001
        for(let l=0;l<3;l++)uv[k+l*2]=xyz[index+3*l+(alongZ?2:0)]/2.1
      }
    }
    p.end=xyz.length
    box(p,i,p.pos.y-.224,j,1,.126,1,0x443a35)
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
    const l=Math.hypot(u-x,v-z), n=Math.ceil(l)
    for(let k=0;k<n;k++){
      const t=(k+.5)/n, X=x+(u-x)*t,Z=z+(v-z)*t
      const p=chunks.reduce((a,b)=>Math.hypot(X-a.pos.x,Z-a.pos.z)<Math.hypot(X-b.pos.x,Z-b.pos.z)?a:b)
      const dy=height(X+(u-x)/n/2,Z+(v-z)/n/2)-height(X-(u-x)/n/2,Z-(v-z)/n/2)
      box(p,X,height(X,Z)+offset,Z,Math.hypot(l/n,dy)+.038,h,width,color,Math.atan2(z-v,u-x),0,Math.atan2(dy,l/n))
    }
  }
  rim.forEach(([x,z],i)=>{
    const [u,v]=rim[(i+1)%rim.length]
    beam(x,z,u,v,.19,.28,0x39343b,-.15)
    beam(x,z,u,v,.23,.065,0x36383c,-.008)
  })
  for(const a of [[-16.5,7.5,-11.5,2.5],[-6.5,7.5,-11.5,2.5],[-11.5,2.5,-11.5,-.5],[-15.5,-9.5,-11,-5],[-6.5,-9.5,-11,-5],[-11,-5,-11.5,-.5],[-6.5,1.5,-10,-2],[-10,-2,0,-2],[3.5,1.5,0,-2],[2.5,-7.5,6,-4],[6,-4,12.5,-4],[16.5,-7.5,12.5,-3.5],[16.5,1.5,12.5,-2.5],[8.5,1.5,12.5,-2.5],[12.5,-2.5,12.5,-4]])beam(...a,.19,.115,0x393e43,.045)
  return mesh
}
