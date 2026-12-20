import type {PlayerView} from '../engine/types'
export function KnownMap({current}:{current:PlayerView}){
  const {nodes,paths}=current.map
  const width=280,rowHeight=76,nodeWidth=122,nodeHeight=44
  const positions=new Map<string,{x:number;y:number}>()
  // Breadth first over observed connections, never the content graph.
  const seen=new Set<string>(),levels:string[][]=[]
  for(const start of nodes){
    if(seen.has(start.id))continue
    let layer=[start.id];seen.add(start.id)
    while(layer.length){
      levels.push(layer);const next:string[]=[]
      for(const id of layer)for(const edge of paths){
        const other=edge.from===id?edge.to:edge.to===id?edge.from:undefined
        if(other&&!seen.has(other)){seen.add(other);next.push(other)}
      }
      layer=next
    }
  }
  let y=10
  for(const layer of levels)for(let i=0;i<layer.length;i+=2){
    const group=layer.slice(i,i+2);group.forEach((id,j)=>positions.set(id,{x:group.length===1?width/2:70+j*140,y:y+nodeHeight/2}));y+=rowHeight
  }
  const unique=paths.filter((e,i)=>paths.findIndex(x=>(x.from===e.from&&x.to===e.to)||(x.to===e.from&&x.from===e.to))===i)
  return <div className="known-map">
    <svg viewBox={`0 0 ${width} ${Math.max(y,80)}`} aria-label="Mapa de conexiones observadas" role="img">
      {unique.map(e=>{
        const p=positions.get(e.from)!,q=positions.get(e.to)!,[a,b]=p.y<=q.y?[p,q]:[q,p]
        const gutter=b.x<width/2?3:width-3
        const d=b.y-a.y>rowHeight?`M ${a.x} ${a.y} V ${a.y+29} H ${gutter} V ${b.y-29} H ${b.x} V ${b.y}`:`M ${a.x} ${a.y} L ${b.x} ${b.y}`
        return <path key={e.from+e.to} d={d} className="map-link" fill="none"/>
      })}
      {nodes.map(n=>{const p=positions.get(n.id)!;return <g key={n.id} className={`map-node ${n.id===current.location.id?'map-here':n.visited?'map-visited':'map-unvisited'}`}><rect x={p.x-nodeWidth/2} y={p.y-nodeHeight/2} rx={5} width={nodeWidth} height={nodeHeight}/><foreignObject x={p.x-nodeWidth/2+4} y={p.y-nodeHeight/2+3} width={nodeWidth-8} height={nodeHeight-6}><div className="map-node-name">{n.name}{n.id===current.location.id&&<small>Estás aquí</small>}</div></foreignObject></g>})}
    </svg>
    <p className="muted map-legend">Trazo discontinuo: lugar conocido sin explorar.</p>
    <details className="map-accessible"><summary>Conexiones conocidas</summary><ul>{paths.map(p=><li key={p.from+':'+p.to}>{nodes.find(n=>n.id===p.from)?.name} → {nodes.find(n=>n.id===p.to)?.name}{p.direction?' · '+p.direction:''}</li>)}</ul></details>
  </div>
}
