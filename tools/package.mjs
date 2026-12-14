import {mkdir,readFile,writeFile} from 'node:fs/promises'

// The root and the new share link use the same hashed JS, CSS and materials.
const html=await readFile('dist/index.html','utf8')
await mkdir('dist/lakeside',{recursive:true})
await writeFile('dist/lakeside/index.html',html.replace('<head>', '<head>\n  <base href="../">'))
await writeFile('dist/.nojekyll','')

// Older cached root pages still request the original entry points.
const [,script]=html.match(/src="\.\/assets\/(index-[\w-]+\.js)"/)
const [,style]=html.match(/href="\.\/assets\/(index-[\w-]+\.css)"/)
for(const name of ['index-DC0F8YSQ.js','index-CtIHDT6a.js']){
  if(name!==script)await writeFile('dist/assets/'+name,'import "./'+script+'"\n')
}
if(style!=='index-DPeJyk3j.css')await writeFile('dist/assets/index-DPeJyk3j.css','@import "./'+style+'";\n')
