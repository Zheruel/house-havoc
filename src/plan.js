import * as T from 'three'
import {outline} from './house.js'
import {texture} from './shapes.js'
export function blueprint(parts){
  const scene=new T.Scene()
  scene.background=new T.Color(0x102e49)
  const map=texture(2048,2048,()=>{})
  const board=new T.Mesh(new T.PlaneGeometry(48,48),new T.MeshBasicMaterial({map}))
  board.rotation.x=-Math.PI*.5;board.position.y=2;scene.add(board)
  const ctx=map.image.getContext('2d')
  function refresh(){
    ctx.setTransform(2048/48,0,0,2048/48,1024,1024)
    ctx.fillStyle='#102e49';ctx.fillRect(-24,-24,48,48)
    ctx.beginPath();outline.forEach(([x,z])=>ctx.lineTo(x,z));ctx.closePath()
    ctx.fillStyle='#154567';ctx.fill()
    ctx.strokeStyle='#80c7ec';ctx.lineWidth=.045;ctx.stroke()
    for(let i=-48;i<49;i++){
      ctx.fillStyle=i%4?'#a6dcff12':'#a6dcff26'
      ctx.fillRect(i*.5,-24,.023,48);ctx.fillRect(-24,i*.5,48,.023)
    }
    for(const p of parts){
      if(p.kind==='roof'){
        ctx.fillStyle=p.dead?'#061b2a88':'#6dcdfa22'
        ctx.fillRect(p.pos.x-.47,p.pos.z-.47,.94,.94)
      }
    }
    for(const p of parts){
      if(['roof','porch','chimney'].includes(p.kind))continue
      ctx.fillStyle=p.dead?'#a84f39':p.kind==='window'?'#78d2ff':'#e0f5ff'
      for(const v of p.items){
        const m=v.matrix.elements
        ctx.save();ctx.transform(m[0],m[2],m[8],m[10],m[12],m[14])
        if(p.kind==='inside'&&Math.abs(m[0]*m[10])>.5){ctx.globalAlpha=.35}
        ctx.fillRect(-.5,-.5,1,1);ctx.restore()
      }
    }
    ctx.font='500 .4px "IBM Plex Mono",monospace'
    ctx.strokeStyle='#aff0ff';ctx.fillStyle='#aff0ff'
    ctx.textAlign='center'
    ctx.fillText('ROAD',-11,-10.25)
    ctx.fillText('LAKE MJØSA',0,8.7)
    ctx.textAlign='left'
    ctx.fillText('01  /  CONCEPT PLAN',-16.5,9.9)
    ctx.textAlign='right'
    ctx.fillText('RED  /  DESTROYED',16.5,9.9)
    map.needsUpdate=true
  }
  return {scene,refresh}
}
