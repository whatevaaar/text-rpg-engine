import {describe,it,expect} from 'vitest'
import {bloodOlms as p} from '../src/content/blood-olms'
import {apply,createState,step,view} from '../src/engine/engine'
import {damage,type RiskRules} from '../src/engine/rules'
import {parse} from '../src/parser/spanish'
import type {DeathMode,Intent,State} from '../src/engine/types'
import {guidedProfile,validProfile} from '../src/engine/character'
import {loadSession,saveSession} from '../src/persistence/save'
const pass:RiskRules={risk:rng=>({roll:1,success:true,nextRng:rng})}
const fail:RiskRules={risk:rng=>({roll:20,success:false,nextRng:rng})}
const fresh=(seed=1831565813,death:DeathMode='permadeath')=>createState(p,{name:'Investigadora',strength:10,dexterity:14,will:6},seed,death)
function run(s:State,...commands:string[]):State{
  for(const command of commands){
    const pr=parse(command,view(p,s))
    expect(pr.kind,command).toBe('intent')
    if(pr.kind!=='intent')throw Error(command)
    const r=step(p,s,pr.intent,pass)
    expect(r.accepted,command+': '+r.messages.join(' ')).toBe(true)
    s=r.state
  }
  return s
}
const prepared=['buscar en caja de herramientas','tomar pico','encender antorcha','abajo','este','este']
const refuge=[...prepared,'excavar muro con pico','este']
const rescue=[...refuge,'hablar con jhel','pedir reliquia a jhel','invitar a jhel']
const wayHome=['oeste','oeste','oeste','arriba','terminar expedición']
describe('campaign contract',()=>{
  it('has valid zone and entity references, reciprocal exits and one source attribution',()=>{
    expect(p.adventure?.source.license).toBe('CC BY-SA 4.0')
    for(const [id,l] of Object.entries(p.locations)){
      expect(l.id).toBe(id)
      for(const e of l.exits){expect(p.locations[e.to]).toBeDefined();expect(p.locations[e.to]?.exits.some(x=>x.to===id)).toBe(true);if(e.door)expect(p.entities[e.door]).toBeDefined()}
    }
    for(const [id,e] of Object.entries(p.entities)){
      expect(e.id).toBe(id);expect(e.location==='@player'||!!p.locations[e.location]||!!p.entities[e.location]).toBe(true)
      for(const r of e.reveal??[])expect(p.entities[r]).toBeDefined()
      if(e.npc?.gift)expect(p.entities[e.npc.gift]?.location).toBe(id)
      for(const zone of e.npc?.patrol??[])expect(p.locations[zone]).toBeDefined()
    }
  })
  it('starts without spoilers or hidden dice and cannot finish empty-handed',()=>{
    const s=fresh(),v=view(p,s)
    expect(v.inventory.map(e=>e.id)).toEqual(['antorcha','daga','jubon'])
    expect(v.visible.some(e=>e.id==='pico')).toBe(false)
    expect(JSON.stringify(v)).not.toContain('Jhel-Fries')
    expect(JSON.stringify(v)).not.toContain('rngState')
    expect(step(p,s,{verb:'finish'}).state).toBe(s)
  })
  it('completes the objective and rescue entirely through Spanish commands without combat',()=>{
    const s=run(fresh(),...rescue,...wayHome)
    expect(s.journey?.ending).toBe('won');expect(s.location).toBe('campamento')
    expect(view(p,s).adventure?.rescued).toBe(true)
    expect(s.entities.bloodolm?.npc?.asleep).toBe(true)
    expect(s.knownFacts).toContain('Jhel-Fries conserva la reliquia.')
    expect(step(p,s,{verb:'wait'}).accepted).toBe(false)
  })
  it('can recover the relic without recruiting the companion',()=>{
    const s=run(fresh(),...refuge,'hablar con jhel','pedir reliquia a jhel',...wayHome)
    expect(s.journey?.ending).toBe('won');expect(view(p,s).adventure?.rescued).toBe(false)
  })
  it('unlocks a genuinely alternative route with a discovery, not a scripted choice',()=>{
    let s=run(fresh(),'encender antorcha','abajo','este')
    expect(view(p,s).exits.some(e=>e.id==='pozo')).toBe(false)
    s=run(s,'buscar en hongos','norte','hablar con rusal','sur','este','excavar muro','este','hablar con jhel','pedir reliquia a jhel')
    expect(s.entities.reliquia?.location).toBe('@player')
    expect(s.journey?.flags.atajo).toBe(true)
    expect(s.knownFacts.some(f=>f.includes('raíces'))).toBe(true)
  })
  it('allows returning through the discovered shortcut with the survivor',()=>{
    const s=run(fresh(),...rescue,'oeste','oeste','buscar en hongos','norte','oeste','oeste','terminar expedición')
    expect(s.journey?.ending).toBe('won');expect(view(p,s).adventure?.rescued).toBe(true)
  })
  it('only the correct tool and an accessible target can clear a barrier',()=>{
    const s=run(fresh(),...prepared)
    expect(step(p,s,{verb:'move',target:'refugio'}).accepted).toBe(false)
    expect(step(p,s,{verb:'dig',target:'muro',instrument:'daga'}).accepted).toBe(false)
    const result=step(p,s,{verb:'dig',target:'muro',instrument:'pico'})
    expect(result.timeCost).toBe(1);expect(result.state.entities.muro?.open).toBe(true)
    expect(s.entities.muro?.open).toBe(false)
    expect(step(p,result.state,{verb:'dig',target:'muro',instrument:'pico'}).accepted).toBe(false)
  })
  it('shows hints and NPC testimony in journal, but free look/examine do not advance time',()=>{
    const s=fresh(),out=step(p,s,{verb:'examine',target:'mantas'})
    expect(out.timeCost).toBe(0);expect(out.state.knownFacts).toContain('La expedición tenía cuatro miembros.')
    expect(step(p,out.state,{verb:'look'}).state.clock).toBe(0)
  })
  it('NPC refuses before trust; invitation and request only after conversation',()=>{
    const s=run(fresh(),...refuge)
    for(const verb of ['invite','request'] as const){const r=step(p,s,{verb,target:'jhel'});expect(r.accepted).toBe(false);expect(r.state).toBe(s)}
    const t=run(s,'habla con jhel','invita a jhel','pide reliquia a jhel')
    expect(t.entities.jhel?.npc?.following).toBe(true)
    expect(t.entities.reliquia?.location).toBe('@player')
    expect(step(p,t,{verb:'request',target:'jhel'}).accepted).toBe(false)
  })
  it('willpower provides an alternate trust route with non-repeatable failed checks',()=>{
    const s=run(fresh(),...refuge)
    const a=step(p,s,{verb:'persuade',target:'jhel'},fail)
    expect(a.state.journey?.flags['jhel-contacto']).toBeUndefined()
    expect(step(p,a.state,{verb:'persuade',target:'jhel'},pass).accepted).toBe(false)
    const b=step(p,s,{verb:'persuade',target:'jhel'},pass)
    expect(b.state.journey?.flags['jhel-contacto']).toBe(true)
    expect(step(p,b.state,{verb:'request',target:'jhel'}).accepted).toBe(true)
  })
  it('companion refuses a dangerous route, but can be recruited again',()=>{
    let s=run(fresh(),...rescue,'oeste','escabullirse a guarida')
    expect(s.entities.jhel?.location).toBe('atrio');expect(s.entities.jhel?.npc?.following).toBe(false)
    expect(s.entities.bloodolm?.npc?.asleep).toBe(true)
    s=run(s,'arriba','invitar a jhel')
    expect(s.entities.jhel?.npc?.following).toBe(true)
  })
  it('lit gas inflicts direct hazard and extinguishes torch, darkness route stays navigable',()=>{
    const s=run(fresh(),'encender antorcha','este')
    const r=step(p,s,{verb:'move',target:'colmena'},pass)
    expect(r.state.entities.antorcha?.on).toBe(false)
    expect(r.state.journey?.vitals.strength).toBeLessThan(10)
    const quiet=run(fresh(),'este','norte','norte')
    expect(quiet.journey?.vitals.strength).toBe(10)
    expect(quiet.location).toBe('cornisa')
  })
  it('dam has delayed consequences, charges and player-visible outcome; no passive-time advance',()=>{
    let s=run(fresh(),...rescue,'oeste','escabullirse a guarida','usar reliquia en presa')
    expect(s.entities.reliquia?.charges).toBe(2)
    expect(s.journey?.pending).toHaveLength(1)
    expect(s.journey?.flags['agua-restaurada']).toBeUndefined()
    const t=run(s,'mirar');expect(t.clock).toBe(s.clock);expect(t.journey?.pending).toHaveLength(1)
    s=run(s,'arriba','oeste')
    expect(s.journey?.flags['agua-restaurada']).toBe(true)
    expect(s.journey?.pending).toHaveLength(0)
    expect(view(p,s).adventure?.restored).toBe(true)
  })
  it('fruit can be given instead of eaten once; no duplicate consumables',()=>{
    let s=run(fresh(),'buscar en caja de fruta','tomar fruta',...prepared,'norte','dar fruta a olms')
    expect(s.entities.fruta?.location).toBe('@consumed')
    expect(s.knownFacts).toContain('Los olms se alimentan de la fruta del árbol.')
    expect(parse('dar fruta a olms',view(p,s)).kind).toBe('error')
  })
  it('validates inventory limits and hidden/remote NPC commands',()=>{
    const s=fresh()
    for(const i of [{verb:'attack',target:'geteli'},{verb:'talk',target:'jhel'},{verb:'use',target:'presa',instrument:'reliquia'}] as Intent[])expect(step(p,s,i).accepted).toBe(false)
    expect(step(p,s,{verb:'take',target:'pico'}).accepted).toBe(false)
    expect(parse('busca caja',view(p,s)).kind).toBe('clarify')
  })
})
describe('risk and lifecycle',()=>{
  it('has Cairn-style priority of armor, protection, scars and strength damage',()=>{
    expect(damage(4,10,1,1)).toMatchObject({hp:4,strength:10,blocked:true})
    expect(damage(4,10,5,1)).toMatchObject({hp:0,strength:10,scar:true})
    expect(damage(4,10,8,1)).toMatchObject({hp:0,strength:7,critical:true})
    expect(damage(0,2,3)).toMatchObject({strength:0,defeated:true})
  })
  it('permits safe rest for protection but not physical wounds',()=>{
    const s=fresh();s.journey!.vitals.hp=0;s.journey!.vitals.strength=8
    const r=step(p,s,{verb:'rest'})
    expect(r.state.journey?.vitals.hp).toBe(s.journey?.vitals.maxHp)
    expect(r.state.journey?.vitals.strength).toBe(8)
    expect(step(p,r.state,{verb:'rest'}).accepted).toBe(false)
  })
  it('combat is deterministic, attacks cause consequences, and rolls are not exposed via messages/view',()=>{
    const s=run(fresh(),...prepared,'abajo')
    const a=step(p,s,{verb:'attack',target:'bloodolm'},pass),b=step(p,s,{verb:'attack',target:'bloodolm'},pass)
    expect(a).toEqual(b);expect(a.events.some(e=>e.type==='roll')).toBe(true)
    expect(a.state.entities.bloodolm?.npc?.hp).toBeLessThan(8)
    expect(JSON.stringify(a.messages)).not.toMatch(/d20|d8|tirada|roll/i)
    expect(JSON.stringify(view(p,a.state))).not.toContain('rngState')
    expect(s.entities.bloodolm?.npc?.hp).toBe(8)
  })
  it.each(['permadeath','setback'] as const)('defeat obeys %s mode',mode=>{
    let s=run(fresh(1831565813,mode),...prepared,'abajo')
    s.journey!.vitals.hp=0;s.journey!.vitals.strength=1
    s.entities.jubon!.location='campamento'
    s.entities.bloodolm!.npc!.alerted=true
    const r=step(p,s,{verb:'wait'},fail)
    if(mode==='permadeath')expect(r.state.journey?.ending).toBe('lost')
    else {expect(r.state.journey?.ending).toBe('playing');expect(r.state.location).toBe('campamento');expect(r.state.journey?.setbacks).toBe(1)}
  })
  it('defend and retreat consume meaningful time, a failed action does not',()=>{
    const s=run(fresh(),...prepared,'abajo')
    const r=step(p,s,{verb:'defend'},pass);expect(r.timeCost).toBe(1)
    const escape=step(p,s,{verb:'move',target:'atrio'},pass)
    expect(escape.state.location).toBe('atrio')
    const miss=step(p,s,{verb:'move',target:'atrio'},fail)
    expect(miss.timeCost).toBe(1);expect(miss.state.location).toBe('guarida')
    expect(step(p,s,{verb:'attack',target:'muro'}).state).toBe(s)
  })
  it('event stream reproduces state transitions including delayed effects and attacks',()=>{
    let s=run(fresh(),...rescue,'oeste','escabullirse a guarida')
    for(const intent of [{verb:'use',target:'presa',instrument:'reliquia'},{verb:'move',target:'atrio'},{verb:'wait'}] as Intent[]){
      const r=step(p,s,intent,pass);const replay=structuredClone(s)
      for(const event of r.events)apply(replay,event)
      expect(replay).toEqual(r.state);s=r.state
    }
  })
  it('persists campaign, transcript, RNG and pending consequences, rejects corrupt data',()=>{
    const s=run(fresh(),...rescue,'oeste','escabullirse a guarida','usa reliquia en presa')
    let json='';saveSession(s,[{kind:'system',text:'Mensaje'}],{setItem:(_,v)=>{json=v}})
    const r=loadSession([p],{getItem:()=>json})
    expect(r?.state).toEqual(s);expect(r?.entries[0]?.text).toBe('Mensaje')
    expect(step(p,r!.state,{verb:'move',target:'atrio'},pass)).toEqual(step(p,s,{verb:'move',target:'atrio'},pass))
    const corrupted=JSON.parse(json);corrupted.state.journey.vitals.hp=99
    expect(loadSession([p],{getItem:()=>JSON.stringify(corrupted)})).toBeNull()
  })
  it('guided profile is deterministic and valid for all answers',()=>{
    const opts=['balanced','strength','dexterity','will'] as const
    for(const a of opts)for(const b of opts)expect(validProfile(guidedProfile('T',a,b))).toBe(true)
    expect(guidedProfile('T','strength','dexterity')).toMatchObject({strength:13,dexterity:11,will:6})
  })
})
