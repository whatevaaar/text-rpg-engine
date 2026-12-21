import {it,expect} from 'vitest'
import {bloodOlms as p} from '../src/content/blood-olms'
import {createState,step,view} from '../src/engine/engine'
import {restore} from '../src/persistence/save'
const fresh=()=>createState(p,{name:'Vera',strength:10,dexterity:10,will:10})
it.each(['fuego','musgo','murcielagos_techo','guano','losa'])('exposes authored scenery only in its illuminated room: %s',id=>{
 const s=fresh();s.location=p.entities[id]!.location;s.entities.antorcha!.on=true
 expect(view(p,s).visible.some(e=>e.id===id)).toBe(true)
 const r=step(p,s,{verb:'examine',target:id});expect(r.accepted).toBe(true);expect(r.timeCost).toBe(0)
 s.location='refugio';expect(view(p,s).visible.some(e=>e.id===id)).toBe(false)
})
it('wrong tool does not claim the dam has opened',()=>{
 const s=fresh();s.location='guarida';s.entities.antorcha!.on=true;s.entities.pico!.hidden=false;s.entities.pico!.location='@player'
 const r=step(p,s,{verb:'use',target:'presa',instrument:'pico'})
 expect(r.accepted).toBe(false);expect(r.messages.join()).toContain('instrumento');expect(r.state.entities.presa!.open).toBe(false);expect(r.timeCost).toBe(0)
})
it('waiting companion is present in narration, not only the panel',()=>{
 const s=fresh();s.location='atrio';s.entities.antorcha!.on=true;s.entities.jhel!.location='atrio';s.entities.jhel!.npc!.waiting=true
 expect(view(p,s).location.description).toContain('Jhel-Fries espera aquí')
 s.entities.antorcha!.on=false;expect(view(p,s).location.description).toBeUndefined()
})
it('migrates old saves without losing state',()=>{
 const s=fresh();s.clock=19;for(const e of Object.values(s.entities))if(e.ambient)delete s.entities[e.id]
 const r=restore(p,{getItem:()=>JSON.stringify(s)})
 expect(r?.clock).toBe(19);expect(r?.entities.fuego?.ambient).toBe(true)
})
