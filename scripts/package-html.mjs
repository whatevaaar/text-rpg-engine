import {readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
const dir=resolve('dist')
let html=await readFile(resolve(dir,'index.html'),'utf8')
const script=html.match(/<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/)
const style=html.match(/<link\b[^>]*\brel="stylesheet"[^>]*\bhref="([^"]+)"[^>]*>/)
if(!script||!style)throw Error('No se encontraron los recursos compilados')
const js=await readFile(resolve(dir,script[1]),'utf8')
const css=await readFile(resolve(dir,style[1]),'utf8')
html=html.replace(script[0],()=>'<script type="module">'+js.replace(/<\/script/gi,'<\\/script')+'</script>')
html=html.replace(style[0],()=>'<style>'+css+'</style>')
await writeFile(resolve(dir,'umbral.html'),html)
console.log('dist/umbral.html creado; funciona sin servidor.')
