import {describe,it,expect} from 'vitest'
import {bloodOlms as p} from '../src/content/blood-olms'
import {fixture} from '../src/content/fixture'
import {createState,view,step} from '../src/engine/engine'
import {parse,suggestions} from '../src/parser/spanish'
import type {Package,State} from '../src/engine/types'
const profile={name:'T',strength:10,dexterity:14,will:6}
const fresh=()=>createState(p,profile,1831565813,'setback')
function run(s:State,command:string,pack:Package=p){
  const r=parse(command,view(pack,s));expect(r.kind,command).toBe('intent')
  if(r.kind!=='intent')throw Error(command)
  const result=step(pack,s,r.intent);expect(result.accepted,command).toBe(true);return result.state
}
describe('Contextual language and actions',()=>{
  it('parses observed natural phrases, disambiguates plurals and preserves time',()=>{
    let s=fresh(),v=view(p,s)
    const boxes=parse('revisar las cajas',v);expect(boxes.kind).toBe('clarify')
    expect(parse('buscar herramientas',v)).toEqual({kind:'intent',intent:{verb:'search',target:'herramientas'}})
    expect(parse('enciende mi antorcha',v)).toEqual({kind:'intent',intent:{verb:'light',target:'antorcha'}})
    const r=step(p,s,{verb:'inventory'});expect(r.timeCost).toBe(0);expect(r.messages.join()).toContain('Antorcha');expect(r.state.rngState).toBe(s.rngState)
    expect(parse('qué tengo en mi mochila',v)).toEqual({kind:'intent',intent:{verb:'inventory'}})
    s=run(run(run(s,'enciende mi antorcha'),'abajo'),'este')
    expect(parse('mover los hongos',view(p,s))).toEqual({kind:'intent',intent:{verb:'search',target:'hongo'}})
    expect(parse('aparta los hongos',view(p,s))).toEqual({kind:'intent',intent:{verb:'search',target:'hongo'}})
  })
  it('projects only visible entities and relevant tool actions without revealing hidden results',()=>{
    const s=fresh(),v=view(p,s)
    expect(v.actions.some(a=>a.intent.target==='pico')).toBe(false)
    expect(JSON.stringify(v.actions)).not.toMatch(/Jhel|reliquia|pozo/i)
    expect(v.actions.filter(a=>a.intent.target==='mantas').map(a=>a.intent.verb)).toEqual(['examine'])
    expect(suggestions('usar',v)).toEqual([])
    expect(v.actions.some(a=>a.intent.verb==='rest')).toBe(false)
    expect(s.clock).toBe(0)
  })
  it('every advertised command parses to exactly its UI intent along the rescue route',()=>{
    let s=fresh()
    const audit=(state:State)=>{const v=view(p,state);for(const a of v.actions){expect(parse(a.command,v),a.command).toEqual({kind:'intent',intent:a.intent});if(!a.reason){const r=step(p,state,a.intent);const typed=parse(a.command,v);if(typed.kind==='intent')expect(step(p,state,typed.intent)).toEqual(r)}}}
    for(const c of ['buscar herramientas','tomar pico','enciende mi antorcha','abajo','este','apartar hongos','este','excavar muro con pico','este','hablar con jhel','pedir reliquia a jhel','invitar a jhel','oeste','oeste','oeste','arriba']){audit(s);s=run(s,c)}
    audit(s)
    expect(parse('pregúntale qué pasó',view(p,s),'jhel')).toEqual({kind:'intent',intent:{verb:'ask',target:'jhel',topic:'ocurrido'}})
    expect(parse('pregúntale qué pasó',view(p,s),'rusal').kind).toBe('error')
  },20000)
  it('blocks known obstacles and never advertises arbitrary instruments',()=>{
    let s=fresh()
    for(const c of ['buscar herramientas','tomar pico','enciende antorcha','abajo','este','este'])s=run(s,c)
    const v=view(p,s)
    expect(v.actions.find(a=>a.intent.target==='refugio'&&a.intent.verb==='move')?.reason).toContain('Muro')
    expect(v.actions.filter(a=>a.intent.target==='muro'&&a.intent.instrument).map(a=>a.intent.instrument)).toEqual(['pico'])
    expect(v.actions.filter(a=>a.intent.target==='arbol'&&a.intent.instrument)).toEqual([])
  })
  it('preserves laboratory commands and no hidden key shortcuts',()=>{
    const s=createState(fixture,profile),v=view(fixture,s)
    expect(v.actions.some(a=>a.intent.target==='llave')).toBe(false)
    for(const a of v.actions)expect(parse(a.command,v),a.command).toEqual({kind:'intent',intent:a.intent})
  })
})
