import type {Package,State} from '../engine/types'
const KEY='text-rpg-engine:save:v1'
export function save(state:State,storage:Pick<Storage,'setItem'>=localStorage){storage.setItem(KEY,JSON.stringify(state))}
export function restore(pack:Package,storage:Pick<Storage,'getItem'>=localStorage):State|null{
  try{
    const raw=storage.getItem(KEY);if(!raw)return null
    const s:unknown=JSON.parse(raw)
    if(!s||typeof s!=='object')return null
    const x=s as State
    if(x.schemaVersion!==1||x.campaignId!==pack.id||x.campaignVersion!==pack.version||!pack.locations[x.location]||
       !Number.isSafeInteger(x.clock)||x.clock<0||!Array.isArray(x.visited)||!Array.isArray(x.knownFacts)||!Array.isArray(x.queue)||
       !x.entities||typeof x.entities!=='object'||!x.player||typeof x.player.name!=='string'||!Number.isSafeInteger(x.nextSequence)||!Number.isInteger(x.rngState)||x.rngState<1||x.rngState>0xffffffff||!Array.isArray(x.attempts)||x.attempts.some(a=>typeof a!=='string')||[x.player.strength,x.player.dexterity,x.player.will].some(v=>!Number.isInteger(v)||v<3||v>18))return null
    const ids=Object.keys(pack.entities)
    if(Object.keys(x.entities).length!==ids.length||ids.some(id=>x.entities[id]?.id!==id))return null
    if(x.visited.some(id=>!pack.locations[id])||x.queue.some(e=>!x.entities[e.target]||!Number.isSafeInteger(e.due)||!['open','on'].includes(e.field)||typeof e.value!=='boolean'))return null
    return x
  }catch{return null}
}
export function clear(storage:Pick<Storage,'removeItem'>=localStorage){storage.removeItem(KEY)}
