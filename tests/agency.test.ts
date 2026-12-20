import {describe,it,expect} from 'vitest'
import {bloodOlms as p} from '../src/content/blood-olms'
import {apply,createState,step,view} from '../src/engine/engine'
import {parse} from '../src/parser/spanish'
import {loadSession} from '../src/persistence/save'
import type {State,Profile} from '../src/engine/types'
import type {RiskRules} from '../src/engine/rules'
const profile={name:'T',strength:10,dexterity:14,will:6}
const pass:RiskRules={risk:rng=>({roll:1,success:true,nextRng:rng})}
const fail:RiskRules={risk:rng=>({roll:20,success:false,nextRng:rng})}
const prep=['buscar herramientas','tomar pico','encender antorcha','abajo','este','este','excavar muro con pico','este','hablar con jhel','pedir reliquia a jhel']
const home=['oeste','oeste','oeste','arriba','terminar expedición']
function act(s:State,text:string,rules?:RiskRules){
  const r=parse(text,view(p,s));if(r.kind!=='intent')throw Error(text)
  return step(p,s,r.intent,rules)
}
function go(s:State,commands:string[],rules?:RiskRules){
  for(const c of commands){const r=act(s,c,rules);expect(r.accepted,c).toBe(true);s=r.state}return s
}
const fresh=()=>createState(p,profile,1831565813,'setback')
describe('RPG agency',()=>{
  it('topics have distinct authored answers and requesting the relic follows knowledge',()=>{
    let s=go(fresh(),prep.slice(0,-2))
    const before=view(p,s)
    expect(before.actions.some(a=>a.label==='Pedir Reliquia del barro')).toBe(false)
    const r=act(s,'preguntar a jhel por la reliquia');expect(r.accepted).toBe(true)
    expect(r.messages.join()).toContain('esconderse');expect(r.state.knownFacts).toContain('Jhel-Fries conserva la reliquia.')
    expect(view(p,r.state).actions.some(a=>a.label==='Pedir Reliquia del barro')).toBe(true)
    const second=act(r.state,'preguntar a jhel por lo ocurrido')
    expect(second.timeCost).toBe(0);expect(second.messages.join()).toContain('Geteli')
    expect(parse('preguntar a jhel por un tesoro oculto',view(p,s)).kind).toBe('error')
  })
  it('companion can wait, guard, rejoin, and independently refuse dangerous passage',()=>{
    let s=go(fresh(),[...prep,'invitar a jhel','pedir espera a jhel','oeste'])
    expect(s.entities.jhel?.location).toBe('refugio');expect(s.entities.jhel?.npc?.waiting).toBe(true)
    s=go(s,['este','invitar a jhel','pedir vigilancia a jhel'])
    expect(view(p,s).entities.jhel?.npc?.guarding).toBe(true)
    s=go(s,['invitar a jhel','oeste','escabullirse a guarida'])
    expect(s.entities.jhel?.location).toBe('atrio');expect(s.entities.jhel?.npc?.following).toBe(false)
    expect(s.entities.jhel?.npc?.waiting).toBe(true)
  })
  it('distraction costs an object and turn, creates a retreat window and is replayable',()=>{
    const s=go(fresh(),[...prep,'oeste','escabullirse a guarida','usar reliquia en presa'])
    const r=act(s,'distraer olm de sangre con daga',pass)
    expect(r.accepted).toBe(true);expect(r.timeCost).toBe(1);expect(r.state.entities.daga?.location).toBe('guarida')
    expect(view(p,r.state).entities.bloodolm?.npc?.condition).toBe('Distraído')
    const replay=structuredClone(s);r.events.forEach(e=>apply(replay,e));expect(replay).toEqual(r.state)
    const retreat=act(r.state,'retirarse a atrio',fail)
    expect(retreat.state.location).toBe('atrio')
    expect(retreat.state.entities.bloodolm?.npc?.distracted).toBe(false)
    expect(JSON.stringify(view(p,r.state))).not.toMatch(/rngState|threshold|roll/)
    const unsuccessful=act(s,'distraer olm de sangre con daga',fail)
    expect(unsuccessful.messages.join()).toContain('No consigues desviar')
    expect(unsuccessful.state.entities.daga?.location).toBe('guarida')
    expect(unsuccessful.state.entities.bloodolm?.npc?.distracted).not.toBe(true)
  })
  it('disallows unseen targets and inappropriate tools without time cost',()=>{
    const s=fresh()
    expect(step(p,s,{verb:'distract',target:'bloodolm',instrument:'daga'}).accepted).toBe(false)
    expect(step(p,s,{verb:'guard',target:'jhel'}).state).toBe(s)
    const t=go(s,[...prep,'oeste','escabullirse a guarida','usar reliquia en presa'])
    const r=step(p,t,{verb:'distract',target:'bloodolm',instrument:'antorcha'})
    expect(r.state).toBe(t);expect(r.timeCost).toBe(0)
  })
  it('refreshes authored topics in pre-0.2 saves and preserves mutable progress',()=>{
    const s=go(fresh(),prep.slice(0,-2));delete s.entities.jhel!.npc!.topics
    const loaded=loadSession([p],{getItem:()=>JSON.stringify({state:s,entries:[]})})!.state
    expect(loaded.clock).toBe(s.clock)
    expect(view(p,loaded).entities.jhel?.npc?.topics.length).toBe(2)
  })
  it('guarding has an observable, single-use benefit when a hostile reaches the same room',()=>{
    let s=go(fresh(),[...prep,'invitar a jhel','oeste','pedir vigilancia a jhel'])
    // Fixture: a patrol has reached the guarded location and already noticed the player.
    s.entities.bloodolm!.location='atrio';s.entities.bloodolm!.npc!.asleep=false;s.entities.bloodolm!.npc!.alerted=true
    const r=step(p,s,{verb:'wait'},pass)
    expect(r.messages.join()).toContain('te advierte de la acometida')
    expect(r.state.entities.jhel?.npc?.guarding).toBe(false)
    expect(r.state.entities.jhel?.npc?.waiting).toBe(true)
  })
  it('samples seeded routes for three builds without changing the balance arbitrarily',()=>{
    const builds:Profile[]=[{name:'F',strength:14,dexterity:8,will:8},{name:'D',strength:8,dexterity:14,will:8},{name:'V',strength:8,dexterity:8,will:14}]
    const rows=[]
    for(const build of builds){
      let rescue=0,restored=0,lost=0,escaped=0
      for(let i=1;i<=20;i++){
        const seed=(i*2654435761)>>>0
        const start=createState(p,build,seed,'permadeath')
        const win=go(start,[...prep,'invitar a jhel',...home]);if(win.journey?.ending==='won')rescue++
        let s=go(start,[...prep,'oeste','escabullirse a guarida','usar reliquia en presa'])
        for(const c of ['distraer olm de sangre con daga','retirarse a atrio']){
          if(s.journey?.ending!=='playing'||s.location!=='guarida')break
          const r=act(s,c);if(r.accepted)s=r.state
        }
        if(s.journey?.ending==='lost')lost++
        if(s.location==='atrio')escaped++
        if(s.journey?.flags['agua-restaurada'])restored++
      }
      expect(rescue).toBe(20);expect(restored).toBeGreaterThan(0);expect(escaped).toBeGreaterThan(0)
      rows.push({build:build.name,rescue,restored,escaped,lost,seeds:20})
    }
    console.log('Fixed-seed route sample',JSON.stringify(rows))
  },30000)
})
