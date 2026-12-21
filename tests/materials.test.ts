import {it,expect} from 'vitest'
import {bloodOlms as p} from '../src/content/blood-olms'
import {createState,step} from '../src/engine/engine'
import {canExcavate,excavation,canThrow,ignitableVapor} from '../src/engine/materials'
const fresh=()=>{const s=createState(p,{name:'Vera',strength:14,dexterity:8,will:8},1831565813,'setback');s.location='atrio';s.entities.antorcha!.on=true;s.entities.pico!.hidden=false;s.entities.pico!.location='@player';return s}
it('ordinary tool use and explicit excavation share identical consequences',()=>{
 const s=fresh(),r=step(p,s,{verb:'use',target:'muro',instrument:'pico'}),q=step(p,s,{verb:'dig',target:'muro',instrument:'pico'})
 expect(r).toEqual(q);expect(r.state.entities.muro!.open).toBe(true);expect(r.timeCost).toBe(1)
 expect(step(p,s,{verb:'force',target:'muro'}).timeCost).toBe(4)
})
it('the same tool opens the dam via its authored delayed flood rule without using relic charges',()=>{
 const s=fresh();s.location='guarida'
 const r=step(p,s,{verb:'use',target:'presa',instrument:'pico'})
 expect(r.accepted).toBe(true);expect(r.state.entities.presa!.open).toBe(true);expect(r.state.entities.reliquia!.charges).toBe(3)
 expect(r.state.journey!.pending.length).toBe(1)
})
it('material capability rejects unsuitable tools and heavy objects; stone takes effort',()=>{
 const target={...p.entities.muro!,material:'stone' as const},tool={...p.entities.pico!,worksOn:['clay' as const]}
 expect(canExcavate(target)).toBe(false);expect(canExcavate(target,tool)).toBe(false)
 expect(canExcavate(target,p.entities.pico)).toBe(true);expect(excavation(target,p.entities.pico)).toEqual({time:2,loud:true})
 expect(canThrow({...p.entities.pico!,mass:3})).toBe(false)
 expect(ignitableVapor({...p.locations.boca!,vapor:'flammable'})).toBe(true)
})
