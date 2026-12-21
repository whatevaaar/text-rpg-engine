import {describe,it,expect} from 'vitest'
import {bloodOlms as p} from '../src/content/blood-olms'
import {apply,createState,step,view} from '../src/engine/engine'
import {parse} from '../src/parser/spanish'
import {loadSession,saveSession} from '../src/persistence/save'
import type {State} from '../src/engine/types'
const fresh=()=>createState(p,{name:'T',strength:10,dexterity:14,will:6},1831565813,'setback')
function go(s:State,...commands:string[]):State{
  for(const command of commands){const r=parse(command,view(p,s));if(r.kind!=='intent')throw Error(command);const result=step(p,s,r.intent);expect(result.accepted,command).toBe(true);const replay=structuredClone(s);result.events.forEach(e=>apply(replay,e));expect(replay).toEqual(result.state);s=result.state}
  return s
}
describe('Exploration memory',()=>{
  it('only maps observed connections and learns the hidden path with a discovery',()=>{
    let s=fresh(),v=view(p,s)
    expect(v.map.nodes.map(n=>n.id)).toEqual(['campamento','boca','escalera'])
    expect(v.map.nodes.filter(n=>n.visited).map(n=>n.id)).toEqual(['campamento'])
    s=go(s,'abajo');expect(view(p,s).map.nodes.some(n=>n.id==='murcielagos')).toBe(false)
    s=go(s,'enciende mi antorcha','este');v=view(p,s)
    expect(v.map.paths.some(e=>e.from==='murcielagos'&&e.to==='pozo')).toBe(false)
    s=go(s,'aparta los hongos');expect(view(p,s).map.paths.some(e=>e.from==='murcielagos'&&e.to==='pozo')).toBe(true)
    s=go(s,'oeste','arriba');expect(view(p,s).map.paths.some(e=>e.from==='murcielagos'&&e.to==='pozo')).toBe(true)
  })
  it('records the actual origin of facts without adding turns for observation',()=>{
    const s=go(fresh(),'examinar mantas')
    expect(s.clock).toBe(0)
    expect(view(p,s).evidence[0]).toEqual({id:'mantas',title:'Las cuatro mantas',label:undefined,text:'La expedición tenía cuatro miembros.',source:{location:'Campamento',subject:'Mantas',kind:'observation'}})
    const t=go(s,'encender antorcha','abajo','este','apartar hongos','norte','hablar con rusal')
    expect(view(p,t).evidence.find(f=>f.source?.subject==='Rusal')?.source?.kind).toBe('conversation')
    const payload={getItem:()=>JSON.stringify({state:t,entries:[]})}
    expect(loadSession([p],payload)?.state).toEqual(t)
  })
  it('updates room description after perception and companion state changes',()=>{
    let s=go(fresh(),'buscar herramientas','tomar pico','abajo');expect(view(p,s).location.description).toBeUndefined()
    s=go(s,'enciende mi antorcha','este','este','excavar muro con pico','este','hablar con jhel','invitar a jhel')
    expect(view(p,s).location.description).toContain('refugiaba')
    s=go(s,'oeste');expect(s.entities.jhel?.location).toBe('atrio')
    // Simulate returning after leaving the companion safely in another room.
    s.entities.jhel!.npc!.following=false
    s=go(s,'este');expect(view(p,s).location.description).toContain('desocupada')
  })
  it('legacy saves remain readable without inventing fact origins or unseen paths',()=>{
    const s=go(fresh(),'examinar mantas');delete s.paths;delete s.factSources
    let saved='';saveSession(s,[],{setItem:(_,value)=>{saved=value}})
    const restored=loadSession([p],{getItem:()=>saved})!.state
    expect(view(p,restored).evidence[0]?.source).toBeUndefined()
    expect(view(p,restored).map.paths.every(e=>e.from==='campamento')).toBe(true)
  })
})
