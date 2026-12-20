import {useEffect,useRef,useState} from 'react'
import type {Candidate,DeathMode,Intent,Package,PlayerView,Profile,State,Verb} from '../engine/types'
import {attributes,guidedProfile,validProfile,type Focus} from '../engine/character'
import {createState,step,view} from '../engine/engine'
import {fixture} from '../content/fixture'
import {bloodOlms} from '../content/blood-olms'
import {parse,suggestions} from '../parser/spanish'
import {clear,loadSession,saveSession,type Entry} from '../persistence/save'

const packs=[bloodOlms,fixture]
const examples=['mirar','examinar [objeto]','tomar [objeto]','buscar en [objeto]','abrir [objeto]','usar [objeto] en [objetivo]','encender [objeto]','ir a [lugar]','escabullirse a [lugar]','excavar [muro] con [herramienta]','hablar con [persona]','persuadir a [persona]','pedir reliquia a [persona]','invitar a [persona]','dar [objeto] a [persona]','atacar [enemigo] con [arma]','defenderse','descansar','comer [objeto]','esperar','terminar expedición']
const defaultProfile=guidedProfile('','balanced','balanced')
const newSeed=()=>globalThis.crypto?.getRandomValues(new Uint32Array(1))[0]||Date.now()>>>0
type Section='environment'|'inventory'|'map'|'character'|'journal'
const sections:ReadonlyArray<{id:Section;label:string}>=[{id:'environment',label:'Entorno'},{id:'inventory',label:'Mochila'},{id:'map',label:'Mapa'},{id:'journal',label:'Diario'},{id:'character',label:'Ficha'}]
type Execute=(intent:Intent,label:string)=>void

function Header(){return <header className="topbar"><div className="wordmark"><span className="mark">U</span><div><strong>UMBRAL</strong><small>FICCIÓN INTERACTIVA</small></div></div><span className="build">V 0.2 α</span></header>}
function CharacterSetup({pack,onStart,onBack}:{pack:Package;onStart:(profile:Profile,death:DeathMode)=>void;onBack:()=>void}){
  const [mode,setMode]=useState<'guided'|'manual'>('guided')
  const [profile,setProfile]=useState<Profile>(defaultProfile)
  const [primary,setPrimary]=useState<Focus>('balanced')
  const [secondary,setSecondary]=useState<Focus>('balanced')
  const [death,setDeath]=useState<DeathMode>('setback')
  const p=mode==='guided'?guidedProfile(profile.name,primary,secondary):profile
  return <section className="launch-card">
    <div className="section-title"><h2>Tu personaje</h2><button className="quiet" onClick={onBack}>Volver</button></div>
    <label className="field">Nombre<input value={profile.name} onChange={e=>setProfile(s=>({...s,name:e.target.value}))} maxLength={50} placeholder="Nombre del personaje"/></label>
    <div className="tabs"><button aria-pressed={mode==='guided'} onClick={()=>setMode('guided')}>Guiada</button><button aria-pressed={mode==='manual'} onClick={()=>{setProfile({...p});setMode('manual')}}>Manual</button></div>
    {mode==='guided'&&<>
      <label className="field">Un obstáculo bloquea el camino. ¿Cuál es tu primera reacción?<select value={primary} onChange={e=>setPrimary(e.target.value as Focus)}><option value="balanced">Evaluar todas las opciones</option><option value="strength">Apartarlo por la fuerza</option><option value="dexterity">Buscar cómo atravesarlo</option><option value="will">Mantener la calma y razonar</option></select></label>
      {primary!=='balanced'&&<label className="field">¿En qué otra capacidad confías?<select value={secondary} onChange={e=>setSecondary(e.target.value as Focus)}><option value="balanced">Mantener un equilibrio</option>{attributes.filter(([key])=>key!==primary).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>}
    </>}
    <div className="attributes">{attributes.map(([key,name])=><label key={key}>{name}<input type="number" min={3} max={18} value={Number.isNaN(p[key])?'':p[key]} readOnly={mode==='guided'} onChange={e=>setProfile(prev=>({...prev,[key]:e.target.valueAsNumber}))}/></label>)}</div>
    <p className="muted">Total: {attributes.reduce((sum,[key])=>sum+p[key],0)}/30 · Protección inicial determinada al comenzar.</p>
    {pack.adventure&&<label className="field">Si tu personaje cae<select value={death} onChange={e=>setDeath(e.target.value as DeathMode)}><option value="setback">Retirada al campamento</option><option value="permadeath">Muerte definitiva</option></select><small>{death==='setback'?'Conservas los hallazgos, pero puedes perder a tus acompañantes.':'La expedición termina al ser derrotado.'}</small></label>}
    <button className="primary" disabled={!validProfile(p)} onClick={()=>onStart({...p,name:p.name.trim()},death)}>Empezar aventura <span>→</span></button>
  </section>
}
function KnownMap({current}:{current:PlayerView}){
  return <div className="map">{current.knownLocations.map(r=><div className={'room '+(r.id===current.location.id?'here':'')} key={r.id}><span className="node"/>{r.name}</div>)}</div>
}
function CharacterInfo({current}:{current:PlayerView}){
  const a=current.adventure
  return <><h2 className="player-name">{current.player.name}</h2>{a&&<div className="vitals"><div className="vital-label"><span>Protección</span><strong>{a.vitals.hp}/{a.vitals.maxHp}</strong></div><div className="healthbar" role="progressbar" aria-label="Protección" aria-valuenow={a.vitals.hp} aria-valuemin={0} aria-valuemax={a.vitals.maxHp}><span style={{width:100*a.vitals.hp/a.vitals.maxHp+'%'}}/></div></div>}
    <div className="stat-list">{attributes.map(([key,name])=><div key={key}><span>{name}</span><strong>{key==='strength'&&a?a.vitals.strength:current.player[key]}{key==='strength'&&a&&a.vitals.strength!==current.player.strength?<small>/{current.player.strength}</small>:null}</strong></div>)}
    {a&&<><div><span>Cicatrices</span><strong>{a.vitals.scars}</strong></div><div><span>Retiradas</span><strong>{a.setbacks}</strong></div></>}</div></>
}
function Objectives({current}:{current:PlayerView}){
  const a=current.adventure
  if(!a)return null
  return <div className="objectives"><p className="eyebrow">EXPEDICIÓN</p><h3>{a.objective}</h3><div className={a.hasRelic?'objective done':'objective'}><span>{a.hasRelic?'✓':'○'}</span> Recuperar la reliquia</div><div className={a.rescued?'objective done':'objective'}><span>{a.rescued?'✓':'○'}</span> Rescatar supervivientes</div><div className={a.restored?'objective done':'objective'}><span>{a.restored?'✓':'○'}</span> Restaurar las cuevas</div></div>
}
function ObjectContext({chosen,current,execute,onClose}:{chosen:Candidate;current:PlayerView;execute:Execute;onClose:()=>void}){
  const e=current.entities[chosen.id]
  if(!e)return null
  const inventory=current.inventory,owned=inventory.some(c=>c.id===chosen.id),n=e.npc
  const others=inventory.filter(c=>c.id!==chosen.id)
  const action=(verb:Verb,label:string)=>execute({verb,target:chosen.id},label+' '+chosen.name)
  const instrument=(verb:Verb,label:string,items:Candidate[])=><label className="field">{label}<select value="" onChange={event=>{const tool=items.find(c=>c.id===event.target.value);if(tool)execute({verb,target:chosen.id,instrument:tool.id},verb==='use'?'Usar '+tool.name+' en '+chosen.name:verb==='give'?'Dar '+tool.name+' a '+chosen.name:label+' '+chosen.name+' con '+tool.name)}}><option value="">Seleccionar objeto</option>{items.map(c=><option value={c.id} key={c.id}>{c.name}</option>)}</select></label>
  return <div className="context" data-testid="object-context"><div className="section-title"><h3>{chosen.name}</h3><button className="quiet" aria-label="Cerrar acciones" onClick={onClose}>×</button></div>
    <div className="context-actions"><button onClick={()=>action('examine','Examinar')}>Examinar</button>
      {e.portable&&<button onClick={()=>action(owned?'drop':'take',owned?'Soltar':'Tomar')}>{owned?'Soltar':'Tomar'}</button>}
      {e.searchable&&<button onClick={()=>action('search','Buscar en')}>Buscar</button>}
      {e.readable&&<button onClick={()=>action('read','Leer')}>Leer</button>}
      {e.open!==undefined&&!e.diggable&&<button onClick={()=>action(e.open?'close':'open',e.open?'Cerrar':'Abrir')}>{e.open?'Cerrar':'Abrir'}</button>}
      {e.light&&<button onClick={()=>action(e.on?'extinguish':'light',e.on?'Apagar':'Encender')}>{e.on?'Apagar':'Encender'}</button>}
      {e.forceable&&e.locked&&<button onClick={()=>action('force','Forzar')}>Forzar</button>}
      {owned&&e.consumable&&<button onClick={()=>action('eat','Comer')}>Comer</button>}
      {e.diggable&&!e.open&&<><button onClick={()=>action('dig','Excavar')}>Excavar a mano</button>{others.some(c=>current.entities[c.id]?.tags?.includes('dig'))&&instrument('dig','Excavar con',others.filter(c=>current.entities[c.id]?.tags?.includes('dig')))}</>}
      {n&&!n.defeated&&<>{n.behavior!=='hostile'&&<button onClick={()=>action('talk','Hablar con')}>Hablar</button>}{n.behavior==='cautious'&&!n.following&&<><button onClick={()=>action('invite','Invitar a')}>Invitar</button>{!n.canRequest&&<button onClick={()=>action('persuade','Persuadir a')}>Persuadir</button>}</>}{n.canRequest&&<button onClick={()=>action('request','Pedir objeto a')}>Pedir objeto</button>}<button className="danger-action" onClick={()=>action('attack','Atacar')}>Atacar</button>{others.some(c=>current.entities[c.id]?.weapon)&&instrument('attack','Atacar con',others.filter(c=>current.entities[c.id]?.weapon))}{n.behavior!=='hostile'&&others.length>0&&instrument('give','Dar objeto',others)}</>}
      {!n&&others.length>0&&instrument('use','Usar instrumento',others)}
    </div></div>
}
export default function App(){
  const [restored]=useState(()=>loadSession(packs))
  const [game,setGame]=useState<State|null>(restored?.state??null)
  const [packId,setPackId]=useState(restored?.state.campaignId??bloodOlms.id)
  const [creation,setCreation]=useState(false)
  const [entries,setEntries]=useState<Entry[]>(restored?.entries??[])
  const [command,setCommand]=useState('')
  const [reference,setReference]=useState<string>()
  const [selection,setSelection]=useState<string>()
  const [clarifications,setClarifications]=useState<{candidate:Candidate;command:string}[]>([])
  const [saveStatus,setSaveStatus]=useState<'ok'|'error'>('ok')
  const [history,setHistory]=useState<string[]>([])
  const [historyIndex,setHistoryIndex]=useState(-1)
  const [section,setSection]=useState<Section>('environment')
  const [help,setHelp]=useState(false)
  const [mobileOpen,setMobileOpen]=useState(false)
  const [stealth,setStealth]=useState(false)
  const sceneRef=useRef<HTMLDivElement>(null)
  const dockRef=useRef<HTMLElement>(null)
  const input=useRef<HTMLInputElement>(null)
  const pack=packs.find(p=>p.id===packId)??bloodOlms
  const current=game?view(pack,game):null
  const ending=current?.adventure?.ending
  const finished=ending==='lost'||ending==='won'
  useEffect(()=>{sceneRef.current?.scrollTo({top:0,behavior:'instant'})},[entries])
  useEffect(()=>{if(!mobileOpen)return;function dismiss(e:KeyboardEvent){if(e.key==='Escape'&&window.matchMedia('(max-width:700px)').matches){setMobileOpen(false);dockRef.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus()}}window.addEventListener('keydown',dismiss);return()=>window.removeEventListener('keydown',dismiss)},[mobileOpen])
  useEffect(()=>{if(game){try{saveSession(game,entries);setSaveStatus('ok')}catch{setSaveStatus('error')}}},[game,entries])

  function begin(profile:Profile,death:DeathMode){
    const next=createState(pack,profile,newSeed(),death)
    setEntries([{kind:'system',text:pack.adventure?.intro??'Banco de pruebas de interacción.'},{kind:'system',text:pack.locations[pack.start]!.description??'Usa comandos o las acciones del entorno.'}])
    setGame(next);setCreation(false);setCommand('');setSelection(undefined);setReference(undefined);setHistory([]);setHistoryIndex(-1);setClarifications([]);setSection('environment');setMobileOpen(false);setStealth(false)
  }
  function execute(intent:Intent,label:string){
    if(!game||finished)return
    const result=step(pack,game,intent)
    setEntries(old=>[...old,{kind:'command' as const,text:label},...result.messages.map(text=>({kind:result.accepted?'system' as const:'error' as const,text}))].slice(-300))
    if(result.accepted){setGame(result.state);if(intent.target&&current?.entities[intent.target])setReference(intent.target);if(result.state.location!==game.location){setSelection(undefined);setStealth(false)}}
    setClarifications([]);setCommand('');setHistoryIndex(-1);setMobileOpen(false)
    if(window.matchMedia('(max-width:700px)').matches){setSelection(undefined);if(document.activeElement?.closest('#world-tools'))requestAnimationFrame(()=>sceneRef.current?.focus({preventScroll:true}))}
  }
  function submit(){
    if(!current||!command.trim()||finished)return
    const raw=command.trim(),r=parse(raw,current,reference)
    setHistory(old=>[...old,raw]);setHistoryIndex(-1)
    if(r.kind==='intent')execute(r.intent,raw)
    else{
      setEntries(old=>[...old,{kind:'command',text:raw},{kind:'error',text:r.message}].slice(-300) as Entry[])
      setClarifications(r.kind==='clarify'?r.candidates.map((candidate,i)=>({candidate,command:r.commands[i]!})):[])
    }
  }
  function reset(){
    if(!finished&&!window.confirm('¿Empezar una partida nueva? Se perderá la partida guardada.'))return
    try{clear()}catch{setSaveStatus('error')}
    setGame(null);setCreation(false);setSelection(undefined);setEntries([]);setPackId(bloodOlms.id)
  }
  if(!game||!current)return <div className="shell"><Header/><main className="welcome">
    <div className="intro"><p className="eyebrow">AVENTURA CON MUNDO REACTIVO</p><h1>Entra en<br/>la <em>oscuridad.</em></h1><p>Explora a tu manera. Escribe acciones o interactúa con el entorno. Tus decisiones transforman el mundo y tienen consecuencias.</p></div>
    {creation?<CharacterSetup pack={pack} onStart={begin} onBack={()=>setCreation(false)}/>:<section className="launch-card">
      <h2>Elegir aventura</h2>
      <button className={'campaign-choice '+(packId===bloodOlms.id?'active':'')} aria-pressed={packId===bloodOlms.id} onClick={()=>setPackId(bloodOlms.id)}><span className="eyebrow">CAIRN · EXPLORACIÓN Y HORROR</span><strong>Rise of the Blood Olms</strong><span>Una expedición desaparecida en las cavernas del río Silversilk.</span></button>
      <button className={'campaign-choice '+(packId===fixture.id?'active':'')} aria-pressed={packId===fixture.id} onClick={()=>setPackId(fixture.id)}><strong>Laboratorio de interacción</strong><span>Banco de pruebas del motor, sin aventura.</span></button>
      {pack.adventure&&<p className="muted">Adaptación reducida de <a href={pack.adventure.source.url} target="_blank" rel="noreferrer">{pack.adventure.source.title}</a>, por {pack.adventure.source.author} · {pack.adventure.source.license}</p>}
      <button className="primary" onClick={()=>setCreation(true)}>Crear personaje <span>→</span></button>
    </section>}
  </main><footer>UMBRAL · 0.2 alfa · Sin generación narrativa en ejecución</footer></div>
  const chosen=(section==='inventory'?current.inventory:current.visible).find(c=>c.id===selection)
  const hints=suggestions(command,current)
  const object=(c:Candidate)=>{const e=current.entities[c.id];return <button key={c.id} disabled={finished} className={'object '+(chosen?.id===c.id?'selected':'')} onClick={()=>{setSelection(c.id);setReference(c.id)}}><span className={'object-dot '+(e?.npc?'npc-dot':'')}/><span>{c.name}{e?.npc?.following&&<small> · acompaña</small>}{e?.npc?.defeated&&<small> · derrotado</small>}{e?.light&&e.on&&<small> · encendida</small>}{e?.charges!==undefined&&<small> · {e.charges} cargas</small>}</span><span className="subtle">›</span></button>}
  const quick=(verb:Verb,label:string)=><button disabled={finished} onClick={()=>execute({verb},label)}>{label}</button>
  const lastCommand=entries.map(e=>e.kind).lastIndexOf('command')
  const latest=lastCommand<0?[]:entries.slice(lastCommand)
  const past=lastCommand<0?[]:entries.slice(0,lastCommand)
  const companion=current.visible.find(c=>current.entities[c.id]?.npc?.following)
  const goSection=(key:Section)=>{setSelection(undefined);setSection(key);setMobileOpen(open=>key===section?!open:true)}
  const attribution=pack.adventure?<><a href={pack.adventure.source.url} target="_blank" rel="noreferrer">{pack.adventure.source.title}</a> · {pack.adventure.source.author} · {pack.adventure.source.license} · Adaptación reducida</>:'Umbral · Laboratorio técnico'
  const renderEntry=(e:Entry,i:number)=><div className={'entry '+e.kind} key={i}>{e.kind==='command'&&<span className="prompt-sign" aria-hidden="true">›</span>}{e.text}</div>
  return <div className="shell play-shell"><Header/><main className="game">
    <section className="main panel">
      <div className="scene-scroll" ref={sceneRef} tabIndex={-1}>
        <div className="location-title"><div><p className="eyebrow">{pack.name}</p><h1>{current.location.name}</h1></div><div className="clock"><span>INTERVALO</span><strong>{String(current.clock).padStart(2,'0')}</strong></div></div>
        <div className="zone-status"><span className={'status-dot '+(!current.location.lit?'dim':'')}/>{current.location.lit?'Iluminada':'Oscuridad'}{current.adventure&&<><span className="sep">·</span><span>Protección <strong>{current.adventure.vitals.hp}/{current.adventure.vitals.maxHp}</strong></span><span className="sep">·</span><span>Fuerza <strong>{current.adventure.vitals.strength}/{current.player.strength}</strong></span></>}</div>
        <div className="transcript" role="log" aria-label="Resultado de la última acción" aria-live="polite" aria-atomic="true">
          {latest.length>0&&<div className="action-result" data-testid="action-result">{latest.map(renderEntry)}</div>}
        </div>
        <div className="present-scene">
          {lastCommand<0&&<p className="mission-intro">{pack.adventure?.intro??'Banco de pruebas de interacción.'}</p>}
          <p className="scene-description">{current.location.description??(!current.location.lit?'Oscuridad. Necesitas una fuente de luz.':'Te encuentras en '+current.location.name+'.')}</p>
          {companion&&<p className="companion-status">{companion.name} te acompaña.</p>}
          {current.location.warning&&<div className="warning">{current.location.warning}</div>}
          {current.adventure?.threatened&&<div className="threat">Peligro inmediato · Actuar o retirarte consume un turno.</div>}
        </div>
        {!finished&&<div className="scene-actions" aria-label="Interacciones cercanas">
          {current.visible.length>0&&<><h3>A tu alrededor</h3><div className="nearby-actions">{current.visible.map(c=><button className="nearby-object" key={c.id} onClick={()=>{setSection('environment');setSelection(c.id);setReference(c.id);setMobileOpen(true)}}>{c.name}<span aria-hidden="true"> ›</span></button>)}</div></>}
          {current.exits.length>0&&<><div className="section-title"><h3>Salidas</h3>{current.adventure&&<button className="sneak" aria-pressed={stealth} onClick={()=>setStealth(v=>!v)}>{stealth?'Sigilo activo':'Ir con sigilo'}</button>}</div><div className="nearby-actions">{current.exits.map(c=><button className="nearby-exit" key={c.id} onClick={()=>execute({verb:stealth?'sneak':'move',target:c.id},(stealth?'Escabullirse a ':'Ir a ')+c.name)}>{c.name}<span aria-hidden="true"> →</span></button>)}</div></>}
        </div>}
        {past.length>0&&<details className="history"><summary>Historial de la expedición</summary><div className="history-entries">{past.map(renderEntry)}</div></details>}
      </div>
      <div className="action-dock">
      {finished?<div className={'end-card '+(ending==='lost'?'lost':'')}><h2>{ending==='won'?'Expedición completada':'Fin de la expedición'}</h2><p>{ending==='won'?'Reliquia recuperada.':'Tu personaje ha sido derrotado.'}</p>{ending==='won'&&<p>Rescate: {current.adventure?.rescued?'sí':'no'} · Equilibrio: {current.adventure?.restored?'restaurado':'pendiente'}</p>}<button className="primary" onClick={reset}>Nueva partida</button></div>:<>
        {clarifications.length>0&&<div className="clarify"><span>¿A cuál te refieres?</span>{clarifications.map(({candidate,command:fixed})=><button key={candidate.id} onClick={()=>{setCommand(fixed);setClarifications([]);input.current?.focus()}}>{candidate.name}</button>)}</div>}
        <div className="quick-actions">{quick('look','Mirar')}{quick('wait','Esperar')}{current.adventure?.threatened&&quick('defend','Defenderse')}{current.location.safe&&current.adventure&&quick('rest','Descansar')}{current.adventure?.canFinish&&<button className="finish" onClick={()=>execute({verb:'finish'},'Terminar expedición')}>Terminar expedición</button>}</div>
        <div className="command-area">{command.trim()&&hints.length>0&&<div className="suggestions" aria-label="Sugerencias">{hints.map(h=><button key={h} onClick={()=>{setCommand(h);input.current?.focus()}}>{h}</button>)}</div>}
          <form onSubmit={e=>{e.preventDefault();submit()}}><label htmlFor="command" className="sr-only">Escribe una acción</label><span className="prompt-sign">›</span><input id="command" autoComplete="off" ref={input} value={command} onChange={e=>{setCommand(e.target.value);setClarifications([])}} placeholder="¿Qué haces?" onKeyDown={e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();if(!history.length)return;const next=e.key==='ArrowUp'?Math.min(history.length-1,historyIndex+1):Math.max(-1,historyIndex-1);setHistoryIndex(next);setCommand(next<0?'':history[history.length-1-next]!)}}}/><button className="submit" type="submit" aria-label="Ejecutar comando">↵</button></form>
          <button className="quiet help" onClick={()=>setHelp(!help)} aria-expanded={help}>{help?'Ocultar':'Ver'} comandos</button>
          {help&&<div className="catalog">{examples.map(c=><code key={c}>{c}</code>)}</div>}
        </div>
      </>}
      </div>
    </section>
    <aside className={'right panel '+(mobileOpen?'sheet-open':'')} id="world-tools" aria-label={sections.find(s=>s.id===section)?.label}>
      <div className="sheet-heading"><h2>{sections.find(s=>s.id===section)?.label}</h2><button className="quiet" aria-label="Cerrar panel" onClick={()=>{setMobileOpen(false);dockRef.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus()}}>Cerrar ×</button></div>
      <div className="right-content">
      {chosen&&!finished&&<ObjectContext chosen={chosen} current={current} execute={execute} onClose={()=>setSelection(undefined)}/>}
      {section==='environment'?<>
        <h3>A tu alrededor</h3>{current.visible.length?current.visible.map(object):<p className="muted">No distingues objetos.</p>}
        <div className="section-title exits-heading"><h3>Salidas</h3>{current.adventure&&<button className="sneak" aria-pressed={stealth} onClick={()=>setStealth(v=>!v)}>{stealth?'Sigilo activo':'Ir con sigilo'}</button>}</div>
        {current.exits.length?current.exits.map(c=><button disabled={finished} key={c.id} className="object exit" onClick={()=>execute({verb:stealth?'sneak':'move',target:c.id},(stealth?'Escabullirse a ':'Ir a ')+c.name)}>{c.name}<span aria-hidden="true">→</span></button>):<p className="muted">No distingues salidas.</p>}
      </>:section==='inventory'?<>
        <h3>Objetos <small>{current.adventure?current.inventory.length+'/'+current.adventure.inventoryLimit:''}</small></h3>{current.inventory.length?current.inventory.map(object):<p className="muted">Vacío.</p>}
      </>:section==='map'?<><h3>Lugares visitados</h3><KnownMap current={current}/></>:section==='character'?<><CharacterInfo current={current}/><p className="muted">{saveStatus==='ok'?'Guardada en este navegador':'No se pudo guardar'}</p><button className="quiet" onClick={reset}>Nueva partida</button></>:<>
        <Objectives current={current}/><h3>Evidencias</h3>{current.knownFacts.length?current.knownFacts.map(f=><p key={f} className="evidence">{f}</p>):<p className="muted">Todavía no hay evidencias registradas.</p>}<p className="credits muted">{attribution}</p>
      </>}
      </div>
    </aside>
    <nav className="tool-dock" ref={dockRef} aria-label="Herramientas de juego">{sections.map(({id,label})=><button key={id} className={'tool-tab '+(mobileOpen&&section===id?'mobile-active':'')} aria-pressed={section===id} aria-controls="world-tools" onClick={()=>goSection(id)}>{label}</button>)}</nav>
  </main><footer>{attribution}</footer></div>
}
