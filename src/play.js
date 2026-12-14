import {onSlab} from './house.js'
import * as T from 'three'
import {V,clamp,rand,pick,geometries,texture} from './shapes.js'
import {ground} from './world.js'
import {blueprint} from './plan.js'
import {unlock,mute,sound} from './sound.js'
import {$} from './ui.js'

export function play({scene,model,camera,renderer}){
  const {parts,show,targets}=model
  const chart=blueprint(parts),ray=new T.Raycaster()
  const capacity=1800, debris=new T.InstancedMesh(geometries.cube,new T.MeshStandardMaterial({roughness:.83}),capacity)
  debris.frustumCulled=false;debris.count=0;debris.receiveShadow=true
  scene.add(debris)
  const records=[],fx=[],events=[],dummy=new T.Object3D()
  let selected=0,score=0,combo=0,last=-10,previous=-1,clock=0,fallen=0,finished=false,next=0,cursor=0,hits=0
  let best=0
  try{best=Number(localStorage.getItem('havoc.best')||0)}catch{}
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
  const api={select(i){selected=i;sound('ui')},sound:mute,fire,reset,tick,shake:0,sheet:null,
    blueprint(enable){
      api.sheet=enable?chart.scene:null
      if(enable)chart.refresh()
    }}
  function addEffect(o,duration,animate){
    scene.add(o);fx.push({o,duration,animate,start:clock})
  }
  function clean(e){
    scene.remove(e.o)
    if(!e.o.isSprite)e.o.geometry.dispose();e.o.material.dispose()
  }
  function ring(at,r,color,duration=.48){
    const o=new T.Mesh(new T.RingGeometry(.955,1,80),new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,depthWrite:false}))
    o.position.copy(at);o.rotation.x=-Math.PI/2
    addEffect(o,duration,t=>{o.scale.setScalar(.1+r*(1-(1-t)**3));o.material.opacity=(1-t)**2})
  }
  const smoke=texture(128,128,c=>{
    c.clearRect(0,0,128,128)
    for(let i=0;i<75;i++){
      const a=rand(0,6.28),d=rand(0,40),s=rand(11,26)
      const x=64+d*Math.cos(a),y=64+d*Math.sin(a)
      const g=c.createRadialGradient(x,y,0,x,y,s)
      g.addColorStop(0,'rgba(255,255,255,.21)');g.addColorStop(1,'rgba(255,255,255,0)')
      c.fillStyle=g;c.fillRect(x-s,y-s,2*s,2*s)
    }
  })
  function dust(at,k){
    const count=k===0?6:11
    for(let i=0;i<count;i++){
      const o=new T.Sprite(new T.SpriteMaterial({map:smoke,color:pick([0xbaa898,0xa9a4a0,0x8e8880]),transparent:true,opacity:.02,depthWrite:false,rotation:rand(0,6)}))
      const drift=V(rand(-3,3),rand(.5,3),rand(-3,3))
      const scale=rand(2,5)
      addEffect(o,rand(.75,1.55),t=>{
        o.position.copy(at).addScaledVector(drift,.32+t)
        o.scale.setScalar(scale*(.38+t))
        o.material.opacity=.62*Math.sin(Math.PI*Math.sqrt(t))
        o.material.rotation+=.006
      })
    }
  }
  function flash(at,color){
    const o=new T.Mesh(new T.SphereGeometry(1,16,12),new T.MeshBasicMaterial({color,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
    o.position.copy(at)
    addEffect(o,.27,t=>{o.scale.setScalar(.3+t*2.7);o.material.opacity=(1-t)**2})
  }
  function bolt(a,b){
    const points=[a]
    for(let i=1;i<13;i++)points.push(a.clone().lerp(b,i/13).add(V(rand(-.43,.43),rand(-.4,.4),rand(-.26,.26))))
    points.push(b)
    for(const radius of [.042,.16]){
      const o=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),30,radius,5),new T.MeshBasicMaterial({color:radius<.1?0xffffff:0x679fee,transparent:true,blending:T.AdditiveBlending}))
      addEffect(o,.36,t=>o.material.opacity=(1-t)*(radius>.1?.52:1))
    }
  }
  function fragment(p,at,power){
    const roof=p.kind==='roof',glass=p.kind==='window'
    const count=roof?3:glass?15:7
    for(let i=0;i<count;i++){
      const index=cursor++%capacity
      const pos=p.pos.clone().add(V(rand(-.4,.4),rand(-.48,.5),rand(-.39,.38)))
      const velocity=pos.clone().sub(at).normalize().multiplyScalar(rand(2,8))
      velocity.add(V(rand(-3,3),rand(4,11),rand(-3,3)))
      const size=roof?V(rand(.33,.9),.09,rand(.3,.85)):glass?V(rand(.08,.51),.045,rand(.11,.7)):V(rand(.18,.48),rand(.12,.42),rand(.3,1.26))
      const color=roof?pick([0x3b4146,0x444649,0x645345]):glass?pick([0x7d9bb4,0xa7c7da,0xe2ddd1]):pick([0xe5ddd0,0xc0ad99,0x9a7958])
      debris.setColorAt(index,new T.Color(color))
      records[index]={pos,velocity,size,start:clock,spin:rand(-6,6),pull:power===3?at.clone():null}
    }
    debris.count=records.length;debris.instanceColor.needsUpdate=true
  }
  function moveDebris(dt){
    let changed=false
    records.forEach((v,i)=>{
      if(v.stop)return
      changed=true
      const {pos,velocity,size,pull}=v,age=clock-v.start
      if(pull){
        const r=pos.clone().sub(pull).applyAxisAngle(V(0,1,0),dt*8).multiplyScalar(Math.exp(-dt*3.1))
        pos.copy(pull).add(r);pos.y+=dt*3
        size.multiplyScalar(Math.exp(-dt*2.6))
        if(age>.98){v.stop=true;size.setScalar(0)}
      }else{
        velocity.y-=22*dt;pos.addScaledVector(velocity,dt)
        const floor=onSlab(pos)?1.12:ground(pos.x,pos.z)
        if(pos.y<floor+size.y*.5){
          pos.y=floor+size.y*.5
          velocity.multiplyScalar(.47);velocity.y*=-.59;v.spin*=.52
          if(velocity.y<.89||age>3)v.stop=true
        }
        if(pos.y<-1||age>4){v.stop=true;size.setScalar(0)}
      }
      dummy.position.copy(pos);dummy.scale.copy(size)
      dummy.rotation.set(v.stop?0:age*v.spin,age*v.spin*1.35,v.stop?0:age*4)
      dummy.updateMatrix();debris.setMatrixAt(i,dummy.matrix)
    })
    if(changed)debris.instanceMatrix.needsUpdate=true
  }
  function hud(){
    const pct=finished?100:Math.min(99,Math.max(fallen?1:0,Math.round(100*fallen/parts.length)))
    $('#percent').textContent=pct+'%'
    $('#meter div').style.width=pct+'%'
    $('#points').hidden=!score
    $('#points').textContent=score.toLocaleString('en-US')+' PTS'+(combo>1?'   ×'+combo:'')
    if(api.sheet)chart.refresh()
    renderer.shadowMap.needsUpdate=true
  }
  function label(at,text){
    const p=at.clone().project(camera)
    const o=document.createElement('span')
    o.className='pop';o.textContent=text
    o.style.left=clamp((1+p.x)/2*innerWidth,70,innerWidth-70)+'px'
    o.style.top=clamp((1-p.y)/2*innerHeight,132,innerHeight-65)+'px'
    $('#feedback').append(o);o.onanimationend=()=>o.remove()
  }
  function blast(at,k,r,multi){
    if(finished)return
    const affected=[]
    for(const p of parts){
      if(p.dead)continue
      const {x,y,z}=p.pos.clone().sub(at)
      const dist=k===1?Math.hypot(x*.27,y*.44,z):Math.hypot(x,y*(k===0?.73:.24),z)
      if(dist<r)affected.push(p)
    }
    if(!affected.length)return
    for(const p of affected)show(p,false)
    // Detached roof islands fall once no nearby wall remains.
    const supports=parts.filter(p=>!p.dead&&(['wall','window','inside','garage'].includes(p.kind)||p.kind==='porch'&&p.pos.y<3))
    for(const p of parts){
      if(p.dead||!['roof','porch','chimney'].includes(p.kind))continue
      if(!supports.some(q=>Math.hypot(q.pos.x-p.pos.x,q.pos.z-p.pos.z)<5.3)){
        affected.push(p);show(p,false)
      }
    }
    if(fallen+affected.length>=parts.length*.94){
      for(const p of parts)if(!p.dead){show(p,false);affected.push(p)}
      finished=true;later(.95,win)
    }
    fallen+=affected.length
    const reward=affected.length*10*multi
    score+=reward
    for(const p of affected)fragment(p,at,k)
    if(!reduce)api.shake=Math.max(api.shake,k===2?.75:.34)
    if(k!==3){dust(at,k);ring(at,r*1.35,k===1?0x9adfff:0xffe6bc);flash(at,k===1?0x80ccff:0xffb673)}
    sound(k);label(at,'+'+reward.toLocaleString('en-US'));hud()
  }
  function later(delay,fn){events.push({when:clock+delay,fn})}
  function fire(x,y){
    if(finished||clock<next)return
    unlock()
    ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},camera)
    let at
    if(!api.sheet){
      const hit=ray.intersectObjects(targets,false).find(h=>{
        const data=h.object.userData
        const part=data.owners?.[h.faceIndex]??data.items?.[h.instanceId]?.owner
        return part&&!part.dead
      })
      if(hit){
        at=hit.point
        const data=hit.object.userData
        const piece=data.owners?.[hit.faceIndex]??data.items?.[hit.instanceId]?.owner
        if(piece&&piece.pos.distanceTo(at)>1.65)at.lerp(piece.pos,.6)
      }
    }
    if(!at){
      const plane=new T.Plane(V(0,1,0),-2)
      const p=ray.ray.intersectPlane(plane,V())
      if(!p)return
      const live=parts.filter(v=>!v.dead)
      const nearest=live.reduce((a,b)=>a.pos.distanceToSquared(p)<b.pos.distanceToSquared(p)?a:b)
      if(nearest.pos.distanceTo(p)>7){label(p,'Aim at the house');return}
      at=nearest.pos.clone()
    }
    const k=selected
    combo=clock-last<2?Math.min(10,combo+1):1
    const multi=combo*(previous!==k&&previous!==-1?1.5:1)
    previous=k;last=clock;hits++;next=clock+[.11,.22,.46,.54,.56][k]
    if(k===0)blast(at,k,2.52,multi)
    if(k===1){
      bolt(at.clone().add(V(1,22,0)),at)
      for(const s of [-1,1])bolt(at,at.clone().add(V(6*s,.6,rand(-1,1))))
      blast(at,k,2.08,multi)
    }
    if(k===2){
      const o=new T.Mesh(new T.IcosahedronGeometry(1.48,1),new T.MeshStandardMaterial({color:0x592d20,emissive:0xcf4417,flatShading:true}))
      addEffect(o,.4,t=>{o.position.copy(at).add(V(5,19,-4).multiplyScalar(1-t*t));o.rotation.x=t*4})
      later(.4,()=>blast(at,k,5.25,multi))
    }
    if(k===3){
      const o=new T.Mesh(new T.SphereGeometry(1,32,16),new T.MeshBasicMaterial({color:0x040608}))
      o.position.copy(at);o.position.y+=1
      addEffect(o,1.1,t=>o.scale.setScalar(1.96*Math.sin(t*Math.PI)**.43))
      for(let j=0;j<4;j++)later(j*.14,()=>ring(o.position,3.8,0x9aafff,.58))
      blast(at,k,5.95,multi)
    }
    if(k===4){
      const dir=at.x>0?-1:1
      for(let j=0;j<3;j++){
        const a=at.clone().add(V(dir*j*3.9,0,0))
        later(j*.19,()=>blast(a,k,3.32,multi))
      }
    }
  }
  function win(){
    sound('win')
    best=Math.max(score,best)
    try{localStorage.setItem('havoc.best',best)}catch{}
    $('#result').innerHTML='<em>'+score.toLocaleString('en-US')+' points</em> in '+hits+' hits<br>Personal best · '+best.toLocaleString('en-US')
    $('#won').showModal()
  }
  $('#share').onclick=async()=>{
    const text='I demolished the lake house in '+hits+' hits for '+score.toLocaleString('en-US')+' points. Can you beat me?'
    const url=import.meta.env.DEV?location.href:new URL('lakeside/',document.baseURI).href
    try{
      if(navigator.share)await navigator.share({title:'House Havoc',text,url})
      else{await navigator.clipboard.writeText(text+' '+url);$('#share').textContent='Copied'}
    }catch(e){if(e.name!=='AbortError')window.prompt('Copy score and link',text+' '+url)}
  }
  function reset(){
    for(const p of parts)show(p,true)
    fx.splice(0).forEach(clean)
    records.length=debris.count=cursor=events.length=fallen=hits=score=combo=next=api.shake=0
    last=-10;previous=-1;finished=false
    $('#feedback').replaceChildren();$('#share').textContent='Share score'
    hud();sound('ui')
  }
  function tick(dt){
    clock+=dt;api.shake*=Math.exp(-dt*9)
    if(combo&&clock-last>=2){combo=0;hud()}
    for(let i=events.length-1;i>=0;i--)if(events[i].when<=clock)events.splice(i,1)[0].fn()
    for(let i=fx.length-1;i>=0;i--){
      const e=fx[i],t=(clock-e.start)/e.duration
      if(t>=1)clean(fx.splice(i,1)[0])
      else e.animate(t)
    }
    moveDebris(dt)
  }
  return api
}
