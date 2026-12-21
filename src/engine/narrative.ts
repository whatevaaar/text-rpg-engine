import type {Package, Result, State, Intent, PlayerView} from './types'

// Presentation of actual events, not a second simulation. Campaign descriptions
// remain authored package data. No hidden facts or random values are exposed.
export function narrativeMessages(pack:Package,before:State,intent:Intent,result:Result):string[]{
  if(!pack.adventure||!result.accepted)return result.messages
  const name=intent.target?before.entities[intent.target]?.name:undefined
  return result.messages.flatMap(message=>{
    if(message.startsWith('Ubicación: '))return []
    if(message.startsWith('Descubrimiento: '))return ['Encuentras '+message.slice('Descubrimiento: '.length).replace(/\.$/,'')+'.']
    if(name&&message==='Recogido: '+name+'.')return ['Guardas '+name+' en la mochila.']
    if(name&&message==='Dejado: '+name+'.')return ['Dejas '+name+' aquí.']
    if(name&&message===name+' · encendida.')return ['Enciendes '+name+'.']
    if(name&&message===name+' · apagada.')return ['Apagas '+name+'.']
    return [message]
  })
}

// Epilogues describe only consequences established by the actual state.
export function expeditionEpilogue(pack:Package,current:PlayerView):string[]{
  const a=current.adventure
  if(!a||a.ending==='playing')return []
  if(a.ending==='lost')return [pack.adventure?.epilogue?.lost??'La expedición termina aquí. No has podido completar el encargo.']
  const companion=pack.adventure?.companion?pack.entities[pack.adventure.companion]?.name:undefined
  const rescue=a.rescued?(companion?companion+' ha llegado contigo a salvo.':'La superviviente ha llegado contigo a salvo.'):a.companionKnown&&companion?'Vuelves sin '+companion+'. Su rescate quedó pendiente.':'Vuelves sin haber rescatado a los desaparecidos.'
  const reflection=pack.adventure?.purposes?.find(p=>p.id===current.player.purpose)?.reflection
  const consequences=pack.adventure?.epilogue
  return [current.player.name+' regresa al campamento con la reliquia.',rescue,...(consequences?[a.restored?consequences.restored:consequences.unrestored]:[]),...(reflection&&current.purpose?[current.purpose.met?reflection.met:reflection.unmet]:[])]
}
