import {useEffect,useRef,useState} from 'react'
import type {Candidate,Intent,Profile,State,Verb} from '../engine/types'
import {createState,step,view} from '../engine/engine'
import {fixture} from '../content/fixture'
import {parse,suggestions} from '../parser/spanish'
import {clear,restore,save} from '../persistence/save'
type Entry={kind:'system'|'command'|'error';text:string}
const defaultProfile:Profile={name:'',strength:10,dexterity:10,will:10}
const attrs=[['strength','Fuerza'],['dexterity','Destreza'],['will','Voluntad']] as const
const templates:Record<string,Pick<Profile,'strength'|'dexterity'|'will'>>={
  fuerza:{strength:14,dexterity:8,will:8},destreza:{strength:8,dexterity:14,will:8},voluntad:{strength:8,dexterity:8,will:14},equilibrio:{strength:10,dexterity:10,will:10},
}
const commands=['mirar','ir a [lugar]','examinar [objeto]','tomar [objeto]','abrir [objeto]','buscar en [objeto]','usar [instrumento] en [objeto]','encender [objeto]','forzar [objeto]','leer [objeto]','esperar']
export default function App(){
  const [game,setGame]=useState<State|null>(()=>restore(fixture))
  const [profile,setProfile]=useState<Profile>(defaultProfile)
  const [creation,setCreation]=useState(false)
  const [mode,setMode]=useState<'guided'|'manual'>('guided')
  const [focus,setFocus]=useState('equilibrio')
  const [entries,setEntries]=useState<Entry[]>([{kind:'system',text:'Banco de pruebas listo. Usa comandos o las acciones del entorno.'}])
  const [command,setCommand]=useState('')
  const [reference,setReference]=useState<string>()
  const [selection,setSelection]=useState<Candidate>()
  const [clarifications,setClarifications]=useState<{candidate:Candidate;command:string}[]>([])
  const [saveStatus,setSaveStatus]=useState<'ok'|'error'>('ok')
  const [history,setHistory]=useState<string[]>([])
  const [historyIndex,setHistoryIndex]=useState(-1)
  const [section,setSection]=useState<'environment'|'character'|'journal'>('environment')
  const [help,setHelp]=useState(false)
  const terminal=useRef<HTMLDivElement>(null)
  const input=useRef<HTMLInputElement>(null)
  const current=game?view(fixture,game):null
  const validProfile=!!profile.name.trim()&&attrs.every(([a])=>Number.isInteger(profile[a])&&profile[a]>=3&&profile[a]<=18)&&attrs.reduce((sum,[a])=>sum+profile[a],0)===30
  useEffect(()=>{terminal.current?.scrollTo({top:terminal.current.scrollHeight,behavior:'instant'})},[entries])
  function commit(next:State){
    setGame(next)
    try{save(next);setSaveStatus('ok')}catch{setSaveStatus('error')}
  }
  function start(){
    if(!validProfile)return
    const next=createState(fixture,{...profile,name:profile.name.trim()})
    setEntries([{kind:'system',text:'Banco de pruebas iniciado. Sin contenido narrativo de la aventura.'}])
    setSelection(undefined);setReference(undefined);setHistory([]);setHistoryIndex(-1);setCommand('');setClarifications([])
    commit(next);setCreation(false)
  }
  function execute(intent:Intent,label:string){
    if(!game)return
    const result=step(fixture,game,intent)
    setEntries(old=>[...old,{kind:'command',text:label},...result.messages.map(text=>({kind:result.accepted?'system' as const:'error' as const,text}))])
    if(result.accepted){
      commit(result.state)
      if(intent.target&&current?.entities[intent.target])setReference(intent.target)
      if(intent.verb==='move')setSelection(undefined)
    }
    setClarifications([])
    setCommand('')
    setHistoryIndex(-1)
  }
  function submit(){
    if(!current||!command.trim())return
    const raw=command.trim(), result=parse(raw,current,reference)
    setHistory(old=>[...old,raw]);setHistoryIndex(-1)
    if(result.kind==='intent')execute(result.intent,raw)
    else{
      setEntries(old=>[...old,{kind:'command',text:raw},{kind:'error',text:result.message}])
      if(result.kind==='clarify')setClarifications(result.candidates.map((candidate,i)=>({candidate,command:result.commands[i]!})))
      else setClarifications([])
    }
  }
  function choose(candidate:Candidate){setSelection(candidate);setReference(candidate.id);setSection('environment')}
  function context(c:Candidate,verb:Verb,label:string){execute({verb,target:c.id},label+' '+c.name)}
  function reset(){
    if(!window.confirm('¿Crear una partida nueva? Se perderá la prueba guardada.'))return
    try{clear()}catch{setSaveStatus('error')}
    setGame(null);setCreation(false);setProfile(defaultProfile);setFocus('equilibrio')
  }
  const header=<header className="topbar"><div className="wordmark"><span className="mark">U</span><div><strong>UMBRAL</strong><small>MOTOR DE FICCIÓN INTERACTIVA</small></div></div><span className="build">ALFA · 0.1</span></header>
  if(!game||!current)return <div className="shell">{header}<main className="welcome">
    <div className="intro"><p className="eyebrow">PROYECTO EN DESARROLLO</p><h1>Explora.<br/>Actúa.<br/><em>Transforma.</em></h1><p>Un motor de ficción interactiva sin generación narrativa. Esta primera versión valida el mundo y sus interacciones.</p></div>
    <section className="launch-card">
      {!creation?<><p className="eyebrow">BANCO DE PRUEBAS</p><h2>Laboratorio de interacción</h2><p>Explora tres habitaciones, experimenta con objetos y comprueba cómo persiste el estado.</p><div className="future"><span>PRÓXIMO MÓDULO</span><strong>Rise of the Blood Olms</strong><small>Contenido autoral pendiente de adaptación y revisión.</small></div><button className="primary" onClick={()=>setCreation(true)}>Crear personaje <span>→</span></button></>:<>
      <div className="section-title"><h2>Tu personaje</h2><button onClick={()=>setCreation(false)} className="quiet">Volver</button></div>
      <label className="field">Nombre<input maxLength={50} value={profile.name} onChange={e=>setProfile(p=>({...p,name:e.target.value}))} placeholder="Nombre del personaje"/></label>
      <div className="tabs"><button aria-pressed={mode==='guided'} onClick={()=>setMode('guided')}>Guiada</button><button aria-pressed={mode==='manual'} onClick={()=>setMode('manual')}>Manual</button></div>
      {mode==='guided'&&<label className="field">¿Qué capacidad quieres privilegiar?<select value={focus} onChange={e=>{setFocus(e.target.value);setProfile(p=>({...p,...templates[e.target.value]!}))}}><option value="equilibrio">Equilibrio</option><option value="fuerza">Fuerza</option><option value="destreza">Destreza</option><option value="voluntad">Voluntad</option></select></label>}
      <div className="attributes">{attrs.map(([key,name])=><label key={key}>{name}<input type="number" min={3} max={18} value={profile[key]} onChange={e=>setProfile(p=>({...p,[key]:e.target.valueAsNumber}))}/></label>)}</div>
      <p className="muted">Total: {attrs.reduce((sum,[a])=>sum+profile[a],0)}/30 · atributos provisionales de prueba</p>
      <button className="primary" disabled={!validProfile} onClick={start}>Iniciar prueba <span>→</span></button></>}
    </section>
  </main><footer>UMBRAL · Nombre provisional · Sin LLM</footer></div>
  const chosen=selection&&current.entities[selection.id]?selection:undefined
  const hints=suggestions(command,current)
  const inventory=current.inventory
  const showObject=(c:Candidate)=><button key={c.id} className={'object '+(chosen?.id===c.id?'selected':'')} onClick={()=>choose(c)}><span className="object-dot"/><span>{c.name}</span><span className="subtle">›</span></button>
  return <div className="shell">{header}<main className="game">
    <aside className="left panel">
      <p className="eyebrow">EXPLORACIÓN</p><h2>Mapa conocido</h2>
      <div className="map">{current.knownLocations.map(r=><div className={'room '+(r.id===current.location.id?'here':'')} key={r.id}><span className="node"/>{r.name}</div>)}</div>
      <div className="separator"/><p className="eyebrow">PERSONAJE</p><h2>{game.player.name}</h2>
      <div className="stat-list">{attrs.map(([key,name])=><div key={key}><span>{name}</span><strong>{game.player[key]}</strong></div>)}</div>
      <div className="separator"/><p className="eyebrow">PARTIDA</p><p className="muted">{saveStatus==='ok'?'Guardada en este navegador':'No se pudo guardar'}</p><button className="quiet" onClick={reset}>Nueva prueba</button>
    </aside>
    <section className="main panel">
      <div className="location-title"><div><p className="eyebrow">LABORATORIO · FIXTURE</p><h1>{current.location.name}</h1></div><div className="clock"><span>INTERVALO</span><strong>{String(current.clock).padStart(2,'0')}</strong></div></div>
      <div className="zone-status"><span className={'status-dot '+(!current.location.lit?'dim':'')}/>{current.location.lit?'Iluminada':'Oscuridad'}<span className="sep">·</span><span>{current.exits.length} salida{current.exits.length===1?'':'s'} conocida{current.exits.length===1?'':'s'}</span></div>
      <div className="transcript" ref={terminal} role="log" aria-live="polite" aria-relevant="additions">
        {entries.map((e,i)=><div className={'entry '+e.kind} key={i}>{e.kind==='command'&&<span className="prompt-sign">›</span>}{e.text}</div>)}
      </div>
      {clarifications.length>0&&<div className="clarify"><span>Especifica el objeto en tu comando:</span>{clarifications.map(({candidate,command:fixed})=><button key={candidate.id} onClick={()=>{setCommand(fixed);setClarifications([]);input.current?.focus()}}>{candidate.name}</button>)}</div>}
      <div className="command-area">
        {command.trim()&&hints.length>0&&<div className="suggestions" aria-label="Sugerencias">{hints.map(h=><button key={h} onClick={()=>{setCommand(h);input.current?.focus()}}>{h}</button>)}</div>}
        <form onSubmit={e=>{e.preventDefault();submit()}}><label htmlFor="command" className="sr-only">Escribe una acción</label><span className="prompt-sign">›</span><input id="command" autoComplete="off" ref={input} value={command} onChange={e=>{setCommand(e.target.value);setClarifications([])}} placeholder="¿Qué haces?" onKeyDown={e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();if(!history.length)return;const next=e.key==='ArrowUp'?Math.min(history.length-1,historyIndex+1):Math.max(-1,historyIndex-1);setHistoryIndex(next);setCommand(next<0?'':history[history.length-1-next]!)}}}/><button className="submit" type="submit" aria-label="Ejecutar comando">↵</button></form>
        <button className="quiet help" onClick={()=>setHelp(!help)} aria-expanded={help}> {help?'Ocultar':'Ver'} comandos</button>
        {help&&<div className="catalog">{commands.map(c=><code key={c}>{c}</code>)}</div>}
      </div>
    </section>
    <aside className="right panel">
      <div className="tabs compact">{(['environment','character','journal'] as const).map(key=><button key={key} aria-pressed={section===key} onClick={()=>setSection(key)}>{key==='environment'?'Entorno':key==='character'?'Ficha':'Diario'}</button>)}</div>
      {section==='environment'?<>
      <div className="right-content"><p className="eyebrow">SALIDAS</p>{current.exits.length?current.exits.map(c=><button key={c.id} className="object exit" onClick={()=>context(c,'move','Ir a')}>{c.name}<span>→</span></button>):<p className="muted">No ves salidas.</p>}
      <p className="eyebrow">OBJETOS VISIBLES</p>{current.visible.length?current.visible.map(showObject):<p className="muted">No distingues objetos.</p>}
      <p className="eyebrow">INVENTARIO</p>{inventory.length?inventory.map(showObject):<p className="muted">Vacío.</p>}</div>
      {chosen&&<div className="context"><div className="section-title"><h3>{chosen.name}</h3><button aria-label="Cerrar menú de objeto" className="quiet" onClick={()=>setSelection(undefined)}>×</button></div>
        <div className="context-actions"><button onClick={()=>context(chosen,'examine','Examinar')}>Examinar</button>
        {current.entities[chosen.id]?.portable&&(inventory.some(c=>c.id===chosen.id)?<button onClick={()=>context(chosen,'drop','Soltar')}>Soltar</button>:<button onClick={()=>context(chosen,'take','Tomar')}>Tomar</button>)}
        {current.entities[chosen.id]?.open!==undefined&&<button onClick={()=>context(chosen,current.entities[chosen.id]?.open?'close':'open',current.entities[chosen.id]?.open?'Cerrar':'Abrir')}>{current.entities[chosen.id]?.open?'Cerrar':'Abrir'}</button>}
        {current.entities[chosen.id]?.light&&<button onClick={()=>context(chosen,current.entities[chosen.id]?.on?'extinguish':'light',current.entities[chosen.id]?.on?'Apagar':'Encender')}>{current.entities[chosen.id]?.on?'Apagar':'Encender'}</button>}
        {current.entities[chosen.id]?.forceable&&<button onClick={()=>context(chosen,'force','Forzar')}>Forzar</button>}<button onClick={()=>context(chosen,'search','Buscar en')}>Buscar</button><button onClick={()=>context(chosen,'read','Leer')}>Leer</button>
        {inventory.filter(c=>c.id!==chosen.id).length>0&&<label className="field">Usar instrumento<select value="" onChange={e=>{if(e.target.value){const c=inventory.find(i=>i.id===e.target.value)!;execute({verb:'use',target:chosen.id,instrument:c.id},'Usar '+c.name+' en '+chosen.name)}}}><option value="">Seleccionar objeto</option>{inventory.filter(c=>c.id!==chosen.id).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}
        </div></div>}
      </>:section==='character'?<div className="right-content"><p className="eyebrow">PERSONAJE</p><h2>{game.player.name}</h2><div className="stat-list">{attrs.map(([key,name])=><div key={key}><span>{name}</span><strong>{game.player[key]}</strong></div>)}</div><p className="eyebrow">INVENTARIO</p>{inventory.length?inventory.map(showObject):<p className="muted">Vacío.</p>}<p className="eyebrow">MAPA CONOCIDO</p><div className="map">{current.knownLocations.map(r=><div className={'room '+(r.id===current.location.id?'here':'')} key={r.id}><span className="node"/>{r.name}</div>)}</div><p className="muted">{saveStatus==='ok'?'Guardada en este navegador':'No se pudo guardar'}</p><button className="quiet" onClick={reset}>Nueva prueba</button></div>:<div className="right-content"><p className="eyebrow">EVIDENCIAS</p>{current.knownFacts.length?current.knownFacts.map(f=><p key={f} className="evidence">{f}</p>):<p className="muted">Todavía no has registrado evidencias.</p>}</div>}
    </aside>
  </main><footer>UMBRAL · Fixture técnico · Sin LLM</footer></div>
}
