import type {Candidate, Intent, PlayerView, Verb} from '../engine/types'
export type ParseResult = {kind:'intent';intent:Intent}|{kind:'clarify';message:string;candidates:Candidate[];commands:string[]}|{kind:'error';message:string}
const aliases:Record<Verb,string[]>={
  deduce:['relacionar'],sense:['escuchar','oler'],ask:['preguntar a','pregunta a'],stay:['pedir espera a','pide espera a','dile que espere a'],guard:['pedir vigilancia a','pide vigilancia a'],distract:['distraer','distrae'],
  inventory:['inventario','mochila','ver mochila','que tengo en mi mochila','que llevo','que tengo','que hay en mi mochila'],
  look:['mirar','miro','mira','observar','observa','ver','vista'],
  examine:['examinar','examino','examina','miro','reviso','inspeccionar','inspecciono','inspecciona','revisar','revisa','observo','mirar','mira','observa','observar','ver','checar','checa'],
  move:['retirarse a','voy a','entro en','retirate a','huir a','ir a','ve a','ve al','ir al','entrar en','entra en','caminar a','camina a','moverse a','avanzar a','avanza a','ir','ve'],
  take:['tomar','tomo','toma','recojo','agarro','recoger','recoge','coger','coge','agarrar','agarra','levantar','levanta'],
  drop:['soltar','suelto','suelta','dejar','dejo','deja','tirar','tiro','tira'],
  open:['abrir','abro','abre'],close:['cerrar','cierro','cierra'],use:['usar','uso','usa','utilizar','utiliza','emplear','emplea'],
  light:['encender','enciendo','enciende','prender','prende'],extinguish:['apagar','apago','apaga'],
  search:['buscar en','busco en','busco','busca en','registrar','registra','buscar','busca','esculcar','apartar','aparto','aparta','mover','muevo','mueve','quitar','quito','quita'],read:['leer','leo','lee'],wait:['esperar','espera','pasar turno'],force:['forzar','fuerzo','fuerza','forza'],
  sneak:['ir sigilosamente a','escabullirse a','escabullirse al','escabullete a','sigilo a'],dig:['excavar a mano','excavar','excavo','excava','cavar','cavo','cava','romper','rompe','derribar','derriba'],
  talk:['hablar con','hablo con','habla con','hablar','habla','conversar con','conversa con','preguntar a','pregunta a'],persuade:['persuadir a','persuado a','persuade a','persuadir','convencer a','convence a'],invite:['invitar a','invito a','invita a','invitar','pedir ayuda a','pide ayuda a'],
  request:['pedir objeto a','pide objeto a','pedir objeto','pide objeto','pedir reliquia a','pide reliquia a'],give:['dar','doy','da','entregar','entrego','entrega'],attack:['atacar','ataca','golpear','golpeo','golpea'],defend:['defender','defenderse','defiendete','protegerse','cubrirse'],rest:['descansar','descansa','reposar'],eat:['comer','como','come','consumir','consumo','consume'],finish:['terminar expedicion','finalizar expedicion','entregar hallazgo','terminar partida']
}
const verbPhrases=Object.entries(aliases).flatMap(([verb,words])=>words.map(word=>({verb:verb as Verb,word}))).sort((a,b)=>b.word.length-a.word.length)
export const normalize=(value:string)=>value.toLocaleLowerCase('es').normalize('NFD').replace(/(?!\u0303)[\u0300-\u036f]/g,'').normalize('NFC').replace(/[¿?¡!]+/g,'').trim().replace(/\s+/g,' ')
const noun=(value:string)=>normalize(value).replace(/^(?:el|la|los|las|un|una|unos|unas|mi|mis|nuestro|nuestra|nuestros|nuestras|tu|tus)\s+/,'')
const error=(message:string):ParseResult=>({kind:'error',message})
function match(raw:string, candidates:Candidate[]):Candidate[] {
  const n=noun(raw)
  const exact=candidates.filter(c=>[c.name,...c.aliases].some(a=>noun(a)===n))
  if(exact.length)return exact
  const singular=(word:string)=>word.endsWith('ces')?word.slice(0,-3)+'z':word.endsWith('es')?word.slice(0,-2):word.endsWith('s')?word.slice(0,-1):word
  const forms=new Set([n,n.split(' ').map(singular).join(' '),n.replace(/s\b/g,'')])
  return candidates.filter(c=>[c.name,...c.aliases].some(a=>forms.has(noun(a))))
}
export function parse(input:string, v:PlayerView, reference?:string):ParseResult {
  const raw=input.replace(/[.!?]+\s*$/,'')
  let s=normalize(raw).replace(/^(?:quiero|intento|voy a intentar) /,'')
  const stay=s.match(/^(?:pedir|pido|pide) a (.+) que (?:se quede|espere|vigile)$/)
  if(stay)s=(s.endsWith('vigile')?'pedir vigilancia a ':'pedir espera a ')+stay[1]
  if(reference&&/^(?:puedo|podria) (?:mover|apartar|quitar)(?:lo|la|los|las)$/.test(s))s='examinar @reference'
  const pronoun=s.match(/^(?:lo|la|los|las) (.+)$/);if(pronoun&&reference)s=pronoun[1]+' @reference'
  if(/^(?:aparto|apartar|quito|quitar|quita|muevo|mover) /.test(s))s=s.replace(/ del camino$/,'')
  if(!s)return error('Escribe una acción.')
  const deduction=s.match(/^(?:relacionar|relaciono|conectar) (.+) con (.+)$/)
  if(deduction){
    const resolve=(text:string)=>v.evidence.find(e=>e.id&&e.title&&noun(e.title)===noun(text))
    const a=resolve(deduction[1]!),b=resolve(deduction[2]!)
    return a?.id&&b?.id&&a.id!==b.id?{kind:'intent',intent:{verb:'deduce',evidence:[a.id,b.id]}}:error('Relaciona dos evidencias que conozcas por su título en el diario.')
  }

  const vocative=s.match(/^([^,]+),\s*([^,;]+)$/)
  if(vocative&&!/[;\n]/.test(raw)&&!/\s(?:y|luego|despues)\s/.test(s)){
    const people=match(vocative[1]!,v.visible.filter(c=>!!v.entities[c.id]?.npc))
    if(people.length===1){
      const topic=v.entities[people[0]!.id]?.npc?.topics.find(t=>[t.id,t.label,...t.aliases].some(a=>noun(a)===noun(vocative[2]!)))
      return topic?{kind:'intent',intent:{verb:'ask',target:people[0]!.id,topic:topic.id}}:error('No hay una respuesta para esa pregunta. Puedes hablar con '+people[0]!.name+'.')
    }
  }
  if(/[;.,\n]/.test(raw)||/\s(?:y|luego|despues)\s/.test(s))return error('Introduce una sola acción por turno.')
  if(/^(?:oler|huelo|olfateo|olfatear)(?: el aire)?$/.test(s))return {kind:'intent',intent:{verb:'sense',topic:'smell'}}
  if(/^(?:escuchar|escucho|oigo|oir)(?: con atencion| el entorno| los sonidos)?$/.test(s))return {kind:'intent',intent:{verb:'sense',topic:'listen'}}
  const targetedSense=s.match(/^(?:escucho|escuchar|oigo|oir) (?:a )?(.+)$/)
  if(targetedSense){const targets=match(targetedSense[1]!,v.visible);if(targets.length===1)return {kind:'intent',intent:{verb:'sense',target:targets[0]!.id,topic:'listen'}};return error('No distingues qué quieres escuchar. Puedes escuchar el entorno.')}
  if(aliases.inventory.includes(s))return {kind:'intent',intent:{verb:'inventory'}}
  if(aliases.look.includes(s))return {kind:'intent',intent:{verb:'look'}}
  for(const verb of ['wait','defend','rest','finish'] as const)if(aliases[verb].includes(s))return {kind:'intent',intent:{verb}}
  const bareExit=match(s,v.exits);if(bareExit.length===1)return{kind:'intent',intent:{verb:'move',target:bareExit[0]!.id}}
  if(bareExit.length>1)return {kind:'clarify',message:'¿A qué salida te refieres?',candidates:bareExit,commands:bareExit.map(c=>'ir a '+c.name)}
  let verb:Verb|undefined,rest='',askedTopic:string|undefined
  const explicit=s.match(/^(?:preguntar a|pregunta a) (.+) por (.+)$/)
  if(explicit){verb='ask';rest=explicit[1]!;askedTopic=explicit[2]!}
  const referenced=s.match(/^(?:preguntale|preguntales) (?:por )?(.+)$/)
  if(referenced){if(!reference||!v.entities[reference]?.npc)return error('¿A quién quieres preguntar? Escribe «hablar con [persona]».');verb='ask';rest='@reference';askedTopic=referenced[1]!}
  for(const a of verbPhrases){
    if(verb)break
    if(['sense','ask','inventory','look','wait','defend','rest','finish'].includes(a.verb)) continue
    if(s===a.word){verb=a.verb;break}
    if(s.startsWith(a.word+' ')){verb=a.verb;rest=s.slice(a.word.length+1);break}
  }
  // Enclíticos seguros: una referencia explícita y aún accesible. Nunca resolver por proximidad.
  if(!verb&&reference){
    for(const a of verbPhrases){
      for(const suffix of ['lo','la','los','las']){
        if(s===a.word+suffix){verb=a.verb;rest='@reference';break}
      }
      if(verb)break
    }
  }
  if(!verb)return error('No entiendo esa acción. Prueba examinar algo, escuchar, hablar con alguien o utilizar un objeto.')
  if(!rest)return error('Especifica el objeto o destino.')
  const objects=[...v.visible,...v.inventory]
  const resolve=(raw:string, options:Candidate[]):Candidate[]=>raw==='@reference'?options.filter(c=>c.id===reference):match(raw,options)
  let target=rest, tool:string|undefined

  if(['open','attack','dig','distract'].includes(verb)&&rest.includes(' con ')){const a=rest.split(' con ');if(a.length!==2)return error('Usa un solo instrumento.');target=a[0]!;tool=a[1]!}
  if(verb==='use'){
    const a=rest.split(/ (?:en|sobre|con) /);if(a.length!==2)return error('Escribe «usar [instrumento] en [objeto]».');tool=a[0]!;target=a[1]!
  }
  if(verb==='give'){const a=rest.split(' a ');if(a.length!==2)return error('Escribe «dar [objeto] a [persona]».');tool=a[0]!;target=a[1]!}
  const targets=resolve(target,verb==='move'||verb==='sneak'?v.exits:objects)
  if(!targets.length)return error('No hay una referencia visible o conocida que coincida.')
  if(targets.length>1)return {kind:'clarify',message:'¿A cuál te refieres?',candidates:targets,commands:targets.map(c=>verb==='ask'?'preguntar a '+c.name+' por '+askedTopic:verb==='use'?'usar '+tool+' en '+c.name:verb==='give'?'dar '+tool+' a '+c.name:aliases[verb][0]+' '+c.name+(tool?' con '+tool:''))}
  if(/^(?:mover|muevo|mueve|apartar|aparto|aparta|quitar|quito|quita) /.test(s)&&!v.entities[targets[0]!.id]?.searchable)return error('No sabes cómo apartar ese objeto. Puedes examinarlo primero.')
  if(verb==='ask'){
    const topic=v.entities[targets[0]!.id]?.npc?.topics.find(t=>[t.id,t.label,...t.aliases].some(a=>noun(a)===noun(askedTopic??'')))
    if(!topic)return error('Ese tema no tiene una respuesta conocida. Puedes hablar con la persona o elegir un tema.')
    return {kind:'intent',intent:{verb,target:targets[0]!.id,topic:topic.id}}
  }
  let toolId:string|undefined
  if(tool!==undefined){
    const tools=resolve(tool,v.inventory)
    if(!tools.length)return error('No llevas ese instrumento.')
    if(tools.length>1)return {kind:'clarify',message:'¿Qué instrumento?',candidates:tools,commands:tools.map(c=>verb==='use'?'usar '+c.name+' en '+target:verb==='give'?'dar '+c.name+' a '+target:aliases[verb][0]+' '+target+' con '+c.name)}
    toolId=tools[0]!.id
  }
  return {kind:'intent',intent:{verb,target:targets[0]!.id,...(toolId?{instrument:toolId}:{})}}
}
export function suggestions(input:string,v:PlayerView):string[] {
  const query=normalize(input)
  const phrases=[...new Set(v.actions.filter(a=>!a.reason&&!a.risky).map(a=>a.command))]
  return query?phrases.filter(x=>normalize(x).startsWith(query)&&normalize(x)!==query).slice(0,5):[]
}
