import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {createServer} from 'vite'
const server=process.env.URL?null:await createServer({server:{host:'127.0.0.1',port:5189}})
if(server)await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const errors=[]
try{
  const page=await browser.newPage({viewport:{width:960,height:620},hasTouch:true})
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto(process.env.URL||server.resolvedUrls.local[0],{waitUntil:'networkidle'})
  const read=async()=>parseInt(await page.textContent('#percent'))
  const fire=async(k,x,y)=>{
    const before=await read()
    await page.keyboard.press(String(k))
    await page.mouse.click(x,y)
    await page.waitForFunction(n=>parseInt(document.querySelector('#percent').textContent)>n,before,{timeout:6500})
    console.log('Power',k,await read()+'%')
  }
  for(const [i,x] of [245,350,460,585,706].entries()){
    await page.click('#reset')
    assert.equal(await read(),0)
    await fire(i+1,x,261)
  }
  await page.click('#reset')
  await page.click('#sound')
  assert.equal(await page.getAttribute('#sound','aria-label'),'Unmute')
  await page.click('#plan')
  await page.keyboard.press('4')
  for(let j=0;j<3&&await read()<100;j++){
    for(let i=0;i<5&&await read()<100;i++){
      await page.mouse.click(180+150*i,215+j*83)
      await page.waitForTimeout(740)
    }
  }
  console.log('End',await read())
  assert.equal(await read(),100)
  await page.waitForSelector('#won[open]',{timeout:8000})
  await page.click('#again')
  assert.equal(await read(),0)
  await page.setViewportSize({width:390,height:844})
  await page.tap('#shore')
  await page.waitForFunction(()=>document.querySelector('#shore').textContent==='House')
  await page.tap('#shore')
  await page.tap('#view')
  await page.tap('#inventory button:nth-child(3)')
  await page.touchscreen.tap(188,418)
  await page.waitForFunction(()=>parseInt(document.querySelector('#percent').textContent)>0)
  await page.tap('#reset')
  await page.tap('#help')
  await page.keyboard.press('Escape')
  await page.screenshot({path:'/tmp/havoc-tested-phone.png'})
  console.log('Mobile and round OK')
  assert.deepEqual(errors,[])
} finally {
  if(errors.length)console.error(errors)
  await browser.close()
  await server?.close()
}
