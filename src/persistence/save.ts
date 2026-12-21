import type {Effect,Package,State} from '../engine/types'
const KEY='text-rpg-engine:save:v1'
export type Entry={kind:'system'|'command'|'error';text:string;scene?:{name:string;description:string}}
export type Session={state:State;entries:Entry[]}
const integer=(x:unknown,min=0,max=Number.MAX_SAFE_INTEGER):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=min&&x<=max
const object=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x)
const strings=(x:unknown):x is string[]=>Array.isArray(x)&&x.every(v=>typeof v==='string')
function validEffect(e:Effect,pack:Package,depth=0):boolean{
  if(!object(e)||depth>8)return false
  switch(e.kind){
    case 'flag':return typeof e.id==='string'&&typeof e.value==='boolean'
    case 'fact':return typeof e.fact==='string'
    case 'property':return !!pack.entities[e.id]&&['open','locked','on','hidden'].includes(e.field)&&typeof e.value==='boolean'
    case 'transfer':return !!pack.entities[e.id]&&(['@player','@consumed'].includes(e.to)||!!pack.locations[e.to]||!!pack.entities[e.to])
    case 'charge':return !!pack.entities[e.id]&&integer(Math.abs(e.amount),0,10)
    case 'health':return integer(e.strength,0,18)
    case 'delay':return integer(e.delay,1,100)&&typeof e.message==='string'&&Array.isArray(e.effects)&&e.effects.every(x=>validEffect(x,pack,depth+1))
    default:return false
  }
}
function valid(pack:Package,x:State):boolean{
  if(!object(x)||x.schemaVersion!==1||x.campaignId!==pack.id||x.campaignVersion!==pack.version||!pack.locations[x.location]||
     !integer(x.clock)||!strings(x.visited)||!x.visited.includes(x.location)||!strings(x.knownFacts)||!Array.isArray(x.queue)||
     !object(x.entities)||!object(x.player)||typeof x.player.name!=='string'||!x.player.name.trim()||!integer(x.nextSequence)||!integer(x.rngState,1,0xffffffff)||
     !strings(x.attempts)||[x.player.strength,x.player.dexterity,x.player.will].some(v=>!integer(v,3,18)))return false
  if(x.player.purpose!==undefined&&!pack.adventure?.purposes?.some(p=>p.id===x.player.purpose))return false
  const ids=Object.keys(pack.entities)
  if(Object.keys(x.entities).length!==ids.length||ids.some(id=>{
    const e=x.entities[id],source=pack.entities[id]
    return !object(e)||e.id!==id||e.name!==source?.name||!strings(e.aliases)||typeof e.location!=='string'||
      (!['@player','@consumed'].includes(e.location)&&!pack.locations[e.location]&&!pack.entities[e.location])||
      !!source?.npc!==!!e.npc||(e.npc&&(!integer(e.npc.hp,0,100)||!integer(e.npc.strength,0,18)||!integer(e.npc.damage,1,20)||!['hostile','cautious','passive'].includes(e.npc.behavior)))||
      (source?.charges!==undefined&&!integer(e.charges,0,source.charges))
  }))return false
  for(const e of Object.values(x.entities)){const m=e.npc?.mind;if(m&&(!object(m)||!integer(m.trust,0,3)||!integer(m.fear,0,4)||!integer(m.refusals)||typeof m.helped!=='boolean'||!strings(m.knownRooms)||!strings(m.warned)||[...m.knownRooms,...m.warned].some(id=>!pack.locations[id])))return false}
  if(x.visited.some(id=>!pack.locations[id])||x.queue.some(e=>!x.entities[e.target]||!integer(e.due)||!integer(e.sequence)||!['open','on'].includes(e.field)||typeof e.value!=='boolean'))return false
  if(x.paths!==undefined&&(!Array.isArray(x.paths)||x.paths.some(p=>!object(p)||typeof p.from!=='string'||typeof p.to!=='string'||!x.visited.includes(p.from)||!pack.locations[p.from]?.exits.some(e=>e.to===p.to&&e.direction===p.direction))))return false
  if(x.factSources!==undefined&&(!object(x.factSources)||Object.entries(x.factSources).some(([fact,source])=>!x.knownFacts.includes(fact)||!object(source)||!pack.locations[source.location]||!['observation','conversation','discovery','deduction'].includes(source.kind)||(source.subject!==undefined&&typeof source.subject!=='string'))))return false
  if(pack.adventure){
    const j=x.journey
    if(!object(j)||!object(j.vitals)||!integer(j.vitals.maxHp,1,6)||!integer(j.vitals.hp,0,j.vitals.maxHp)||!integer(j.vitals.strength,0,x.player.strength)||!integer(j.vitals.scars)||!integer(j.setbacks)||
       !['playing','won','lost'].includes(j.ending)||!['permadeath','setback'].includes(j.deathMode)||!object(j.flags)||!Object.values(j.flags).every(v=>typeof v==='boolean')||
       !Array.isArray(j.pending)||j.pending.some(q=>!integer(q.sequence)||!integer(q.due)||typeof q.message!=='string'||!Array.isArray(q.effects)||q.effects.some(e=>!validEffect(e,pack))||
          (q.hazardAt&&!pack.locations[q.hazardAt])||(q.visibleFrom&&(!strings(q.visibleFrom)||q.visibleFrom.some(id=>!pack.locations[id])))))return false
  }else if(x.journey)return false
  return true
}
export function save(state:State,storage:Pick<Storage,'setItem'>=localStorage){storage.setItem(KEY,JSON.stringify(state))}
export function saveSession(state:State,entries:Entry[],storage:Pick<Storage,'setItem'>=localStorage){
  storage.setItem(KEY,JSON.stringify({state,entries:entries.slice(-300)}))
}
export function loadSession(packs:readonly Package[],storage:Pick<Storage,'getItem'>=localStorage):Session|null{
  try{
    const raw=storage.getItem(KEY);if(!raw)return null
    const payload=JSON.parse(raw),x=(payload?.state??payload) as State
    const pack=packs.find(p=>p.id===x?.campaignId)
    if(!pack)return null
    // Add only immutable scenery introduced in this release to compatible saves.
    if(object(x.entities))for(const [id,e] of Object.entries(pack.entities))if(e.ambient&&!x.entities[id])x.entities[id]=structuredClone(e)
    if(!valid(pack,x))return null
    // Authored language is package data, not mutable game progress. Refresh it
    // for old saves when new aliases or dialogue topics are added.
    for(const [id,entity] of Object.entries(x.entities)){
      const template=pack.entities[id]!
      entity.ambient=template.ambient;entity.material=template.material;entity.worksOn=template.worksOn;entity.mass=template.mass;entity.sensory=template.sensory;entity.aliases=[...template.aliases];entity.description=template.description;entity.inspectFact=template.inspectFact;entity.inspectVariants=template.inspectVariants;entity.text=template.text;entity.unlockFact=template.unlockFact
      if(entity.npc&&template.npc){entity.npc.autonomous=template.npc.autonomous;entity.npc.topics=template.npc.topics?structuredClone(template.npc.topics):undefined;entity.npc.talk=template.npc.talk;entity.npc.talkVariants=template.npc.talkVariants;entity.npc.fact=template.npc.fact;entity.npc.refuse=template.npc.refuse}
    }
    const entries=Array.isArray(payload.entries)?payload.entries.filter((e:Entry)=>object(e)&&['system','command','error'].includes(e.kind)&&typeof e.text==='string').slice(-300):[]
    return {state:x,entries}
  }catch{return null}
}
export function restore(pack:Package,storage:Pick<Storage,'getItem'>=localStorage):State|null{return loadSession([pack],storage)?.state??null}
export function clear(storage:Pick<Storage,'removeItem'>=localStorage){storage.removeItem(KEY)}
