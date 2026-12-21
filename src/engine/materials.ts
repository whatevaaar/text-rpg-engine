import type {Entity,Location} from './types'
// Mechanical vocabulary shared by authored packages. No simulation of unmodelled chemistry.
export function canExcavate(target:Entity,tool?:Entity):boolean{
 if(!target.diggable||target.open)return false
 if(!tool)return target.material!=='stone'
 return !!tool.tags?.includes('dig')&&(!target.material||!tool.worksOn||tool.worksOn.includes(target.material))
}
export function excavation(target:Entity,tool?:Entity){return {time:tool?(target.material==='stone'?2:1):4,loud:!tool||target.material==='stone'}}
export function canThrow(tool:Entity|undefined){return !!tool?.portable&&!tool.light&&!tool.armor&&tool.charges===undefined&&(tool.mass??1)<=2}
export function ignitableVapor(room:Location){return room.vapor==='flammable'||room.gas===true}
