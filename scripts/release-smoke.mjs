import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdir} from 'node:fs/promises'
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']})
const url=pathToFileURL(resolve(process.env.E2E_FILE||'dist/umbral.html')).href
const errors=[],network=[]
async function create(width,name,death='setback',fragile=false){
  const page=await browser.newPage({viewport:{width,height:width===390?844:900},isMobile:width===390,hasTouch:width===390})
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())})
  await page.context().setOffline(true)
  await page.addInitScript(()=>{const old=crypto.getRandomValues.bind(crypto);crypto.getRandomValues=a=>{if(a instanceof Uint32Array&&a.length===1){a[0]=1831565813;return a}return old(a)}})
  await page.goto(url)
  await page.getByRole('button',{name:'Crear personaje'}).click()
  await page.getByRole('textbox',{name:'Nombre'}).fill(name)
  if(fragile){
    await page.getByRole('button',{name:'Manual',exact:true}).click()
    for(const [label,value] of [['Fuerza','3'],['Destreza','13'],['Voluntad','14']])await page.getByRole('spinbutton',{name:new RegExp(label)}).fill(value)
  }
  await page.getByLabel('Si tu personaje cae').selectOption(death)
  await page.getByRole('button',{name:'Empezar aventura'}).click()
  return page
}
async function cmd(page,text){const f=page.getByLabel('Escribe una acción');await f.fill(text);await f.press('Enter')}
async function tool(page,label){
  const b=page.getByRole('button',{name:label,exact:true})
  if(!await page.locator('.right').isVisible()||await b.getAttribute('aria-pressed')!=='true')await b.click()
}
async function object(page,name,action,section='Entorno'){
  await tool(page,section)
  await page.locator('.right .object').filter({hasText:name}).first().click()
  await page.getByTestId('object-context').getByRole('button',{name:action,exact:true}).click()
}
async function move(page,name){
  await tool(page,'Entorno')
  await page.locator('.right .exit').filter({hasText:name}).first().click()
}
const route=[
 ['buscar herramientas',p=>object(p,'Caja de herramientas','Buscar')],
 ['tomar pico',p=>object(p,'Pico','Tomar')],
 ['enciende mi antorcha',p=>object(p,'Antorcha','Encender','Mochila')],
 ['abajo',p=>move(p,'Sala de la escalera')],
 ['este',p=>move(p,'Cámara de murciélagos')],
 ['este',p=>move(p,'Atrio')],
 ['excavar muro con pico',p=>object(p,'Muro de barro','Excavar con Pico')],
 ['este',p=>move(p,'Refugio')],
 ['preguntar a jhel por la reliquia',p=>object(p,'Jhel-Fries','Preguntar por la reliquia')],
 ['pedir reliquia a jhel',p=>object(p,'Jhel-Fries','Pedir Reliquia del barro')],
 ['invitar a jhel',p=>object(p,'Jhel-Fries','Invitar')],
 ['oeste',p=>move(p,'Atrio')],
 ['oeste',p=>move(p,'Cámara de murciélagos')],
 ['oeste',p=>move(p,'Sala de la escalera')],
 ['arriba',p=>move(p,'Campamento')],
 ['terminar expedición',p=>p.getByRole('button',{name:'Terminar expedición',exact:true}).click()]
]
const snapshot=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('text-rpg-engine:save:v1')).state)
async function photo(page,name){
 if(process.env.SCREENSHOT_DIR){await mkdir(process.env.SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:resolve(process.env.SCREENSHOT_DIR,name+'.png')})}
}
try{
  // Closing a touch panel must never steal focus on the following hybrid input.
  // Force the transition before the next paint to reproduce the former deferred focus race.
  const focusPage=await create(390,'Foco')
  await tool(focusPage,'Entorno')
  await focusPage.locator('.right .object').filter({hasText:'Caja de herramientas'}).click()
  await focusPage.getByTestId('object-context').getByRole('button',{name:'Buscar',exact:true}).evaluate(button=>{
    button.focus()
    button.click()
    document.querySelector('#command').focus()
  })
  await focusPage.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
  assert(await focusPage.getByLabel('Escribe una acción').evaluate(input=>document.activeElement===input),'Closing a panel stole focus from the command field')
  await cmd(focusPage,'tomar pico')
  await focusPage.waitForFunction(()=>JSON.parse(localStorage.getItem('text-rpg-engine:save:v1')).state.clock===2)
  await focusPage.close()
  const outcomes=[]
  for(const width of [390,1440])for(const mode of ['UI','comandos','híbrido']){
    const page=await create(width,'Prueba')
    if(mode==='UI')await photo(page,'onboarding-'+width)
    for(const [i,[text,ui]] of route.entries()){
      if(mode==='UI'||(mode==='híbrido'&&i%2===0))await ui(page);else await cmd(page,text)
      try{
        await page.waitForFunction(({i})=>{const s=JSON.parse(localStorage.getItem('text-rpg-engine:save:v1')).state;return i===15?s.journey.ending==='won':s.clock===i+1},{i},{timeout:2500})
      }catch(error){throw new Error(width+' '+mode+' step '+i+' ('+text+'): '+await page.locator('.main').innerText(),{cause:error})}
    }
    await page.getByRole('heading',{name:'Expedición completada',exact:true}).waitFor()
    const ending=await page.locator('.end-card').innerText()
    assert.match(ending,/Entregada/);assert.match(ending,/Superviviente a salvo/);assert.match(ending,/Pendiente/)
    const s=await snapshot(page)
    outcomes.push({width,mode,clock:s.clock,ending:s.journey.ending,relic:s.entities.reliquia.location,companion:s.entities.jhel.location})
    await page.reload();await page.getByRole('heading',{name:'Expedición completada',exact:true}).waitFor()
    await photo(page,'ending-'+width+'-'+mode)
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await page.close()
  }
  const baseline=outcomes[0];for(const s of outcomes)for(const key of ['clock','ending','relic','companion'])assert.equal(s[key],baseline[key],JSON.stringify(s))
  for(const death of ['setback','permadeath']){
    const page=await create(390,'Frágil',death,true)
    for(const c of ['enciende mi antorcha','ir a boca azul','ir a galería del gas'])await cmd(page,c)
    const s=await snapshot(page)
    if(death==='permadeath'){assert.equal(s.journey.ending,'lost');await page.getByRole('heading',{name:'Fin de la expedición'}).waitFor()}
    else{assert.equal(s.journey.ending,'playing');assert.equal(s.journey.setbacks,1);assert.equal(s.location,'campamento');assert.match(await page.getByTestId('action-result').innerText(),/Retirada forzosa/)}
    await photo(page,'death-'+death);await page.reload()
    assert.equal((await snapshot(page)).journey.ending,s.journey.ending);await page.close()
  }
  assert.deepEqual(errors,[]);assert.deepEqual(network,[])
  console.log('Release smoke (offline):',JSON.stringify(outcomes),'· both death settings verified')
}finally{await browser.close()}
