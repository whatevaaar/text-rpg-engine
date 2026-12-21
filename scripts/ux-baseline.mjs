import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

// Deterministic browser scenarios, valid for both the old UI and the next UI.
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']})
try{
  for(const width of [320,390,768,1440]){
    const page=await browser.newPage({viewport:{width,height:844},isMobile:width<700,hasTouch:width<700})
    const errors=[]
    page.on('pageerror',e=>errors.push(String(e)))
    await page.addInitScript(()=>{
      const original=crypto.getRandomValues.bind(crypto)
      crypto.getRandomValues=array=>{if(array instanceof Uint32Array&&array.length===1){array[0]=1831565813;return array}return original(array)}
    })
    await page.goto(pathToFileURL(resolve(process.env.E2E_FILE||'dist/umbral.html')).href)
    await page.getByRole('button',{name:'Crear personaje'}).click()
    await page.getByRole('textbox',{name:'Nombre'}).fill('Prueba UX')
    await page.getByRole('button',{name:'Empezar aventura'}).click()
    const run=async text=>{const input=page.getByLabel('Escribe una acción');await input.fill(text);await input.press('Enter')}
    await run('busca caja')
    assert.equal(await page.locator('.clock strong').innerText(),'00')
    assert(!await page.locator('.right').isVisible(),'Tools should be closed on arrival')
    assert.equal(await page.locator('.zone-status').innerText().then(s=>s.includes('Fuerza')),false)
    await run('abajo')
    assert.match(await page.locator('.zone-status').innerText(),/Oscuridad/)
    await run('encender antorcha')
    assert.match(await page.locator('.zone-status').innerText(),/Iluminada/)
    assert.match(await page.locator('.scene-description').innerText(),/escalera de cuerda/i)
    await run('arriba')
    await run('ir a boca azul')
    if(width<700){
      await page.getByRole('button',{name:'Entorno',exact:true}).click()
      await page.locator('.right .exit').filter({hasText:'Galería del gas'}).click()
      assert(!await page.locator('.right').isVisible(),'Panel remained over consequence')
    }else await run('ir a galería del gas')
    const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('text-rpg-engine:save:v1')))
    const lastCommand=stored.entries.findLastIndex(e=>e.kind==='command')
    const messages=stored.entries.slice(lastCommand+1).map(e=>e.text).join('\n')
    assert.match(messages,/El gas se inflama/)
    assert.match(messages,/herida|protección/i)
    assert.equal(stored.state.entities.antorcha.on,false)
    const outcome=page.getByTestId('action-result')
    assert.match(await outcome.innerText(),/El gas se inflama/)
    assert.match(await outcome.innerText(),/herida|protección/i)
    const bounds=await outcome.boundingBox()
    assert(bounds&&bounds.y>=0&&bounds.y+bounds.height<=844,'Complete gas outcome not in viewport at '+width)
    assert.equal(await page.evaluate(()=>window.scrollY),0,'Document scroll at '+width)
    if(width<700){
      await page.getByRole('button',{name:'Mochila',exact:true}).click()
      assert(await page.locator('.right').isVisible())
      await page.getByRole('button',{name:'Cerrar panel',exact:true}).click()
      assert(!await page.locator('.right').isVisible())
      assert.match(await outcome.innerText(),/El gas se inflama/)
    }
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Horizontal overflow at '+width)
    await page.reload()
    assert.equal(await page.locator('.clock strong').innerText(),String(stored.state.clock).padStart(2,'0'))
    assert.equal(errors.length,0,errors.join('\n'))
    console.log('Baseline: '+width+'px · darkness, gas, clock, persistence · OK')
    await page.close()
  }
}finally{await browser.close()}
