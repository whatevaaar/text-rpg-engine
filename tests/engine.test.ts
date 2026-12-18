import {describe,it,expect} from 'vitest'
import {fixture} from '../src/content/fixture'
import {createState,step,view} from '../src/engine/engine'
import type {Intent,State} from '../src/engine/types'
import {fixtureRules} from '../src/engine/rules'
import {save,restore} from '../src/persistence/save'
const fresh=(seed=7)=>createState(fixture,{name:'Tester',strength:10,dexterity:10,will:10},seed)
const run=(state:State,...intents:Intent[])=>intents.reduce((s,intent)=>{const r=step(fixture,s,intent);expect(r.accepted).toBe(true);return r.state},state)
const route:Intent[]=[
 {verb:'take',target:'lampara'},{verb:'light',target:'lampara'},{verb:'open',target:'caja-roja'},
 {verb:'search',target:'caja-roja'},{verb:'take',target:'llave'},{verb:'move',target:'sala-b'},
 {verb:'open',target:'puerta',instrument:'llave'},{verb:'move',target:'sala-c'},{verb:'read',target:'registro'}
]
describe('world state',()=>{
 it('does not show hidden, out-of-reach or closed-container items',()=>{
  const v=view(fixture,fresh())
  expect(v.visible.map(e=>e.id)).toEqual(['lampara','caja-roja','caja-azul'])
  expect(JSON.stringify(v)).not.toContain('llave');expect(JSON.stringify(v)).not.toContain('registro')
 })
 it('never mutates a failed action or consumes time',()=>{
  const s=fresh();const r=step(fixture,s,{verb:'take',target:'llave'})
  expect(r.accepted).toBe(false);expect(r.state).toBe(s);expect(r.events).toEqual([]);expect(r.timeCost).toBe(0)
 })
 it('look and examine do not consume time',()=>{
  const s=run(fresh(),{verb:'look'},{verb:'examine',target:'lampara'})
  expect(s.clock).toBe(0)
 })
 it('requires light in dark room, but allows inventory lamp and known return',()=>{
  const s=run(fresh(),{verb:'take',target:'lampara'},{verb:'move',target:'sala-b'})
  const v=view(fixture,s);expect(v.location.lit).toBe(false);expect(v.visible).toEqual([]);expect(v.exits.map(e=>e.id)).toEqual(['sala-a'])
  const lit=run(s,{verb:'light',target:'lampara'});expect(view(fixture,lit).visible.map(e=>e.id)).toContain('puerta')
 })
 it('closed container is searchable only after opening',()=>{
  const s=run(fresh(),{verb:'search',target:'caja-roja'});expect(s.entities.llave!.hidden).toBe(true)
  const opened=run(s,{verb:'open',target:'caja-roja'},{verb:'search',target:'caja-roja'})
  expect(opened.entities.llave!.hidden).toBe(false)
 })
 it('requires a held instrument, cannot conjure a key',()=>{
  const s=run(fresh(),{verb:'take',target:'lampara'},{verb:'light',target:'lampara'},{verb:'move',target:'sala-b'})
  expect(step(fixture,s,{verb:'open',target:'puerta',instrument:'llave'}).accepted).toBe(false)
  expect(step(fixture,s,{verb:'move',target:'sala-c'}).accepted).toBe(false)
 })
 it('complete fixture route persists inventory, gate, evidence, visited locations',()=>{
  const s=run(fresh(),...route);expect(s.location).toBe('sala-c');expect(s.knownFacts).toEqual(['Circuito verificado.']);expect(s.entities.puerta!.open).toBe(true);expect(s.clock).toBe(8);expect(s.visited).toEqual(['sala-a','sala-b','sala-c'])
  expect(view(fixture,s).inventory.map(x=>x.id)).toEqual(['lampara','llave'])
 })
 it('executes delayed events once, not on passive look',()=>{
  let s=run(fresh(),...route,{verb:'open',target:'panel'})
  expect(s.queue).toHaveLength(1);s=run(s,{verb:'look'},{verb:'wait'})
  expect(s.entities.puerta!.open).toBe(true)
  s=run(s,{verb:'wait'});expect(s.entities.puerta!.open).toBe(false);expect(s.queue).toHaveLength(0)
  expect(view(fixture,s).visible.map(x=>x.id)).toContain('puerta')
  s=run(s,{verb:'open',target:'puerta'},{verb:'move',target:'sala-b'});expect(s.location).toBe('sala-b')
 })
 it('preserves seed, timeline and pending event in save/load',()=>{
  const s=run(fresh(),...route,{verb:'open',target:'panel'})
  let value='';save(s,{setItem:(_,v)=>{value=v}})
  const resumed=restore(fixture,{getItem:()=>value})
  expect(resumed).toEqual(s);expect(run(resumed!,{verb:'wait'},{verb:'wait'})).toEqual(run(s,{verb:'wait'},{verb:'wait'}))
  expect(restore(fixture,{getItem:()=>JSON.stringify({...s,campaignVersion:99})})).toBeNull()
  expect(restore(fixture,{getItem:()=>'{'})).toBeNull()
 })
 it('replays deterministically, including internal roll and hidden details',()=>{
  const chain:Intent[]=[{verb:'take',target:'lampara'},{verb:'light',target:'lampara'},{verb:'move',target:'sala-b'}]
  const one=run(fresh(421),...chain),two=run(fresh(421),...chain)
  const a=step(fixture,one,{verb:'force',target:'puerta'}),b=step(fixture,two,{verb:'force',target:'puerta'})
  expect(a).toEqual(b);expect(a.events.some(e=>e.type==='risk')).toBe(true);expect(a.timeCost).toBe(2)
  expect(JSON.stringify(view(fixture,a.state))).not.toContain('rngState')
  expect(step(fixture,a.state,{verb:'force',target:'puerta'}).accepted).toBe(false)
 })
 it('accepts an injected rules adapter without changing the action reducer',()=>{
  const s=run(fresh(),{verb:'take',target:'lampara'},{verb:'light',target:'lampara'},{verb:'move',target:'sala-b'})
  const r=step(fixture,s,{verb:'force',target:'puerta'},{risk:()=>({roll:1,success:true,nextRng:43})})
  expect(r.state.entities.puerta!.open).toBe(true);expect(r.state.rngState).toBe(43)
  expect(s.entities.puerta!.open).toBe(false)
 })
 it('rejects invalid profiles and handles valid d20 outcomes',()=>{
  expect(()=>createState(fixture,{name:'',strength:1,dexterity:10,will:10})).toThrow()
  for(let i=1;i<200;i++){const r=fixtureRules.risk(i*2357,10);expect(r.roll).toBeGreaterThanOrEqual(1);expect(r.roll).toBeLessThanOrEqual(20);expect(r.success).toBe(r.roll<=10)}
 })
})
