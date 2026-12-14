import * as T from 'three'
export const V = (x=0,y=0,z=0)=>new T.Vector3(x,y,z)
let seed = 375641
export const rand = (a=0,b=1)=>a+(b-a)*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
export const pick = arr=>arr[Math.floor(rand(0,arr.length))]
export const clamp = T.MathUtils.clamp
export function texture(w,h,paint) {
  const c=document.createElement('canvas')
  c.width=w; c.height=h
  paint(c.getContext('2d'),w,h)
  const map=new T.CanvasTexture(c)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=8
  map.colorSpace=T.SRGBColorSpace
  return map
}
const cube=new T.BoxGeometry(), stone=new T.IcosahedronGeometry(1,0), bush=new T.IcosahedronGeometry(1,1)
const cone=new T.ConeGeometry(1,1,9), pole=new T.CylinderGeometry(.8,1,1,8)
export const geometries={cube,stone,bush,cone,pole}
export function batch(parent,materials={}) {
  const sets={}
  const obj=new T.Object3D()
  function put(type,x,y,z,w,h,d,color,ry=0,rx=0,rz=0){
    obj.position.set(x,y,z); obj.rotation.set(rx,ry,rz,'YXZ'); obj.scale.set(w,h,d)
    obj.updateMatrix()
    const item={matrix:obj.matrix.clone(),color}
    ;(sets[type]??=[]).push(item)
    return item
  }
  function finish(shadows=true) {
    const meshes=[]
    for(const [type,list] of Object.entries(sets)){
      const mat=materials[type]??new T.MeshStandardMaterial({roughness:.89,flatShading:true})
      const mesh=new T.InstancedMesh(geometries[type]??cube,mat,list.length)
      mesh.castShadow=shadows; mesh.receiveShadow=shadows
      list.forEach((v,i)=>{
        mesh.setMatrixAt(i,v.matrix)
        mesh.setColorAt(i,new T.Color(v.color))
        v.mesh=mesh; v.index=i
      })
      mesh.userData.items=list
      mesh.computeBoundingSphere()
      parent.add(mesh); meshes.push(mesh)
    }
    return meshes
  }
  return {put,finish}
}
export function surface(parent,vertices,material,uv,colors){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  if(colors)g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,material)
  parent.add(mesh)
  return mesh
}
