import './style.css'
import {lighting} from './light.js'
import * as T from 'three'
import {V,clamp} from './shapes.js'
import {world} from './world.js'
import {house} from './house.js'
import {$,initUI,audioIcon,powers} from './ui.js'
import {play} from './play.js'

const canvas=$('#game')
let renderer
try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})}
catch(error){$('#error').hidden=false;throw error}
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.shadowMap.autoUpdate=false
addEventListener("materials-loaded",()=>renderer.shadowMap.needsUpdate=true)
renderer.shadowMap.needsUpdate=true
const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.12,495)
scene.userData.camera=camera
const render=lighting(renderer,camera)
const tickWorld=world(scene)
// Capture the surrounding garden once, before the facade enters the scene.
const reflections=new T.WebGLCubeRenderTarget(384,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
const probe=new T.CubeCamera(.22,435,reflections)
const surroundings=new Set(scene.children)
probe.position.set(-1,2.52,6.6)
let capture=false
T.DefaultLoadingManager.onLoad=()=>{capture=true}
const model=house(scene,reflections.texture)
initUI()
const lakeAngle=.624,lakeTilt=.053
let zoom=1,angle=lakeAngle,tilt=lakeTilt,view=0,plan=false
const controls=play({scene,model,camera,renderer})
function resize(){
  camera.aspect=innerWidth/innerHeight
  camera.fov=2*Math.atan(Math.min(.64,.66/Math.max(.66,camera.aspect)))*180/Math.PI
  renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<700?1.5:1.65,Math.sqrt(3300000/(innerWidth*innerHeight))))
  renderer.setSize(innerWidth,innerHeight,false)
  camera.updateProjectionMatrix()
}
resize()
addEventListener('resize',resize)
const pointers=new Map()
let drag=false,pinch=0
function gap(){const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)}
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  drag=pointers.size>1
  if(pointers.size===2)pinch=gap()
}
canvas.onpointermove=e=>{
  const p=pointers.get(e.pointerId)
  if(!p)return
  const dx=e.clientX-p.x,dy=e.clientY-p.y
  if(!drag&&Math.hypot(dx,dy)<5)return
  drag=true;p.x=e.clientX;p.y=e.clientY
  if(pointers.size===2){
    const d=gap()
    zoom=clamp(zoom*pinch/Math.max(d,1),.6,1.65);pinch=d
  }else if(!plan){
    angle-=dx*.006
    tilt=clamp(tilt+dy*.004,.026,1.43)
  }
}
canvas.onpointerup=e=>{
  if(pointers.has(e.pointerId)&&!drag)controls.fire(e.clientX,e.clientY)
  pointers.delete(e.pointerId)
}
canvas.onpointercancel=e=>pointers.delete(e.pointerId)
canvas.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(e.deltaY*.001),.6,1.65)}
canvas.oncontextmenu=e=>e.preventDefault()
$('#view').onclick=()=>{
  if(plan)$('#plan').click()
  view=(view+1)%3
  angle=[lakeAngle,Math.PI+.17,-.06][view]
  tilt=[lakeTilt,.205,.57][view]
  zoom=1
}
$('#plan').onclick=()=>{
  plan=!plan;zoom=1
  $('#plan').setAttribute('aria-pressed',String(plan))
  controls.blueprint(plan)
}
$('#shore').onclick=()=>{
  if(plan)$('#plan').click()
  view=view===2?0:2;angle=view===2?-.06:lakeAngle;tilt=view===2?.57:lakeTilt;zoom=1
}
$('#help').onclick=()=>$('#guide').showModal()
$('#reset').onclick=$('#again').onclick=()=>{
  if(plan)$('#plan').click()
  $('#won').close()
  zoom=1;angle=lakeAngle;tilt=lakeTilt;view=0
  controls.reset()
}
const slots=Array.from(document.querySelectorAll('#inventory button'))
function select(i){
  slots.forEach((s,j)=>s.setAttribute('aria-pressed',String(j===i)))
  controls.select(i)
}
slots.forEach((s,i)=>s.onclick=()=>select(i));select(0)
$('#sound').onclick=()=>{
  const on=controls.sound()
  $('#sound').innerHTML=audioIcon(on)
  $('#sound').setAttribute('aria-label',on?'Mute':'Unmute')
}
addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||e.metaKey||e.ctrlKey||e.altKey||e.repeat)return
  const k=e.key.toLowerCase()
  if(k>='1'&&k<='5'&&k.length===1)select(+k-1)
  const action={v:'view',r:'reset',b:'plan',m:'sound','?':'help'}[k]
  if(action)$('#'+action).click()
  if(k==='escape'&&plan)$('#plan').click()
})
let previous=performance.now(),time=0
function loop(now){
  const dt=Math.min(.05,(now-previous)/1000);previous=now
  if(!$('#guide').open){time+=dt;controls.tick(dt)}
  const a=plan?0:angle,t=plan?1.5707:tilt
  const wide=view===2&&!plan
  if($('#shore').textContent!==(wide?'House':'Shoreline'))$('#shore').textContent=wide?'House':'Shoreline'
  const dist=zoom*(wide?4.08:(plan||view===1?1:camera.aspect<1?1.03:.927))*Math.max(35,plan?15.7/Math.tan(camera.fov*Math.PI/360):0,19.65/(camera.aspect*Math.tan(camera.fov*Math.PI/360)))
  const target=wide?V(0,0,6):V(view===0&&!plan?(camera.aspect<1?1.32:3.74):-2.8,plan?2:view===0?3.22:1.77,plan?0:.45)
  camera.position.copy(target).addScaledVector(V(Math.sin(a)*Math.cos(t),Math.sin(t),Math.cos(a)*Math.cos(t)),dist)
  if(view===0&&!plan)camera.position.y=target.y+Math.sin(t)*Math.min(dist,38)
  camera.lookAt(target)
  const shake=controls.shake||0
  if(shake)camera.position.add(V(Math.random()-.5,Math.random()-.5,0).multiplyScalar(shake))
  tickWorld(time)
  if(capture){
    capture=false
    const hide=scene.children.filter(o=>!surroundings.has(o)&&o.visible)
    hide.forEach(o=>o.visible=false)
    probe.update(renderer,scene)
    hide.forEach(o=>o.visible=true)
    renderer.shadowMap.needsUpdate=true
  }
  render(controls.sheet||scene,plan||wide)
  requestAnimationFrame(loop)
}
loop(previous)
