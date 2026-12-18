import {fixtureRules, type RiskRules} from './rules'
import type {Candidate, Entity, GameEvent, Id, Intent, Package, PlayerView, Profile, Result, State} from './types'
const PLAYER = '@player'
export function createState(pack:Package, player:Profile,seed=1831565813):State {
  if (!pack.locations[pack.start]) throw Error('Zona inicial inexistente')
  if (!player.name.trim() || [player.strength,player.dexterity,player.will].some(v=>!Number.isInteger(v)||v<3||v>18)) throw Error('Personaje inválido')
  return {schemaVersion:1,campaignId:pack.id,campaignVersion:pack.version,player:{...player},location:pack.start,visited:[pack.start],entities:structuredClone(pack.entities),clock:0,knownFacts:[],queue:[],nextSequence:0,rngState:(seed>>>0)||1,attempts:[]}
}
function accessible(state:State, e:Entity, seen=new Set<Id>()):boolean {
  if (e.hidden || seen.has(e.id)) return false
  if (e.location===PLAYER || e.location===state.location) return true
  seen.add(e.id)
  const parent=state.entities[e.location]
  return !!parent?.container && !!parent.open && accessible(state,parent,seen)
}
function carried(state:State,e:Entity,seen=new Set<Id>()):boolean {
  if (seen.has(e.id)) return false
  if (e.location===PLAYER) return true
  seen.add(e.id)
  const parent=state.entities[e.location]
  return !!parent?.container && carried(state,parent,seen)
}
function illuminated(pack:Package,state:State):boolean {
  return !!pack.locations[state.location]?.lit || Object.values(state.entities).some(e=>e.light&&e.on&&accessible(state,e))
}
const candidate=(e:Entity):Candidate=>({id:e.id,name:e.name,aliases:e.aliases,kind:'object'})
export function view(pack:Package,state:State):PlayerView {
  const lit=illuminated(pack,state)
  const room=pack.locations[state.location]!
  const objects=Object.values(state.entities).filter(e=>(accessible(state,e) || room.exits.some(exit=>exit.door===e.id && !e.hidden)) && (lit || carried(state,e)))
  const inventory=objects.filter(e=>carried(state,e)).map(candidate)
  return {
    location:{id:room.id,name:room.name,lit},clock:state.clock,player:{...state.player},
    visible:objects.filter(e=>!carried(state,e)).map(candidate),inventory,
    exits:room.exits.filter(e=>lit||state.visited.includes(e.to)).map(e=>{const r=pack.locations[e.to]!;return{id:r.id,name:r.name,aliases:[...r.aliases,...(e.direction?[e.direction]:[])],kind:'location'}}),
    knownLocations:state.visited.map(id=>({id,name:pack.locations[id]!.name})),knownFacts:[...state.knownFacts],
    entities:Object.fromEntries(objects.map(e=>[e.id,{name:e.name,portable:e.portable,forceable:e.forceable,container:e.container,open:e.open,locked:e.locked,light:e.light,on:e.on,location:e.location}]))
  }
}
function apply(state:State,event:GameEvent) {
  switch(event.type){
    case 'move': state.location=event.to; if(!state.visited.includes(event.to))state.visited.push(event.to); break
    case 'relocate': state.entities[event.id]!.location=event.to; break
    case 'property': state.entities[event.id]![event.field]=event.value; break
    case 'fact': if(!state.knownFacts.includes(event.fact))state.knownFacts.push(event.fact);break
    case 'time': state.clock+=event.amount;break
    case 'risk':state.rngState=event.nextRng;state.attempts.push(event.key);break
    case 'schedule': state.queue.push(event.event);state.nextSequence++;break
    case 'scheduled-fired': state.queue=state.queue.filter(e=>e.sequence!==event.sequence);break
  }
}
export function step(pack:Package, original:State, intent:Intent, rules:RiskRules=fixtureRules):Result {
  if(original.campaignId!==pack.id||original.campaignVersion!==pack.version)throw Error('Paquete incompatible')
  const v=view(pack,original), state=structuredClone(original)
  const events:GameEvent[]=[], messages:string[]=[]
  const emit=(event:GameEvent)=>{apply(state,event);events.push(event)}
  const stop=(message:string):Result=>({accepted:false,state:original,events:[],messages:[message],timeCost:0})
  const target=intent.target ? state.entities[intent.target] : undefined
  const shown=!!target && !!v.entities[target.id]
  const instrument=intent.instrument ? state.entities[intent.instrument]:undefined
  let cost=0
  if(intent.verb==='look')messages.push(v.location.lit?'Zona: '+v.location.name+'.':'Oscuridad. Necesitas una fuente de luz.')
  else if(intent.verb==='move'){
    const exit=pack.locations[state.location]!.exits.find(e=>e.to===intent.target)
    if(!exit||!v.exits.some(e=>e.id===exit.to))return stop('No hay una salida conocida en esa dirección.')
    if(exit.door&&!state.entities[exit.door]?.open)return stop('El acceso está cerrado.')
    emit({type:'move',from:state.location,to:exit.to});cost=1
    messages.push('Ubicación: '+pack.locations[exit.to]!.name+'.')
  } else if(intent.verb==='wait'){cost=1;messages.push('Esperas un intervalo.')}
  else {
    if(!shown||!target)return stop('No puedes identificar ese objeto aquí.')
    const id=target.id
    const change=(field:'open'|'on'|'locked'|'hidden',value:boolean)=>emit({type:'property',id,field,value})
    const schedule=()=>{if(target.trigger){const t=target.trigger;emit({type:'schedule',event:{...t,due:state.clock+cost+t.delay,sequence:state.nextSequence}})}}
    switch(intent.verb){
      case 'examine': messages.push([target.name,target.container?(target.open?'abierto':'cerrado'):undefined,target.light?(target.on?'encendida':'apagada'):undefined,target.locked?'bloqueado':undefined].filter(Boolean).join(' · '));break
      case 'read': if(!target.text)return stop('No hay nada legible.');if(!v.location.lit)return stop('No tienes luz suficiente para leer.');messages.push(target.text);if(target.unlockFact)emit({type:'fact',fact:target.unlockFact});break
      case 'take': if(!target.portable)return stop('No se puede transportar.');if(carried(state,target))return stop('Ya lo llevas.');emit({type:'relocate',id,from:target.location,to:PLAYER});cost=1;messages.push('Recogido: '+target.name+'.');break
      case 'drop': if(!carried(state,target))return stop('No lo llevas.');emit({type:'relocate',id,from:target.location,to:state.location});cost=1;messages.push('Dejado: '+target.name+'.');break
      case 'open':
      case 'close': {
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
        const key='force:'+id+':'+state.player.strength
        if(state.attempts.includes(key))return stop('Necesitas cambiar de método antes de volver a intentarlo.')
        const outcome=rules.risk(state.rngState,state.player.strength)
        emit({type:'risk',roll:outcome.roll,threshold:state.player.strength,nextRng:outcome.nextRng,key})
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
