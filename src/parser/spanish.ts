import type {Candidate, Intent, PlayerView, Verb} from '../engine/types'
export type ParseResult = {kind:'intent';intent:Intent}|{kind:'clarify';message:string;candidates:Candidate[];commands:string[]}|{kind:'error';message:string}
const aliases:Record<Verb,string[]>={
  look:['mirar','mira','observar','observa','ver','vista'],
  examine:['examinar','examina','inspeccionar','inspecciona','revisar','revisa','mirar','mira','observa','observar'],
  move:['ir a','ve a','ve al','ir al','entrar en','entra en','caminar a','camina a','moverse a','avanzar a','avanza a','ir','ve'],
  take:['tomar','toma','recoger','recoge','coger','coge','agarrar','agarra','levantar','levanta'],
  drop:['soltar','suelta','dejar','deja','tirar','tira'],
  open:['abrir','abre'],close:['cerrar','cierra'],use:['usar','usa','utilizar','utiliza','emplear','emplea'],
  light:['encender','enciende','prender','prende'],extinguish:['apagar','apaga'],
  search:['buscar en','busca en','registrar','registra','buscar','busca','esculcar'],read:['leer','lee'],wait:['esperar','espera','pasar turno'],force:['forzar','fuerza','forza'],
  sneak:['ir sigilosamente a','escabullirse a','escabullirse al','escabullete a','sigilo a'],dig:['excavar','excava','cavar','cava','romper','rompe','derribar','derriba'],
  talk:['hablar con','habla con','conversar con','conversa con','preguntar a','pregunta a'],persuade:['persuadir a','persuade a','convencer a','convence a'],invite:['invitar a','invita a','pedir ayuda a','pide ayuda a'],
  request:['pedir objeto a','pide objeto a','pedir reliquia a','pide reliquia a'],give:['dar','da','entregar','entrega'],attack:['atacar','ataca','golpear','golpea'],defend:['defender','defenderse','defiendete','protegerse','cubrirse'],rest:['descansar','descansa','reposar'],eat:['comer','come','consumir','consume'],finish:['terminar expedicion','finalizar expedicion','entregar hallazgo','terminar partida']
}
export const normalize=(value:string)=>value.toLocaleLowerCase('es').normalize('NFD').replace(/(?!\u0303)[\u0300-\u036f]/g,'').normalize('NFC').replace(/[¿?¡!]+/g,'').trim().replace(/\s+/g,' ')
const noun=(value:string)=>normalize(value).replace(/^(?:el|la|los|las|un|una|unos|unas)\s+/,'')
const error=(message:string):ParseResult=>({kind:'error',message})
function match(raw:string, candidates:Candidate[]):Candidate[] {
  const n=noun(raw)
  return candidates.filter(c=>[c.name,...c.aliases].some(a=>noun(a)===n))
}
export function parse(input:string, v:PlayerView, reference?:string):ParseResult {
  const s=normalize(input.replace(/[.!?]+\s*$/,''))
  if(!s)return error('Escribe una acción.')
  if(/[;.,\n]/.test(input.replace(/[.!?]+\s*$/,''))||/\s(?:y|luego|despues)\s/.test(s))return error('Introduce una sola acción por turno.')
  if(aliases.look.includes(s))return {kind:'intent',intent:{verb:'look'}}
  for(const verb of ['wait','defend','rest','finish'] as const)if(aliases[verb].includes(s))return {kind:'intent',intent:{verb}}
  const bareExit=match(s,v.exits);if(bareExit.length===1)return{kind:'intent',intent:{verb:'move',target:bareExit[0]!.id}}
  if(bareExit.length>1)return {kind:'clarify',message:'¿A qué salida te refieres?',candidates:bareExit,commands:bareExit.map(c=>'ir a '+c.name)}
  let verb:Verb|undefined,rest=''
  for(const a of Object.entries(aliases).flatMap(([verb,words])=>words.map(word=>({verb:verb as Verb,word}))).sort((a,b)=>b.word.length-a.word.length)){
    if(['look','wait','defend','rest','finish'].includes(a.verb)) continue
    if(s===a.word){verb=a.verb;break}
    if(s.startsWith(a.word+' ')){verb=a.verb;rest=s.slice(a.word.length+1);break}
  }
  // Enclíticos seguros: una referencia explícita y aún accesible. Nunca resolver por proximidad.
  if(!verb&&reference){
    for(const a of Object.entries(aliases).flatMap(([verb,words])=>words.map(word=>({verb:verb as Verb,word})))){
      for(const suffix of ['lo','la','los','las']){
        if(s===a.word+suffix){verb=a.verb;rest='@reference';break}
      }
      if(verb)break
    }
  }
  if(!verb)return error('No reconozco ese comando. Prueba un verbo del catálogo de acciones.')
  if(!rest)return error('Especifica el objeto o destino.')
  const objects=[...v.visible,...v.inventory]
  const resolve=(raw:string, options:Candidate[]):Candidate[]=>raw==='@reference'?options.filter(c=>c.id===reference):match(raw,options)
  let target=rest, tool:string|undefined
  if(['open','attack','dig'].includes(verb)&&rest.includes(' con ')){const a=rest.split(' con ');if(a.length!==2)return error('Usa un solo instrumento.');target=a[0]!;tool=a[1]!}
  if(verb==='use'){
    const a=rest.split(/ (?:en|sobre|con) /);if(a.length!==2)return error('Escribe «usar [instrumento] en [objeto]».');tool=a[0]!;target=a[1]!
  }
  if(verb==='give'){const a=rest.split(' a ');if(a.length!==2)return error('Escribe «dar [objeto] a [persona]».');tool=a[0]!;target=a[1]!}
  const targets=resolve(target,verb==='move'||verb==='sneak'?v.exits:objects)
  if(!targets.length)return error('No hay una referencia visible o conocida que coincida.')
  if(targets.length>1)return {kind:'clarify',message:'¿A cuál te refieres?',candidates:targets,commands:targets.map(c=>verb==='use'?'usar '+tool+' en '+c.name:verb==='give'?'dar '+tool+' a '+c.name:aliases[verb][0]+' '+c.name+(tool?' con '+tool:''))}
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
  const basic=['mirar','examinar','tomar','recoger','soltar','abrir','cerrar','usar','encender','apagar','buscar en','forzar','leer','ir a','esperar','escabullirse a','excavar','hablar con','persuadir a','invitar a','pedir reliquia a','dar','atacar','defenderse','descansar','comer','terminar expedicion']
  const phrases=[...basic,...v.exits.flatMap(e=>['ir a '+e.name,'escabullirse a '+e.name]),...v.visible.concat(v.inventory).flatMap(c=>['examinar '+c.name,'tomar '+c.name,'abrir '+c.name,'usar '+c.name,...(v.entities[c.id]?.npc?['hablar con '+c.name,'atacar '+c.name,'invitar a '+c.name]:[])])]
  return query?phrases.filter(x=>normalize(x).startsWith(query)&&normalize(x)!==query).slice(0,5):basic.slice(0,5)
}
