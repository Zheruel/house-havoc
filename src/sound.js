let audio,noise,master,enabled=true
export function unlock(){
  if(!enabled||!window.AudioContext)return
  if(!audio){
    audio=new AudioContext()
    master=audio.createGain();master.gain.value=.42
    master.connect(audio.destination)
    noise=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate)
    const a=noise.getChannelData(0)
    for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
  }
  if(audio.state==='suspended')audio.resume().catch(()=>{})
}
export function mute(){
  enabled=!enabled
  if(master)master.gain.value=enabled?.42:0
  if(enabled){unlock();sound('ui')}
  return enabled
}
export function sound(k){
  if(!audio||!enabled)return
  function wave(hz,end,len,vol,delay=0,kind='sine'){
    const t=audio.currentTime+delay,g=audio.createGain()
    const n=kind==='noise',src=n?audio.createBufferSource():audio.createOscillator()
    let node=src
    if(n){src.buffer=noise;node=audio.createBiquadFilter();node.type='lowpass';src.connect(node)}
    else src.type=kind
    node.frequency.setValueAtTime(hz,t)
    node.frequency.exponentialRampToValueAtTime(end,t+len)
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.008)
    g.gain.exponentialRampToValueAtTime(.0001,t+len)
    node.connect(g);g.connect(master);src.start(t);src.stop(t+len)
  }
  if(k==='ui')return wave(640,350,.1,.18)
  if(k==='win')return [146,220,294,370,440].forEach((n,i)=>wave(n,n,.8,.25,i*.11,'triangle'))
  if(k===1){wave(3900,300, .5,.32,0,'sawtooth');wave(7000,160,.9,.55,0,'noise')}
  if(k===3){wave(50,550,1,.34,0,'triangle');wave(210,44,1,.42)}
  wave(k===4?68:123,28,k===2?1.5:.85,.8)
  wave(k===4?600:5200,110,1.35,.96,0,'noise')
  for(let i=0;i<8;i++)wave(500+Math.random()*5000,350,.2,.24,.05+Math.random()*.4,'noise')
}
