import {it,expect} from 'vitest'
import {bloodOlms as p} from '../src/content/blood-olms'
import {createState,step,apply,view} from '../src/engine/engine'
import {restore} from '../src/persistence/save'
const fresh=()=>{const s=createState(p,{name:'Vera',strength:14,dexterity:8,will:8},1831565813,'setback');s.location='refugio';s.visited.push('refugio');s.entities.antorcha!.on=true;return s}
it('remembers help once and consumes the offered food',()=>{
 let s=fresh();s.entities.fruta!.hidden=false;s.entities.fruta!.location='@player'
 s=step(p,s,{verb:'talk',target:'jhel'}).state
 const r=step(p,s,{verb:'give',target:'jhel',instrument:'fruta'})
 expect(r.accepted).toBe(true);expect(r.state.entities.fruta!.location).toBe('@consumed')
 expect(r.state.entities.jhel!.npc!.mind?.trust).toBe(2)
 expect(step(p,r.state,{verb:'give',target:'jhel',instrument:'fruta'}).accepted).toBe(false)
 expect(restore(p,{getItem:()=>JSON.stringify(r.state)})?.entities.jhel!.npc!.mind).toEqual(r.state.entities.jhel!.npc!.mind)
 const replay=structuredClone(s);r.events.forEach(e=>apply(replay,e));expect(replay).toEqual(r.state)
})
it('warns independently only in a shared threatened room; afraid unbonded companion withdraws',()=>{
 const s=fresh();s.location='atrio';s.visited.push('atrio');s.entities.muro!.open=true;s.entities.muro!.locked=false
 s.entities.jhel!.location='atrio';s.entities.jhel!.npc!.following=true;s.entities.jhel!.npc!.mind={trust:1,fear:2,knownRooms:['refugio','atrio'],warned:[],helped:false,refusals:0}
 s.entities.bloodolm!.npc!.asleep=false;s.entities.bloodolm!.npc!.alerted=false;s.entities.bloodolm!.location='atrio'
 const r=step(p,s,{verb:'wait'})
 expect(r.messages.join()).toContain('advierte');expect(r.state.entities.jhel!.location).toBe('refugio')
 expect(r.state.entities.jhel!.npc!.following).toBe(false)
 const replay=structuredClone(s);r.events.forEach(e=>apply(replay,e));expect(replay).toEqual(r.state)
 s.entities.jhel!.npc!.mind!.trust=2
 const bonded=step(p,s,{verb:'wait'});expect(bonded.state.entities.jhel!.location).toBe('atrio');expect(bonded.state.entities.jhel!.npc!.following).toBe(true)
 expect(JSON.stringify(view(p,bonded.state))).not.toContain('knownRooms')
})
