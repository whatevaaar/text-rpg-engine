import {it,expect} from 'vitest'
import {bloodOlms as p} from '../src/content/blood-olms'
import {createState,view,step,apply} from '../src/engine/engine'
import {parse} from '../src/parser/spanish'
import {restore} from '../src/persistence/save'
const fresh=()=>{const s=createState(p,{name:'Vera',strength:10,dexterity:10,will:10});s.location='refugio';s.visited.push('refugio');s.entities.antorcha!.on=true;return s}
it('only known evidence can be combined and no undiscovered conclusions leak',()=>{
 const s=fresh(),i={verb:'deduce',evidence:['cuerpos','geteli']} as const
 expect(step(p,s,{...i,evidence:[...i.evidence]}).accepted).toBe(false)
 expect(JSON.stringify(view(p,s))).not.toContain('Falta esclarecer')
 expect(view(p,s).entities.jhel!.npc!.topics.some(t=>t.id==='contraste')).toBe(false)
 expect(step(p,s,{verb:'ask',target:'jhel',topic:'contraste'}).accepted).toBe(false)
 s.knownFacts.push('Faraj y Oren no sobrevivieron.','Geteli se volvió contra Jhel-Fries.')
 const r=parse('relacionar Los dos cuerpos con El testimonio sobre Geteli',view(p,s))
 expect(r.kind).toBe('intent');if(r.kind!=='intent')throw Error('parse')
 const result=step(p,s,r.intent);expect(result.accepted).toBe(true);expect(result.timeCost).toBe(0)
 expect(view(p,result.state).entities.jhel!.npc!.topics.some(t=>t.id==='contraste')).toBe(true)
 expect(step(p,result.state,{verb:'ask',target:'jhel',topic:'contraste'}).accepted).toBe(true)
 expect(step(p,result.state,r.intent).accepted).toBe(false)
 const replay=structuredClone(s);result.events.forEach(e=>apply(replay,e));expect(replay).toEqual(result.state)
 const loaded=restore(p,{getItem:()=>JSON.stringify(result.state)})!
 expect(view(p,loaded).evidence.some(e=>e.source?.kind==='deduction')).toBe(true)
})
it('unsupported connections do not reveal answers or spend time',()=>{
 const s=fresh();s.knownFacts.push('Faraj y Oren no sobrevivieron.','La expedición tenía cuatro miembros.')
 const r=step(p,s,{verb:'deduce',evidence:['cuerpos','mantas']})
 expect(r.state).toBe(s);expect(r.timeCost).toBe(0);expect(r.messages.join()).not.toContain('Geteli')
})
