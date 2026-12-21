import type {Package, Result, State, Intent} from './types'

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
