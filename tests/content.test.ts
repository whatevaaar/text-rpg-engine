import {describe,it,expect} from 'vitest'
import {validatePackage} from '../src/engine/validate'
import {bloodOlms} from '../src/content/blood-olms'
import {fixture} from '../src/content/fixture'
describe('Authored package integrity',()=>{
  it('validates both packages including dialogue and scene references',()=>{
    expect(validatePackage(bloodOlms)).toEqual([])
    expect(validatePackage(fixture)).toEqual([])
  })
  it('rejects unknown destinations, dialogue duplicates and broken transfers',()=>{
    const pack=structuredClone(bloodOlms)
    pack.locations.campamento!.exits.push({to:'unknown'})
    pack.entities.jhel!.npc!.topics!.push(pack.entities.jhel!.npc!.topics![0]!)
    pack.adventure!.interactions[0]!.effects.push({kind:'transfer',id:'unknown',to:'campo'})
    expect(validatePackage(pack).join()).toMatch(/Unknown destination.*Duplicate topics.*Unknown transfer/)
  })
})
