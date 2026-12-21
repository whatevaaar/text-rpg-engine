import {canExcavate,canThrow} from './materials'
import type {Affordance,Intent,Package,PlayerView,State,Verb} from './types'

// Structural and perceivable affordances only. Never simulate a turn to populate
// the interface: hidden conditions, random outcomes and discoveries stay private.
export function projectActions(pack:Package,state:State,v:PlayerView):Affordance[]{
  const out:Affordance[]=[]
  if(v.adventure&&v.adventure.ending!=='playing')return out
  const add=(verb:Verb,label:string,command:string,intent:Omit<Intent,'verb'>={},reason?:string,risky?:boolean)=>out.push({intent:{verb,...intent},label,command,...(reason?{reason}:{}),...(risky?{risky}:{})})
  add('look','Mirar','mirar');add('inventory','Mochila','inventario');add('wait','Esperar','esperar')
  if(v.adventure?.threatened)add('defend','Defenderse','defenderse')
  if(v.adventure&&v.location.safe&&v.adventure.vitals.hp<v.adventure.vitals.maxHp&&!v.adventure.threatened)add('rest','Descansar','descansar')
  if(v.adventure?.canFinish&&!v.adventure.threatened)add('finish','Terminar expedición','terminar expedición')
  for(const exit of v.exits){
    const edge=pack.locations[v.location.id]!.exits.find(x=>x.to===exit.id)
    const door=edge?.door?v.entities[edge.door]:undefined
    const reason=door&&door.open===false?'Bloqueado por '+door.name:undefined
    add('move','Ir a '+exit.name,'ir a '+exit.name,{target:exit.id},reason)
    if(v.adventure)add('sneak','Escabullirse a '+exit.name,'escabullirse a '+exit.name,{target:exit.id},reason)
  }
  for(const c of [...v.visible,...v.inventory]){
    const e=v.entities[c.id]!, owned=v.inventory.some(x=>x.id===c.id), n=e.npc
    const custom=pack.adventure?.interactions.filter(x=>x.target===c.id)??[]
    const simple=(verb:Verb,label:string,reason?:string,risky?:boolean)=>add(verb,label,label+' '+c.name,{target:c.id},reason,risky)
    const withTool=(verb:Verb,label:string,tool:string,command:string,risky?:boolean)=>add(verb,label,command,{target:c.id,instrument:tool},undefined,risky)
    simple('examine','Examinar')
    if(e.portable){
      if(owned){if(!(v.adventure&&e.light&&!pack.locations[v.location.id]!.lit))simple('drop','Soltar')}
      else simple('take','Tomar',v.adventure&&v.inventory.length>=v.adventure.inventoryLimit?'Mochila llena':undefined)
    }
    if(e.searchable&&v.location.lit&&(!e.container||e.open))simple('search','Buscar')
    if(e.readable&&v.location.lit)simple('read','Leer')
    if(e.open!==undefined&&!e.diggable){
      if(!e.locked||e.open)simple(e.open?'close':'open',e.open?'Cerrar':'Abrir')
      else if(state.entities[c.id]?.key){
        // Only fixture keys are advertised; an adventure must author a visible hint.
        const key=!pack.adventure&&v.inventory.find(x=>x.id===state.entities[c.id]?.key)
        if(key)withTool('open','Abrir con '+key.name,key.id,'abrir '+c.name+' con '+key.name)
        else simple('open','Abrir','Está cerrado con llave')
      }
    }
    if(e.light)simple(e.on?'extinguish':'light',e.on?'Apagar':'Encender')
    if(e.forceable&&e.locked)simple('force','Forzar',undefined,true)
    if(owned&&e.consumable&&v.adventure)simple('eat','Comer')
    if(e.diggable&&!e.open&&v.adventure){
      const special=custom.filter(x=>x.verb==='dig')
      if((!special.length||special.some(x=>!x.instrument&&!x.instrumentTag))&&canExcavate(state.entities[c.id]!))simple('dig','Excavar a mano')
      for(const tool of v.inventory.filter(x=>canExcavate(state.entities[c.id]!,state.entities[x.id])))withTool('dig','Excavar con '+tool.name,tool.id,'excavar '+c.name+' con '+tool.name)
    }
    if(n&&!n.defeated&&v.adventure){
      if(n.behavior!=='hostile'){
        if(state.entities[c.id]?.npc?.talk)simple('talk','Hablar')
        if(n.behavior==='cautious'&&!n.following){
          simple('invite','Invitar')
          if(!n.trusted)simple('persuade','Persuadir')
        }
        if(n.canRequest){
          if(n.knownGift)add('request','Pedir '+n.knownGift,'pedir reliquia a '+c.name,{target:c.id})
          else simple('request','Pedir objeto')
        }
        for(const topic of n.topics)add('ask','Preguntar por '+topic.label,'preguntar a '+c.name+' por '+topic.label,{target:c.id,topic:topic.id})
        if(state.entities[c.id]?.npc?.autonomous&&!v.adventure.threatened)for(const food of v.inventory.filter(x=>v.entities[x.id]?.consumable))withTool('give','Ofrecer '+food.name,food.id,'dar '+food.name+' a '+c.name)
        if(n.following){add('stay','Sugerir que espere','pedir espera a '+c.name,{target:c.id});add('guard','Sugerir que vigile','pedir vigilancia a '+c.name,{target:c.id})}
      }
      if(n.behavior==='hostile'&&!n.asleep&&!n.distracted)for(const tool of v.inventory.filter(x=>{const item=v.entities[x.id]!;return canThrow(state.entities[x.id])}))
        withTool('distract','Distraer con '+tool.name,tool.id,'distraer '+c.name+' con '+tool.name)
      const weapons=v.inventory.filter(x=>v.entities[x.id]?.weapon)
      if(!weapons.length)simple('attack','Atacar',undefined,n.behavior!=='hostile')
      for(const tool of weapons)withTool('attack','Atacar con '+tool.name,tool.id,'atacar '+c.name+' con '+tool.name,n.behavior!=='hostile')
    }
    for(const rule of custom.filter(x=>x.offer&&x.verb==='use'&&(!x.offerFact||v.knownFacts.includes(x.offerFact)))){
      if(e.open)continue
      for(const tool of v.inventory.filter(x=>(!rule.instrument||x.id===rule.instrument)&&(!rule.instrumentTag||v.entities[x.id]?.tags?.includes(rule.instrumentTag))&&v.entities[x.id]?.charges!==0))
        withTool('use','Usar '+tool.name,tool.id,'usar '+tool.name+' en '+c.name)
    }
  }
  return out
}
