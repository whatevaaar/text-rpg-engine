import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdir} from 'node:fs/promises'
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']})
const url=pathToFileURL(resolve(process.env.E2E_FILE||'dist/umbral.html')).href
const snapshot=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('text-rpg-engine:save:v1')))
async function play(page,text){
  const before=(await snapshot(page)).entries.length
  const input=page.getByLabel('Escribe una acción')
  await input.fill(text);await input.press('Enter')
  await page.waitForFunction(n=>JSON.parse(localStorage.getItem('text-rpg-engine:save:v1')).entries.length>n,before)
  const session=await snapshot(page)
  assert.notEqual(session.entries.at(-1)?.kind,'error',text+': '+session.entries.at(-1)?.text)
  return session.state
}
async function tool(page,name){
  const b=page.getByRole('button',{name,exact:true})
  if(!await page.locator('.right').isVisible()||await b.getAttribute('aria-pressed')!=='true')await b.click()
}
async function photo(page,name){
  if(process.env.SCREENSHOT_DIR){await mkdir(process.env.SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:resolve(process.env.SCREENSHOT_DIR,name+'.png')})}
}
try{
  for(const width of [390,1440]){
    const page=await browser.newPage({viewport:{width,height:width===390?844:900},isMobile:width===390,hasTouch:width===390})
    const errors=[];page.on('pageerror',e=>errors.push(String(e)))
    await page.context().setOffline(true)
    await page.addInitScript(()=>{const old=crypto.getRandomValues.bind(crypto);crypto.getRandomValues=a=>{if(a instanceof Uint32Array&&a.length===1){a[0]=1831565813;return a}return old(a)}})
    await page.goto(url)
    await page.getByRole('button',{name:'Crear personaje'}).click()
    await page.getByRole('textbox',{name:'Nombre'}).fill('Inés')
    await page.getByLabel('¿Qué te trae a las cuevas?').selectOption('investigate')
    await page.getByLabel('Un obstáculo bloquea el camino. ¿Cuál es tu primera reacción?').selectOption('dexterity')
    await page.getByLabel('Si tu personaje cae').selectOption('permadeath')
    await page.getByRole('button',{name:'Empezar aventura'}).click()
    await page.locator('.mission-purpose').waitFor()
    assert.match(await page.locator('.mission-purpose').innerText(),/entender qué ocurrió/)
    await photo(page,'intro-'+width)
    await play(page,'examino mantas')
    await tool(page,'Diario')
    assert.match(await page.locator('.right').innerText(),/Qué les ocurrió a los cuatro expedicionarios/)
    await photo(page,'journal-'+width)
    await page.getByRole('button',{name:'Cerrar panel',exact:true}).click()
    // Sensory commands are genuine zero-cost observations and no duplicate arrival description.
    await play(page,'voy a boca azul')
    assert.equal(await page.locator('.transcript').innerText(),'')
    let state=await play(page,'huelo el aire')
    assert.equal(state.clock,1)
    assert.match(await page.getByTestId('action-result').innerText(),/llama azul/)
    await play(page,'campamento')
    // Same deterministic restoration scenario as the engine test, adjusted for two travel turns.
    for(const c of ['busco herramientas','tomo pico','buscar caja de fruta','tomar fruta','enciendo antorcha','abajo','este','buscar hongos','ir a pozo','hablo con rusal','ir a cámara de murciélagos','este','examinar cuerpos','examinar árbol','excavar muro con pico','este'])await play(page,c)
    assert.equal((await snapshot(page)).state.location,'refugio')
    await page.locator('.inline-object').filter({hasText:'Jhel-Fries'}).click()
    assert.match(await page.getByTestId('object-context').innerText(),/Jhel-Fries/)
    await page.getByRole('button',{name:'Cerrar panel',exact:true}).click()
    await play(page,'¿Jhel, estás herida?')
    assert.match(await page.getByTestId('action-result').innerText(),/sigue en pie/)
    await play(page,'preguntar a jhel por lo ocurrido')
    await tool(page,'Diario')
    await page.getByText('Relacionar hallazgos',{exact:true}).click()
    await page.getByLabel('Primera evidencia').selectOption('cuerpos')
    await page.getByLabel('Segunda evidencia').selectOption('geteli')
    const beforeDeduction=(await snapshot(page)).state.clock
    await page.getByRole('button',{name:'Relacionar',exact:true}).click()
    await page.waitForFunction(()=>JSON.parse(localStorage.getItem('text-rpg-engine:save:v1')).state.knownFacts.some(f=>f.includes('Falta esclarecer')))
    assert.equal((await snapshot(page)).state.clock,beforeDeduction)
    await tool(page,'Diario')
    await photo(page,'deduction-'+width)
    await page.getByRole('button',{name:'Cerrar panel',exact:true}).click()
    await play(page,'preguntar a jhel por los dos cuerpos')
    assert.match(await page.getByTestId('action-result').innerText(),/recuerda el ataque/)
    await play(page,'preguntar a jhel por la reliquia')
    await play(page,'pedir reliquia a jhel')
    await play(page,'oeste')
    await play(page,'escabullirse a guarida')
    await tool(page,'Entorno')
    await page.locator('.right .object').filter({hasText:'Presa de barro'}).click()
    assert.equal(await page.getByTestId('object-context').getByRole('button',{name:'Usar Reliquia del barro',exact:true}).count(),0)
    await tool(page,'Mochila')
    await page.locator('.right .object').filter({hasText:'Reliquia del barro'}).click()
    const select=page.getByTestId('object-context').getByLabel('Usar en…')
    await select.selectOption('presa')
    await page.getByTestId('object-context').getByRole('button',{name:'Probar',exact:true}).click()
    await page.waitForFunction(()=>JSON.parse(localStorage.getItem('text-rpg-engine:save:v1')).state.entities.presa.open)
    assert.match(await page.getByTestId('action-result').innerText(),/La presa comienza a ceder/)
    await photo(page,'danger-'+width)
    for(const c of ['distraer olm de sangre con fruta','retirarse a atrio']){
      await play(page,c)
    }
    // A patrol can arrive at the atrium. The chosen high-dexterity build
    // uses retreat if it is still present; otherwise ordinary travel.
    await play(page,'ir a cámara de murciélagos')
    await play(page,'ir a pozo')
    await play(page,'hablar con rusal')
    assert.match(await page.getByTestId('action-result').innerText(),/ha vuelto/)
    assert.equal((await snapshot(page)).state.journey.flags['agua-restaurada'],true)
    await photo(page,'rusal-'+width)
    for(const c of ['ir a boca azul','campamento','terminar expedición'])await play(page,c)
    assert.match(await page.locator('.epilogue').innerText(),/Vuelves sin Jhel-Fries/)
    assert.match(await page.locator('.epilogue').innerText(),/agua vuelve/)
    assert.match(await page.locator('.epilogue').innerText(),/reunido testimonios/)
    await photo(page,'ending-'+width)
    await page.reload()
    assert.match(await page.locator('.epilogue').innerText(),/Vuelves sin Jhel-Fries/)
    assert.equal((await snapshot(page)).state.player.purpose,'investigate')
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    assert.deepEqual(errors,[])
    console.log('Immersion smoke: '+width+'px · identity, evidence, Spanish, inline interaction, tool experimentation, restoration, reactive NPC and partial ending')
    await page.close()
  }
}finally{await browser.close()}
