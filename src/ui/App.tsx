import {expeditionEpilogue,narrativeMessages} from '../engine/narrative'
import {KnownMap} from './KnownMap'
import {useEffect,useRef,useState} from 'react'
import type {Candidate,DeathMode,Intent,Package,PlayerView,Profile,State,Verb} from '../engine/types'
import {attributes,guidedProfile,validProfile,type Focus} from '../engine/character'
import {createState,step,view} from '../engine/engine'
import {fixture} from '../content/fixture'
import {bloodOlms} from '../content/blood-olms'
import {parse,suggestions} from '../parser/spanish'
import {clear,loadSession,saveSession,type Entry} from '../persistence/save'

const packs=[bloodOlms,fixture]
const examples=['escuchar','oler','inventario','preguntar a [persona] por [tema]','pedir espera a [persona]','pedir vigilancia a [persona]','distraer [adversario] con [objeto]','mirar','examinar [objeto]','tomar [objeto]','buscar en [objeto]','abrir [objeto]','usar [objeto] en [objetivo]','encender [objeto]','ir a [lugar]','escabullirse a [lugar]','excavar [muro] con [herramienta]','hablar con [persona]','persuadir a [persona]','pedir reliquia a [persona]','invitar a [persona]','dar [objeto] a [persona]','atacar [enemigo] con [arma]','defenderse','descansar','comer [objeto]','esperar','terminar expedición']
const attributeHelp={strength:'Resistir heridas y forzar',dexterity:'Moverte y evitar peligros',will:'Convencer y mantener la calma'}
const defaultProfile=guidedProfile('','balanced','balanced')
const newSeed=()=>globalThis.crypto?.getRandomValues(new Uint32Array(1))[0]||Date.now()>>>0
type Section='environment'|'inventory'|'map'|'character'|'journal'
const sections:ReadonlyArray<{id:Section;label:string}>=[{id:'environment',label:'Entorno'},{id:'inventory',label:'Mochila'},{id:'map',label:'Mapa'},{id:'journal',label:'Diario'},{id:'character',label:'Ficha'}]
type Execute=(intent:Intent,label:string)=>void

function Header(){return <header className="topbar"><div className="wordmark"><span className="mark">U</span><div><strong>UMBRAL</strong><small>FICCIÓN INTERACTIVA</small></div></div><span className="build">V 0.3 RC</span></header>}
function CharacterSetup({pack,onStart,onBack}:{pack:Package;onStart:(profile:Profile,death:DeathMode)=>void;onBack:()=>void}){
  const [purpose,setPurpose]=useState(pack.adventure?.purposes?.[0]?.id??'')
  const [mode,setMode]=useState<'guided'|'manual'>('guided')
  const [profile,setProfile]=useState<Profile>(defaultProfile)
  const [primary,setPrimary]=useState<Focus>('balanced')
  const [secondary,setSecondary]=useState<Focus>('balanced')
  const [death,setDeath]=useState<DeathMode>('setback')
  const p=mode==='guided'?guidedProfile(profile.name,primary,secondary):profile
  return <section className="launch-card">
    <div className="section-title"><h2>Tu personaje</h2><button className="quiet" onClick={onBack}>Volver</button></div>
    <label className="field">Nombre<input value={profile.name} onChange={e=>setProfile(s=>({...s,name:e.target.value}))} maxLength={50} placeholder="Nombre del personaje"/></label>
    {pack.adventure?.purposes?.length?<label className="field">¿Qué te trae a las cuevas?<select value={purpose} onChange={e=>setPurpose(e.target.value)}>{pack.adventure.purposes.map(p=><option key={p.id} value={p.id}>{p.label}</option>)}</select><small>{pack.adventure.purposes.find(p=>p.id===purpose)?.motivation}</small></label>:null}
    <div className="tabs"><button aria-pressed={mode==='guided'} onClick={()=>setMode('guided')}>Guiada</button><button aria-pressed={mode==='manual'} onClick={()=>{setProfile({...p});setMode('manual')}}>Manual</button></div>
    {mode==='guided'&&<>
      <label className="field">Un obstáculo bloquea el camino. ¿Cuál es tu primera reacción?<select value={primary} onChange={e=>setPrimary(e.target.value as Focus)}><option value="balanced">Evaluar todas las opciones</option><option value="strength">Apartarlo por la fuerza</option><option value="dexterity">Buscar cómo atravesarlo</option><option value="will">Mantener la calma y razonar</option></select></label>
      {primary!=='balanced'&&<label className="field">¿En qué otra capacidad confías?<select value={secondary} onChange={e=>setSecondary(e.target.value as Focus)}><option value="balanced">Mantener un equilibrio</option>{attributes.filter(([key])=>key!==primary).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>}
    </>}
    <div className="attributes">{attributes.map(([key,name])=>mode==='guided'?<div className="attribute-preview" key={key}><span>{name}</span><strong>{p[key]}</strong><small>{attributeHelp[key]}</small></div>:<label key={key}>{name}<input type="number" min={3} max={18} value={Number.isNaN(p[key])?'':p[key]} onChange={e=>setProfile(prev=>({...prev,[key]:e.target.valueAsNumber}))}/><small>{attributeHelp[key]}</small></label>)}</div>
    <p className="muted">{mode==='manual'?<>Total: {attributes.reduce((sum,[key])=>sum+p[key],0)}/30 · </>:null}La protección inicial se determina al comenzar.</p>
    {pack.adventure&&<label className="field">Si tu personaje cae<select value={death} onChange={e=>setDeath(e.target.value as DeathMode)}><option value="setback">Retirada al campamento</option><option value="permadeath">Muerte definitiva</option></select><small>{death==='setback'?'Conservas los hallazgos, pero puedes perder a tus acompañantes.':'La expedición termina al ser derrotado.'}</small></label>}
    <button className="primary" disabled={!validProfile(p)} onClick={()=>onStart({...p,name:p.name.trim(),...(purpose?{purpose}:{})},death)}>Empezar aventura <span>→</span></button>
  </section>
}
function CharacterInfo({current,pack}:{current:PlayerView;pack:Package}){
  const a=current.adventure
  return <><h2 className="player-name">{current.player.name}</h2>{pack.adventure?.purposes?.find(p=>p.id===current.player.purpose)&&<p className="muted">{pack.adventure.purposes.find(p=>p.id===current.player.purpose)?.motivation}</p>}{a&&<div className="vitals"><div className="vital-label"><span>Protección</span><strong>{a.vitals.hp}/{a.vitals.maxHp}</strong></div><div className="healthbar" role="progressbar" aria-label="Protección" aria-valuenow={a.vitals.hp} aria-valuemin={0} aria-valuemax={a.vitals.maxHp}><span style={{width:100*a.vitals.hp/a.vitals.maxHp+'%'}}/></div></div>}
    <div className="stat-list">{attributes.map(([key,name])=><div key={key}><span>{name}</span><strong>{key==='strength'&&a?a.vitals.strength:current.player[key]}{key==='strength'&&a&&a.vitals.strength!==current.player.strength?<small>/{current.player.strength}</small>:null}</strong></div>)}
    {a&&<><div><span>Cicatrices</span><strong>{a.vitals.scars}</strong></div><div><span>Retiradas</span><strong>{a.setbacks}</strong></div></>}</div></>
}
function Objectives({current,pack}:{current:PlayerView;pack:Package}){
  const a=current.adventure
  if(!a)return null
  return <div className="objectives"><h3>Encargo</h3><p>{a.objective}</p>{pack.adventure?.purposes?.find(p=>p.id===current.player.purpose)&&<><h3>Mi propósito</h3><p>{pack.adventure.purposes.find(p=>p.id===current.player.purpose)?.motivation}</p>{current.purpose?.met&&<p className="journal-note">Has cumplido tu propósito.</p>}</>}{a.hasRelic&&<p className="journal-note">La reliquia está en tu mochila.</p>}{a.rescued&&<p className="journal-note">La superviviente está a salvo.</p>}{a.restored&&<p className="journal-note">El agua volvió a las raíces.</p>}{!!current.inquiries?.filter(q=>!q.resolved).length&&<><h3>Preguntas abiertas</h3><ul className="inquiries">{current.inquiries.filter(q=>!q.resolved).map(q=><li key={q.id}>{q.question}</li>)}</ul></>}</div>
}
function DeductionPanel({current,execute}:{current:PlayerView;execute:Execute}){
  const [first,setFirst]=useState(''),[second,setSecond]=useState('')
  const known=current.evidence.filter(e=>e.id&&e.title)
  if(known.length<2)return null
  const a=known.find(e=>e.id===first),b=known.find(e=>e.id===second)
  return <details className="deduction-panel"><summary>Relacionar hallazgos</summary><label className="field">Primera evidencia<select value={first} onChange={e=>setFirst(e.target.value)}><option value="">Seleccionar</option>{known.map(e=><option key={e.id} value={e.id}>{e.title}</option>)}</select></label><label className="field">Segunda evidencia<select value={second} onChange={e=>setSecond(e.target.value)}><option value="">Seleccionar</option>{known.filter(e=>e.id!==first).map(e=><option key={e.id} value={e.id}>{e.title}</option>)}</select></label><button disabled={!a||!b||first===second} onClick={()=>a?.id&&b?.id&&execute({verb:'deduce',evidence:[a.id,b.id]},'relacionar '+a.title+' con '+b.title)}>Relacionar</button></details>
}
function ExpeditionEnding({current,pack}:{current:PlayerView;pack:Package}){
  const a=current.adventure!
  const won=a.ending==='won'
  return <section className={'end-card expedition-ending '+(!won?'lost':'')} aria-label="Resultado de la expedición" aria-live="polite">
    <h2>{won?'Expedición completada':'Fin de la expedición'}</h2>
    <div className="epilogue">{expeditionEpilogue(pack,current).map(text=><p key={text}>{text}</p>)}</div>
    <dl className="ending-ledger">
      <div><dt>Reliquia</dt><dd>{won?'Entregada':a.hasRelic?'Recuperada, sin entregar':'No recuperada'}</dd></div>
      <div><dt>Rescate</dt><dd>{a.rescued?'Superviviente a salvo':'No completado'}</dd></div>
      <div><dt>Equilibrio de las cuevas</dt><dd>{a.restored?'Agua restaurada':'Pendiente'}</dd></div>
    </dl>
    <p className="ending-stats">{current.clock} intervalos · {a.setbacks} retiradas · {current.knownFacts.length} pistas registradas</p>
  </section>
}
function ObjectContext({chosen,current,execute,onClose}:{chosen:Candidate;current:PlayerView;execute:Execute;onClose:()=>void}){
  const [target,setTarget]=useState('')
  const actions=current.actions.filter(a=>a.intent.target===chosen.id)
  const canUse=current.inventory.some(x=>x.id===chosen.id)&&current.visible.length>0&&!current.entities[chosen.id]?.armor
  const destination=current.visible.find(c=>c.id===target)
  const render=(a:typeof actions[number])=><button key={a.command} disabled={!!a.reason} title={a.reason} onClick={()=>execute(a.intent,a.command)} className={a.intent.verb==='attack'?'danger-action':''}>{a.label}{a.reason&&<small className="action-reason">{a.reason}</small>}</button>
  return <div className="context" data-testid="object-context"><div className="section-title"><h3>{chosen.name}</h3><button className="quiet" aria-label="Cerrar acciones" onClick={onClose}>×</button></div>
    <div className="context-actions">{actions.filter(a=>!a.risky).map(render)}</div>
    {canUse&&<div className="combine-tool"><label className="field">Usar en…<select value={target} onChange={e=>setTarget(e.target.value)}><option value="">Elegir objetivo</option>{current.visible.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><button disabled={!destination} onClick={()=>destination&&execute({verb:'use',instrument:chosen.id,target:destination.id},'usar '+chosen.name+' en '+destination.name)}>Probar</button></div>}
    {actions.some(a=>a.risky)&&<details className="risky-actions"><summary>Acciones arriesgadas</summary><div className="context-actions">{actions.filter(a=>a.risky).map(render)}</div></details>}
  </div>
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
  useEffect(()=>{if(!mobileOpen)return;function dismiss(e:KeyboardEvent){if(e.key==='Escape'){setMobileOpen(false);dockRef.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus()}}window.addEventListener('keydown',dismiss);return()=>window.removeEventListener('keydown',dismiss)},[mobileOpen])
  useEffect(()=>{if(game){try{saveSession(game,entries);setSaveStatus('ok')}catch{setSaveStatus('error')}}},[game,entries])

  function begin(profile:Profile,death:DeathMode){
    const next=createState(pack,profile,newSeed(),death)
    setEntries([{kind:'system',text:pack.adventure?.intro??'Banco de pruebas de interacción.'},...pack.adventure?.purposes?.filter(p=>p.id===profile.purpose).map(p=>({kind:'system' as const,text:p.motivation}))??[]])
    setGame(next);setCreation(false);setCommand('');setSelection(undefined);setReference(undefined);setHistory([]);setHistoryIndex(-1);setClarifications([]);setSection('environment');setMobileOpen(false);setStealth(false)
  }
  function execute(intent:Intent,label:string){
    if(!game||finished)return
    const result=step(pack,game,intent)
    const arrival=result.accepted&&result.state.location!==game.location?view(pack,result.state).location:undefined
    setEntries(old=>[...old,{kind:'command' as const,text:label,...(arrival?{scene:{name:arrival.name,description:arrival.description??'Oscuridad.'}}:{})},...narrativeMessages(pack,game,intent,result).map(text=>({kind:result.accepted?'system' as const:'error' as const,text}))].slice(-300))
    if(result.accepted){setGame(result.state);if(intent.target&&current?.entities[intent.target])setReference(intent.target);if(result.state.location!==game.location){setSelection(undefined);setStealth(false)}}
    setClarifications([]);setCommand('');setHistoryIndex(-1);setMobileOpen(false)
    setSelection(undefined);if(document.activeElement?.closest('#world-tools'))sceneRef.current?.focus({preventScroll:true})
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
      {import.meta.env.DEV&&<details className="lab-choice" open={packId===fixture.id||undefined}><summary>Laboratorio de interacción</summary><button className={'campaign-choice '+(packId===fixture.id?'active':'')} aria-pressed={packId===fixture.id} onClick={()=>setPackId(fixture.id)}><strong>Jugar laboratorio</strong><span>Banco de pruebas del motor, sin aventura.</span></button></details>}
      {pack.adventure&&<p className="muted">Adaptación reducida de <a href={pack.adventure.source.url} target="_blank" rel="noreferrer">{pack.adventure.source.title}</a>, por {pack.adventure.source.author} · {pack.adventure.source.license}</p>}
      <button className="primary" onClick={()=>setCreation(true)}>Crear personaje <span>→</span></button>
    </section>}
  </main><footer>UMBRAL · 0.3 RC · Sin generación narrativa en ejecución</footer></div>
  const chosen=(section==='inventory'?current.inventory:current.visible).find(c=>c.id===selection)
  const hints=suggestions(command,current)
  const object=(c:Candidate)=>{const e=current.entities[c.id];return <button key={c.id} disabled={finished} className={'object '+(chosen?.id===c.id?'selected':'')} onClick={()=>{setSelection(c.id);setReference(c.id)}}><span className={'object-dot '+(e?.npc?'npc-dot':'')}/><span>{c.name}{e?.npc?.following&&<small> · acompaña</small>}{e?.npc?.waiting&&<small> · {e.npc.guarding?'vigila':'espera aquí'}</small>}{e?.npc?.behavior==='hostile'&&<small> · {e.npc.condition.toLowerCase()}</small>}{e?.npc?.defeated&&e.npc.behavior!=='hostile'&&<small> · derrotado</small>}{e?.light&&e.on&&<small> · encendida</small>}{e?.charges!==undefined&&<small> · {e.charges} cargas</small>}</span><span className="subtle">›</span></button>}
  const describe=(text:string)=>{
    const matches=current.visible.filter(c=>text.toLocaleLowerCase('es').includes(c.name.toLocaleLowerCase('es'))).sort((a,b)=>b.name.length-a.name.length)
    if(!matches.length||finished)return text
    const escape=(s:string)=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
    const pattern=new RegExp('('+matches.map(c=>escape(c.name)).join('|')+')','gi')
    return text.split(pattern).map((part,i)=>{const c=matches.find(c=>c.name.toLocaleLowerCase('es')===part.toLocaleLowerCase('es'));return c?<button className="inline-object" key={i} onClick={()=>{setSection('environment');setSelection(c.id);setReference(c.id);setMobileOpen(true)}}>{part}</button>:part})
  }
  const exitReason=(id:string)=>current.actions.find(a=>a.intent.verb==='move'&&a.intent.target===id)?.reason
  const quick=(verb:Verb,label:string)=><button disabled={finished} onClick={()=>execute({verb},label)}>{label}</button>
  const lastCommand=entries.map(e=>e.kind).lastIndexOf('command')
  const latest=lastCommand<0||ending==='won'?[]:entries.slice(lastCommand)
  const past=lastCommand<0?[]:ending==='won'?entries:entries.slice(0,lastCommand)
  const companion=current.visible.find(c=>current.entities[c.id]?.npc?.following)
  const description=current.location.description??(!current.location.lit?'Oscuridad. Necesitas una fuente de luz.':'Te encuentras en '+current.location.name+'.')
  const unmentioned=current.visible.filter(c=>!description.toLocaleLowerCase('es').includes(c.name.toLocaleLowerCase('es'))&&!current.entities[c.id]?.ambient)
  const enemies=current.visible.filter(c=>current.entities[c.id]?.npc?.behavior==='hostile'&&!current.entities[c.id]?.npc?.defeated)
  const goSection=(key:Section)=>{setSelection(undefined);setSection(key);setMobileOpen(open=>key===section?!open:true)}
  const attribution=pack.adventure?<><a href={pack.adventure.source.url} target="_blank" rel="noreferrer">{pack.adventure.source.title}</a> · {pack.adventure.source.author} · {pack.adventure.source.license} · Adaptación reducida</>:'Umbral · Laboratorio técnico'
  const renderEntry=(e:Entry,i:number,archive=false)=><div className={'entry '+e.kind} key={i}>{e.kind==='command'&&<span className="prompt-sign" aria-hidden="true">›</span>}{e.text}{archive&&e.scene&&<p className="archive-scene">{e.scene.name} — {e.scene.description}</p>}</div>
  return <div className="shell play-shell"><Header/><main className="game">
    <section className="main panel">
      <div className="scene-scroll" ref={sceneRef} tabIndex={-1}>
        <div className="location-title"><div><p className="eyebrow">{pack.name}</p><h1>{current.location.name}</h1></div><div className="clock sr-only"><span>INTERVALO</span><strong>{String(current.clock).padStart(2,'0')}</strong></div></div>
        <div className="zone-status"><span className={'status-dot '+(!current.location.lit?'dim':'')}/>{current.location.lit?'Iluminada':'Oscuridad'}{current.adventure&&<><span className="sep">·</span><span>{current.adventure.vitals.strength<current.player.strength?'Heridas':current.adventure.vitals.hp===0?'Sin protección':'En condiciones'}</span></>}</div>
        <div className="transcript" role="log" aria-label="Resultado de la última acción" aria-live="polite" aria-atomic="true">
          {latest.length>1&&<div className="action-result" data-testid="action-result">{latest.map((e,i)=>renderEntry(e,i))}</div>}
        </div>
        {finished&&current.adventure?<ExpeditionEnding current={current} pack={pack}/>:<div className="present-scene">
          {lastCommand<0&&<><p className="mission-intro">{pack.adventure?.intro??'Banco de pruebas de interacción.'}</p>{pack.adventure?.purposes?.find(p=>p.id===current.player.purpose)&&<p className="mission-purpose">{current.player.name}. {pack.adventure.purposes.find(p=>p.id===current.player.purpose)?.motivation}</p>}<p className="onboarding">Toca un objeto de tu entorno o escribe una acción. Mirar y consultar la mochila no consumen tiempo.</p></>}
          <p className="scene-description">{describe(description)}</p>
          {companion&&<p className="companion-status">{companion.name} te acompaña.{current.entities[companion.id]?.npc?.attitude==='Asustada'?' Parece asustada.':''}</p>}
          {current.location.warning&&<div className="warning">{current.location.warning}</div>}
          {enemies.length>0&&<div className="encounter">{enemies.map(c=><div key={c.id} className="enemy-state"><strong>{c.name}</strong><span>{current.entities[c.id]?.npc?.condition}</span></div>)}{current.adventure?.threatened?<p>La criatura te ha detectado. Una distracción puede darte tiempo para escapar; si te quedas, podría atacarte.</p>:<p>La criatura duerme. Cualquier ruido podría despertarla.</p>}</div>}
          {current.adventure?.threatened&&enemies.length===0&&<div className="threat">Peligro inmediato en la oscuridad. Puedes defenderte o intentar retirarte.</div>}
        </div>}
        {!finished&&<div className="scene-actions" aria-label="Interacciones cercanas">
          {unmentioned.length>0&&<><h3>A tu alrededor</h3><div className="nearby-actions">{unmentioned.map(c=><button className="nearby-object" key={c.id} onClick={()=>{setSection('environment');setSelection(c.id);setReference(c.id);setMobileOpen(true)}}>{c.name}<span aria-hidden="true"> ›</span></button>)}</div></>}
          {current.exits.length>0&&<><div className="section-title"><h3>Salidas</h3>{current.adventure&&<button className="sneak" aria-pressed={stealth} onClick={()=>setStealth(v=>!v)}>{stealth?'Sigilo activo':'Ir con sigilo'}</button>}</div><div className="nearby-actions">{current.exits.map(c=><button className="nearby-exit" key={c.id} disabled={!!exitReason(c.id)} title={exitReason(c.id)} onClick={()=>execute({verb:stealth?'sneak':'move',target:c.id},(stealth?'Escabullirse a ':'Ir a ')+c.name)}>{c.name}{exitReason(c.id)&&<small className="action-reason">{exitReason(c.id)}</small>}<span aria-hidden="true"> →</span></button>)}</div></>}
        </div>}
        {past.length>0&&<details className="history"><summary>Crónica de la expedición</summary><div className="history-entries">{past.map((e,i)=>renderEntry(e,i,true))}</div></details>}
      </div>
      <div className="action-dock">
      {finished?<button className="primary" onClick={reset}>Nueva partida <span>→</span></button>:<>
        {clarifications.length>0&&<div className="clarify"><span>¿A cuál te refieres?</span>{clarifications.map(({candidate,command:fixed})=><button key={candidate.id} onClick={()=>{setCommand(fixed);setClarifications([]);input.current?.focus()}}>{candidate.name}</button>)}</div>}
        <div className="quick-actions">{!current.adventure?.threatened&&quick('wait','Esperar')}{current.adventure?.threatened&&<>{quick('defend','Defenderse')}{current.exits.filter(c=>!exitReason(c.id)).map(c=><button key={c.id} className="retreat-action" onClick={()=>execute({verb:'move',target:c.id},'Retirarse a '+c.name)}>Retirarse a {c.name}</button>)}</>}{current.actions.some(a=>a.intent.verb==='rest')&&quick('rest','Descansar')}{current.adventure?.canFinish&&<button className="finish" title={!current.adventure.rescued?"Puedes volver con la reliquia, pero todavía no has completado el rescate.":undefined} onClick={()=>execute({verb:'finish'},'Terminar expedición')}>Terminar expedición</button>}</div>
        <div className="command-area">{command.trim()&&hints.length>0&&<div className="suggestions" aria-label="Sugerencias">{hints.map(h=><button key={h} onClick={()=>{setCommand(h);input.current?.focus()}}>{h}</button>)}</div>}
          <form onSubmit={e=>{e.preventDefault();submit()}}><label htmlFor="command" className="sr-only">Escribe una acción</label><span className="prompt-sign">›</span><input id="command" autoComplete="off" ref={input} value={command} onChange={e=>{setCommand(e.target.value);setClarifications([])}} placeholder="¿Qué haces?" onKeyDown={e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();if(!history.length)return;const next=e.key==='ArrowUp'?Math.min(history.length-1,historyIndex+1):Math.max(-1,historyIndex-1);setHistoryIndex(next);setCommand(next<0?'':history[history.length-1-next]!)}}}/><button className="submit" type="submit" aria-label="Ejecutar comando">↵</button></form>
          <button className="quiet help" onClick={()=>setHelp(!help)} aria-expanded={help}>{help?'Ocultar':'Ver'} comandos</button>
          {help&&<div className="catalog">{[...new Set(current.actions.filter(a=>!a.reason&&!a.risky).map(a=>a.command))].slice(0,6).map(c=><button key={c} onClick={()=>{setCommand(c);input.current?.focus()}}>{c}</button>)}<details><summary>Más ejemplos</summary>{examples.slice(0,8).map(c=><code key={c}>{c}</code>)}</details></div>}
        </div>
      </>}
      </div>
    </section>
    <aside className={'right panel '+(mobileOpen?'sheet-open':'')} id="world-tools" aria-label={sections.find(s=>s.id===section)?.label}>
      <div className="sheet-heading"><h2>{sections.find(s=>s.id===section)?.label}</h2><button className="quiet" aria-label="Cerrar panel" onClick={()=>{setMobileOpen(false);dockRef.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus()}}>Cerrar ×</button></div>
      <div className="right-content">
      {chosen&&!finished&&<ObjectContext key={chosen.id} chosen={chosen} current={current} execute={execute} onClose={()=>setSelection(undefined)}/>}
      {section==='environment'?<>
        <h3>A tu alrededor</h3>{current.visible.length?current.visible.map(object):<p className="muted">No distingues objetos.</p>}
        <div className="section-title exits-heading"><h3>Salidas</h3>{current.adventure&&<button className="sneak" aria-pressed={stealth} onClick={()=>setStealth(v=>!v)}>{stealth?'Sigilo activo':'Ir con sigilo'}</button>}</div>
        {current.exits.length?current.exits.map(c=><button disabled={finished||!!exitReason(c.id)} title={exitReason(c.id)} key={c.id} className="object exit" onClick={()=>execute({verb:stealth?'sneak':'move',target:c.id},(stealth?'Escabullirse a ':'Ir a ')+c.name)}><span>{c.name}{exitReason(c.id)&&<small className="action-reason">{exitReason(c.id)}</small>}</span><span aria-hidden="true">→</span></button>):<p className="muted">No distingues salidas.</p>}
      </>:section==='inventory'?<>
        <h3>Objetos <small>{current.adventure?current.inventory.length+'/'+current.adventure.inventoryLimit:''}</small></h3>{current.inventory.length?current.inventory.map(object):<p className="muted">Vacío.</p>}
      </>:section==='map'?<><h3>Conexiones conocidas</h3><KnownMap current={current}/></>:section==='character'?<><CharacterInfo current={current} pack={pack}/><p className="muted">{saveStatus==='ok'?'Guardada en este navegador':'No se pudo guardar'}</p><button className="quiet" onClick={reset}>Nueva partida</button></>:<>
        <Objectives current={current} pack={pack}/>{!finished&&<DeductionPanel current={current} execute={execute}/>}<h3>Mis hallazgos</h3>{current.evidence.length?current.evidence.map(f=><div key={f.text} className="evidence"><small>{f.source?[f.source.kind==='deduction'?'Deducción':f.source.kind==='conversation'?'Conversación':f.source.kind==='discovery'?'Hallazgo':'Observación',f.source.subject,f.source.location].filter(Boolean).join(' · '):'Origen no registrado'}</small><p>{f.label??f.text}</p></div>):<p className="muted">Todavía no hay evidencias registradas.</p>}<p className="credits muted">{attribution}</p>
      </>}
      </div>
    </aside>
    <nav className="tool-dock" ref={dockRef} aria-label="Herramientas de juego">{sections.map(({id,label})=><button key={id} className={'tool-tab '+(mobileOpen&&section===id?'mobile-active':'')} aria-pressed={mobileOpen&&section===id} aria-controls="world-tools" onClick={()=>goSection(id)}>{label}</button>)}</nav>
  </main><footer>{attribution}</footer></div>
}
