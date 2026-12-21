import {expect,it} from 'vitest'
import {parse} from '../src/parser/spanish'
import {bloodOlms as p} from '../src/content/blood-olms'
import {createState,step,view} from '../src/engine/engine'
import {expeditionEpilogue,narrativeMessages} from '../src/engine/narrative'
const fresh=()=>createState(p,{name:'I',strength:10,dexterity:10,will:10},1831565813,'setback')
it('presents arrivals once while preserving mechanical events and scene',()=>{
 const s=fresh(),i={verb:'move',target:'boca'} as const,r=step(p,s,i)
 expect(r.state.clock).toBe(1)
 expect(view(p,r.state).location.description).toContain('siseo')
 expect(narrativeMessages(p,s,i,r)).toEqual([])
 expect(r.events.some(e=>e.type==='move')).toBe(true)
})
it('renders a discovery and pickup as prose without changing the state',()=>{
 const s=fresh(),i={verb:'search',target:'herramientas'} as const,r=step(p,s,i)
 expect(narrativeMessages(p,s,i,r)).toEqual(['Encuentras Pico.'])
 const t={verb:'take',target:'pico'} as const,q=step(p,r.state,t)
 expect(narrativeMessages(p,r.state,t,q)).toEqual(['Guardas Pico en la mochila.'])
 expect(q.state.entities.pico?.location).toBe('@player')
})
it('keeps character motivation through movement and validates it against the campaign',()=>{
 const s=createState(p,{...fresh().player,purpose:'rescue'})
 expect(view(p,step(p,s,{verb:'move',target:'boca'}).state).player.purpose).toBe('rescue')
 expect(()=>createState(p,{...s.player,purpose:'unknown'})).toThrow()
 expect(createState(p,fresh().player).player.purpose).toBeUndefined()
})
it('Rusal acknowledges actual restoration and does not repeat the old request',()=>{
 const s=fresh();s.location='pozo';s.visited.push('pozo');s.entities.antorcha!.on=true
 const i={verb:'talk',target:'rusal'} as const
 const before=step(p,s,i)
 expect(before.messages.join()).toContain('interrumpió')
 before.state.journey!.flags['agua-restaurada']=true
 const after=step(p,before.state,i)
 expect(after.messages.join()).toContain('ha vuelto')
 expect(after.state.knownFacts).toContain('El agua vuelve a las raíces.')
 const topic=step(p,after.state,{verb:'ask',target:'rusal',topic:'agua'})
 expect(topic.messages.join()).toContain('vuelve a llegar')
})
it('Jhel no longer claims possession after transferring the relic',()=>{
 const s=fresh();s.location='refugio';s.visited.push('refugio');s.entities.antorcha!.on=true
 s.entities.reliquia!.location='@player'
 const r=step(p,s,{verb:'ask',target:'jhel',topic:'reliquia'})
 expect(r.messages.join()).toContain('ya no guarda')
 expect(r.state.knownFacts).not.toContain('Jhel-Fries conserva la reliquia.')
})
it('questions appear only after observations and disappear as mysteries resolve',()=>{
 const s=fresh()
 expect(view(p,s).inquiries).toEqual([])
 const r=step(p,s,{verb:'examine',target:'mantas'})
 expect(view(p,r.state).inquiries).toEqual([{id:'missing',question:'¿Qué les ocurrió a los cuatro expedicionarios?',resolved:false}])
 r.state.knownFacts.push('Faraj y Oren no sobrevivieron.','Geteli se volvió contra Jhel-Fries.')
 expect(view(p,r.state).inquiries?.[0]?.resolved).toBe(true)
})
it('does not advertise a specific relic solution without evidence, yet supports experimentation',()=>{
 const s=fresh();s.location='guarida';s.visited.push('guarida');s.entities.antorcha!.on=true;s.entities.reliquia!.location='@player'
 const i={verb:'use',target:'presa',instrument:'reliquia'} as const
 expect(view(p,s).actions.some(a=>a.intent.verb==='use'&&a.intent.instrument==='reliquia')).toBe(false)
 expect(step(p,s,i).accepted).toBe(true)
 s.knownFacts.push('La reliquia puede alterar la presa de barro.')
 expect(view(p,s).actions.some(a=>a.intent.verb==='use'&&a.intent.instrument==='reliquia')).toBe(true)
})
it('accepts first-person commands and sensory observations without consuming time',()=>{
 const s=step(p,fresh(),{verb:'move',target:'boca'}).state
 const v=view(p,s)
 expect(parse('huelo el aire',v)).toEqual({kind:'intent',intent:{verb:'sense',topic:'smell'}})
 const r=step(p,s,{verb:'sense',topic:'smell'})
 expect(r.timeCost).toBe(0);expect(r.messages.join()).toContain('llama azul')
 expect(parse('quiero examinar mantas',view(p,fresh()))).toEqual({kind:'intent',intent:{verb:'examine',target:'mantas'}})
 expect(parse('voy a boca azul',view(p,fresh()))).toEqual({kind:'intent',intent:{verb:'move',target:'boca'}})
})
it('recognizes a single NPC question but still rejects compound actions',()=>{
 const s=fresh();s.location='refugio';s.visited.push('refugio');s.entities.antorcha!.on=true
 const v=view(p,s)
 expect(parse('¿Jhel, estás herida?',v)).toEqual({kind:'intent',intent:{verb:'ask',target:'jhel',topic:'estado'}})
 expect(parse('Jhel, estás herida y toma una daga',v).kind).toBe('error')
 expect(parse('Jhel, dónde está el tesoro',v).kind).toBe('error')
})
it('describes a partial ending without exposing an unknown companion',()=>{
 const s=fresh()
 s.entities.reliquia!.location='@player';s.journey!.ending='won'
 expect(expeditionEpilogue(p,view(p,s)).join()).not.toContain('Jhel-Fries')
 s.journey!.flags['jhel-contacto']=true
 expect(expeditionEpilogue(p,view(p,s)).join()).toContain('Vuelves sin Jhel-Fries')
 s.entities.jhel!.location='campamento';s.journey!.flags['agua-restaurada']=true
 expect(expeditionEpilogue(p,view(p,s)).join()).toContain('ha llegado contigo a salvo')
 expect(expeditionEpilogue(p,view(p,s)).join()).toContain('agua vuelve')
})
it('plays a complete investigation and rescue using first-person Spanish',()=>{
 let s=createState(p,{name:'Inés',strength:8,dexterity:14,will:8,purpose:'rescue'},1831565813,'setback')
 for(const c of ['examino mantas','busco herramientas','tomo pico','voy a boca azul','huelo el aire','campamento','enciendo antorcha','abajo','este','este','examinar cuerpos','excavar muro con pico','este','¿Jhel, estás herida?','preguntar a jhel por lo ocurrido','preguntar a jhel por la reliquia','pedir reliquia a jhel','invitar a jhel','oeste','oeste','oeste','arriba','terminar expedición']){
   const i=parse(c,view(p,s));expect(i.kind,c).toBe('intent');if(i.kind!=='intent')throw Error(c)
   const r=step(p,s,i.intent);expect(r.accepted,c+': '+r.messages.join(' ')).toBe(true);s=r.state
 }
 expect(s.journey?.ending).toBe('won')
 expect(view(p,s).adventure?.rescued).toBe(true)
 expect(view(p,s).inquiries?.find(q=>q.id==='missing')?.resolved).toBe(true)
 expect(expeditionEpilogue(p,view(p,s)).join()).toContain('Jhel-Fries ha llegado contigo a salvo')
})
it('plays a seeded restoration route and proves the spirit responds to the changed world',()=>{
 const route=['examino mantas','voy a boca azul','huelo el aire','campamento','buscar herramientas','tomar pico','buscar caja de fruta','tomar fruta','encender antorcha','abajo','este','buscar hongos','ir a pozo','hablar con rusal','ir a cámara de murciélagos','este','excavar muro con pico','este','¿Jhel, estás herida?','preguntar a jhel por la reliquia','pedir reliquia a jhel','oeste','escabullirse a guarida','usar reliquia en presa','distraer olm de sangre con fruta','retirarse a atrio','ir a cámara de murciélagos','ir a pozo','hablar con rusal']
 let successful:number|undefined
 for(let seed of [1831565813,1,2,3,4,5,6,7,8,9,10,20,100]){
   let s=createState(p,{name:'Inés',strength:8,dexterity:14,will:8},seed,'permadeath')
   let messages:string[]=[]
   for(const c of route){
     const i=parse(c,view(p,s));if(i.kind!=='intent')break
     const r=step(p,s,i.intent);if(!r.accepted)break
     s=r.state;messages=r.messages
   }
   if(s.location==='pozo'&&s.journey?.flags['agua-restaurada']&&messages.join().includes('ha vuelto')){successful=seed;break}
 }
 expect(successful).toBeDefined()
 console.log('Restoration route seed:',successful)
})
