import {it,expect} from 'vitest'
import {bloodOlms as p} from '../src/content/blood-olms'
import {createState,view,step} from '../src/engine/engine'
import {parse} from '../src/parser/spanish'
const fresh=()=>createState(p,{name:'Vera',strength:10,dexterity:10,will:10})
const examine=['examino','examinar','examina','inspecciono','inspeccionar','reviso','revisar','observo','miro','mirar','checa','ver']
const scenery=[['el fuego','fuego'],['la fogata','fuego'],['las mantas','mantas'],['las huellas','mantas'],['la caja de herramientas','herramientas'],['la caja de fruta','frutas']]
const cases=examine.flatMap(verb=>scenery.map(([noun,id])=>[verb+' '+noun,id]))
it.each(cases)('examines scenery: %s',(sentence,target)=>{
 expect(parse(sentence!,view(p,fresh()))).toEqual({kind:'intent',intent:{verb:'examine',target}})
})
it.each(['aparto los hongos','quito los hongos del camino','muevo los hongos','aparta el hongo','quitar hongos','quiero apartar los hongos'])('opens the same path: %s',sentence=>{
 const s=fresh();s.location='murcielagos';s.entities.antorcha!.on=true
 const r=parse(sentence,view(p,s));expect(r).toEqual({kind:'intent',intent:{verb:'search',target:'hongo'}})
})
it.each(['los examino','examinarlos','¿puedo moverlos?','¿podría apartarlos?'])('uses only an explicit accessible reference: %s',sentence=>{
 const s=fresh();s.location='murcielagos';s.entities.antorcha!.on=true
 expect(parse(sentence,view(p,s),'hongo')).toEqual({kind:'intent',intent:{verb:'examine',target:'hongo'}})
 expect(parse(sentence,view(p,s),'jhel').kind).toBe('error')
})
it.each(['¿Jhel, qué pasó con los otros?','¿Jhel, qué les pasó a los demás?','pregunta a Jhel por qué ocurrió con los desaparecidos'])('asks a known subject: %s',sentence=>{
 const s=fresh();s.location='refugio';s.entities.antorcha!.on=true
 expect(parse(sentence,view(p,s))).toEqual({kind:'intent',intent:{verb:'ask',target:'jhel',topic:'ocurrido'}})
})
it('listens to a named perceivable entity without consuming time',()=>{
 const s=fresh();s.location='murcielagos';s.entities.antorcha!.on=true
 const r=parse('escucho a los murciélagos',view(p,s))
 expect(r).toEqual({kind:'intent',intent:{verb:'sense',target:'murcielagos_techo',topic:'listen'}})
 if(r.kind==='intent'){const x=step(p,s,r.intent);expect(x.messages.join()).toContain('techo');expect(x.timeCost).toBe(0)}
 s.entities.antorcha!.on=false;expect(parse('escucho a los murciélagos',view(p,s)).kind).toBe('error')
})
it.each(['pido a Jhel que se quede','pedir a Jhel que espere','pide a Jhel que vigile'])('recognizes suggestions: %s',sentence=>{
 const s=fresh();s.location='refugio';s.entities.antorcha!.on=true
 expect(parse(sentence,view(p,s))).toEqual({kind:'intent',intent:{verb:sentence.endsWith('vigile')?'guard':'stay',target:'jhel'}})
})
it.each(['examinar caja','miro las cajas','inspecciono caja'])('does not guess ambiguity: %s',sentence=>expect(parse(sentence,view(p,fresh())).kind).toBe('clarify'))
it.each(['examino reliquia','examino fuego y tomo daga','uso el pico en la presa','escucho a Jhel','los examino'])('rejects unknown or compound commands: %s',sentence=>expect(parse(sentence,view(p,fresh())).kind).toBe('error'))
