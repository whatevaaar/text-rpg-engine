import type {Effect,Package} from './types'

// Authoring-time integrity checks. Does not grant knowledge to the player.
export function validatePackage(pack:Package):string[]{
  const errors:string[]=[]
  const check=(ok:unknown,message:string)=>{if(!ok)errors.push(message)}
  const location=(id:string)=>!!pack.locations[id],entity=(id:string)=>!!pack.entities[id]
  check(location(pack.start),'Unknown start')
  for(const [id,room] of Object.entries(pack.locations)){
    check(id===room.id,'Mismatched location: '+id)
    for(const exit of room.exits){
      check(location(exit.to),'Unknown destination: '+id+' -> '+exit.to)
      check(!exit.door||entity(exit.door),'Unknown door: '+exit.door)
      check(pack.locations[exit.to]?.exits.some(e=>e.to===id),'Missing reciprocal exit: '+id+' -> '+exit.to)
    }
    for(const {when} of room.variants??[]){
      if('open'in when)check(entity(when.open),'Unknown scene obstacle: '+when.open)
      if('absent'in when)check(entity(when.absent),'Unknown scene entity: '+when.absent)
      if('following'in when)check(pack.entities[when.following]?.npc,'Unknown scene companion: '+when.following)
    }
  }
  for(const [id,e] of Object.entries(pack.entities)){
    check(id===e.id,'Mismatched entity: '+id)
    check(e.location==='@player'||location(e.location)||entity(e.location),'Unknown entity location: '+id)
    check(!e.key||entity(e.key),'Unknown key: '+id)
    for(const reveal of e.reveal??[])check(entity(reveal),'Unknown reveal: '+id+' -> '+reveal)
    if(e.trigger)check(entity(e.trigger.target)&&e.trigger.delay>0,'Invalid trigger: '+id)
    if(e.npc){
      check(!e.npc.gift||entity(e.npc.gift),'Unknown gift: '+id)
      for(const place of e.npc.patrol??[])check(location(place),'Unknown patrol: '+id+' -> '+place)
      const topics=e.npc.topics??[]
      check(new Set(topics.map(t=>t.id)).size===topics.length,'Duplicate topics: '+id)
      for(const topic of topics)check(topic.label&&topic.text&&topic.aliases.length,'Incomplete topic: '+id+'/'+topic.id)
    }
  }
  function effect(e:Effect){
    switch(e.kind){
      case 'property':case 'charge':check(entity(e.id),'Unknown effect target: '+e.id);break
      case 'transfer':check(entity(e.id)&&(entity(e.to)||location(e.to)||e.to==='@player'||e.to==='@consumed'),'Unknown transfer: '+e.id+' -> '+e.to);break
      case 'delay':check(e.delay>0,'Invalid effect delay');check(!e.hazardAt||location(e.hazardAt),'Unknown hazard location');for(const id of e.visibleFrom??[])check(location(id),'Unknown effect visibility: '+id);e.effects.forEach(effect);break
    }
  }
  if(pack.adventure){
    const a=pack.adventure
    check(entity(a.relic)&&location(a.returnTo),'Invalid expedition objective')
    check(!a.companion||pack.entities[a.companion]?.npc,'Invalid companion')
    check(a.source.title&&a.source.author&&a.source.url&&a.source.license,'Missing source attribution')
    const evidenceIds=new Set(a.evidenceCatalog?.map(e=>e.id)??[])
    check(evidenceIds.size===(a.evidenceCatalog?.length??0),'Duplicate evidence IDs')
    for(const d of a.deductions??[])check(d.requires.length===2&&new Set(d.requires).size===2&&d.requires.every(id=>evidenceIds.has(id)),'Invalid deduction: '+d.id)
    for(const rule of a.interactions){
      check(entity(rule.target),'Unknown interaction target: '+rule.target)
      check(!rule.instrument||entity(rule.instrument),'Unknown interaction instrument: '+rule.instrument)
      check(rule.time>=0&&Number.isInteger(rule.time),'Invalid interaction time')
      for(const condition of rule.conditions??[])if(condition.kind!=='flag')check(entity(condition.id),'Unknown condition target: '+condition.id)
      rule.effects.forEach(effect)
    }
  }
  return errors
}
