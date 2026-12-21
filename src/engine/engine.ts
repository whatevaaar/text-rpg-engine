import {fixtureRules,rollDie, type RiskRules} from './rules'
import {adventureStep} from './adventure'
import {projectActions} from './affordances'
import type {Candidate, DeathMode, Entity, GameEvent, Id, Intent, Package, PlayerView, Profile, Result, State} from './types'
const PLAYER = '@player'
export function createState(pack:Package, player:Profile,seed=1831565813,deathMode:DeathMode='permadeath'):State {
  if (!pack.locations[pack.start]) throw Error('Zona inicial inexistente')
  if (!player.name.trim() || [player.strength,player.dexterity,player.will].some(v=>!Number.isInteger(v)||v<3||v>18)) throw Error('Personaje inválido')
  if(player.purpose!==undefined&&!pack.adventure?.purposes?.some(p=>p.id===player.purpose))throw Error('Motivación inválida')
  const hp=pack.adventure?rollDie(seed,6):null
  const state:State={schemaVersion:1,campaignId:pack.id,campaignVersion:pack.version,player:{...player},location:pack.start,visited:[pack.start],entities:structuredClone(pack.entities),clock:0,knownFacts:[],queue:[],nextSequence:0,rngState:hp?.nextRng??((seed>>>0)||1),attempts:[],...(hp?{journey:{vitals:{hp:hp.value,maxHp:hp.value,strength:player.strength,scars:0},flags:{},pending:[],ending:'playing' as const,deathMode,setbacks:0}}:{})}
  state.paths=observedPaths(pack,state);state.factSources={}
  return state
}
export function accessible(state:State, e:Entity, seen=new Set<Id>()):boolean {
  if (e.hidden || seen.has(e.id)) return false
  if (e.location===PLAYER || e.location===state.location) return true
  seen.add(e.id)
  const parent=state.entities[e.location]
  return !!parent?.container && !!parent.open && accessible(state,parent,seen)
}
export function carried(state:State,e:Entity,seen=new Set<Id>()):boolean {
  if (seen.has(e.id)) return false
  if (e.location===PLAYER) return true
  seen.add(e.id)
  const parent=state.entities[e.location]
  return !!parent?.container && carried(state,parent,seen)
}
export function illuminated(pack:Package,state:State):boolean {
  return !!pack.locations[state.location]?.lit || Object.values(state.entities).some(e=>e.light&&e.on&&accessible(state,e))
}
const candidate=(e:Entity):Candidate=>({id:e.id,name:e.name,aliases:e.aliases,kind:'object'})
function knownExits(pack:Package,state:State){
  return pack.locations[state.location]!.exits.filter(e=>(!e.hiddenUntil||state.journey?.flags[e.hiddenUntil])&&(illuminated(pack,state)||e.tactile||state.visited.includes(e.to)))
}
function observedPaths(pack:Package,state:State){return knownExits(pack,state).map(e=>({from:state.location,to:e.to,direction:e.direction}))}
function sceneDescription(pack:Package,state:State){
  if(!illuminated(pack,state))return undefined
  const room=pack.locations[state.location]!
  const variant=room.variants?.find(({when})=>'flag'in when?state.journey?.flags[when.flag]:'open'in when?state.entities[when.open]?.open:'following'in when?state.entities[when.following]?.npc?.following:state.entities[when.absent]?.location!==state.location)
  const text=variant?.text??room.description??''
  const nearby=Object.values(state.entities).filter(e=>e.location===state.location&&!e.hidden&&e.npc?.waiting&&!e.npc.defeated&&!text.includes(e.name))
  return [text,...nearby.map(e=>e.name+' espera aquí.')].filter(Boolean).join(' ')
}
export function view(pack:Package,state:State):PlayerView {
  const lit=illuminated(pack,state)
  const room=pack.locations[state.location]!
  const objects=Object.values(state.entities).filter(e=>(accessible(state,e) || room.exits.some(exit=>exit.door===e.id && !e.hidden)) && (lit || e.tactile || carried(state,e)))
  const inventory=objects.filter(e=>carried(state,e)).map(candidate)
  const a=pack.adventure,j=state.journey,companion=a?.companion?state.entities[a.companion]:undefined
  const hasRelic=!!a&&!!state.entities[a.relic]&&carried(state,state.entities[a.relic]!)
  const paths=[...(state.paths??[]),...observedPaths(pack,state)].filter((e,i,list)=>list.findIndex(x=>x.from===e.from&&x.to===e.to)===i)
  const ids=[...new Set([...state.visited,...paths.flatMap(e=>[e.from,e.to])])]
  const result:PlayerView={
    map:{nodes:ids.map(id=>({id,name:pack.locations[id]!.name,visited:state.visited.includes(id)})),paths},
    evidence:state.knownFacts.map(text=>{const source=state.factSources?.[text];const definition=a?.evidenceCatalog?.find(e=>e.fact===text);const deduction=a?.deductions?.find(e=>e.conclusion===text);return {text,id:definition?.id??deduction?.id,title:definition?.title,label:a?.evidenceLabels?.[text],source:source?{...source,location:pack.locations[source.location]?.name??'Lugar conocido'}:undefined}}),
    actions:[],inquiries:a?.inquiries?.filter(q=>q.after.every(f=>state.knownFacts.includes(f))&&(!q.afterAny?.length||q.afterAny.some(f=>state.knownFacts.includes(f)))).map(q=>({id:q.id,question:q.question,resolved:!!(q.resolvedFlag&&j?.flags[q.resolvedFlag])||!!(q.resolvedBy?.length&&q.resolvedBy.every(f=>state.knownFacts.includes(f)))})),location:{id:room.id,name:room.name,lit,description:sceneDescription(pack,state),warning:room.warning,safe:room.safe},clock:state.clock,player:{...state.player},
    visible:objects.filter(e=>!carried(state,e)).map(candidate),inventory,
    exits:knownExits(pack,state).map(e=>{const r=pack.locations[e.to]!;return{id:r.id,name:r.name,aliases:[...r.aliases,...(e.direction?[e.direction]:[])],kind:'location'}}),
    knownLocations:state.visited.map(id=>({id,name:pack.locations[id]!.name})),knownFacts:[...state.knownFacts],
    entities:Object.fromEntries(objects.map(e=>[e.id,{name:e.name,material:e.material,worksOn:e.worksOn,mass:e.mass,ambient:e.ambient,portable:e.portable,forceable:e.forceable,container:e.container,open:e.open,locked:e.locked,light:e.light,on:e.on,location:e.location,diggable:e.diggable,weapon:e.weapon,armor:e.armor,charges:e.charges,consumable:e.consumable,tags:e.tags,readable:!!e.text,searchable:!!e.container||!!e.reveal||!!a?.interactions.some(r=>r.verb==='search'&&r.target===e.id),npc:e.npc?{behavior:e.npc.behavior,following:!!e.npc.following,defeated:!!e.npc.defeated,asleep:!!e.npc.asleep,canRequest:!!e.npc.gift&&state.entities[e.npc.gift]?.location===e.id&&(!e.npc.trustFlag||!!j?.flags[e.npc.trustFlag]),trusted:!e.npc.trustFlag||!!j?.flags[e.npc.trustFlag],waiting:!!e.npc.waiting,guarding:!!e.npc.guarding,distracted:!!e.npc.distracted,attitude:e.npc.autonomous&&e.npc.mind?(e.npc.mind.fear>=3?'Asustada':e.npc.mind.trust>=2?'Confía en ti':'Cautelosa'):undefined,condition:e.npc.defeated?'Derrotado':e.npc.asleep?'Dormido':e.npc.distracted?'Distraído':e.npc.strength<(pack.entities[e.id]?.npc?.strength??e.npc.strength)?'Herido':e.npc.alerted?'Alerta':'En pie',knownGift:e.npc.gift&&e.npc.fact&&state.knownFacts.includes(e.npc.fact)&&state.entities[e.npc.gift]?.location===e.id?state.entities[e.npc.gift]?.name:undefined,topics:e.npc.behavior!=='hostile'&&!e.npc.defeated?(e.npc.topics??[]).filter(t=>(t.requiresFact??[]).every(f=>state.knownFacts.includes(f))).map(t=>({id:t.id,label:t.label,aliases:t.aliases})):[]}:undefined}])),
    ...(a&&j?{adventure:{objective:a.objective,hasRelic,rescued:!!companion&&!companion.npc?.defeated&&companion.location===a.returnTo,companionKnown:!!companion?.npc?.trustFlag&&!!j.flags[companion.npc.trustFlag],restored:!!a.restorationFlag&&!!j.flags[a.restorationFlag],canFinish:state.location===a.returnTo&&hasRelic,inventoryLimit:a.inventoryLimit,threatened:Object.values(state.entities).some(e=>e.location===state.location&&e.npc?.behavior==='hostile'&&!e.npc.asleep&&!e.npc.defeated),vitals:{...j.vitals},ending:j.ending,deathMode:j.deathMode,setbacks:j.setbacks}}:{})
  }
  const purpose=a?.purposes?.find(p=>p.id===state.player.purpose)
  if(purpose?.criterion){const c=purpose.criterion;result.purpose={motivation:purpose.motivation,met:(!c.outcome||!!result.adventure?.[c.outcome])&&(c.facts??[]).every(f=>state.knownFacts.includes(f))}}
  result.actions=projectActions(pack,state,result)
  return result
}
export function apply(state:State,event:GameEvent) {
  switch(event.type){
    case 'move': state.location=event.to; if(!state.visited.includes(event.to))state.visited.push(event.to); break
    case 'relocate': state.entities[event.id]!.location=event.to; break
    case 'property': state.entities[event.id]![event.field]=event.value; break
    case 'fact': if(!state.knownFacts.includes(event.fact)){state.knownFacts.push(event.fact);if(event.source)(state.factSources??={})[event.fact]=event.source}break
    case 'observe':state.paths=[...(state.paths??[]),...event.paths];break
    case 'time': state.clock+=event.amount;break
    case 'risk':state.rngState=event.nextRng;state.attempts.push(event.key);break
    case 'schedule': state.queue.push(event.event);state.nextSequence++;break
    case 'scheduled-fired': state.queue=state.queue.filter(e=>e.sequence!==event.sequence);break
    case 'roll':state.rngState=event.nextRng;break
    case 'vitals':state.journey!.vitals={...event.vitals};break
    case 'npc':Object.assign(state.entities[event.id]!.npc!,event.patch);break
    case 'flag':state.journey!.flags[event.id]=event.value;break
    case 'charge':state.entities[event.id]!.charges=(state.entities[event.id]!.charges??0)+event.amount;break
    case 'schedule-effect':state.journey!.pending.push(event.event);state.nextSequence++;break
    case 'effect-fired':state.journey!.pending=state.journey!.pending.filter(e=>e.sequence!==event.sequence);break
    case 'ending':state.journey!.ending=event.ending;break
    case 'setback':state.journey!.setbacks++;break
  }
}
function baseStep(pack:Package, original:State, intent:Intent, rules:RiskRules=fixtureRules):Result {
  if(original.campaignId!==pack.id||original.campaignVersion!==pack.version)throw Error('Paquete incompatible')
  const v=view(pack,original), state=structuredClone(original)
  const events:GameEvent[]=[], messages:string[]=[]
  const emit=(event:GameEvent)=>{apply(state,event);events.push(event)}
  const stop=(message:string):Result=>({accepted:false,state:original,events:[],messages:[message],timeCost:0})
  const target=intent.target ? state.entities[intent.target] : undefined
  const shown=!!target && !!v.entities[target.id]
  const instrument=intent.instrument ? state.entities[intent.instrument]:undefined
  let cost=0
  if(intent.verb==='inventory'){messages.push(v.inventory.length?'Llevas: '+v.inventory.map(e=>e.name).join(', ')+'.':'No llevas objetos.')}
  else if(intent.verb==='sense'){if(intent.topic!=='listen'&&intent.topic!=='smell')return stop('¿Qué sentido quieres usar?');if(intent.target&&!shown)return stop('No distingues ese objeto.');messages.push((intent.target?target?.sensory?.[intent.topic]:pack.locations[state.location]!.sensory?.[intent.topic])??'No obtienes ninguna pista adicional de esa manera.')}
  else if(intent.verb==='look'){messages.push(v.location.lit?(v.location.description??'Zona: '+v.location.name+'.'):'Oscuridad. Necesitas una fuente de luz.');if(v.location.warning)messages.push(v.location.warning)}
  else if(intent.verb==='move'){
    const exit=pack.locations[state.location]!.exits.find(e=>e.to===intent.target)
    if(!exit||!v.exits.some(e=>e.id===exit.to))return stop('No hay una salida conocida en esa dirección.')
    if(exit.door&&!state.entities[exit.door]?.open)return stop(v.actions.find(a=>a.intent.verb==='move'&&a.intent.target===exit.to)?.reason??'El acceso está cerrado.')
    emit({type:'move',from:state.location,to:exit.to});cost=1
    messages.push('Ubicación: '+pack.locations[exit.to]!.name+'.')
  } else if(intent.verb==='wait'){cost=1;messages.push('Esperas un intervalo.')}
  else {
    if(!shown||!target)return stop('No puedes identificar ese objeto aquí.')
    const id=target.id
    const change=(field:'open'|'on'|'locked'|'hidden',value:boolean)=>emit({type:'property',id,field,value})
    const schedule=()=>{if(target.trigger){const t=target.trigger;emit({type:'schedule',event:{...t,due:state.clock+cost+t.delay,sequence:state.nextSequence}})}}
    switch(intent.verb){
      case 'examine': {const variant=pack.entities[id]?.inspectVariants?.find(v=>state.journey?.flags[v.flag]);messages.push([variant?.text??target.description??target.name,target.container||target.diggable?(target.open?'abierto':'cerrado'):undefined,target.light?(target.on?'encendida':'apagada'):undefined,target.locked?'bloqueado':undefined,target.npc?.defeated?'fuera de combate':target.npc?.asleep?'dormido':undefined].filter(Boolean).join(' · '));const detail=variant?variant.fact:target.inspectFact;if(detail)emit({type:'fact',fact:detail,source:{location:state.location,subject:target.name,kind:'observation'}});break}
      case 'read': if(!target.text)return stop('No hay nada legible.');if(!v.location.lit)return stop('No tienes luz suficiente para leer.');messages.push(target.text);if(target.unlockFact)emit({type:'fact',fact:target.unlockFact,source:{location:state.location,subject:target.name,kind:'observation'}});break
      case 'take': if(!target.portable)return stop('No se puede transportar.');if(carried(state,target))return stop('Ya lo llevas.');emit({type:'relocate',id,from:target.location,to:PLAYER});cost=1;messages.push('Recogido: '+target.name+'.');break
      case 'drop': if(!carried(state,target))return stop('No lo llevas.');emit({type:'relocate',id,from:target.location,to:state.location});cost=1;messages.push('Dejado: '+target.name+'.');break
      case 'open':
      case 'close': {
        if(target.diggable)return stop('Este obstáculo se debe excavar o retirar.')
        if(!target.container && target.open===undefined)return stop('No se puede abrir ni cerrar.')
        const opening=intent.verb==='open'
        if(!!target.open===opening)return stop(opening?'Ya está abierto.':'Ya está cerrado.')
        if(opening&&target.locked){
          if(!target.key||instrument?.id!==target.key||!v.inventory.some(e=>e.id===instrument.id))return stop('Está bloqueado. Necesitas una herramienta compatible.')
          change('locked',false)
        }
        change('open',opening);cost=1;messages.push(target.name+(opening?' · abierto.':' · cerrado.'));if(opening)schedule();break
      }
      case 'light':
      case 'extinguish':{
        if(!target.light)return stop('No es una fuente de luz.')
        const on=intent.verb==='light';if(!!target.on===on)return stop(on?'Ya está encendida.':'Ya está apagada.')
        change('on',on);cost=1;messages.push(target.name+(on?' · encendida.':' · apagada.'));break
      }
      case 'use':
        if(!instrument||!v.inventory.some(e=>e.id===instrument.id))return stop('Necesitas llevar el instrumento.')
        if(target.key!==instrument.id||!target.locked)return stop('No hay una interacción compatible.')
        change('locked',false);cost=1;messages.push(target.name+' · desbloqueado.');break
      case 'force': {
        if(!target.forceable||!target.locked)return stop('No hay un obstáculo que forzar.')
        const threshold=state.journey?.vitals.strength??state.player.strength
        const key='force:'+id+':'+threshold
        if(state.attempts.includes(key))return stop('Necesitas cambiar de método antes de volver a intentarlo.')
        const outcome=rules.risk(state.rngState,threshold)
        emit({type:'risk',roll:outcome.roll,threshold,nextRng:outcome.nextRng,key})
        cost=2
        if(outcome.success){change('locked',false);change('open',true);messages.push(target.name+' · abierto por fuerza.');schedule()}
        else messages.push('No consigues abrir el acceso por la fuerza.')
        break
      }
      case 'search':
        if(!v.location.lit)return stop('No tienes luz suficiente.')
        for(const hiddenId of target.reveal??[]){
          const e=state.entities[hiddenId]
          if(e?.hidden && (e.location===target.id || e.location===state.location) && (!target.container||target.open)){
            emit({type:'property',id:e.id,field:'hidden',value:false});messages.push('Descubrimiento: '+e.name+'.')
          }
        }
        cost=1;if(!messages.length)messages.push('No encuentras nada nuevo.');break
      default: return stop('Acción no disponible.')
    }
  }
  if(cost){
    emit({type:'time',amount:cost})
    for(const queued of [...state.queue].sort((a,b)=>a.due-b.due||a.sequence-b.sequence)){
      if(queued.due>state.clock)continue
      emit({type:'property',id:queued.target,field:queued.field,value:queued.value})
      emit({type:'scheduled-fired',sequence:queued.sequence})
      if(view(pack,state).entities[queued.target])messages.push('Cambio de estado: '+state.entities[queued.target]!.name+'.')
    }
  }
  return {accepted:true,state,events,messages,timeCost:cost}
}

export function step(pack:Package, original:State, intent:Intent,rules:RiskRules=fixtureRules):Result {
  if(original.campaignId!==pack.id||original.campaignVersion!==pack.version)throw Error('Paquete incompatible')
  const result=pack.adventure&&original.journey?adventureStep(pack,original,intent,rules,{baseStep,view,apply,accessible,carried,illuminated}):baseStep(pack,original,intent,rules)
  if(result.accepted){
    const known=result.state.paths??[]
    const paths=observedPaths(pack,result.state).filter(p=>!known.some(x=>x.from===p.from&&x.to===p.to))
    if(paths.length){const event:GameEvent={type:'observe',paths};apply(result.state,event);result.events.push(event)}
  }
  return result
}
