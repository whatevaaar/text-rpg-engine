import {canExcavate,excavation,canThrow,ignitableVapor} from './materials'
import {damage,rollDie,type RiskRules} from './rules'
import type {CompanionMind,DialogueVariant,Condition,Effect,Entity,GameEvent,Id,Intent,Npc,Package,PlayerView,Result,State,Vitals} from './types'
type Ops={
  baseStep:(pack:Package,state:State,intent:Intent,rules:RiskRules)=>Result;
  view:(pack:Package,state:State)=>PlayerView;
  apply:(state:State,event:GameEvent)=>void;
  accessible:(state:State,e:Entity)=>boolean;
  carried:(state:State,e:Entity)=>boolean;
  illuminated:(pack:Package,state:State)=>boolean;
}
const PLAYER='@player'
export function adventureStep(pack:Package,original:State,intent:Intent,rules:RiskRules,ops:Ops):Result{
  const a=pack.adventure!,v=ops.view(pack,original)
  let state=structuredClone(original)
  const events:GameEvent[]=[],messages:string[]=[]
  const emit=(event:GameEvent)=>{ops.apply(state,event);events.push(event)}
  const stop=(message:string):Result=>({accepted:false,state:original,events:[],messages:[message],timeCost:0})
  const j=()=>state.journey!
  if(j().ending!=='playing')return stop('La expedición ha terminado.')
  const target=intent.target?state.entities[intent.target]:undefined
  const tool=intent.instrument?state.entities[intent.instrument]:undefined
  const held=(e:Entity|undefined)=>!!e&&ops.carried(state,e)&&ops.accessible(state,e)
  const dialogue=(variants:DialogueVariant[]|undefined)=>variants?.find(v=>'flag' in v.when?!!state.journey?.flags[v.when.flag]:!!target?.npc?.gift&&state.entities[target.npc.gift]?.location!==target.id)
  const shown=!!target&&!!v.entities[target.id]
  // Context-free tool semantics resolve to the same intent as explicitly excavating.
  // Authored exceptions (e.g. relic charges) retain priority.
  if(shown&&target&&intent.verb==='use'&&held(tool)&&tool&&canExcavate(target,tool)&&!a.interactions.some(r=>r.verb==='use'&&r.target===target.id&&(r.instrument===tool.id||!!r.instrumentTag&&tool.tags?.includes(r.instrumentTag))))intent={...intent,verb:'dig'}
  if(shown&&target&&intent.verb==='force'&&target.diggable&&!intent.instrument)intent={...intent,verb:'dig'}
  const living=(e:Entity)=>!!e.npc&&!e.npc.defeated
  const hostiles=()=>Object.values(state.entities).filter(e=>e.location===state.location&&living(e)&&e.npc?.behavior==='hostile'&&!e.npc.asleep)
  const initialLocation=state.location
  let cost=0,baseTime=false,loud=false,moved=false,defending=false,defeated=false
  const preempted=new Set<Id>()
  const flag=(id:Id,value:boolean)=>emit({type:'flag',id,value})
  const fact=(fact:string,kind:'conversation'|'discovery'='discovery')=>emit({type:'fact',fact,source:{location:state.location,subject:target?.name,kind}})
  const prop=(id:Id,field:'open'|'locked'|'on'|'hidden',value:boolean)=>emit({type:'property',id,field,value})
  const relocate=(id:Id,to:Id)=>emit({type:'relocate',id,from:state.entities[id]!.location,to})
  const npc=(id:Id,patch:Partial<Npc>)=>emit({type:'npc',id,patch})
  const mind=(e:Entity):CompanionMind=>e.npc?.mind??{trust:0,fear:0,knownRooms:[e.location],warned:[],helped:false,refusals:0}
  const remember=(e:Entity,patch:Partial<CompanionMind>)=>{if(e.npc?.autonomous)npc(e.id,{mind:{...mind(e),...patch}})}
  const vitals=(patch:Partial<Vitals>)=>emit({type:'vitals',vitals:{...j().vitals,...patch}})
  const roll=(die:number)=>{const r=rollDie(state.rngState,die);emit({type:'roll',die,value:r.value,nextRng:r.nextRng});return r.value}
  const saving=(attribute:number)=>{const r=rules.risk(state.rngState,attribute);emit({type:'roll',die:20,value:r.roll,nextRng:r.nextRng});return r.success}
  function defeat(){
    if(defeated)return;defeated=true
    if(j().deathMode==='permadeath'){emit({type:'ending',ending:'lost'});messages.push('Has sucumbido. La expedición termina aquí.')}
    else{
      emit({type:'setback'})
      for(const e of Object.values(state.entities))if(e.npc?.following)npc(e.id,{following:false})
      emit({type:'move',from:state.location,to:pack.start})
      vitals({hp:j().vitals.maxHp,strength:state.player.strength})
      messages.push('Retirada forzosa al campamento. Conservas tus hallazgos, pero tus compañeros pueden haberse quedado atrás.')
    }
  }
  function hurt(raw:number,direct=false){
    const armor=Math.min(3,Object.values(state.entities).filter(e=>e.armor&&held(e)).reduce((sum,e)=>sum+(e.armor??0),0))
    const d=direct?{...damage(0,j().vitals.strength,raw),hp:j().vitals.hp}:damage(j().vitals.hp,j().vitals.strength,raw,armor)
    vitals({hp:d.hp,strength:d.strength,scars:j().vitals.scars+(d.scar?1:0)})
    messages.push(d.blocked?'Tu protección amortigua el golpe.':d.critical?'Sufres una herida grave.':d.scar?'Tu protección se agota y queda una cicatriz.':'Pierdes protección al esquivar el golpe.')
    if(d.defeated||(d.critical&&!saving(d.strength)))defeat()
  }
  function strike(e:Entity,die:number){
    const n=e.npc!,d=damage(n.hp,n.strength,roll(die),n.armor)
    const fallen=d.defeated||(d.critical&&!saving(d.strength))
    npc(e.id,{hp:d.hp,strength:d.strength,defeated:fallen,asleep:false,behavior:'hostile',following:false,waiting:false,guarding:false,distracted:false,alerted:true})
    if(fallen){
      messages.push(e.name+' queda fuera de combate.')
      if(n.gift&&state.entities[n.gift]?.location===e.id){relocate(n.gift,state.location);messages.push('Objeto recuperable: '+state.entities[n.gift]!.name+'.')}
    }else messages.push(d.blocked?'El golpe no supera su protección.':d.critical?'El adversario está herido.':'El adversario pierde protección.')
  }
  const meets=(c:Condition)=>c.kind==='flag'?!!j().flags[c.id]===(c.value??true):c.kind==='carried'?held(state.entities[c.id]):c.kind==='charges'?(state.entities[c.id]?.charges??0)>0:!state.entities[c.id]?.open
  function effect(e:Effect){
    switch(e.kind){
      case 'flag':flag(e.id,e.value);break
      case 'fact':fact(e.fact);break
      case 'property':prop(e.id,e.field,e.value);break
      case 'transfer':relocate(e.id,e.to);break
      case 'charge':emit({type:'charge',id:e.id,amount:e.amount});break
      case 'health':vitals({strength:Math.min(state.player.strength,j().vitals.strength+e.strength)});break
      case 'delay':emit({type:'schedule-effect',event:{due:state.clock+cost+e.delay,sequence:state.nextSequence,effects:e.effects,message:e.message,visibleFrom:e.visibleFrom,hazardAt:e.hazardAt}});break
    }
  }
  function base(i:Intent):Result|null{
    const r=ops.baseStep(pack,state,i,rules)
    if(!r.accepted)return stop(r.messages[0]??'Acción no disponible.')
    state=r.state;events.push(...r.events);messages.push(...r.messages);cost=r.timeCost;baseTime=true;return null
  }
  const custom=shown?a.interactions.filter(r=>r.verb===intent.verb&&r.target===target?.id):[]
  const compatible=custom.filter(r=>!r.instrument&&!r.instrumentTag&&!intent.instrument || held(tool)&&(r.verb!=='dig'||!!target&&canExcavate(target,tool))&&(!r.instrument||r.instrument===tool?.id)&&(!r.instrumentTag||tool?.tags?.includes(r.instrumentTag)))
  const matched=compatible.find(r=>(r.conditions??[]).every(meets))
  if(matched){cost=matched.time;loud=!!matched.loud;for(const e of matched.effects)effect(e);messages.push(matched.message)}
  else if(custom.length)return stop(compatible.length?compatible[0]!.blocked??'No puedes realizar esa interacción.':'Ese instrumento no sirve para esta acción.')
  else if(intent.verb==='deduce'){
    const ids=intent.evidence??[]
    if(ids.length!==2||new Set(ids).size!==2||ids.some(id=>!a.evidenceCatalog?.some(e=>e.id===id&&state.knownFacts.includes(e.fact))))return stop('Selecciona dos evidencias que hayas descubierto.')
    const rule=a.deductions?.find(d=>d.requires.length===ids.length&&d.requires.every(id=>ids.includes(id)))
    if(!rule)return stop('Las pistas aún no permiten establecer una relación firme.')
    if(state.knownFacts.includes(rule.conclusion))return stop('Ya habías llegado a esa conclusión.')
    emit({type:'fact',fact:rule.conclusion,source:{location:state.location,kind:'deduction'}})
    messages.push(rule.conclusion)
  }
  else if(intent.verb==='finish'){
    if(!v.adventure?.canFinish||hostiles().length)return stop('Debes volver al campamento con la reliquia y estar a salvo.')
    emit({type:'ending',ending:'won'});messages.push('Expedición completada. Reliquia recuperada.',v.adventure.rescued?'Rescate completado.':'Rescate no completado.',v.adventure.restored?'Equilibrio de las cuevas restaurado.':'Equilibrio de las cuevas no restaurado.')
  }else if(intent.verb==='move'||intent.verb==='sneak'){
    const exit=pack.locations[state.location]!.exits.find(x=>x.to===intent.target)
    if(!exit||!v.exits.some(e=>e.id===exit.to))return stop('No hay una salida conocida en esa dirección.')
    if(exit.door&&!state.entities[exit.door]?.open)return stop(v.actions.find(a=>a.intent.verb==='move'&&a.intent.target===exit.to)?.reason??'El acceso está cerrado.')
    if(hostiles().some(e=>!e.npc?.distracted)&&!saving(state.player.dexterity)){cost=1;loud=true;messages.push('No consigues retirarte sin exponerte.')}
    else{
      const r=base({verb:'move',target:exit.to});if(r)return r
      moved=true;loud=intent.verb!=='sneak'
      for(const e of Object.values(state.entities))if(e.npc?.following&&!e.npc.defeated&&e.location===initialLocation){
        if(ignitableVapor(pack.locations[exit.to]!)||Object.values(state.entities).some(other=>other.location===exit.to&&living(other)&&other.npc?.behavior==='hostile')){
          remember(e,{fear:Math.min(4,mind(e).fear+1),refusals:mind(e).refusals+1});npc(e.id,{following:false,waiting:true,guarding:false});messages.push(e.name+' se niega a cruzar un acceso peligroso y se queda atrás.')
        }else {remember(e,{knownRooms:[...new Set([...mind(e).knownRooms,exit.to])]});relocate(e.id,exit.to);messages.push(e.name+' te acompaña.')}
      }
      for(const e of Object.values(state.entities))if(e.location!==state.location&&(e.npc?.alerted||e.npc?.distracted))npc(e.id,{alerted:false,distracted:false})
    }
  }else if(intent.verb==='defend'){
    if(!hostiles().length)return stop('No hay un adversario del que protegerte.')
    cost=1;defending=true;messages.push('Te preparas para recibir la acometida.')
  }else if(intent.verb==='rest'){
    if(!pack.locations[state.location]!.safe||hostiles().length)return stop('Necesitas un lugar seguro para descansar.')
    if(j().vitals.hp===j().vitals.maxHp)return stop('Ya has recuperado tu protección.')
    vitals({hp:j().vitals.maxHp});cost=2;messages.push('Recuperas tu protección; las heridas permanecen.')
  }else if(['dig','talk','ask','stay','guard','distract','persuade','invite','request','give','attack','eat'].includes(intent.verb)){
    if(!shown||!target)return stop('No puedes identificar ese objeto aquí.')
    const id=target.id,n=target.npc
    switch(intent.verb){
      case 'dig':
        if(!target.diggable||target.open)return stop('No hay un obstáculo que excavar.')
        if((intent.instrument&&!held(tool))||!canExcavate(target,tool))return stop('Ese material requiere una herramienta de excavación compatible.')
        prop(id,'open',true);prop(id,'locked',false);const effort=excavation(target,tool);cost=effort.time;loud=effort.loud;messages.push('Retiras el obstáculo'+(tool?' con la herramienta.':' a mano.'));break
      case 'talk':
        if(!n||n.defeated||n.behavior==='hostile')return stop('No parece dispuesto a conversar.')
        if(!n.talk)return stop('No responde con palabras.')
        cost=n.trustFlag&&!j().flags[n.trustFlag]?1:0
        if(n.trustFlag){if(!j().flags[n.trustFlag])remember(target,{trust:Math.max(1,mind(target).trust)});flag(n.trustFlag,true)};const reply=dialogue(pack.entities[id]?.npc?.talkVariants);const detail=reply?reply.fact:n.fact;if(detail)fact(detail,'conversation');if(!reply)for(const known of pack.entities[id]?.npc?.talkFacts??[])fact(known,'conversation');messages.push(reply?.text??n.talk);break
      case 'ask':{
        if(!n||n.defeated||n.behavior==='hostile')return stop('No parece dispuesto a conversar.')
        const topic=n.topics?.find(t=>t.id===intent.topic&&(t.requiresFact??[]).every(f=>state.knownFacts.includes(f)))
        if(!topic)return stop('No tiene respuesta para ese tema.')
        cost=n.trustFlag&&!j().flags[n.trustFlag]?1:0
        if(n.trustFlag){if(!j().flags[n.trustFlag])remember(target,{trust:Math.max(1,mind(target).trust)});flag(n.trustFlag,true)}
        const reply=dialogue(pack.entities[id]?.npc?.topics?.find(t=>t.id===topic.id)?.variants)
        const detail=reply?reply.fact:topic.fact;if(detail)fact(detail,'conversation')
        messages.push(reply?.text??topic.text);break
      }
      case 'stay':
      case 'guard':{
        if(!n||n.defeated||n.behavior!=='cautious'||!n.following)return stop('Solo puedes sugerírselo a quien te acompaña.')
        if(hostiles().length||ignitableVapor(pack.locations[state.location]!)||n.hp<1)return stop(target.name+' se niega a quedarse en un lugar peligroso.')
        npc(id,{following:false,waiting:true,guarding:intent.verb==='guard'});cost=1
        messages.push(target.name+(intent.verb==='guard'?' acepta vigilar este lugar.':' acepta esperar aquí.'));break
      }
      case 'distract':{
        if(!n||n.defeated||n.behavior!=='hostile'||n.asleep||n.distracted)return stop('No hay un adversario al que distraer de esa manera.')
        if(!held(tool)||!canThrow(tool)||!tool)return stop('Necesitas un objeto transportable que puedas lanzar.')
        relocate(tool.id,state.location);cost=1;loud=true
        messages.push('Lanzas '+tool.name+' para distraer a '+target.name+'.')
        if(saving(state.player.dexterity)){npc(id,{distracted:true,alerted:true});preempted.add(id);messages.push('La criatura desvía su atención. Puedes intentar retirarte.')}
        else messages.push('No consigues desviar su atención.')
        break
      }
      case 'persuade':{
        if(!n||n.defeated||n.behavior!=='cautious'||!n.trustFlag)return stop('No puedes persuadir a esa persona.')
        if(j().flags[n.trustFlag])return stop('Ya confía en ti.')
        const key='persuade:'+id
        if(state.attempts.includes(key))return stop('Necesitas cambiar de estrategia. Prueba conversar.')
        const r=rules.risk(state.rngState,state.player.will)
        emit({type:'risk',roll:r.roll,threshold:state.player.will,nextRng:r.nextRng,key});cost=1
        if(r.success){remember(target,{trust:Math.max(2,mind(target).trust)});flag(n.trustFlag,true);messages.push(target.name+' acepta confiar en ti.')}
        else messages.push(target.name+' no se deja convencer.')
        break
      }
      case 'invite':
        if(!n||n.defeated||n.behavior!=='cautious')return stop('No acepta acompañarte.')
        if(n.following)return stop('Ya te acompaña.')
        if((n.trustFlag&&!j().flags[n.trustFlag])||hostiles().length||n.hp<1||(n.autonomous&&mind(target).fear>=4&&mind(target).trust<2&&!pack.locations[state.location]!.safe))return stop(n.refuse??'No confía en que sea seguro seguirte.')
        npc(id,{following:true,waiting:false,guarding:false});cost=1;messages.push(target.name+' acepta acompañarte.');break
      case 'give':{
        if(!n?.autonomous||n.defeated||n.behavior!=='cautious'||!held(tool)||!tool?.consumable)return stop('No acepta ese objeto.')
        if(hostiles().length)return stop(target.name+' no puede detenerse ahora.')
        relocate(tool.id,'@consumed');cost=1
        remember(target,{trust:Math.min(3,mind(target).trust+1),fear:Math.max(0,mind(target).fear-2),helped:true})
        const max=pack.entities[id]?.npc?.strength??n.strength
        npc(id,{strength:Math.min(max,n.strength+1)})
        messages.push(target.name+' acepta '+tool.name+'. Parece más tranquila.');break
      }
      case 'request':
        if(!n||n.defeated||!n.gift||state.entities[n.gift]?.location!==id)return stop('No tiene un objeto que ofrecerte.')
        if(n.behavior==='hostile'||n.trustFlag&&!j().flags[n.trustFlag])return stop('Primero tendrás que ganarte su confianza.')
        if(v.inventory.length>=a.inventoryLimit)return stop('No tienes espacio en el inventario.')
        relocate(n.gift,PLAYER);cost=1;messages.push(target.name+' te entrega '+state.entities[n.gift]!.name+'.');break
      case 'attack':{
        if(!n||n.defeated)return stop('No hay un adversario válido.')
        if(intent.instrument&&(!held(tool)||!tool?.weapon))return stop('Necesitas un arma que lleves contigo.')
        const weapon=tool??Object.values(state.entities).filter(e=>e.weapon&&held(e)).sort((x,y)=>(y.weapon??0)-(x.weapon??0))[0]
        cost=1;loud=true;messages.push('Atacas a '+target.name+(weapon?' con '+weapon.name+'.':'.'))
        if(!n.alerted&&!n.asleep&&n.behavior==='hostile'&&!saving(state.player.dexterity)){messages.push(target.name+' se adelanta.');hurt(roll(n.damage));preempted.add(id)}
        if(!defeated)strike(target,weapon?.weapon??4);break
      }
      case 'eat':
        if(!target.consumable||!held(target))return stop('Necesitas llevar algo comestible.')
        relocate(id,'@consumed');cost=1;messages.push('Consumes '+target.name+'.');break
      default:return stop('No hay una interacción compatible.')
    }
  }else{
    if(intent.verb==='take'&&target?.portable&&!held(target)&&v.inventory.length>=a.inventoryLimit)return stop('Tu inventario está lleno.')
    if(intent.verb==='drop'&&target?.light&&!pack.locations[state.location]!.lit)return stop('Conserva tu fuente de luz mientras estés bajo tierra.')
    const r=base(intent);if(r)return r
    loud=intent.verb==='force'
  }
  if(cost){
    if(!baseTime)emit({type:'time',amount:cost})
    for(const q of [...j().pending].sort((x,y)=>x.due-y.due||x.sequence-y.sequence)){
      if(q.due>state.clock)continue
      for(const e of q.effects)effect(e)
      emit({type:'effect-fired',sequence:q.sequence})
      if(!q.visibleFrom||q.visibleFrom.includes(state.location))messages.push(q.message)
      if(q.hazardAt===state.location&&!defeated&&!saving(state.player.dexterity)){
        messages.push('La corriente te arrastra contra la roca.');hurt(roll(6),true)
      }
    }
    if(!defeated&&ignitableVapor(pack.locations[state.location]!)){
      const flames=Object.values(state.entities).filter(e=>e.light&&e.on&&ops.accessible(state,e))
      if(flames.length){for(const e of flames)prop(e.id,'on',false);messages.push('El gas se inflama y apaga la llama.');hurt(roll(6),true)}
    }
    for(const e of Object.values(state.entities)){
      if(defeated)break
      const n=e.npc
      if(!n||!living(e)||n.behavior!=='hostile')continue
      if(e.location!==state.location&&n.asleep&&loud&&!moved&&n.patrol?.includes(state.location)){
        npc(e.id,{asleep:false});messages.push('Oyes movimiento en una zona cercana.')
      }
      if(e.location!==state.location&&n.patrol?.length&&Math.floor(original.clock/4)<Math.floor(state.clock/4)&&!n.asleep){
        const next=n.patrol[(n.patrol.indexOf(e.location)+1)%n.patrol.length]!
        if(next!==e.location){relocate(e.id,next);npc(e.id,{alerted:false})}
      }
      if(e.location!==state.location)continue
      if(n.asleep){if(!loud)continue;npc(e.id,{asleep:false,alerted:false})}
      if(!n.alerted||moved){
        npc(e.id,{alerted:true});messages.push(ops.illuminated(pack,state)?e.name+' detecta tu presencia.':'Algo se acerca en la oscuridad.');continue
      }
      if(preempted.has(e.id))continue
      if(n.distracted){npc(e.id,{distracted:false});messages.push(e.name+' recupera la atención.');continue}
      const guard=Object.values(state.entities).find(g=>g.location===state.location&&g.npc?.guarding&&!g.npc.defeated&&g.npc.behavior==='cautious')
      if(guard){npc(guard.id,{guarding:false,waiting:true});messages.push(guard.name+' te advierte de la acometida desde su puesto.');hurt(roll(4));continue}
      messages.push(ops.illuminated(pack,state)?e.name+' te ataca.':'Recibes una acometida en la oscuridad.')
      hurt(roll(defending?4:n.damage))
    }
    // Companion policy uses only the current room and its own remembered route.
    if(!defeated)for(const companion of Object.values(state.entities)){
      const n=companion.npc;if(!n?.autonomous||!n.following||n.defeated||companion.location!==state.location||!hostiles().length)continue
      const m=mind(companion),fear=Math.min(4,m.fear+1)
      const warned=m.warned.includes(state.location)
      remember(companion,{fear,warned:warned?m.warned:[...m.warned,state.location]})
      if(!warned)messages.push(companion.name+' te advierte del peligro y busca una salida.')
      if(fear>=3&&m.trust<2){
        const exit=pack.locations[state.location]!.exits.find(x=>m.knownRooms.includes(x.to)&&pack.locations[x.to]?.safe&&(!x.door||state.entities[x.door]?.open)&&(!x.hiddenUntil||j().flags[x.hiddenUntil])&&!Object.values(state.entities).some(e=>e.location===x.to&&e.npc?.behavior==='hostile'&&!e.npc.defeated))
        npc(companion.id,{following:false,waiting:true,guarding:false})
        if(exit){relocate(companion.id,exit.to);messages.push(companion.name+' se retira a '+pack.locations[exit.to]!.name+'.')}
        else messages.push(companion.name+' deja de seguirte y busca protección aquí.')
      }
    }
  }
  return {accepted:true,state,events,messages,timeCost:cost}
}
