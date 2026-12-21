import {expect,it} from 'vitest'
import {bloodOlms as p} from '../src/content/blood-olms'
import {createState,step,view} from '../src/engine/engine'
import {narrativeMessages} from '../src/engine/narrative'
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
