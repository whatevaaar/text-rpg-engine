import {expect,it} from 'vitest'
import {bloodOlms as p} from '../src/content/blood-olms'
import {createState,view,step} from '../src/engine/engine'
import {expeditionEpilogue} from '../src/engine/narrative'
const make=(purpose:string)=>createState(p,{name:'Vera',strength:10,dexterity:10,will:10,purpose})
it('personal purpose reflects earned outcomes and never reveals an unlearned clue',()=>{
 const s=make('rescue');s.journey!.ending='won';expect(view(p,s).purpose?.met).toBe(false)
 expect(expeditionEpilogue(p,view(p,s)).join()).toContain('queda pendiente')
 s.entities.jhel!.location='campamento';expect(view(p,s).purpose?.met).toBe(true)
 expect(expeditionEpilogue(p,view(p,s)).join()).toContain('sacar con vida')
 const r=make('relic');r.entities.reliquia!.location='@player';expect(view(p,r).purpose?.met).toBe(true)
 const i=make('investigate');expect(view(p,i).purpose?.met).toBe(false)
 i.knownFacts.push('Faraj y Oren no sobrevivieron.','Geteli se volvió contra Jhel-Fries.','El árbol depende del suministro de agua interrumpido.')
 expect(view(p,i).purpose?.met).toBe(true)
})
it('conversation records actually disclosed testimony and opens the water question without spoilers',()=>{
 let s=make('investigate');s.location='refugio';s.entities.antorcha!.on=true
 s=step(p,s,{verb:'talk',target:'jhel'}).state
 expect(s.knownFacts).toContain('Geteli se volvió contra Jhel-Fries.')
 expect(view(p,s).inquiries?.some(q=>q.id==='water')).toBe(false)
 s.location='pozo';s=step(p,s,{verb:'talk',target:'rusal'}).state
 expect(view(p,s).inquiries?.find(q=>q.id==='water')?.resolved).toBe(false)
})
