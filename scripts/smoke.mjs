import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
const port=4181,url='http://127.0.0.1:'+port
const file=process.env.E2E_FILE
const server=file?null:spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',String(port),'--strictPort'],{stdio:'inherit'})
let browser
const errors=[]
const object=(page,name)=>page.locator('.right .object').filter({hasText:name}).first()
const context=page=>page.getByTestId('object-context')
async function command(page,text){
  const field=page.getByLabel('Escribe una acción')
  await field.fill(text);await field.press('Enter')
}
async function create(page,name){
  await page.goto(file?pathToFileURL(resolve(file)).href:url)
  await page.getByRole('button',{name:'Crear personaje'}).click()
  await page.getByRole('textbox',{name:'Nombre'}).fill(name)
  await page.getByRole('button',{name:'Empezar aventura'}).click()
  await page.getByRole('heading',{name:'Campamento',exact:true}).waitFor()
}
async function openTool(page,label){
  const tab=page.getByRole('button',{name:label,exact:true})
  if(!await page.locator('.right').isVisible()||await tab.getAttribute('aria-pressed')!=='true')await tab.click()
}
async function clickObject(page,name,action){
  await openTool(page,['Antorcha','Daga','Jubón protector','Reliquia del barro'].includes(name)?'Mochila':'Entorno')
  await object(page,name).click()
  await context(page).getByRole('button',{name:action,exact:true}).click()
}
async function move(page,name){
  await openTool(page,'Entorno')
  await page.locator('.right .exit').filter({hasText:name}).first().click()
  await page.getByRole('heading',{name,exact:true}).waitFor()
}
async function photo(page,name){
  if(process.env.SCREENSHOT_DIR){
    await mkdir(process.env.SCREENSHOT_DIR,{recursive:true})
    await page.screenshot({path:resolve(process.env.SCREENSHOT_DIR,name+'.png'),fullPage:true})
  }
}
try{
  if(server){
    let ready=false
    for(let i=0;i<40;i++){try{if((await fetch(url)).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,150))}
    assert(ready,'Vite preview did not become ready')
  }
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']})
  const desktop=await browser.newPage({viewport:{width:1440,height:900}})
  desktop.setDefaultTimeout(8000);desktop.on('pageerror',e=>errors.push(String(e)))
  await create(desktop,'Exploradora')
  await photo(desktop,'campamento-desktop')
  await command(desktop,'revisar las cajas')
  await desktop.locator('.clarify').waitFor()
  assert.match(await desktop.locator('.clock strong').innerText(),/^00$/)
  await clickObject(desktop,'Caja de herramientas','Buscar')
  await clickObject(desktop,'Pico','Tomar')
  await command(desktop,'qué tengo en mi mochila')
  assert.match(await desktop.getByTestId('action-result').innerText(),/Antorcha/)
  await command(desktop,'enciende mi antorcha')
  await move(desktop,'Sala de la escalera')
  await command(desktop,'este')
  await desktop.getByRole('heading',{name:'Cámara de murciélagos',exact:true}).waitFor()
  await command(desktop,'este')
  await desktop.getByRole('heading',{name:'Atrio',exact:true}).waitFor()
  assert(await desktop.locator('.right .exit').filter({hasText:'Refugio'}).isDisabled())
  await command(desktop,'excavar muro con pico')
  await move(desktop,'Refugio')
  await clickObject(desktop,'Jhel-Fries','Hablar')
  await context(desktop).getByRole('button',{name:'Pedir Reliquia del barro',exact:true}).click()
  await context(desktop).getByRole('button',{name:'Invitar',exact:true}).click()
  await openTool(desktop,'Diario')
  await desktop.getByText('Jhel-Fries tenía la reliquia cuando hablaron.',{exact:true}).waitFor()
  assert.match(await desktop.locator('.evidence').filter({hasText:'Jhel-Fries tenía'}).innerText(),/Conversación.*Refugio/s)
  await photo(desktop,'diario-desktop')
  await openTool(desktop,'Mapa')
  await desktop.getByRole('img',{name:'Mapa de conexiones observadas'}).waitFor()
  await photo(desktop,'mapa-desktop')
  await desktop.reload()
  await desktop.getByRole('heading',{name:'Refugio',exact:true}).waitFor()
  assert.match(await desktop.locator('.transcript').innerText(),/acepta acompañarte/)
  await photo(desktop,'refugio-desktop')
  for(const name of ['Atrio','Cámara de murciélagos','Sala de la escalera','Campamento'])await move(desktop,name)
  await desktop.getByRole('button',{name:'Terminar expedición',exact:true}).click()
  await desktop.getByRole('heading',{name:'Expedición completada',exact:true}).waitFor()
  assert.match(await desktop.locator('.end-card').innerText(),/Superviviente a salvo/)
  await desktop.reload()
  await desktop.getByRole('heading',{name:'Expedición completada',exact:true}).waitFor()
  await photo(desktop,'victoria-desktop')
  const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1})
  mobile.setDefaultTimeout(8000);mobile.on('pageerror',e=>errors.push(String(e)))
  await create(mobile,'Móvil')
  await mobile.locator('.nearby-object').filter({hasText:'Caja de herramientas'}).click()
  await context(mobile).getByRole('button',{name:'Buscar',exact:true}).click()
  assert(!await mobile.locator('.right').isVisible())
  await clickObject(mobile,'Pico','Tomar')
  await clickObject(mobile,'Antorcha','Encender')
  await mobile.locator('.nearby-exit').filter({hasText:'Sala de la escalera'}).click()
  await mobile.getByRole('heading',{name:'Sala de la escalera',exact:true}).waitFor()
  await move(mobile,'Cámara de murciélagos')
  await clickObject(mobile,'Hongos blancos','Buscar')
  await move(mobile,'Pozo abandonado')
  await clickObject(mobile,'Rusal','Hablar')
  await move(mobile,'Cámara de murciélagos')
  await move(mobile,'Atrio')
  await openTool(mobile,'Entorno')
  await object(mobile,'Muro de barro').click()
  await context(mobile).getByRole('button',{name:'Excavar con Pico',exact:true}).click()
  await move(mobile,'Refugio')
  await clickObject(mobile,'Jhel-Fries','Hablar')
  await clickObject(mobile,'Jhel-Fries','Pedir Reliquia del barro')
  await clickObject(mobile,'Jhel-Fries','Invitar')
  await photo(mobile,'refugio-mobile')
  await openTool(mobile,'Mapa')
  await mobile.getByRole('img',{name:'Mapa de conexiones observadas'}).waitFor()
  await photo(mobile,'mapa-mobile')
  await mobile.getByRole('button',{name:'Cerrar panel',exact:true}).click()
  assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'Overflow on mobile')
  for(const name of ['Atrio','Cámara de murciélagos','Pozo abandonado','Boca azul','Campamento'])await move(mobile,name)
  await mobile.getByRole('button',{name:'Terminar expedición',exact:true}).click()
  await mobile.getByRole('heading',{name:'Expedición completada',exact:true}).waitFor()
  assert.match(await mobile.locator('.end-card').innerText(),/Superviviente a salvo/)
  await photo(mobile,'victoria-mobile')
  assert.equal(errors.length,0,errors.join('\n'))
  console.log('Browser smoke passed: two complete routes, desktop mixed commands/UI, mobile UI, ambiguity, journal, reload, no page errors.')
}finally{await browser?.close();server?.kill()}
