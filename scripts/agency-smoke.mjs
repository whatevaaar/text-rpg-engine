import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdir} from 'node:fs/promises'
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']})
try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  const errors=[];page.on('pageerror',e=>errors.push(String(e)))
  await page.addInitScript(()=>{const old=crypto.getRandomValues.bind(crypto);crypto.getRandomValues=a=>{if(a instanceof Uint32Array&&a.length===1){a[0]=1831565813;return a}return old(a)}})
  await page.goto(pathToFileURL(resolve(process.env.E2E_FILE||'dist/umbral.html')).href)
  await page.getByRole('button',{name:'Crear personaje'}).click()
  await page.getByRole('textbox',{name:'Nombre'}).fill('Exploradora')
  await page.getByLabel('Un obstáculo bloquea el camino. ¿Cuál es tu primera reacción?').selectOption('dexterity')
  await page.getByRole('button',{name:'Empezar aventura'}).click()
  const cmd=async text=>{const f=page.getByLabel('Escribe una acción');await f.fill(text);await f.press('Enter')}
  for(const c of ['buscar herramientas','tomar pico','enciende mi antorcha','abajo','este','este','excavar muro con pico','este','preguntar a jhel por la reliquia','pedir reliquia a jhel','invitar a jhel','pedir espera a jhel','invitar a jhel','oeste','escabullirse a guarida','usar reliquia en presa'])await cmd(c)
  assert.match(await page.locator('.encounter').innerText(),/Olm de sangre.*Alerta/s)
  const photo=async name=>{if(process.env.SCREENSHOT_DIR){await mkdir(process.env.SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:resolve(process.env.SCREENSHOT_DIR,name+'.png')})}}
  await photo('encounter-mobile')
  await page.getByRole('button',{name:'Entorno',exact:true}).click()
  await page.locator('.right .object').filter({hasText:'Olm de sangre'}).click()
  await photo('combat-actions-mobile')
  await page.getByTestId('object-context').getByRole('button',{name:'Distraer con Daga',exact:true}).click()
  assert(!await page.locator('.right').isVisible())
  assert.match(await page.getByTestId('action-result').innerText(),/Lanzas Daga.*desvía su atención|Lanzas Daga.*No consigues desviar/s)
  const snapshot=await page.evaluate(()=>JSON.parse(localStorage.getItem('text-rpg-engine:save:v1')))
  assert.equal(snapshot.state.entities.daga.location,'guarida')
  await page.reload()
  assert.match(await page.getByTestId('action-result').innerText(),/Lanzas Daga/)
  if(snapshot.state.location==='guarida')await cmd('retirarse a atrio')
  await photo('retreat-mobile')
  assert.equal(errors.length,0,errors.join('\n'))
  console.log('Agency smoke: topics, companion refusal, hostile condition, distraction, saved danger and retreat.')
}finally{await browser.close()}
