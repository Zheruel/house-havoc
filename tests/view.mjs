import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1280,height:800}})
page.on('pageerror',console.log)
page.on('console',m=>{if(m.type()!=='debug')console.log(m.text().slice(0,600))})
await page.goto(process.env.URL||'http://127.0.0.1:5187/')
await page.waitForTimeout(1100)
for(const name of process.argv.slice(2)){
  if(name==='wide')await page.click('#shore')
  if(name==='back')await page.click('#view')
  if(name==='plan')await page.click('#plan')
  if(name==='phone')await page.setViewportSize({width:390,height:844})
  if(name==='hit')await page.mouse.click(645,388)
  await page.waitForTimeout(name==='hit'?440:450)
  await page.screenshot({path:'/tmp/havoc-'+name+'.png'})
}
await browser.close()
